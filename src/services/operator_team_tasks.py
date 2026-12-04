"""Private assignments and result review within the team briefing."""
import json
import uuid
from datetime import datetime, timedelta, timezone

from PIL import Image

from services import operator_attachments, operator_day_brief, operator_workday
from services.operator_async_jobs import create_operator_async_job
from services.operator_conversations import _row

REMINDER_INTERVAL = timedelta(hours=2)


def identifier(value):
    try:
        return str(uuid.UUID(str(value)))
    except ValueError:
        raise ValueError('Проверьте идентификатор задачи.') from None


def message_text(value, maximum, label):
    if not isinstance(value, str) or len(value.strip()) > maximum:
        raise ValueError(f'Проверьте поле «{label}» (до {maximum} символов).')
    return value.strip()


def bindings(person):
    return {
        platform: str(value) for platform, value in (
            ('telegram', person.get('telegram_id')),
            ('max', person.get('max_id') if person.get('notifications_enabled') else None),
        ) if value
    }


def person(cursor, business, user):
    cursor.execute("""SELECT u.name,u.telegram_id,m.max_id,m.notifications_enabled
        FROM users u LEFT JOIN max_identities m ON m.user_id=u.id AND m.revoked_at IS NULL
        WHERE u.id=%s AND u.is_active=TRUE""", (user,))
    return _row(cursor, cursor.fetchone())


def load(cursor, business, user, task_id, lock=False):
    cursor.execute("""SELECT * FROM journey_actions
        WHERE id=%s AND business_id=%s AND entity_type='operator_colleague' AND action_type='team_task'
          AND (user_id=%s OR payload_json->>'owner_id'=%s)""" + (' FOR UPDATE' if lock else ''),
        (identifier(task_id), business, user, user))
    row = _row(cursor, cursor.fetchone())
    if not row:
        raise PermissionError('Задача недоступна.')
    return row


def public(row, user):
    value = row['payload_json']
    return {
        'id': str(row['id']), 'version': row['version'], 'title': row['title'], 'status': row['status'],
        'due_at': row['due_at'].isoformat(), 'expected': value['expected'],
        'assignee_name': value['assignee_name'], 'owner_name': value['owner_name'],
        'reminder': value['reminder'], 'platform': value['platform'],
        'review_platform': value['review_platform'], 'result': value.get('result'),
        'feedback': value.get('feedback', ''),
        'assigned_to_me': str(row['user_id']) == user, 'assigned_by_me': value['owner_id'] == user,
    }


def overview(cursor, business, user, selected=None):
    actor = operator_day_brief.authorize(cursor, business, user)
    can_manage = actor['role'] == 'owner' and actor['can_write']
    people = []
    notices_enabled = operator_day_brief.delivery_enabled()
    if can_manage:
        for member in operator_day_brief.members(cursor, business):
            member_id = str(member['id'])
            try:
                operator_workday.authorize(cursor, business, member_id)
            except PermissionError:
                continue
            people.append({'id': member_id, 'name': member['name'],
                           'platforms': list(bindings(member)) if notices_enabled else []})
    cursor.execute("""SELECT * FROM journey_actions
        WHERE business_id=%s AND entity_type='operator_colleague' AND action_type='team_task'
          AND (user_id=%s OR payload_json->>'owner_id'=%s)
        ORDER BY CASE WHEN status='waiting' THEN 0 WHEN status='completed' THEN 2 ELSE 1 END, updated_at DESC
        LIMIT 50""", (business, user, user))
    rows = [_row(cursor, row) for row in cursor.fetchall()]
    if selected and all(str(row['id']) != selected for row in rows):
        rows.insert(0, load(cursor, business, user, selected))
    return {'can_manage': can_manage, 'can_submit': actor['can_write'], 'members': people,
            'review_platforms': list(bindings(person(cursor, business, user))) if notices_enabled else [],
            'tasks': [public(row, user) for row in rows]}


def queue_delivery(cursor, row, event, recipient, platform, binding, when=None):
    value = row['payload_json']
    task_id = str(row['id'])
    create_operator_async_job(
        cursor, action_id=None, user_id=value['owner_id'], business_id=str(row['business_id']),
        kind='operator_colleague_send', stage='Уведомление о задаче', max_attempts=1,
        idempotency_key=f'team-task:{task_id}:{row["version"]}:{event}:{when.isoformat() if when else "now"}',
        next_attempt_at=when,
        payload={'team_task_delivery': {'action_id': task_id, 'version': row['version'], 'event': event,
                 'recipient_user_id': recipient, 'platform': platform, 'binding': binding,
                 'when': when.isoformat() if when else None, 'state': 'queued'}},
    )


