"""Scoped YouGile reads and durable task observation on existing journey actions.

Uses the established YouGile transport and integration secrets. Approved notifications reuse the colleague outbox; task state never implies CRM outcomes.
"""
import json
import os
import uuid
from datetime import datetime, timedelta, timezone

from services.operator_conversations import _row
from services import operator_owner_actions
from services.outreach_yougile_sync_service import _request

ENTITY = 'yougile_task_watch'


def now():
    return datetime.now(timezone.utc)


def connection(cursor, business, user):
    operator_owner_actions.authorize(cursor, business, user)
    cursor.execute("""SELECT id,auth_ref,config_json FROM agent_integrations
        WHERE business_id=%s AND provider='yougile' AND status='active'
        ORDER BY id LIMIT 2""", (business,))
    rows = [_row(cursor, row) for row in cursor.fetchall()]
    if len(rows) != 1:
        raise ValueError('Нужно одно активное подключение YouGile для бизнеса.')
    row = rows[0]
    config = row.get('config_json') or {}
    projects = config.get('project_ids') or [config.get('project_id')]
    if not isinstance(projects, list) or not projects or any(not isinstance(p, str) or not p for p in projects):
        raise ValueError('Укажите разрешённые проекты в подключении YouGile.')
    base = config.get('api_base') or 'https://ru.yougile.com/api-v2'
    if base.rstrip('/') not in {'https://ru.yougile.com/api-v2', 'https://yougile.com/api-v2'}:
        raise ValueError('Адрес YouGile не разрешён для этого маршрута.')
    token = os.getenv(row.get('auth_ref') or 'YOUGILE_API_KEY', '').strip()
    if not token and (row.get('auth_ref') or 'YOUGILE_API_KEY')=='YOUGILE_API_KEY':
        # The existing worker connection is mounted read-only in app/bot too.
        # Read only its established key; do not export it to the process or copy it.
        from pathlib import Path
        from dotenv import dotenv_values
        secret_file=Path('/app/config/yougile.env')
        if secret_file.is_file():
            token=str(dotenv_values(secret_file).get('YOUGILE_API_KEY') or '').strip()
    if not token:
        raise ValueError('Ключ подключения YouGile не настроен.')
    return row['id'], projects, {'token': token, 'base_url': base}


def read_task(cursor, business, user, task_id):
    identifier = str(uuid.UUID(str(task_id)))
    integration, projects, transport = connection(cursor, business, user)
    task = _request('GET', '/tasks/' + identifier, **transport)
    if task.get('id') != identifier or task.get('deleted') or task.get('archived'):
        raise ValueError('Задача недоступна или архивирована.')
    column_id = str(uuid.UUID(str(task.get('columnId'))))
    column = _request('GET', '/columns/' + column_id, **transport)
    if column.get('id') != column_id or column.get('deleted'):
        raise ValueError('Колонка задачи недоступна.')
    board_id = str(uuid.UUID(str(column.get('boardId'))))
    board = _request('GET', '/boards/' + board_id, **transport)
    if board.get('id') != board_id or board.get('deleted') or board.get('projectId') not in projects:
        raise PermissionError('Задача находится вне разрешённых проектов бизнеса.')
    if type(task.get('completed')) is not bool or not isinstance(task.get('assigned', []), list):
        raise ValueError('YouGile вернул неполный статус задачи.')
    return {'id': identifier, 'integration_id': integration, 'project_id': board['projectId'],
            'title': task.get('title') or 'Задача YouGile', 'assigned': task.get('assigned', []),
            'completed': task['completed'], 'observed_at': now().isoformat(),
            'url': 'https://ru.yougile.com/team/' + board['projectId'] + '#task-' + identifier}


def response(text, **extra):
    return operator_owner_actions.result(text, **extra)


