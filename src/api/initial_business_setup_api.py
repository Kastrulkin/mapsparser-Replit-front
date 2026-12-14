"""First setup endpoints on the existing LocalOS chat surface."""
import logging
import os
import re

from flask import Blueprint, jsonify, request, send_file

from core.auth_helpers import require_auth_from_request
from database_manager import DatabaseManager
from services import initial_business_setup as setup, initial_setup_network
from services.business_permissions import actor_roles, roles_allow


initial_setup_bp = Blueprint('initial_business_setup', __name__, url_prefix='/api/operator/initial-setup')
logger = logging.getLogger(__name__)


def reply(value, status=200):
    response = jsonify(value)
    response.headers['Cache-Control'] = 'no-store'
    return response, status


def payload():
    if request.content_length and request.content_length > 80000:
        raise ValueError('Сообщение слишком длинное.')
    value = request.get_json(silent=True)
    if not isinstance(value, dict):
        raise ValueError('Укажите действие настройки.')
    return value


def owner_bot_links():
    from services.max_webapp_auth import max_enabled

    telegram = (os.getenv('TELEGRAM_BOT_USERNAME') or 'LocalOspro_bot').strip().removeprefix('@')
    max_bot = os.getenv('MAX_BOT_USERNAME', '').strip().removeprefix('@')
    links = {}
    if re.fullmatch(r'[A-Za-z0-9_]+', telegram):
        links['telegram'] = 'https://t.me/' + telegram
    if max_enabled() and re.fullmatch(r'[A-Za-z0-9_]+', max_bot):
        links['max'] = 'https://max.ru/' + max_bot
    return links


def setup_for_viewer(cursor, row, profile, can_edit, actor_id):
    if not row:
        return None
    result = setup.status(cursor, row, profile, can_edit)
    opportunities = result.get('opportunities')
    if opportunities and opportunities.get('gap_reported') and opportunities.get('city'):
        from services.initial_setup_opportunities import catalog_gap_task_for_viewer
        opportunities['gap_task'] = catalog_gap_task_for_viewer(cursor, opportunities['city'], actor_id)
    result['viewer_is_owner'] = str(profile['owner_id']) == str(actor_id)
    if result['saved']:
        result['owner_bot_links'] = owner_bot_links()
    return result


@initial_setup_bp.route('/<business_id>/network-points', methods=['GET', 'POST'])
def setup_network_points(business_id):
    actor = require_auth_from_request()
    if not actor or actor.get('session_kind') == 'demo':
        return reply({'error': 'Требуется вход.'}, 401)
    db = DatabaseManager()
    try:
        cursor = db.conn.cursor()
        if not setup.actor_allowed(cursor, business_id, actor):
            return reply({'network': None})
        form = request.mimetype == 'multipart/form-data'
        if request.method == 'POST' and form and (request.content_length or 0) > initial_setup_network.MAX_INPUT_BYTES + 8192:
            return reply({'error': 'Размер файла не должен превышать 500 КБ.'}, 400)
        value = payload() if request.method == 'POST' and not form else {}
        action = 'preview' if form else value.get('action')
        network = initial_setup_network.network_context(cursor, business_id, actor, lock=action in ('apply', 'retry', 'discover'))
        if not network:
            return reply({'network': None})
        if request.method == 'GET':
            return reply({'network': initial_setup_network.view(cursor, network)})
        if not network['can_manage']:
            return reply({'error': 'Добавлять точки может владелец сети или сотрудник LocalOS.'}, 403)
        if form:
            upload = request.files.get('file')
            if not upload:
                raise ValueError('Выберите файл со списком точек.')
            text = initial_setup_network.file_text(upload.filename or '', upload.read(initial_setup_network.MAX_INPUT_BYTES + 1))
            rows = initial_setup_network.parse_rows(text)
        else:
            rows = value.get('rows')
        if action == 'discover':
            initial_setup_network.start_discovery(cursor, network, actor)
            db.conn.commit()
            return reply({'network': initial_setup_network.view(cursor, network)})
        if action == 'preview':
            if rows is None:
                rows = initial_setup_network.parse_rows(value.get('text'))
            return reply({'rows': initial_setup_network.preview(cursor, network, rows)})
        if action == 'apply' and value.get('confirmed') is True:
            count = initial_setup_network.apply(cursor, network, actor, rows, value.get('selected'))
            db.conn.commit()
            return reply({'added': count, 'network': initial_setup_network.view(cursor, network)})
        if action == 'retry':
            initial_setup_network.retry(cursor, network['id'], actor, value.get('point_id'), value.get('key'), value.get('kind'))
            db.conn.commit()
            return reply({'network': initial_setup_network.view(cursor, network)})
        raise ValueError('Укажите действие или подтвердите добавление точек.')
    except ValueError as error:
        return reply({'error': str(error)}, 400)
    except PermissionError:
        return reply({'error': 'Нет права на это действие.'}, 403)
    except Exception as error:
        logger.warning('Network point setup failed: %s', type(error).__name__)
        return reply({'error': 'Не удалось обработать точки. Попробуйте позже.'}, 503)
    finally:
        db.rollback_and_close()