def queue_reminder(cursor, row, start):
    value = row['payload_json']
    when = start + REMINDER_INTERVAL
    if value['reminder'] and when < row['due_at'] and value['platform'] and operator_day_brief.delivery_enabled():
        queue_delivery(cursor, row, 'reminder', str(row['user_id']), value['platform'], value['binding'], when)


def create(cursor, business, user, payload):
    operator_day_brief.authorize(cursor, business, user, owner=True)
    request_id = identifier(payload.get('request_id'))
    task_id = str(uuid.uuid5(uuid.NAMESPACE_URL, f'team-task:{business}:{user}:{request_id}'))
    cursor.execute('SELECT pg_advisory_xact_lock(hashtextextended(%s,0))', ('team-task:' + task_id,))
    cursor.execute("SELECT * FROM journey_actions WHERE id=%s AND business_id=%s AND action_type='team_task'", (task_id, business))
    existing = _row(cursor, cursor.fetchone())
    if existing:
        return public(existing, user)

    title = message_text(payload.get('title'), 300, 'Что сделать')
    expected = message_text(payload.get('expected') or '', 500, 'Что прислать')
    if not title:
        raise ValueError('Укажите, что нужно сделать.')
    assignee = str(payload.get('assignee') or '')
    member = next((row for row in operator_day_brief.members(cursor, business) if str(row['id']) == assignee), None)
    if not member:
        raise ValueError('Выберите сотрудника из команды.')
    operator_workday.authorize(cursor, business, assignee)
    now = datetime.now(timezone.utc)
    try:
        due = datetime.fromisoformat(str(payload.get('due_at')))
    except ValueError:
        raise ValueError('Укажите срок.') from None
    if due.tzinfo is None or due <= now:
        raise ValueError('Выберите срок в будущем.')
    platform = str(payload.get('platform') or '')
    review_platform = str(payload.get('review_platform') or '')
    owner = person(cursor, business, user)
    assignee_binding = bindings(member).get(platform)
    review_binding = bindings(owner).get(review_platform)
    if ((platform and not assignee_binding) or (review_platform and not review_binding)
            or ((platform or review_platform) and not operator_day_brief.delivery_enabled())):
        raise ValueError('Подключение к мессенджеру изменилось. Обновите список.')
    reminder = payload.get('reminder') is True
    if reminder and (not platform or due <= now + REMINDER_INTERVAL):
        raise ValueError('Для напоминаний выберите мессенджер и срок более чем через два часа.')
    value = {'owner_id': user, 'owner_name': owner.get('name') or 'Руководитель',
             'assignee_name': member['name'], 'expected': expected, 'reminder': reminder,
             'platform': platform, 'binding': assignee_binding,
             'review_platform': review_platform, 'review_binding': review_binding}
    cursor.execute("""INSERT INTO journey_actions
        (id,business_id,user_id,flow_type,entity_type,entity_id,action_type,title,description,status,
         cta_label,cta_target_json,payload_json,dedupe_key,due_at)
        VALUES(%s,%s,%s,'work_journal','operator_colleague',%s,'team_task',%s,'','in_progress',
               'Открыть задачу',%s::jsonb,%s::jsonb,%s,%s) RETURNING *""",
        (task_id, business, assignee, task_id, title,
         json.dumps({'screen': 'work_journal', 'item_type': 'team_task', 'item_id': task_id}),
         json.dumps(value, ensure_ascii=False), 'team-task:' + task_id, due))
    row = _row(cursor, cursor.fetchone())
    if platform:
        queue_delivery(cursor, row, 'assigned', assignee, platform, assignee_binding)
    queue_reminder(cursor, row, now)
    return public(row, user)


