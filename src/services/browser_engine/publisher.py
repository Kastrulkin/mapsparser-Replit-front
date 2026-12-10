"""Approval-bound Yandex form submission with a durable single-click fence."""
import base64
from datetime import datetime, timezone
import hashlib
import json
import os
from pathlib import Path
import re
from urllib.parse import urlsplit

from playwright.sync_api import Error, TimeoutError as PlaywrightTimeoutError
from .profile import open_profile
from .publication_journal import PublicationJournal, canonical_hash
from .read_history import collect_authenticated_history

EDITOR = 'Расскажите о событиях, акциях и новостях — они появятся в карточке организации'
MAX_HISTORY = 200


def cabinet_url(org_id):
    if not isinstance(org_id, str) or not re.fullmatch(r'[1-9][0-9]{0,19}', org_id):
        raise ValueError('invalid_organization_id')
    return f'https://yandex.ru/sprav/{org_id}/p/edit/posts/'



def restrict_network(context):
    domains = ('yandex.ru','yandex.com','yandex.net','yastatic.net','yandex.st','yandexcloud.net')
    def route_request(route):
        parsed=urlsplit(route.request.url);host=parsed.hostname or ''
        if parsed.scheme=='https' and any(host==domain or host.endswith('.'+domain) for domain in domains):
            route.continue_()
        else:
            route.abort()
    context.route('**/*',route_request)


def normalize_text(value):
    return ' '.join(str(value or '').split())


def checked_record(item, org_id):
    if (not isinstance(item, dict) or str(item.get('permanent_id')) != org_id
            or not str(item.get('id') or '').isdigit() or not isinstance(item.get('content'), str)):
        raise ValueError('provider_post_identity_unverified')
    record = {key: item.get(key) for key in ('id', 'permanent_id', 'content', 'publication_time', 'moderation_status', 'text_moderation_status')}
    record['photos'] = item.get('photos') or []
    return record


def verify_target(page, branch):
    url = cabinet_url(branch['org_id'])
    response = page.goto(url, wait_until='domcontentloaded', timeout=30000)
    if response is None or response.status >= 400 or page.url != url:
        raise ValueError('provider_cabinet_unavailable')
    try:
        page.get_by_text('Новая публикация', exact=True).first.wait_for(timeout=30000)
    except PlaywrightTimeoutError:
        raise ValueError('provider_heading_unavailable:'+page.locator('body').inner_text()[:450])
    name = str(branch.get('name') or '').strip()
    address = str(branch.get('address') or '').strip()
    if not name:
        raise ValueError('provider_branch_name_unverified')
    page.get_by_text(name, exact=True).first.wait_for(state='visible', timeout=15000)
    if branch.get('online') is True:
        page.get_by_text('Онлайн', exact=True).first.wait_for(state='visible', timeout=15000)
    else:
        if not address:
            raise ValueError('provider_branch_address_unverified')
        page.get_by_text(address, exact=False).first.wait_for(state='visible', timeout=15000)


def validate_payload(payload):
    if not isinstance(payload, dict):
        raise ValueError('invalid_publication_payload')
    for key in ('attempt_id', 'post_id', 'approval_id'):
        if not isinstance(payload.get(key), str) or not re.fullmatch(r'[a-zA-Z0-9-]{16,80}', payload[key]):
            raise ValueError('invalid_approval_identity')
    if not re.fullmatch(r'[a-f0-9]{64}', str(payload.get('snapshot_hash') or '')):
        raise ValueError('invalid_approval_snapshot')
    branch = payload.get('branch')
    if not isinstance(branch, dict):
        raise ValueError('invalid_branch')
    cabinet_url(branch.get('org_id'))
    if not isinstance(branch.get('name'), str) or not branch['name'].strip():
        raise ValueError('invalid_branch_name')
    if not isinstance(payload.get('text'), str) or not payload['text'].strip() or len(payload['text'])>10000:
        raise ValueError('invalid_approved_text')
    files = payload.get('files')
    if not isinstance(files, list) or len(files)>4:
        raise ValueError('invalid_approved_media')
    decoded = []
    for item in files:
        if not isinstance(item, dict) or item.get('mimeType') not in {'image/jpeg', 'image/png', 'image/webp'}:
            raise ValueError('invalid_approved_media')
        try:
            data = base64.b64decode(item.get('data_base64', ''), validate=True)
        except (ValueError, TypeError):
            raise ValueError('invalid_approved_media') from None
        if not data or len(data)>10*1024*1024 or hashlib.sha256(data).hexdigest()!=item.get('content_hash'):
            raise ValueError('approved_media_hash_mismatch')
        if (item['mimeType']=='image/png' and not data.startswith(b'\x89PNG\r\n\x1a\n')
            or item['mimeType']=='image/jpeg' and not data.startswith(b'\xff\xd8\xff')
            or item['mimeType']=='image/webp' and not (data.startswith(b'RIFF') and data[8:12]==b'WEBP')):
            raise ValueError('approved_media_type_mismatch')
        name = item.get('name')
        if not isinstance(name,str) or not re.fullmatch(r'[a-zA-Z0-9_.-]{1,120}',name):
            raise ValueError('invalid_approved_media_name')
        decoded.append({'name': name, 'mimeType': item['mimeType'], 'buffer': data})
    descriptor = {key: payload[key] for key in ('post_id', 'approval_id', 'snapshot_hash', 'branch')}
    descriptor['text_sha256'] = hashlib.sha256(payload['text'].encode()).hexdigest()
    descriptor['files'] = [{'hash': f['content_hash'], 'mime':f['mimeType']} for f in files]
    return decoded, canonical_hash(descriptor)


