"""Deterministic first drafts. No publication jobs, external writes or price activation."""

import re
import uuid
from collections import defaultdict

from psycopg2.extras import Json, execute_values

from services.initial_setup_prices import price_identity

MAPS = {'yandex': 'Яндекс', '2gis': '2ГИС', 'google': 'Google'}
SAFETY = re.compile(r'ожог|травм|порез|кров|инфекц|отрав|аллерг|больн|опасн|угро[зж]', re.I)


def own_maps(data):
    return [
        s
        for s in (data.get('sources') or {}).values()
        if not s.get('competitor') and s.get('kind') == 'map' and s.get('provider') in MAPS
    ]


def clean(value):
    return ' '.join(str(value if value is not None else '').split())


def normalized(value):
    return clean(value).casefold().replace('ё', 'е')


def provider_name(value):
    name = normalized(value)
    for token, provider in (
        ('yandex', 'yandex'),
        ('2gis', '2gis'),
        ('two_gis', '2gis'),
        ('google', 'google'),
    ):
        if token in name:
            return provider
    return name


def review_groups(rows):
    """Do not infer identical authors/reviews from a repeated short text."""
    groups = defaultdict(list)
    for row in rows:
        key = (
            provider_name(row['source']),
            row['external_review_id'] or row['id'],
            row.get('rating'),
            normalized(row['text']),
        )
        groups[key].append(row)
    for copies in groups.values():
        yield min(
            copies, key=lambda r: (not clean(r['response_text']), not r.get('draft_id'), str(r['id']))
        ), copies


def reply(review):
    text = normalized(review['text'])
    rating = review.get('rating')
    if SAFETY.search(text):
        return 'safety', (
            'Спасибо, что сообщили о случившемся. Хотим внимательно разобраться. '
            'Пожалуйста, свяжитесь с нами лично и укажите дату визита. '
            'Так мы сможем уточнить обстоятельства, сохранив ваши данные в тайне.'
        )
    if (rating and rating <= 3) or re.search(r'плох|ужас|груб|отврат|разочар|хамств|недовол|не понрав', text):
        if re.search(r'ждал|ожидан|опозд|задерж|очеред', text):
            return (
                'wait',
                'Спасибо, что рассказали об ожидании. Подскажите нам в личном сообщении день и время визита, чтобы мы могли проверить, как шла запись.',
            )
        if re.search(r'цен|оплат|стоимост|чек', text):
            return (
                'cost',
                'Спасибо за обратную связь. Уточните, пожалуйста, в личном сообщении дату визита и услугу. Так мы сможем проверить расчёт стоимости.',
            )
        return (
            'concern',
            'Спасибо, что поделились впечатлениями. Нам жаль, что визит вас разочаровал. Уточните, пожалуйста, дату и время визита в личном сообщении, чтобы мы могли разобраться.',
        )
    if rating and rating >= 4:
        if re.search(r'ребен|дочк|сын|малыш', text):
            return (
                'family',
                'Спасибо, что рассказали о визите с ребёнком! Очень рады вашей оценке. Будем рады увидеться снова.',
            )
        if re.search(r'мастер|администратор|сотрудни|команд', text):
            return (
                'team',
                'Спасибо за добрые слова о нашей команде! Коллегам будет приятно прочитать ваш отзыв.',
            )
        return (
            'positive',
            'Спасибо за высокую оценку и за то, что нашли время поделиться впечатлениями. До новых встреч!',
        )
    return 'neutral', 'Спасибо, что нашли время рассказать о своём опыте. Ваш отзыв важен для нашей команды.'


def registration_reviews(cursor, row, actor, reviews):
    """Free welcome drafts only for this verified owner's initial Yandex import."""
    data = row['data']
    check_id = data.get('registration_check_id')
    if (not check_id or not data.get('registration_details_enabled') or row.get('provisional')
            or data.get('saved') or data.get('network_import')):
        return []
    cursor.execute("""SELECT q.url, q.company_location_id FROM parsequeue q
        JOIN businesses b ON b.id=q.business_id AND b.owner_id=q.user_id
        JOIN users u ON u.id=b.owner_id AND u.is_verified IS TRUE
        JOIN businessmaplinks m ON m.business_id=q.business_id AND m.map_type='yandex' AND m.url=q.url
        WHERE q.business_id=%s AND q.id=%s AND q.user_id=%s AND b.is_active IS NOT FALSE
          AND q.status IN ('completed','done') AND q.task_type='parse_card'
          AND q.company_location_id IS NOT NULL AND q.external_profile_id IS NOT NULL
          AND q.created_at > CURRENT_TIMESTAMP - INTERVAL '14 days'""",
        (row['business_id'], check_id, actor['user_id']))
    check = cursor.fetchone()
    if not check:
        return []
    from services.initial_setup_registry_sources import card_id
    identity = card_id('yandex', check['url'])
    if not identity:
        return []
    ids = {key for card in own_maps(data)
           if card.get('provider') == 'yandex' and card_id('yandex', card.get('url')) == identity
           for key in (card.get('reviews_job') or {}).get('review_ids') or []}
    return [r for r in reviews if r['source'] in ('yandex', 'yandex_maps', 'yandex_business')
            and r['company_location_id'] == check['company_location_id'] and r['external_review_id'] in ids]