@initial_setup_bp.get('/availability')
def staff_availability():
    actor = require_auth_from_request()
    if not actor or not actor.get('is_superadmin') or actor.get('session_kind') == 'demo':
        return reply({'available': False}, 403)
    if not setup.enabled():
        return reply({'available': False})
    db = DatabaseManager()
    try:
        return reply({'available': setup.installed(db.conn.cursor()), 'business_ids': sorted(setup.targets('BUSINESS')), 'lead_ids': sorted(setup.targets('LEAD'))})
    finally:
        db.rollback_and_close()


def registration_review(cursor, business_id, actor):
    from core.auth_context import AuthContext
    from services import registration_map_onboarding
    from services.today_branch_setup import owner

    auth = AuthContext.from_session(actor)
    if auth.session_kind != 'standard' or auth.impersonating:
        return None
    cursor.execute('SAVEPOINT initial_setup_registration_review')
    try:
        cabinet = owner(cursor, business_id, auth.user_id, superadmin=auth.is_superadmin)
        if cabinet:
            return registration_map_onboarding.status(cursor, business_id, cabinet['owner_id'])
        from services import journey_pilot
        if journey_pilot.enabled_for(business_id) and registration_map_onboarding.has_workspace_marker(cursor, business_id):
            return registration_map_onboarding.status(cursor, business_id, auth.user_id)
        return None
    except Exception:
        cursor.execute('ROLLBACK TO SAVEPOINT initial_setup_registration_review')
        logger.exception('Unable to load the first registration check in Chat')
        return None
    finally:
        cursor.execute('RELEASE SAVEPOINT initial_setup_registration_review')