def prepare(cursor, business, user, args, message):
    operator_owner_actions.session_write_guard(args.get('_session'))
    quote = str(args.get('quote') or '').strip()
    if not quote or quote.casefold() not in message.casefold():
        raise ValueError('Нужно явное поручение владельца с точной цитатой.')
    task = read_task(cursor, business, user, args.get('task_id'))
    if task['completed']:
        raise ValueError('Задача уже закрыта в YouGile; контроль не запущен.')
    interval = args.get('interval_minutes')
    if type(interval) is not int or not 15 <= interval <= 1440:
        raise ValueError('Интервал проверки — от 15 до 1440 минут.')
    # The planner must not silently invent either a cadence or an unlimited lifetime.
    if str(interval) not in quote and not (interval == 120 and 'два часа' in quote.casefold()):
        raise ValueError('Укажите интервал в минутах или «каждые два часа».')
    expires = datetime.fromisoformat(str(args.get('expires_at') or ''))
    if expires.tzinfo is None or not now() < expires <= now() + timedelta(days=7):
        raise ValueError('Укажите срок контроля с часовым поясом, не позднее семи дней.')
    if expires.isoformat() not in quote:
        raise ValueError('Укажите точный срок контроля в поручении (ISO с часовым поясом).')
    data = {'task': {k: v for k, v in task.items() if k != 'observed_at'},
            'interval_minutes': interval, 'expires_at': expires.isoformat()}
    if args.get('inquiry_ids'):
        from services.operator_inquiry_facts import summarize
        summarize(cursor,business,user,args['inquiry_ids'],task['id'])
        data['inquiry_ids']=args['inquiry_ids']
    from services.operator_watch_notifications import prepare_policy,policy_preview
    policy=prepare_policy(cursor,business,user,args.get('notifications'),quote,task)
    if policy:data['notification_policy']=policy
    envelope = {'operation': 'yougile_watch', 'business_id': business, 'user_id': user, 'data': data}
    envelope['fingerprint'] = operator_owner_actions.digest(envelope)
    text = (f"Контролировать «{task['title']}» каждые {interval} мин. до {expires.isoformat()}. "
            'Статус будет сохранён в LocalOS. Сообщения сотруднику не отправляются. '
            'Закрытие YouGile не подтверждает обработку заявок в CRM. Подтвердите запуск.')
    if policy:
        text=text.replace('Сообщения сотруднику не отправляются. ', '')+'\n'+policy_preview(policy,task)
    return response(text, status='approval_required', approval={'summary': text, 'capability': 'work.owner_action', 'envelope': envelope})


def apply_watch(cursor, business, user, envelope):
    data = envelope['data']
    task = read_task(cursor, business, user, data['task']['id'])
    if {k: v for k, v in task.items() if k != 'observed_at'} != data['task']:
        raise ValueError('Задача или подключение изменились; подготовьте контроль заново.')
    if datetime.fromisoformat(data['expires_at']) <= now():
        raise ValueError('Срок подтверждения истёк.')
    if data.get('notification_policy'):
        from services.operator_watch_notifications import validate_policy
        validate_policy(cursor,business,user,data['notification_policy'])
    identifier = str(uuid.uuid5(uuid.NAMESPACE_URL, 'yougile-watch:' + envelope['fingerprint']))
    cursor.execute('SELECT pg_advisory_xact_lock(hashtext(%s))', ('yougile-watch:' + business + ':' + user + ':' + task['id'],))
    cursor.execute("SELECT id FROM journey_actions WHERE business_id=%s AND user_id=%s AND entity_type=%s AND entity_id=%s AND status IN ('waiting','blocked') AND id<>%s", (business,user,ENTITY,task['id'],identifier))
    if cursor.fetchone():
        raise ValueError('Для этой задачи уже запущен контроль. Сначала отмените его.')
    payload = {**data, 'observation': task, 'checks': 0, 'crm_outcome': 'not_verified', 'watch_consent':envelope['fingerprint'], 'started_at':now().isoformat()}
    cursor.execute("""INSERT INTO journey_actions(id,business_id,user_id,flow_type,entity_type,entity_id,
        action_type,status,title,description,cta_label,cta_target_json,payload_json,dedupe_key,due_at)
        VALUES (%s,%s,%s,'work_journal',%s,%s,'observe_task','waiting',%s,%s,'Открыть контроль',
        %s::jsonb,%s::jsonb,%s,%s) ON CONFLICT(id) DO NOTHING""",
        (identifier, business, user, ENTITY, task['id'], task['title'], 'Ожидает проверки YouGile; результат CRM не проверен.',
         json.dumps({'href': '/dashboard/today?business_id=' + business}), json.dumps(payload),
         'yougile-watch:' + identifier, now()))
    return response('Контроль сохранён. Уведомления работают только в подтверждённых пределах; исходы заявок берутся из выбранного журнала.', watch_id=identifier)