def media_reference(url):
    parsed = urlsplit(str(url or ''))
    if (parsed.scheme != 'https' or parsed.hostname != 'avatars.mds.yandex.net'
            or parsed.username or parsed.password or parsed.port not in (None,443)
            or parsed.query or parsed.fragment):
        raise ValueError('provider_media_reference_invalid')
    match = re.fullmatch(r'/get-sprav-posts/([0-9]+)/([a-zA-Z0-9_-]+)/[^/]+', parsed.path)
    if not match:
        raise ValueError('provider_media_reference_invalid')
    return 'https://avatars.mds.yandex.net/get-sprav-posts/'+match[1]+'/'+match[2]


def fill_form(page, payload, files):
    editor = page.get_by_placeholder(EDITOR, exact=True)
    if editor.count()!=1 or not editor.is_editable() or editor.input_value():
        raise ValueError('provider_editor_not_empty')
    counter = page.get_by_text(re.compile(r'^0\s*/\s*4$'))
    if counter.count()!=1 or not counter.is_visible():
        raise ValueError('provider_media_not_empty')
    if page.locator('.PostAddForm .PostPhotosCollection-Photo').count()!=0:
        raise ValueError('provider_media_not_empty')
    editor.fill(payload['text'])
    media_refs = []
    upload_statuses = []
    upload_observed = []
    def observe_upload(response):
        parsed = urlsplit(response.url)
        host=parsed.hostname or ''
        if parsed.path == '/api/v1/avatars':
            upload_observed.append({'host':host,'method':response.request.method,'status':response.status})
            if (any(host==domain or host.endswith('.'+domain) for domain in ('yandex.ru','yandex.net'))
                    and response.request.method in {'POST','PUT'}):
                upload_statuses.append(response.status)
    if files:
        inputs = page.locator('input[type=file]')
        if inputs.count()!=1:
            raise ValueError('provider_upload_control_changed')
        page.on('response', observe_upload)
        inputs.set_input_files(files)
        page.get_by_text(re.compile(r'^'+str(len(files))+r'\s*/\s*4$')).wait_for(timeout=30000)
        # The counter increments before upload completion. Require every preview
        # to contain a provider asset URL, and a successful real upload response.
        page.wait_for_function(r"""count => {
          const nodes=[...document.querySelectorAll('.PostAddForm .PostPhotosCollection-Photo')];
          return nodes.length===count && nodes.every(n => /^url\(["']?https:\/\/avatars\.mds\.yandex\.net\/get-sprav-posts\//.test(getComputedStyle(n).backgroundImage));
        }""", arg=len(files), timeout=45000)
        urls = page.locator('.PostAddForm .PostPhotosCollection-Photo').evaluate_all(r"""nodes => nodes.map(n=>getComputedStyle(n).backgroundImage.match(/^url\(["']?(.*?)["']?\)$/)[1])""")
        media_refs = [media_reference(url) for url in urls]
        if len(set(media_refs))!=len(files) or not upload_statuses or any(code!=200 for code in upload_statuses):
            raise ValueError('provider_upload_unverified:'+json.dumps(upload_observed))
        # CSS backgrounds have no HTMLImageElement.complete; decode each exact
        # provider preview explicitly before allowing Create.
        page.evaluate("""urls => Promise.all(urls.map(url => new Promise((resolve,reject)=>{
          const image=new Image();const timer=setTimeout(()=>reject(Error('preview timeout')),15000);
          image.onload=()=>{clearTimeout(timer);image.naturalWidth>0?resolve(true):reject(Error('empty preview'))};
          image.onerror=()=>{clearTimeout(timer);reject(Error('preview unavailable'))};image.src=url;
        })))""", urls)
        page.remove_listener('response', observe_upload)
    if editor.input_value()!=payload['text'] or page.url!=cabinet_url(payload['branch']['org_id']):
        raise ValueError('provider_form_changed')
    button = page.get_by_role('button', name='Создать', exact=True)
    if button.count()!=1:
        raise ValueError('provider_submit_control_changed')
    page.wait_for_function("() => !document.querySelector('[class*=Uploading],[class*=uploading]')", timeout=30000)
    button.wait_for(state='visible')
    if not button.is_enabled():
        raise ValueError('provider_form_not_ready')
    return button, media_refs


