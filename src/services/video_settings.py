"""Versioned video settings; secrets use the existing auth encryption boundary."""
import hashlib
import json
from datetime import datetime, timezone
from decimal import Decimal, InvalidOperation, ROUND_CEILING

from auth_encryption import encrypt_auth_data, decrypt_auth_data
from services.operator_conversations import _row
from services.storage_oauth_settings import authorize, encryption_ready

DEFAULTS = {'enabled': False, 'business_ids': [], 'rights_verified': False,
            'idempotency_hours': 0, 'unit_eur': '0.29', 'eur_rub': '',
            'fx_source': '', 'fx_valid_until': '', 'extra_rub': '0', 'markup': '4',
            'rub_per_credit': '5', 'daily_limit': 5, 'monthly_limit': 30,
            'parallel_limit': 2, 'budget_eur': '0', 'test_budget_eur': '0',
            'speechkit_rub_per_million':'1342','speechkit_price_source':'https://aistudio.yandex.ru/ru/docs/speechkit/pricing',
            'speechkit_price_valid_until':'','budget_rub':'0','test_budget_rub':'0'}


def digest(value):
    return hashlib.sha256(json.dumps(value, ensure_ascii=False, sort_keys=True, default=str).encode()).hexdigest()


def settings(cursor, secrets=False):
    cursor.execute("SELECT * FROM video_generation_settings WHERE id='vaideo'")
    row = _row(cursor, cursor.fetchone())
    result = {**DEFAULTS, **(row.get('config') or {})}
    result['version'] = row.get('version', 0)
    result['key_configured'] = bool(row.get('api_key_encrypted'))
    result['webhook_configured'] = bool(row.get('webhook_secret_encrypted'))
    result['key_revision'] = digest(row.get('api_key_encrypted') or '')
    import os
    result['speechkit_configured'] = bool(os.getenv('OPERATOR_SPEECHKIT_API_KEY','').strip())
    if secrets:
        result['api_key'] = decrypt_auth_data(row['api_key_encrypted']) if row.get('api_key_encrypted') else ''
        result['webhook_secret'] = decrypt_auth_data(row['webhook_secret_encrypted']) if row.get('webhook_secret_encrypted') else ''
    return result


def money(value, *, positive=False):
    try:
        amount = Decimal(str(value))
    except (InvalidOperation, ValueError):
        raise ValueError('Некорректный денежный параметр.')
    if not amount.is_finite() or amount < 0 or (positive and amount == 0) or amount > 1000000:
        raise ValueError('Денежный параметр вне допустимого диапазона.')
    return amount


def price(config, units, now=None):
    now = now or datetime.now(timezone.utc)
    try:
        valid_until = datetime.fromisoformat(config['fx_valid_until'])
    except (ValueError, TypeError):
        raise ValueError('Укажите действующий курс и срок его действия.')
    if not valid_until.tzinfo or valid_until <= now or not config['fx_source'].strip():
        raise ValueError('Курс устарел или не указан источник.')
    if str(config['markup']) != '4':
        raise ValueError('Наценка V1 должна быть равна 4.')
    external = money(config['unit_eur'], positive=True) * units
    credits = ((external * money(config['eur_rub'], positive=True) + money(config['extra_rub']))
               * Decimal('4') / money(config['rub_per_credit'], positive=True)).to_integral_value(rounding=ROUND_CEILING)
    return {'credits': int(credits), 'provider_units': units, 'external_eur': str(external),
            'formula_version': 'video-v1', 'pricing': {key: config[key] for key in
            ('unit_eur', 'eur_rub', 'fx_source', 'fx_valid_until', 'extra_rub', 'markup', 'rub_per_credit')}}