def transition(cursor, business, user, task_id, payload, files=()):
    operator_workday.authorize(cursor, business, user)
    row = load(cursor, business, user, task_id, lock=True)
    value = row['payload_json']
    request_id = identifier(payload.get('request_id'))
    if request_id == value.get('last_request'):
        return public(row, user)
    if str(payload.get('version')) != str(row['version']):
        raise ValueError('Задача изменилась. Обновите список и проверьте статус.')
    action = payload.get('action')
    if action == 'submit' and str(row['user_id']) == user and row['status'] == 'in_progress':
        report = message_text(payload.get('report') or '', 2000, 'Результат')
        if not report and not files:
            raise ValueError('Добавьте отчёт или фото.')
        if len(files) > 5:
            raise ValueError('Добавьте до пяти фотографий.')
        remaining = operator_attachments.MAX_BYTES
        photos = []
        # Validate the whole upload before putting any image in private storage.
        for file in files:
            content = file.stream.read(remaining + 1)
            remaining -= len(content)
            if remaining < 0:
                raise ValueError('Общий размер фото — до 10 МБ.')
            try:
                name, mime = operator_attachments.image_identity(content, file.filename or 'Фото.jpg')
            except (ValueError, OSError, SyntaxError, Image.DecompressionBombError) as error:
                raise ValueError('Загрузите фото в JPG, PNG или WebP.') from error
            photos.append((content, name, mime))
        attachments = []
        for index, (content, name, mime) in enumerate(photos):
            item = operator_attachments.receive(
                cursor, business_id=business, user_id=user, channel=payload.get('channel') or 'web',
                name=name, mime_type=mime, content=content, request_key=f'team-task:{task_id}:{request_id}:{index}',
            )
            attachments.append({'id': str(item['id']), 'name': item['original_name']})
        value.update(result={'text': report, 'attachments': attachments}, feedback='')
        status = 'waiting'
    elif action in ('accept', 'return') and value['owner_id'] == user and row['status'] == 'waiting':
        operator_day_brief.authorize(cursor, business, user, owner=True)
        if action == 'return':
            feedback = message_text(payload.get('feedback') or '', 500, 'Что исправить')
            if not feedback:
                raise ValueError('Укажите, что нужно исправить.')
            value['feedback'] = feedback
        status = 'completed' if action == 'accept' else 'in_progress'
    else:
        raise PermissionError('Это действие недоступно для текущего статуса задачи.')

    value['last_request'] = request_id
    cursor.execute("""UPDATE journey_actions SET status=%s,payload_json=%s::jsonb,version=version+1,updated_at=NOW(),
        completed_at=CASE WHEN %s='completed' THEN NOW() ELSE NULL END WHERE id=%s RETURNING *""",
        (status, json.dumps(value, ensure_ascii=False), status, row['id']))
    updated = _row(cursor, cursor.fetchone())
    if action == 'submit' and value['review_platform'] and operator_day_brief.delivery_enabled():
        queue_delivery(cursor, updated, 'review', value['owner_id'], value['review_platform'], value['review_binding'])
    if action == 'return':
        queue_reminder(cursor, updated, datetime.now(timezone.utc))
    return public(updated, user)


def attachment(cursor, business, user, task_id, attachment_id):
    operator_day_brief.authorize(cursor, business, user)
    row = load(cursor, business, user, task_id)
    result = row['payload_json'].get('result') or {}
    if not any(item['id'] == attachment_id for item in result.get('attachments', [])):
        raise PermissionError('Фото недоступно.')
    cursor.execute('SELECT * FROM operator_attachments WHERE id=%s AND business_id=%s AND user_id=%s',
                   (attachment_id, business, row['user_id']))
    item = _row(cursor, cursor.fetchone())
    if not item:
        raise PermissionError('Фото недоступно.')
    try:
        return item, operator_attachments.file_bytes(item)
    except FileNotFoundError:
        raise ValueError('Файл больше недоступен.') from None


def prepare_delivery(cursor, business, owner, delivery):
    """Revalidate the exact task revision and binding before the existing sender runs."""
    row = load(cursor, business, owner, delivery['action_id'], lock=True)
    event = delivery['event']
    expected_status = 'waiting' if event == 'review' else 'in_progress'
    if row['version'] != delivery['version'] or row['status'] != expected_status:
        return None
    if event == 'reminder' and row['due_at'] <= datetime.now(timezone.utc):
        return None
    user = row['payload_json']['owner_id'] if event == 'review' else str(row['user_id'])
    operator_workday.authorize(cursor, business, user)
    if delivery['recipient_user_id'] != user:
        raise PermissionError('Получатель задачи изменился.')
    binding = bindings(person(cursor, business, user)).get(delivery['platform'])
    if not binding or binding != delivery['binding']:
        raise PermissionError('Мессенджер получателя больше не подключён.')
    if event == 'reminder':
        queue_reminder(cursor, row, max(datetime.now(timezone.utc), datetime.fromisoformat(delivery['when'])))
    headline = {
        'assigned': 'Новая задача',
        'reminder': 'Напоминание о задаче',
        'review': 'Результат на проверке',
    }[event]
    title = ' '.join(row['title'].split())
    if len(title) > 120:
        title = title[:119].rstrip() + '…'
    return f'{headline}\n{title}'