def result_from_record(item, branch, expected_media=None):
    photos = item.get('photos') or []
    if not isinstance(photos,list) or not all(isinstance(photo,dict) for photo in photos):
        return uncertain('provider_media_shape_changed')
    if expected_media is not None:
        try:
            actual = [media_reference(photo.get('url_template')) for photo in photos]
        except (ValueError, AttributeError):
            actual = None
        if actual != expected_media:
            return {**uncertain('provider_media_unverified'), 'provider_post_id':str(item['id']),
                    'provider_post_url':cabinet_url(branch['org_id'])}
    media_status = item.get('moderation_status') or {}
    text_status = item.get('text_moderation_status') or {}
    status = str(media_status.get('status') or '') if isinstance(media_status,dict) else ''
    text = str(text_status.get('status') or '') if isinstance(text_status,dict) else ''
    photo_states = [str((photo.get('moderation_status') or {}).get('status') or '') for photo in photos]
    if any(state in {'unsuitable','rejected','banned','not_suitable'} for state in photo_states) or status in {'unsuitable', 'rejected', 'banned', 'not_suitable'} or text in {'unsuitable', 'rejected', 'banned', 'not_suitable'}:
        outcome, state = 'rejected', 'failed'
    else:
        outcome = 'accepted'
        state = 'published' if status=='suitable' and text=='suitable' and all(value=='suitable' for value in photo_states) else 'pending_moderation'
    return {'publish_outcome': outcome, 'status': state,
            'provider_status': state, 'provider_post_id': str(item['id']),
            'provider_post_url': cabinet_url(branch['org_id']),
            'provider_receipt': {'org_id': branch['org_id'], 'publication_time': item.get('publication_time'),
                                 'moderation_status': status, 'text_moderation_status': text,
                                 'image_status':'verified' if expected_media is not None else 'unchecked',
                                 'image_count':len(photos),'image_binding_hash':canonical_hash(expected_media or [])}}


def uncertain(reason):
    return {'publish_outcome': 'uncertain', 'status': 'publishing', 'provider_status': reason,
            'last_error': 'Результат отправки требует сверки. Повторная отправка заблокирована.'}


def find_new_post(posts, payload, record):
    before = set(record.get('prior_post_ids') or [])
    matches = [item for item in posts if str(item['id']) not in before
               and normalize_text(item['content'])==normalize_text(payload['text'])]
    if len(matches)!=1:
        return None
    return matches[0]