def read_watches(cursor, business, user):
    operator_owner_actions.authorize(cursor, business, user)
    cursor.execute("""SELECT id,version,status,title,description,payload_json,due_at FROM journey_actions
        WHERE business_id=%s AND user_id=%s AND entity_type=%s ORDER BY due_at DESC LIMIT 50""", (business, user, ENTITY))
    rows = [_row(cursor, row) for row in cursor.fetchall()]
    return response('\n'.join(row['title'] + ': ' + row['description'] for row in rows) or 'Контроль задач пока не запущен.', watches=rows)


def cancel(cursor, business, user, args):
    operator_owner_actions.authorize(cursor, business, user)
    cursor.execute("""UPDATE journey_actions SET status='cancelled',version=version+1,updated_at=NOW()
        WHERE id=%s AND business_id=%s AND user_id=%s AND entity_type=%s AND version=%s
        AND status IN ('waiting','blocked') RETURNING id""", (args['id'], business, user, ENTITY, args['version']))
    if not cursor.fetchone():
        raise ValueError('Контроль изменился или уже остановлен. Прочитайте актуальную версию.')
    return response('Контроль остановлен. Ещё не начатые сообщения отправлены не будут; уже начатую отправку отозвать нельзя.')


def collect(cursor, limit=1):
    """Called by the existing worker. Row locks serialize checks with cancellation."""
    cursor.execute("""SELECT * FROM journey_actions WHERE entity_type=%s AND status IN ('waiting','blocked')
        AND due_at<=%s ORDER BY due_at LIMIT %s FOR UPDATE SKIP LOCKED""", (ENTITY, now(), limit))
    rows = [_row(cursor, row) for row in cursor.fetchall()]
    for row in rows:
        data = dict(row['payload_json'])
        status = 'waiting'
        try:
            operator_owner_actions.authorize(cursor, row['business_id'], row['user_id'])
            if now() >= datetime.fromisoformat(data['expires_at']):
                status, text = 'cancelled', 'Срок контроля истёк; результат не подтверждён.'
            else:
                task = read_task(cursor, row['business_id'], row['user_id'], data['task']['id'])
                if task['integration_id'] != data['task']['integration_id'] or task['project_id'] != data['task']['project_id'] or task['assigned'] != data['task']['assigned']:
                    status, text = 'cancelled', 'Подключение, проект или исполнитель изменился. Требуется новый запуск контроля.'
                else:
                    data['observation'] = task
                    if data.get('inquiry_ids'):
                        from services.operator_inquiry_facts import summarize
                        data['inquiry_summary']=summarize(cursor,row['business_id'],row['user_id'],data['inquiry_ids'],task['id'])
                        data['inquiry_checked_at']=now().isoformat()
                    data['checks'] += 1
                    status = 'completed' if task['completed'] else 'waiting'
                    text = ('Задача закрыта в YouGile. Контроль остановлен. Результат CRM не проверен.' if task['completed']
                            else ('Задача открыта в YouGile. Контроль продолжается; уведомления по подтверждённому расписанию.' if data.get('notification_policy') else 'Задача открыта в YouGile. Контроль продолжается; сообщения сотруднику не отправляются.'))
                if task['completed'] and status=='completed' and data.get('inquiry_summary'):
                    summary=data['inquiry_summary']
                    status='completed' if summary['all_processed'] else 'waiting'
                    data['crm_outcome']='staff_report' if summary['all_processed'] else 'pending'
                    text=('ТЕСТ. ' if summary['is_test'] else '')+'По рабочему журналу сотрудников обработано '+str(summary['processed'])+'/'+str(summary['total'])+', записались '+str(summary['booked'])+'; конверсия '+str(summary['conversion_percent'])+'%. '+('Контроль остановлен.' if summary['all_processed'] else 'YouGile закрыт, но заявки обработаны не все; контроль продолжается.')+' Это сообщения сотрудников, не независимая проверка CRM.'
                data.pop('error_code', None)
        except PermissionError:
            status, text = 'cancelled', 'Доступ отозван; контроль остановлен.'
        except (ValueError, RuntimeError, OSError):
            status, text = 'blocked', 'Статус YouGile неизвестен. Проверка будет повторена; результат не подтверждён.'
            data['error_code'] = 'provider_unavailable'
        data['last_checked_at'] = now().isoformat()
        due = min(now() + timedelta(minutes=data['interval_minutes']), datetime.fromisoformat(data['expires_at']))
        cursor.execute("""UPDATE journey_actions SET status=%s,description=%s,payload_json=%s::jsonb,
            due_at=%s,version=version+1,updated_at=NOW() WHERE id=%s""", (status, text, json.dumps(data), due, row['id']))
    return len(rows)