def save_settings(cursor, user_id, payload):
    authorize(cursor, user_id)
    cursor.execute("SELECT pg_advisory_xact_lock(hashtext('video-settings'))")
    old = settings(cursor)
    if payload.get('version') != old['version']:
        raise ValueError('Настройки изменились. Обновите страницу.')
    config = {key: payload.get(key, old[key]) for key in DEFAULTS}
    for key in ('unit_eur','eur_rub','fx_source','fx_valid_until','extra_rub','markup','rub_per_credit','budget_eur','test_budget_eur',
                'speechkit_rub_per_million','speechkit_price_source','speechkit_price_valid_until','budget_rub','test_budget_rub'):
        if not isinstance(config[key],str) or len(config[key]) > 1000:
            raise ValueError('Некорректный параметр тарификации.')
    for key in ('api_key','webhook_secret'):
        if not isinstance(payload.get(key,''),str) or len(payload.get(key,'')) > 4096:
            raise ValueError('Некорректный секрет поставщика.')
    if any(not isinstance(config[key], bool) for key in ('enabled', 'rights_verified')):
        raise ValueError('Некорректные флаги настроек.')
    if not isinstance(config['business_ids'], list) or any(not isinstance(v, str) or len(v) > 100 for v in config['business_ids']):
        raise ValueError('Укажите список кабинетов пилота.')
    for key in ('daily_limit', 'monthly_limit', 'parallel_limit', 'idempotency_hours'):
        if not isinstance(config[key], int) or isinstance(config[key], bool) or not 0 <= config[key] <= 10000:
            raise ValueError('Некорректный лимит.')
    for key in ('unit_eur', 'extra_rub', 'rub_per_credit', 'budget_eur', 'test_budget_eur','speechkit_rub_per_million','budget_rub','test_budget_rub'):
        money(config[key])
    if config['markup'] != '4':
        raise ValueError('Наценка V1 должна быть равна 4.')
    if config['enabled']:
        speech_price(config,1)
        if not config['rights_verified'] or not all(config[k] for k in ('daily_limit','monthly_limit','parallel_limit')):
            raise ValueError('Сначала проверьте права на фото и лимиты.')
    if payload.get('api_key') or payload.get('webhook_secret'):
        if not encryption_ready():
            raise ValueError('Шифрование секретов не настроено.')
    cursor.execute("SELECT * FROM video_generation_settings WHERE id='vaideo'")
    stored = _row(cursor, cursor.fetchone())
    key = encrypt_auth_data(payload['api_key']) if payload.get('api_key') else stored.get('api_key_encrypted', '')
    secret = encrypt_auth_data(payload['webhook_secret']) if payload.get('webhook_secret') else stored.get('webhook_secret_encrypted', '')
    cursor.execute('''INSERT INTO video_generation_settings(id,config,api_key_encrypted,webhook_secret_encrypted,updated_by)
        VALUES ('vaideo',%s::jsonb,%s,%s,%s) ON CONFLICT(id) DO UPDATE SET config=EXCLUDED.config,
        api_key_encrypted=EXCLUDED.api_key_encrypted,webhook_secret_encrypted=EXCLUDED.webhook_secret_encrypted,
        version=video_generation_settings.version+1,updated_by=EXCLUDED.updated_by,updated_at=NOW()''',
        (json.dumps(config), key, secret, user_id))
    return settings(cursor)


def speech_price(config,characters,now=None):
    now = now or datetime.now(timezone.utc)
    try:
        expires = datetime.fromisoformat(config['speechkit_price_valid_until'])
    except (ValueError,TypeError):
        raise ValueError('Подтвердите тариф SpeechKit и срок его действия.')
    if not expires.tzinfo or expires <= now or not config['speechkit_price_source'].strip():
        raise ValueError('Тариф SpeechKit устарел или источник не указан.')
    if not isinstance(characters,int) or isinstance(characters,bool) or not 1 <= characters <= 800 or config['markup'] != '4':
        raise ValueError('Некорректный расчёт текста или наценки.')
    speech = money(config['speechkit_rub_per_million'],positive=True)*characters/Decimal('1000000')
    render = money(config['extra_rub'])
    total = speech+render
    credits = (total*Decimal('4')/money(config['rub_per_credit'],positive=True)).to_integral_value(rounding=ROUND_CEILING)
    return {'credits':int(credits),'speech_characters':characters,'speech_rub':str(speech),'render_rub':str(render),
        'external_rub':str(total),'external_eur':'0','provider_units':0,'formula_version':'video-speechkit-v1',
        'pricing':{k:config[k] for k in ('speechkit_rub_per_million','speechkit_price_source','speechkit_price_valid_until','extra_rub','rub_per_credit','markup')}}