def review_stage(cursor, row, actor=None, *, limit=250):
    """Load the current branch only. Recheck after each bounded insert."""
    bid = row['business_id']
    writing = actor is not None
    cursor.execute(
        """SELECT r.id,r.source,r.company_location_id,r.external_review_id,r.rating,r.author_name,r.text,r.response_text,
                      d.id draft_id,d.has_text,d.status draft_status
        FROM externalbusinessreviews r LEFT JOIN LATERAL (
            SELECT id,status, NULLIF(BTRIM(generated_text),'') IS NOT NULL has_text
            FROM reviewreplydrafts WHERE business_id=r.business_id AND review_id=r.id
            ORDER BY updated_at DESC NULLS LAST,id LIMIT 1) d ON TRUE
        WHERE r.business_id=%s AND r.is_current IS NOT FALSE AND NULLIF(BTRIM(r.text),'') IS NOT NULL
        ORDER BY r.id""" + (' FOR UPDATE OF r' if writing else ''),
        (bid,),
    )
    records = cursor.fetchall()
    counts = defaultdict(int)
    todo, concerns, ambiguous = [], [], []
    unanswered = covered = duplicates = 0
    for review, copies in review_groups(records):
        source = provider_name(review['source'])
        counts[source] += 1
        duplicates += len(copies) - 1
        if clean(review['response_text']):
            continue
        unanswered += 1
        if SAFETY.search(review['text']) or (review.get('rating') or 5) <= 3:
            concerns.append(str(review['id']))
        if review.get('draft_id'):
            if review.get('has_text') and review.get('draft_status') not in (
                'cancelled',
                'discarded',
                'rejected',
                'archived',
            ):
                covered += 1
            else:
                ambiguous.append(str(review['id']))
            continue
        todo.append(review)
    gaps = []
    maps = own_maps(row['data'])
    for card in maps:
        provider = card['provider']
        reported = (card.get('metrics') or {}).get('reviews')
        observed = ''.join(str(reported if reported is not None else '').split())
        observed = int(observed) if observed.isdecimal() and len(observed) <= 8 else None
        count = counts[provider]
        capture = card.get('review_import') or {}
        if (
            observed is None
            and (not count or capture.get('status') != 'ready')
            or observed is not None
            and count < observed
            or card.get('status') != 'ready'
        ):
            gaps.append({'provider': provider, 'available': count, 'reported': observed})
    blocked = False
    if writing and todo:
        from subscription_manager import get_capability_access

        blocked = not get_capability_access(bid, 'maps.reviews', bool(actor.get('is_superadmin'))).get(
            'allowed'
        )
        eligible = registration_reviews(cursor, row, actor, todo) if blocked else todo
        if eligible:
            values = []
            for review in eligible[:limit]:
                topic, text = reply(review)
                identifier = str(uuid.uuid5(uuid.NAMESPACE_URL, f"initial-reply:{bid}:{review['id']}"))
                values.append(
                    (
                        identifier,
                        bid,
                        review['id'],
                        actor['user_id'],
                        review['source'],
                        review['rating'],
                        review['author_name'],
                        review['text'],
                        text,
                        'draft',
                        'professional',
                        'initial_setup_v2',
                        topic,
                    )
                )
            execute_values(
                cursor,
                """INSERT INTO reviewreplydrafts
                (id,business_id,review_id,user_id,source,rating,author_name,review_text,generated_text,status,tone,
                 prompt_key,prompt_version,created_at,updated_at) VALUES %s ON CONFLICT DO NOTHING""",
                values,
                template='(%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,NOW(),NOW())',
            )
            result = review_stage(cursor, row)
            result['continuing'] = result['missing'] < len(todo) and len(eligible) > limit
            return result
    ready = not (todo or ambiguous or gaps) and bool(maps or records)
    return {
        'status': 'blocked' if blocked else 'ready' if ready else 'needs_attention',
        'texts': sum(counts.values()),
        'by_source': dict(counts),
        'duplicates': duplicates,
        'unanswered': unanswered,
        'covered': covered,
        'missing': len(todo),
        'gaps': gaps,
        'review_required': len(concerns),
        'flagged_ids': concerns[:20],
        'preserved': len(ambiguous),
    }