@initial_setup_bp.route('/<business_id>', methods=['GET', 'POST'])
def business_setup(business_id):
    actor = require_auth_from_request()
    if not actor or actor.get('session_kind') == 'demo':
        return reply({'error': 'Требуется вход.'}, 401)
    db = DatabaseManager()
    try:
        cursor = db.conn.cursor()
        check = registration_review(cursor, business_id, actor) if request.method == 'GET' else None
        initial_result = {'registration_map_check': check} if check else {}
        if not setup.actor_allowed(cursor, business_id, actor):
            return reply({'available': False, **initial_result})
        roles = actor_roles(cursor, business_id, actor)
        if not roles_allow(roles, 'business.read'):
            return reply({'error': 'Нет доступа к компании.'}, 403)
        can_edit = roles_allow(roles, 'business.settings.write')
        if request.method == 'GET':
            row = setup.load(cursor, business_id)
            profile = setup.read_business(cursor, business_id)
            if not profile:
                return reply({'error': 'Компания недоступна.'}, 404)
            return reply({'available': True, 'can_edit': can_edit, **initial_result,
                          'network_business_id': business_id if profile.get('network_id') == business_id else None,
                          'can_enable_network': initial_setup_network.can_enable(cursor, profile, actor, row),
                          'setup': setup_for_viewer(cursor, row, profile, can_edit, actor['user_id'])})
        if not can_edit:
            return reply({'error': 'Настройку может сохранить владелец или сотрудник с правом настройки.'}, 403)
        data = payload()
        profile = setup.read_business(cursor, business_id, lock=True)
        if not profile:
            return reply({'error': 'Компания недоступна.'}, 404)
        row = setup.load(cursor, business_id, lock=True)
        if data.get('action') == 'enable_network':
            if data.get('confirmed') is not True:
                raise ValueError('Подтвердите настройку сети.')
            initial_setup_network.enable(cursor, profile, actor, row)
            result = setup_for_viewer(cursor, row, profile, can_edit, actor['user_id'])
            db.conn.commit()
            return reply({'available': True, 'can_edit': can_edit, 'network_business_id': business_id, 'setup': result})
        if data.get('action') == 'start':
            if not row:
                row = setup.init(cursor, business_id, 'staff' if actor.get('is_superadmin') else 'owner')
            setup.seed_profile_sources(cursor, row, profile)
            setup.queue_added(cursor, row, actor['user_id'])
            row['data']['started'] = True
            message = 'Подготовка началась. Данные компании уже в карточке.'
            if data.get('message'):
                message += ' ' + setup.intake_message(cursor, row, actor, profile, data)
        elif not row:
            return reply({'error': 'Сначала начните первичную настройку.'}, 409)
        else:
            if data.get('revision') != row['revision']:
                raise setup.Conflict('Данные обновились. Проверьте свежий результат и повторите действие.')
            message = setup.operate(cursor, row, actor, profile, data)
        setup.persist(cursor, row)
        profile = setup.read_business(cursor, business_id)
        result = setup_for_viewer(cursor, row, profile, can_edit, actor['user_id'])
        db.conn.commit()
        return reply({'available': True, 'setup': result, 'message': message,
                      'network_business_id': business_id if profile.get('network_id') == business_id else None})
    except setup.Conflict as error:
        return reply({'error': str(error)}, 409)
    except PermissionError:
        return reply({'error': 'Нет права на это действие.'}, 403)
    except ValueError as error:
        return reply({'error': str(error)}, 400)
    except Exception as error:
        logger.warning('Initial business setup failed: %s', type(error).__name__)
        return reply({'error': 'Не удалось сохранить настройку. Повторите позже.'}, 503)
    finally:
        db.rollback_and_close()


@initial_setup_bp.get('/<business_id>/report')
def download_setup_report(business_id):
    from services.initial_setup_report import render_report

    actor = require_auth_from_request()
    if not actor or actor.get('session_kind') == 'demo':
        return reply({'error': 'Требуется вход.'}, 401)
    db = DatabaseManager()
    try:
        cursor = db.conn.cursor()
        if not setup.actor_allowed(cursor, business_id, actor):
            return reply({'error': 'Отчёт недоступен.'}, 404)
        if not roles_allow(actor_roles(cursor, business_id, actor), 'business.read'):
            return reply({'error': 'Нет доступа к отчёту.'}, 403)
        row = setup.load(cursor, business_id)
        profile = setup.read_business(cursor, business_id)
        if not row or not profile:
            return reply({'error': 'Отчёт ещё не подготовлен.'}, 409)
        state = setup.status(cursor, row, profile, False)
        state['report_follow_up'] = row['data'].get('report_follow_up')
        state['opportunities'] = row['data'].get('opportunities')
        from services.setup_content_journey import _plan
        state['content_plan'] = _plan(cursor, business_id)
    finally:
        db.rollback_and_close()
    if not state['report_ready']:
        return reply({'error': 'Подождите, пока подготовится отчёт.'}, 409)
    response = send_file(render_report(state), mimetype='application/pdf', as_attachment=True,
                         download_name='localos-initial-setup.pdf')
    response.headers['Cache-Control'] = 'private, no-store'
    return response


