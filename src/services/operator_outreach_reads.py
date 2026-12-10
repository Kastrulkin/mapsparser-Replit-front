"""Read outreach status from the selected, authorized LocalOS scope."""
import re

from services.operator_connection_status import read_connection_status
from services.operator_conversations import _row
from services.operator_platform_context import platform_business_id, platform_chat_business


_REPLY_REQUEST = re.compile(r'(?:входящ|ответ\w*).{0,35}(?:аутрич|рассыл|лид|кампан|партн)|(?:аутрич|рассыл|лид|кампан).{0,35}ответ|outreach replies', re.I)
_MAIL_REQUEST = re.compile(r'\b(?:покаж\w*|проверь\w*|видишь|видит|есть|какая|какие|статус)\b.{0,56}(?:почт|email|отправител)', re.I)
_CHANGE_REQUEST = re.compile(r'\b(?:запусти|отправь|ответь|опубликуй|подключи|отключи|подготовь|создай|start|send)\b', re.I)
_EMAIL = re.compile(r'[\w.!#$%&’*+/=?^_\x60{|}~-]+@[\w.-]+\.[a-z]{2,}', re.I)


def _configured_mail(cursor, business_id, user_id, message):
    match = _EMAIL.search(message)
    if not match:
        match = re.search(r'\b([\w.-]{3,})\s*$', message) if re.search(r'(?:почту|почта|email)\s+[\w.-]+\s*[?]?$', message, re.I) else None
    status = read_connection_status(cursor, business_id=business_id, user_id=user_id, query=match.group(1 if match.lastindex else 0) if match else '')
    senders = [item for item in status['accounts'] if item['connection_type'] == 'outreach_sender' and item['source'] == 'email']
    if not senders and match:
        return 'По запросу не найден почтовый отправитель. Откройте подключения выбранного кабинета или укажите точный адрес.'
    if not senders:
        return 'В выбранной области нет сохранённых почтовых отправителей.' if status['absence_is_conclusive'] else 'Список подключений неполный. Укажите адрес отправителя.'
    lines = ['Почта для аутрича в LocalOS:']
    for item in senders[:6]:
        stamp = _when(item['last_sync_at'])
        label = 'подключена' if item['is_active'] else 'отключена'
        outreach = 'отправка включена' if item['outreach_enabled'] else 'отправка выключена'
        sync = f'ответы проверены {stamp}' if item['reply_sync_enabled'] else 'синхронизация ответов выключена'
        if item['has_error']:
            sync += ' · есть ошибка синхронизации'
        lines.append(f"• {item['external_id']} · {item['business_name'] or 'LocalOS'} · {label}, {outreach}, {sync}.")
    return '\n'.join(lines)


def _when(value):
    return value.isoformat(timespec='minutes') if hasattr(value, 'isoformat') else 'дата не подтверждена'


def _inbound(cursor, business_id, *, platform):
    cursor.execute(
        '''SELECT lead.name AS lead_name, business.name AS business_name, inbound.channel,
                  inbound.occurred_at, inbound.classification
           FROM outreach_inbound_events inbound
           LEFT JOIN outreach_campaigns campaign ON campaign.id=inbound.campaign_id
           LEFT JOIN lead_workstreams workstream ON workstream.id=inbound.workstream_id
           LEFT JOIN prospectingleads lead ON lead.id=inbound.lead_id
           LEFT JOIN businesses business ON business.id=COALESCE(workstream.client_business_id,campaign.business_id)
           WHERE inbound.is_human IS TRUE
             AND (%s OR COALESCE(workstream.client_business_id,campaign.business_id)=%s)
           ORDER BY inbound.occurred_at DESC, inbound.created_at DESC, inbound.id DESC LIMIT 6''',
        (platform, business_id),
    )
    rows = [_row(cursor, entry) for entry in cursor.fetchall()]
    captions = {'interested': 'есть интерес', 'question': 'задали вопрос', 'not_interested': 'отказ',
                'unsubscribe': 'отписка', 'complaint': 'жалоба'}
    lines = ['Последние ответы на аутрич, сохранённые в LocalOS:'] if rows else ['В выбранной области пока нет сохранённых ответов.']
    for item in rows[:5]:
        response = captions.get(item['classification'], 'получен ответ')
        lines.append(f"• {item['lead_name'] or 'Компания'} · {item['business_name'] or 'LocalOS'} · {response} · {_when(item['occurred_at'])}")
    if len(rows) > 5:
        lines.append('Показаны 5 последних ответов.')
    lines.append('Показаны результаты сохранённой синхронизации.')
    return '\n'.join(lines)


def outreach_read_request(cursor, *, business_id, user_id, message):
    if _CHANGE_REQUEST.search(message):
        return None
    read_replies = bool(_REPLY_REQUEST.search(message))
    if not read_replies and not _MAIL_REQUEST.search(message):
        return None
    platform = business_id == platform_business_id()
    if platform and not platform_chat_business(cursor, user_id):
        raise PermissionError('Нет доступа к управлению платформой LocalOS')
    return {
        'status': 'completed', 'capability': 'partnerships.read' if read_replies else 'settings.read',
        'chat_response': _inbound(cursor, business_id, platform=platform) if read_replies else _configured_mail(cursor, business_id, user_id, message),
        'mobile_route': {'screen': 'partnerships' if read_replies else 'settings'},
        'external_writes_performed': False,
    }