def catalog_checks(data):
    services = data.get('services') or []
    prices, active, observed = defaultdict(dict), defaultdict(list), set()
    for source in (data.get('sources') or {}).values():
        if source.get('competitor') or source.get('status') != 'ready':
            continue
        for item in source.get('catalog') or []:
            name = normalized(item.get('name'))
            if not name:
                continue
            observed.add(name)
            value = clean(item.get('price_text'))
            if value:
                prices[name][price_identity(value)] = {
                    'price': value,
                    'url': item.get('url') or source.get('url'),
                }
    issues = []
    for item in services:
        name = normalized(item.get('original'))
        if item.get('service_id'):
            active[(name, normalized(item.get('category')))].append(str(item['service_id']))
        if not item.get('accepted') and len(prices[name]) > 1:
            existing_conflict = item.get('price_conflict')
            item['price_conflict'] = True
            item['price_observations'] = list(prices[name].values())
            if not existing_conflict:
                item['setup_price_check'] = True
        elif item.pop('setup_price_check', False):
            item.pop('price_observations', None)
            item.pop('price_conflict', None)
        if (
            item.get('price_conflict')
            or item.get('editorial_hold')
            or (item.get('service_id') and observed and name not in observed)
        ):
            issues.append(
                {
                    'key': item['key'],
                    'name': item['original'],
                    'reason': 'price' if item.get('price_conflict') else 'check_catalog',
                }
            )
    variants = [ids for ids in active.values() if len(ids) > 1]
    return {
        'status': 'ready' if services and not issues and not variants else 'needs_attention',
        'total': len(services),
        'checks': issues,
        'possible_duplicates': variants,
        'requires_review': len(issues) + len(variants),
    }


def map_stage(data, profile):
    labels = {'name': 'Название', 'contact_phone': 'Телефон', 'address': 'Адрес', 'website': 'Сайт'}
    cards, missing = [], list(MAPS)
    names = list(
        dict.fromkeys(
            clean(s.get('proposed') or s.get('original'))
            for s in data.get('services') or []
            if not s.get('editorial_hold') and not s.get('price_conflict') and s.get('original')
        )
    )
    name = clean(profile.get('name'))
    city = clean(profile.get('city'))
    title = ' · '.join(filter(None, [name, names[0] if names else '', city]))
    description = '. '.join(filter(None, [name, clean(profile.get('address')), ', '.join(names[:3])]))
    for source in own_maps(data):
        provider = source['provider']
        if provider in missing:
            missing.remove(provider)
        values = {
            item['field']: item.get('text') for item in source.get('profile') or [] if item.get('field')
        }
        values['name'] = source.get('name')
        changes = []
        if source['status'] == 'ready':
            for field, label in labels.items():
                before, proposed = clean(values.get(field)), clean(profile.get(field))
                if normalized(before) != normalized(proposed) and proposed:
                    changes.append({'field': field, 'label': label, 'current': before, 'proposed': proposed})
            if not source.get('working_hours'):
                changes.append(
                    {'field': 'hours', 'label': 'График', 'proposed': 'Сверить часы работы филиала'}
                )
            if description and not source.get('facts'):
                changes.append({'field': 'description', 'label': 'Описание', 'proposed': description[:450]})
            present = {normalized(s.get('name')) for s in source.get('catalog') or []}
            absent = [s for s in names if normalized(s) not in present]
            if absent:
                changes.append(
                    {
                        'field': 'services',
                        'label': 'Сверить перечень услуг',
                        'proposed': ', '.join(absent[:8]),
                        'count': len(absent),
                    }
                )
        metrics = source.get('metrics') or {}
        total = ''.join(clean(metrics.get('reviews')).split())
        missing_metrics = []
        if not total.isdecimal():
            missing_metrics.append('reviews')
        if total != '0' and not clean(metrics.get('rating')):
            missing_metrics.append('rating')
        cards.append(
            {
                'provider': provider,
                'url': source['url'],
                'status': source['status'],
                'missing_metrics': missing_metrics,
                'observed_at': source.get('observed_at') or source.get('checked_at'),
                'metrics': source.get('metrics') or {},
                'changes': changes,
            }
        )
    return {
        'status': (
            'ready'
            if cards
            and all(c['status'] == 'ready' and not c['missing_metrics'] for c in cards)
            and not (data.get('network_import') and missing)
            else 'needs_attention'
        ),
        'cards': cards,
        'missing': missing,
        'changes': sum(len(c['changes']) for c in cards),
        'website': {'title': title[:110], 'description': description[:240]},
        'publication_authorized': False,
    }