@initial_setup_bp.route('/<business_id>/next-steps', methods=['GET', 'POST'])
def next_steps(business_id):
    from services import setup_content_journey as journey

    actor = require_auth_from_request()
    if not actor or actor.get('session_kind') == 'demo':
        return reply({'error': 'Требуется вход.'}, 401)
    db = DatabaseManager()
    try:
        cursor = db.conn.cursor()
        if not setup.actor_allowed(cursor, business_id, actor):
            return reply({'error': 'Настройка компании недоступна.'}, 404)
        roles = actor_roles(cursor, business_id, actor)
        if not roles_allow(roles, 'business.read'):
            return reply({'error': 'Нет доступа к компании.'}, 403)
        can_edit = roles_allow(roles, 'business.settings.write')
        review = request.method == 'POST'
        if review:
            journey.lock(cursor, business_id)
        profile = setup.read_business(cursor, business_id, lock=review)
        row = setup.load(cursor, business_id, lock=review)
        if not profile or not row or not setup._cabinet_saved(row, profile):
            return reply({'error': 'Сначала сохраните кабинет.'}, 409)
        if review:
            result = journey.update(cursor, row, profile, actor, can_edit, payload())
            db.conn.commit()
        else:
            result = journey.state(cursor, row, profile, actor, can_edit)
        return reply(result)
    except setup.Conflict as error:
        return reply({'error': str(error)}, 409)
    except PermissionError as error:
        return reply({'error': str(error)}, 403)
    except ValueError as error:
        return reply({'error': str(error)}, 400)
    except Exception as error:
        logger.warning('Initial setup content steps failed: %s', type(error).__name__)
        return reply({'error': 'Не удалось загрузить следующие шаги. Попробуйте ещё раз.'}, 503)
    finally:
        db.rollback_and_close()


@initial_setup_bp.route('/lead/<lead_id>', methods=['POST'])
def setup_from_lead(lead_id):
    actor = require_auth_from_request()
    if not actor or actor.get('session_kind') == 'demo':
        return reply({'error': 'Требуется вход.'}, 401)
    if not actor.get('is_superadmin'):
        return reply({'error': 'Нужен доступ к подготовке клиентских аккаунтов.'}, 403)
    # Under an explicit cohort only existing businesses may be used.
    if not setup.lead_allowed(lead_id):
        return reply({'error': 'Подготовка лида сейчас недоступна.'}, 404)
    db = DatabaseManager()
    try:
        cursor = db.conn.cursor()
        if not setup.installed(cursor):
            return reply({'error': 'Подготовка лида сейчас недоступна.'}, 404)
        cursor.execute('SELECT * FROM prospectingleads WHERE id=%s FOR UPDATE', (lead_id,))
        lead = cursor.fetchone()
        if not lead or not setup.clean(lead.get('name'), 250):
            return reply({'error': 'Лид не найден.'}, 404)
        cursor.execute('SELECT business_id FROM initial_business_setups WHERE lead_id=%s', (lead_id,))
        prior = cursor.fetchone()
        if prior:
            return reply({'business_id': prior['business_id']})
        business_id = setup.start_lead(db, cursor, dict(lead), actor['user_id'])
        db.conn.commit()
        return reply({'business_id': business_id}, 201)
    except setup.Conflict as error:
        return reply({'error': str(error)}, 409)
    except ValueError as error:
        return reply({'error': str(error)}, 400)
    except Exception as error:
        logger.warning('Initial setup from lead failed: %s', type(error).__name__)
        return reply({'error': 'Не удалось подготовить кабинет этого лида.'}, 503)
    finally:
        db.rollback_and_close()


@initial_setup_bp.route('/<business_id>/owner', methods=['POST'])
def setup_owner(business_id):
    actor = require_auth_from_request()
    if not actor or actor.get('session_kind') == 'demo':
        return reply({'error': 'Требуется вход.'}, 401)
    if not actor.get('is_superadmin'):
        return reply({'error': 'Нужен доступ к подготовке клиентских аккаунтов.'}, 403)
    db = DatabaseManager()
    try:
        cursor = db.conn.cursor()
        if not setup.actor_allowed(cursor, business_id, actor):
            return reply({'error': 'Подготовка кабинета сейчас недоступна.'}, 404)
        data = payload()
        email = str(data.get('email') or '').strip().lower()
        if len(email) > 254 or not re.fullmatch(r'[^\s@]+@[^\s@]+\.[^\s@]+', email):
            raise ValueError('Укажите email владельца.')
        result = setup.prepare_owner(cursor, business_id, actor['user_id'], email, data.get('revision'))
        db.conn.commit()
        return reply(result)
    except setup.Conflict as error:
        return reply({'error': str(error)}, 409)
    except ValueError as error:
        return reply({'error': str(error)}, 400)
    except Exception as error:
        logger.warning('Initial setup owner assignment failed: %s', type(error).__name__)
        return reply({'error': 'Не удалось подготовить доступ.'}, 503)
    finally:
        db.rollback_and_close()