def run_publication(payload, *, reconcile=False, dry_run=False):
    files, fingerprint = validate_payload(payload)
    directory = Path(os.environ['LOCALOS_YANDEX_PROFILE'])
    journal = PublicationJournal(directory.parent/'publish-attempts')
    existing = journal.read(payload['attempt_id'])
    if existing and existing.get('fingerprint')!=fingerprint:
        return {'publish_outcome':'not_attempted','status':'needs_review','provider_status':'attempt_binding_changed'}
    if reconcile and not existing:
        return uncertain('execution_journal_not_found')
    if existing and (not isinstance(existing.get('media_refs'),list) or len(existing['media_refs'])!=len(files)):
        return uncertain('execution_media_binding_missing')
    # Repeated execute requests only read the receipt/fence; never click again.
    if existing and not reconcile:
        return existing.get('result') or uncertain('submission_already_started')
    submitted = bool(existing)
    stage = 'open_profile'
    try:
        with open_profile(directory, executable=os.environ['LOCALOS_CHROMIUM_BINARY']) as context:
            restrict_network(context)
            stage = 'history_read'
            posts = collect_authenticated_history(context, payload['branch']['org_id'])
            if existing:
                match = find_new_post(posts,payload,existing)
                if match:
                    result = result_from_record(match,payload['branch'],existing['media_refs'])
                    journal.save(payload['attempt_id'],{**existing,'result':result,'state':result['status']})
                    return result
                return uncertain('provider_receipt_not_found')
            page = context.pages[0] if context.pages else context.new_page()
            for extra in list(context.pages):
                if extra != page:
                    extra.close()
            if any(normalize_text(item['content'])==normalize_text(payload['text']) for item in posts):
                return {'publish_outcome':'not_attempted','status':'needs_review','provider_status':'existing_matching_post',
                        'last_error':'В кабинете уже найден такой текст. Нужна сверка перед новой отправкой.'}
            stage = 'target_before_form'
            verify_target(page,payload['branch'])
            stage = 'form'
            button, media_refs = fill_form(page,payload,files)
            if dry_run:
                preview_path=directory.parent/'last-publish-preview.png'
                page.screenshot(path=str(preview_path))
                preview_path.chmod(0o600)
                return {'publish_outcome':'not_attempted','status':'preview_ready','provider_status':'preview_ready',
                        'media_count':len(files),'media_refs':media_refs,'upload_complete':True}
            record = {'fingerprint':fingerprint,'post_id':payload['post_id'],'approval_id':payload['approval_id'],
                      'org_id':payload['branch']['org_id'],'started_at':datetime.now(timezone.utc).isoformat(),
                      'state':'submission_started','media_refs':media_refs,'prior_post_ids':[str(item['id']) for item in posts]}
            if not journal.begin(payload['attempt_id'],record):
                return uncertain('submission_already_started')
            submitted=True
            button.click(timeout=15000)
            try:
                page.wait_for_function("text => [...document.querySelectorAll('.Post .PostText')].some(n => n.innerText.replace(/\\s+/g,' ').trim()===text)",arg=normalize_text(payload['text']),timeout=15000)
            except PlaywrightTimeoutError:
                pass
            stage = 'receipt_read'
            updated=collect_authenticated_history(context,payload['branch']['org_id'])
            match=find_new_post(updated,payload,record)
            result=result_from_record(match,payload['branch'],record['media_refs']) if match else uncertain('provider_receipt_not_found')
            journal.save(payload['attempt_id'],{**record,'state':result['status'],'result':result})
            return result
    except (Error,OSError,ValueError) as exc:
        if dry_run:
            return {'publish_outcome':'not_attempted','status':'preview_failed','provider_status':'browser_preflight_failed','stage':stage,'reason':str(exc)[:800]}
        if submitted:
            # A failed read cannot undo a durable provider acceptance. Keep the
            # last observed receipt, mark the stale check and retry reads only.
            cached=(existing or {}).get('result') or {}
            if reconcile and cached.get('publish_outcome')=='accepted' and cached.get('status') in {'published','pending_moderation'}:
                journal.save(payload['attempt_id'],{**existing,'last_read_error':{'stage':stage,'kind':type(exc).__name__,
                              'observed_at':datetime.now(timezone.utc).isoformat()}})
                return {**cached,'reconciliation_status':'temporarily_unavailable',
                        'last_error':'Пост уже принят Яндексом. Обновить статус пока не удалось; проверим позже.'}
            return uncertain('browser_or_receipt_ambiguous')
        return {'publish_outcome':'not_attempted','status':'needs_manual_publish','provider_status':'browser_preflight_failed',
                'last_error':'Кабинет, форма или история публикаций не прошли проверку. Отправка не выполнялась.'}


def inspect_cabinet(payload):
    org_id=payload.get('org_id');url=cabinet_url(org_id)
    directory=Path(os.environ['LOCALOS_YANDEX_PROFILE'])
    with open_profile(directory,executable=os.environ['LOCALOS_CHROMIUM_BINARY']) as context:
        restrict_network(context)
        posts=collect_authenticated_history(context,org_id)
        return {'status':'inspected','url':url,'history_count':len(posts),
                'post_ids':[str(item['id']) for item in posts],
                'post_evidence':[{'id':str(item['id']),'text_sha256':hashlib.sha256(normalize_text(item['content']).encode()).hexdigest(),
                                  'status':result_from_record(item,{'org_id':org_id})['status']} for item in posts],
                'media_samples':[{'id':str(item['id']),'refs':[photo.get('url_template') for photo in item.get('photos') or []]} for item in posts[:3]]}