def photo_stage(row):
    from services.initial_business_setup import _photo_scope

    data = row['data']
    report = data.get('photo_report') or {}
    valid = report.get('status') == 'ready' and data.get('photo_report_scope') == _photo_scope(row)
    selected = len(report.get('shortlist') or [])
    library = len(report.get('library_categories') or [])
    return {
        'status': 'ready' if valid and (selected or library) else 'needs_attention',
        'selected': selected,
        'library': library,
        'review': len(report.get('review') or []),
        'missing': len(report.get('missing') or []),
        'requires_approval': True,
    }


def topics(profile, services):
    """Location-specific starter copy based on recorded facts only."""
    name = clean(profile.get('name'))
    address = clean(profile.get('address'))
    selected = list(
        dict.fromkeys(
            clean(item.get('original'))
            for item in services
            if not item.get('editorial_hold')
            and not item.get('price_conflict')
            and item.get('original')
            and len(item['original']) <= 95
            and not re.search(r'https?:|@|₽|%|рубл|акци|гарант|<|>', item['original'], re.I)
        )
    )
    if not selected or not name:
        return []
    first = selected[0]
    second = selected[1] if len(selected) > 1 else first
    contact = 'Наш адрес — ' + address.rstrip('.') + '.' if address else 'Напишите нам перед визитом.'
    return [
        (
            'Первое знакомство с ' + name,
            f'Собираетесь к нам впервые? Расскажите, что хотите получить в итоге. Так будет проще выбрать услугу и заранее уточнить её стоимость. {contact}',
        ),
        (
            first,
            f'В нашем перечне услуг есть {first}. Если вы уже знаете, какой результат вам нужен, опишите его при записи. Уточним, что входит в услугу и сколько времени стоит оставить на визит.',
        ),
        (
            'Как выбрать услугу',
            'Что выбрать, если в прайсе несколько похожих вариантов? Пришлите нам их названия и расскажите, что для вас важно. Объясним, чем отличаются варианты и из чего складывается цена.',
        ),
        (
            'Как нас найти' if address else 'Как договориться о визите',
            f'Планируете визит в {name}? {contact} Если вы едете впервые, спросите, как удобнее добраться и с какой стороны вход.',
        ),
        (
            'Что уточнить перед визитом',
            f'Сохраните три вопроса для записи на услугу «{second}». Сколько времени займёт визит? Нужно ли заранее подготовиться? Что входит в указанную стоимость?',
        ),
        (
            'Если планы изменились',
            'Не получается прийти в выбранное время? Сообщите нам об этом заранее и предложите удобные дни. Пожалуйста, пишите о своей записи в личные сообщения.',
        ),
        (
            'Как узнать стоимость заранее',
            f'Хотите заранее узнать стоимость услуги «{first}»? Опишите задачу и уточните, нужны ли дополнительные услуги. До визита можно спросить, как они повлияют на итоговую сумму.',
        ),
        (
            'Ваши впечатления о визите',
            f'Вы уже были у нас? Расскажите, что вам понравилось и что можно улучшить. Если хотите обсудить конкретный визит, напишите в {name} лично. Так подробности останутся между нами.',
        ),
    ]


def starter_plan(skeleton, profile, services):
    from datetime import timedelta, date

    drafts = topics(profile, services)
    if not drafts:
        return skeleton
    start = date.fromisoformat(str(skeleton['period_start'])[:10])
    skeleton['items'] = [
        {
            'scheduled_for': (start + timedelta(days=offset)).isoformat(),
            'content_type': 'news',
            'theme': title,
            'goal': 'Подготовить материал для проверки',
            'source_kind': 'industry_template',
            'source_ref': 'setup_starter_v2',
        }
        for (title, _), offset in zip(drafts, (0, 3, 7, 10, 14, 17, 21, 25), strict=True)
    ]
    skeleton['meta']['items_target'] = len(drafts)
    skeleton['meta']['setup_starter'] = True
    return skeleton


