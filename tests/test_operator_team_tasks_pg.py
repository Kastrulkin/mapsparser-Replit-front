"""Private assignment, review, and delivery fencing on disposable PostgreSQL."""
from datetime import datetime, timedelta, timezone
from io import BytesIO
import uuid

import pytest
from PIL import Image
from werkzeug.datastructures import FileStorage

from services import operator_mobile_deep_links, operator_team_tasks
from tests.test_operator_day_brief_pg import daily, journal, pg, team, workday  # noqa: F401


def test_assign_submit_photo_review_and_cancel_obsolete_reminder(team, monkeypatch):
    _, cursor = team
    monkeypatch.setenv('OPERATOR_DAY_BRIEF_DELIVERY_ENABLED', 'true')
    overview = operator_team_tasks.overview(cursor, 'b', 'u')
    assert 'viewer' not in {person['id'] for person in overview['members']}
    params = {
        'request_id': str(uuid.uuid4()), 'assignee': 'master', 'title': 'Проверить окно',
        'expected': 'Фото', 'due_at': (datetime.now(timezone.utc) + timedelta(hours=5)).isoformat(),
        'reminder': True, 'platform': 'max', 'review_platform': 'telegram',
    }
    task = operator_team_tasks.create(cursor, 'b', 'u', params)
    assert task == operator_team_tasks.create(cursor, 'b', 'u', params)
    assert operator_team_tasks.overview(cursor, 'b', 'viewer')['tasks'] == []
    assert operator_team_tasks.overview(cursor, 'b', 'master')['tasks'][0]['assigned_to_me']

    cursor.execute("SELECT next_attempt_at,payload_json FROM operator_async_jobs ORDER BY next_attempt_at")
    assigned, reminder = cursor.fetchall()
    assert reminder['next_attempt_at'] - assigned['next_attempt_at'] > timedelta(minutes=119)
    job = reminder['payload_json']['team_task_delivery']
    assert operator_team_tasks.prepare_delivery(
        cursor, 'b', 'u', assigned['payload_json']['team_task_delivery']
    ) == 'Новая задача\nПроверить окно'
    assert job['platform'] == 'max'

    source = BytesIO()
    Image.new('RGB', (2, 2), 'white').save(source, format='PNG')
    source.seek(0)
    image = FileStorage(source, filename='work.png')
    submission = {'request_id': str(uuid.uuid4()), 'version': task['version'], 'action': 'submit', 'channel': 'max_mini_app'}
    waiting = operator_team_tasks.transition(cursor, 'b', 'master', task['id'], submission, [image])
    assert waiting['status'] == 'waiting'
    assert waiting == operator_team_tasks.transition(cursor, 'b', 'master', task['id'], submission)
    assert operator_team_tasks.prepare_delivery(cursor, 'b', 'u', job) is None
    cursor.execute("SELECT payload_json->'team_task_delivery' AS delivery FROM operator_async_jobs WHERE payload_json->'team_task_delivery'->>'event'='review'")
    review = cursor.fetchone()['delivery']
    assert review['recipient_user_id'] == 'u' and review['platform'] == 'telegram'
    assert operator_team_tasks.prepare_delivery(cursor, 'b', 'u', review) == 'Результат на проверке\nПроверить окно'
    photo = waiting['result']['attachments'][0]
    assert operator_team_tasks.attachment(cursor, 'b', 'u', task['id'], photo['id'])[1].startswith(b'\x89PNG')
    with pytest.raises(PermissionError):
        operator_team_tasks.attachment(cursor, 'b', 'admin', task['id'], photo['id'])
    route = dict(screen='work_journal', item_type='team_task', item_id=task['id'],
                 scope={'kind': 'business', 'business_ids': ['b']}, navigation=[{'key': 'work_journal', 'status': 'available'}])
    assert operator_mobile_deep_links.resolve_mobile_deep_link(cursor, user_id='master', **route)['item_id'] == task['id']
    assert operator_mobile_deep_links.resolve_mobile_deep_link(cursor, user_id='admin', **route)['fallback_applied']
    completed = operator_team_tasks.transition(cursor, 'b', 'u', task['id'], {
        'request_id': str(uuid.uuid4()), 'version': waiting['version'], 'action': 'accept',
    })
    assert completed['status'] == 'completed'