def tools(cursor, business, user, message, session=None):
    def stop(args):
        operator_owner_actions.session_write_guard(session)
        return cancel(cursor,business,user,args)
    def preview(args):
        try:
            return prepare(cursor, business, user, {**args, '_session': session}, message)
        except PermissionError:
            return response('Нет доступа к контролю этой задачи.', status='blocked')
        except (ValueError, TypeError):
            return response('Уточните задачу, интервал и точный срок контроля с часовым поясом.', status='clarification_required')
    text = {'type': 'string'}
    return [
        {'name': 'work.read_yougile_task', 'capability': 'work.owner_action', 'title': 'Проверить задачу YouGile',
         'description': 'Прочитать задачу по UUID из разрешённого проекта. Не подтверждает результат CRM.',
         'input_schema': {'type': 'object', 'required': ['task_id'], 'properties': {'task_id': text}},
         'risk_class': 'read_only', 'deterministic_response': True,
         'execute': lambda a: response('Проверен статус задачи YouGile.', task=read_task(cursor, business, user, a['task_id']))},
        {'name': 'work.prepare_yougile_watch', 'capability': 'work.owner_action', 'title': 'Контроль статуса задачи YouGile',
         'description': 'После read_yougile_task подготовить контроль. notifications включает повторные напоминания выбранному сотруднику и сводки владельцу только после подтверждения, с лимитом и тихими часами. Нужны точные task_id, interval_minutes, expires_at ISO с часовым поясом и quote из поручения; недостающий срок уточни.',
         'input_schema': {'type': 'object', 'required': ['task_id','interval_minutes','expires_at','quote'],
                          'properties': {'task_id': text, 'interval_minutes': {'type': 'integer'}, 'expires_at': text, 'quote': text, 'inquiry_ids': {'type':'array','items':text,'maxItems':100}, 'notifications': {'type':'object','properties':{'employee':{'type':'boolean'},'owner':{'type':'boolean'},'employee_yougile_user_id':text,'max_reminders':{'type':'integer'},'quiet_start':text,'quiet_end':text,'morning_time':text,'evening_time':text}}}},
         'risk_class': 'external_send_request', 'approval_required': True, 'deterministic_preparation_response': True, 'prepare_approval': preview},
        {'name': 'work.cancel_yougile_watch', 'capability': 'work.owner_action', 'title': 'Остановить контроль задачи',
         'description': 'Остановить контроль по явной просьбе владельца. Сначала прочитать id/version через read_yougile_watches.',
         'input_schema': {'type': 'object', 'required': ['id','version'], 'properties': {'id': text, 'version': {'type': 'integer'}}},
         'risk_class': 'internal_write', 'deterministic_response': True,
         'execute': stop},
        {'name': 'work.read_yougile_watches', 'capability': 'work.owner_action', 'title': 'Проверить контроль задач',
         'description': 'Читает сохранённый контроль с id/version для отмены.', 'risk_class': 'read_only',
         'input_schema': {'type': 'object', 'properties': {}}, 'execute': lambda a: read_watches(cursor,business,user), 'deterministic_response': True},
    ]