def post_stage(cursor, row, profile, plan, actor=None):
    """Only fill unchanged, empty slots in unapproved setup plans. Never enqueue publishing."""
    if not plan.get('plan_id'):
        return {'status': 'needs_attention', 'reason': plan.get('reason') or 'no_plan', 'texts': 0}
    bid = row['business_id']
    cursor.execute(
        """SELECT plan_status,generated_plan_json->'meta' meta FROM contentplans
        WHERE business_id=%s AND id=%s""" + (' FOR UPDATE' if actor else ''),
        (bid, plan['plan_id']),
    )
    header = cursor.fetchone() or {}
    meta = header.get('meta') or {}
    permitted = (
        actor
        and header.get('plan_status') in ('draft', 'generated')
        and plan['status'] == 'ready'
        and (meta.get('initial_setup_review') or {}).get('required')
        and not meta.get('initial_setup_review', {}).get('approved')
    )

    def slots():
        cursor.execute(
            """SELECT id,business_id,theme,status,source_kind,source_ref,service_id,draft_text,
                    usernews_id,updated_at FROM contentplanitems WHERE business_id=%s AND plan_id=%s
                    AND status NOT IN ('cancelled','skipped') ORDER BY scheduled_for,id""",
            (bid, plan['plan_id']),
        )
        return cursor.fetchall()

    items = slots()
    if permitted and any(not clean(i['draft_text']) and i['status'] == 'planned' for i in items):
        from subscription_manager import get_capability_access
        from services import content_rules, setup_content_drafts

        if not get_capability_access(bid, 'maps.news', bool(actor.get('is_superadmin'))).get('allowed'):
            return {'status': 'blocked', 'reason': 'content_access_required', 'texts': 0}
        # A business-specific text rule requires the normal editorial verifier.
        # Do not call a billable model or bypass a rule in the automatic import.
        if content_rules.active_rules(cursor, bid):
            return {
                'status': 'needs_attention',
                'reason': 'editorial_check',
                'texts': sum(bool(clean(i['draft_text'])) for i in items),
            }
        drafts = dict(topics(profile, row['data'].get('services') or []))
        for item in items:
            if item['status'] != 'planned' or clean(item['draft_text']) or item.get('usernews_id'):
                continue
            text = drafts.get(item['theme']) if item['source_ref'] == 'setup_starter_v2' else None
            if not text:
                text, evidence = setup_content_drafts.catalog_draft(
                    cursor, item, profile, profile['owner_id']
                )
                if text:
                    from services.content_plan_service import validate_procedure_claims

                    try:
                        validate_procedure_claims(text, evidence)
                    except ValueError:
                        continue
            if not text or re.search(r'₽|рубл|%|https?://|@|<|>', text, re.I):
                continue
            cursor.execute(
                """UPDATE contentplanitems i SET draft_text=%s,status='draft_generated',updated_at=NOW(),
                    metadata_json=COALESCE(metadata_json,'{}'::jsonb)||%s
                WHERE i.business_id=%s AND i.plan_id=%s AND i.id=%s AND i.status='planned'
                    AND i.updated_at IS NOT DISTINCT FROM %s AND i.usernews_id IS NULL AND NULLIF(BTRIM(i.draft_text),'') IS NULL
                    AND NOT EXISTS (SELECT 1 FROM social_posts p WHERE p.business_id=i.business_id AND p.content_plan_item_id=i.id)
                    AND NOT EXISTS (SELECT 1 FROM operator_async_jobs j WHERE j.business_id=i.business_id
                            AND j.kind='content_draft_generate' AND j.payload_json->>'item_id'=i.id::text AND j.status IN ('queued','running'))""",
                (
                    text,
                    Json(
                        {
                            'requires_review': True,
                            'publish_authorized': False,
                            'draft_source': 'initial_setup',
                        }
                    ),
                    bid,
                    plan['plan_id'],
                    item['id'],
                    item['updated_at'],
                ),
            )
        items = slots()
    texts = [normalized(item['draft_text']) for item in items if clean(item['draft_text'])]
    return {
        'status': (
            'ready'
            if len(texts) == len(items) and len(set(texts)) == len(items) and len(texts) >= 8
            else 'needs_attention'
        ),
        'texts': len(texts),
        'items': len(items),
        'distinct': len(set(texts)),
        'plan_id': plan['plan_id'],
    }
