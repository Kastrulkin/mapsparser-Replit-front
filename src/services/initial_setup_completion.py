"""Resumable, verified onboarding outcomes. No publish, send or catalog apply."""
import copy
import hashlib
import json
import logging
import re
from time import monotonic
from datetime import date, datetime, timezone

from psycopg2.extras import Json

KIND = 'initial_setup_complete'
BATCH_SIZE = 24
VERSION = 2
EXTRA_STAGES = ('catalog','maps','reviews','photos','posts')
logger = logging.getLogger(__name__)


def stamp(value):
    return hashlib.sha256(json.dumps(value, sort_keys=True, default=str, ensure_ascii=False).encode()).hexdigest()


def source_gaps(data):
    gaps = []
    for key, source in (data.get('sources') or {}).items():
        if source.get('competitor') or source.get('kind') not in ('website', 'map', 'social'):
            continue
        # Contact-only links are not promised catalog sources.
        if source.get('provider') in ('whatsapp', 'instagram', 'facebook'):
            continue
        if source.get('status') != 'ready' or (source.get('extraction') or {}).get('status') == 'unavailable':
            gaps.append({'source_key': key, 'url': source.get('url'),
                         'reason': (source.get('extraction') or {}).get('reason') or source.get('note') or source.get('status')})
    return gaps


def catalog(cursor, row):
    """Do not collapse distinct service IDs, categories, branches or source variants."""
    business_id = row['business_id']
    cursor.execute('SELECT id FROM businesses WHERE (id=%s OR network_id=%s) AND is_active IS NOT FALSE ORDER BY id',
                   (business_id, business_id))
    scope = [str(value['id']) for value in cursor.fetchall()] or [business_id]
    cursor.execute('''SELECT id,business_id,name,description,category,optimized_name,optimized_description,keywords
        FROM userservices WHERE business_id=ANY(%s) AND is_active IS NOT FALSE ORDER BY business_id,id''', (scope,))
    result = []
    for service in cursor.fetchall():
        result.append(dict(service, identity='service:' + str(service['id'])))
    represented = {(str(s['name']).strip().casefold(), str(s.get('category') or '').strip().casefold()) for s in result}
    seen = set()
    identities = {s['identity'] for s in result}
    sources = [('declared', row['data'].get('declared_services') or [])]
    sources += [(key, source.get('catalog') or []) for key, source in (row['data'].get('sources') or {}).items()
                if source.get('status') == 'ready' and not source.get('competitor')]
    # Retain source-only, individually reviewed positions from earlier runs too.
    sources.append(('reviewed', [dict(s, name=s.get('original')) for s in row['data'].get('services') or []
                                  if not s.get('service_id')]))
    for origin, items in sources:
        for item in items:
            name = str(item.get('name') or '').strip()
            category = str(item.get('category') or '').strip()
            if not name or (name.casefold(), category.casefold()) in represented:
                continue
            signature = (name.casefold(), category.casefold(), item.get('description') or '', item.get('price_text') or '')
            identity = item.get('completion_identity') if origin == 'reviewed' else None
            identity = identity or 'source:' + stamp(signature)
            if identity in identities:
                continue
            if signature in seen:
                continue
            seen.add(signature)
            identities.add(identity)
            result.append(dict(item, name=name, business_id=business_id, identity=identity))
    # Apply reviewed omissions only after reconciliation, so the same map
    # listing cannot reappear under a source-only identity.
    exclusions = row['data'].get('setup_seo_exclusions') or {}
    if exclusions:
        result = [s for s in result if not seo_excluded(s, exclusions)]
    return result, scope


def seo_item_stamp(item):
    return stamp([item.get(k) for k in ('business_id', 'identity', 'name', 'category', 'description',
                                        'price_text', 'optimized_name', 'optimized_description')])


def seo_excluded(item, exclusions):
    entry = exclusions.get(item['identity'])
    return (isinstance(entry, dict) and bool(entry.get('reason')) and bool(entry.get('reviewed_by'))
            and entry.get('item_stamp') == seo_item_stamp(item))


def catalog_stamp(items, profile):
    return stamp([[(s['identity'], s['name'], s.get('description'), s.get('category'),
                    s.get('optimized_name'), s.get('optimized_description')) for s in items],
                  profile.get('city'), profile.get('name')])


def measured(queries):
    return [q for q in queries or [] if q.get('source') == 'Wordstat' and isinstance(q.get('views'), int)
            and not isinstance(q.get('views'), bool) and q['views'] > 0 and q.get('text')]


def proposal(service, old, keywords, state):
    result = copy.deepcopy(old) if old else {}
    # An accepted/reviewed edit is never silently replaced by a retry.
    result.update(key=result.get('key') or stamp(service['identity']), service_id=service.get('id'),
                  source_business_id=service['business_id'], original=service['name'],
                  description=service.get('description') or '', category=service.get('category'), price_text=service.get('price_text'),
                  previous_name=service.get('optimized_name'), previous_description=service.get('optimized_description'),
                  keywords=keywords, completion_identity=service['identity'])
    result.setdefault('proposed', service.get('optimized_name') or service['name'])
    result.setdefault('proposed_description', service.get('optimized_description') or service.get('description') or '')
    result.setdefault('accepted', False)
    if service.get('url'):
        result.setdefault('source_url', service['url'])
        result.setdefault('source_quote', service.get('quote'))
    from services.service_seo import review_catalog
    result = review_catalog([result], prepare=True)[0]
    result['seo_check'] = {'state': state, 'checked_at': datetime.now(timezone.utc).isoformat(),
                           'queries': len(measured(keywords)),
                           'recommendation': result.get('reason') or ('Сохранить название и описание; использовать найденные запросы при подготовке контента.' if measured(keywords) else 'Нужно подобрать подтверждённый запрос по этой услуге.')}
    return result


def completion_state(data, total, results, content, partnerships, *, materials=None):
    gaps = source_gaps(data)
    seo_gaps = [key for key, value in results.items() if value.get('state') != 'ready']
    done = len(results) == total and total > 0 and not seo_gaps
    stages = {'sources': {'status': 'needs_attention' if gaps else 'ready', 'gaps': gaps},
              'seo': {'status': 'ready' if done else 'needs_attention', 'total': total,
                      'processed': len(results), 'ready': sum(v.get('state') == 'ready' for v in results.values()),
                      'gaps': seo_gaps}, 'content': content, 'partnerships': partnerships}
    # Version 1 is retained for historical imports with four saved sections.
    if materials is not None:
        stages.update({key: materials.get(key) or {'status':'pending'} for key in EXTRA_STAGES})
    return {'version': VERSION if materials is not None else 1, 'status': 'ready' if all(s.get('status') == 'ready' for s in stages.values()) else 'needs_attention',
            'stages': stages, 'checked_at': datetime.now(timezone.utc).isoformat()}


def verified_completion(cursor, row, profile):
    state = copy.deepcopy(row['data'].get('completion') or {})
    if state.get('status') != 'ready':
        return state
    items, _ = catalog(cursor, row)
    checkpoint = row['data'].get('completion_checkpoint') or {}
    if row['data'].get('seo_dirty') or checkpoint.get('catalog_stamp') != catalog_stamp(items, profile):
        state['status'] = 'needs_attention'
        state.setdefault('stages', {}).setdefault('seo', {})['status'] = 'needs_attention'
    plan = content_plan(cursor, row, profile, '')
    state.setdefault('stages', {})['content'] = plan
    proposals = state['stages'].get('partnerships') or {}
    ids = [p['workstream_id'] for p in proposals.get('proposals') or []]
    found = 0
    if ids:
        placeholders = ','.join(['%s'] * len(ids))
        cursor.execute(f"""SELECT COUNT(*) AS n FROM lead_workstreams w JOIN partnershipleadartifacts a ON a.lead_id=w.lead_id
            WHERE w.client_business_id=%s AND w.id IN ({placeholders}) AND w.workstream_type='client_partnership'
              AND NULLIF(BTRIM(a.offer_draft_json->>'text'),'') IS NOT NULL""", (row['business_id'], *ids))
        found = cursor.fetchone()['n']
    if not ids or found != len(ids):
        proposals['status'] = 'needs_attention'
        proposals['reason'] = 'no_qualified_partner_proposals'
        state['stages']['partnerships'] = proposals
    if source_gaps(row['data']):
        state['stages']['sources'] = {'status':'needs_attention','gaps':source_gaps(row['data'])}
    if state.get('version') == VERSION:
        from services import initial_setup_materials
        stages = state['stages']
        stages['reviews'] = initial_setup_materials.review_stage(cursor, row)
        stages['posts'] = initial_setup_materials.post_stage(cursor, row, profile, plan)
        stages['photos'] = initial_setup_materials.photo_stage(row)
        stages['catalog'] = initial_setup_materials.catalog_checks(copy.deepcopy(row['data']))
        observed = initial_setup_materials.map_stage(row['data'], profile)
        if stages.get('maps') != observed:
            stages['maps'] = dict(observed, status='needs_attention',reason='inputs_changed')
        if not all(key in stages for key in EXTRA_STAGES):
            state['status'] = 'needs_attention'
    if any(s.get('status') != 'ready' for s in state['stages'].values()):
        state['status'] = 'needs_attention'
    return state


def queue(cursor, row, actor_id, *, restart=False):
    from services.operator_async_jobs import create_operator_async_job
    tracker = row['data'].setdefault('completion_job', {})
    if tracker.get('id'):
        cursor.execute('SELECT status FROM operator_async_jobs WHERE id=%s AND business_id=%s', (tracker['id'], row['business_id']))
        if (cursor.fetchone() or {}).get('status') in ('queued', 'running'):
            return tracker['id']
    if restart:
        # Retry failed positions; retain successful checkpoints and owner edits.
        checkpoint = row['data'].setdefault('completion_checkpoint', {})
        tracker.pop('dependencies', None)
        checkpoint['results'] = {k: v for k, v in checkpoint.get('results', {}).items() if v.get('state') == 'ready'}
    attempt = int(tracker.get('attempt') or 0) + 1
    from services.initial_business_setup import setup_job_key
    job = create_operator_async_job(cursor, user_id=actor_id, business_id=row['business_id'], action_id=None,
        kind=KIND, payload={}, idempotency_key=setup_job_key(row, 'initial-complete', attempt),
        stage='Проверяем услуги, карты, отзывы, фото, тексты и партнёрства', max_attempts=2)
    tracker.update(id=job['id'], attempt=attempt)
    row['data'].setdefault('completion', {})['status'] = 'working'
    return job['id']


class ResearchSearch:
    """Reuse successful lookups between batches; a time slice is not a failed service."""
    def __init__(self, cache):
        from services.initial_business_setup import _SetupWordstatSearch
        self.native = _SetupWordstatSearch(live=True)
        self.cache = cache
        self.deferred = False

    def lookup(self, name):
        from core.service_safe_wordstat import normalize_query_text
        seed = normalize_query_text(name)
        self.deferred = False
        if not seed or re.search(r'https?://|@|(?:\d[\s()+-]*){7,}', name, re.I):
            return []
        if seed in self.cache:
            return self.cache[seed]
        result = self.native.lookup(name)
        if seed in self.native.results:
            self.cache[seed] = [{**q, 'updated_at': str(q.get('updated_at') or '')} for q in result]
        elif self.native.client is not None:
            from services.initial_business_setup import MAX_WORDSTAT_LOOKUPS
            self.deferred = len(self.native.results) >= MAX_WORDSTAT_LOOKUPS or (
                self.native.deadline is not None and monotonic() >= self.native.deadline)
        return result


def seo_batch(cursor, row, profile, services, results, *, search=None):
    from services import initial_business_setup as setup
    from core.service_keyword_enrichment import find_service_wordstat_evidence
    search = search or setup._SetupWordstatSearch(live=True)
    previous = row['data'].get('services') or []
    by_id = {str(p['service_id']): p for p in previous if p.get('service_id')}
    by_identity = {p['completion_identity']: p for p in previous if p.get('completion_identity')}
    pending = [s for s in services if s['identity'] not in results][:BATCH_SIZE]
    updates = []
    for service in pending:
        old = by_identity.get(service['identity']) or by_id.get(str(service.get('id')))
        if not old:
            old = next((p for p in previous if not p.get('service_id') and p.get('original') == service['name']
                        and (p.get('category') or '') == (service.get('category') or '')
                        and (p.get('description') or '') == (service.get('description') or '')), None)
        if old and old.get('completion_identity') and old['completion_identity'] != service['identity']:
            old = None
        queries = measured((old or {}).get('keywords')) if (old or {}).get('original') == service['name'] else []
        if not queries:
            found = find_service_wordstat_evidence(cursor, service['business_id'], service['name'], profile.get('city') or '')
            queries = [{'text': q['keyword'], 'views': q['views'], 'source': 'Wordstat',
                        'dated': str(q.get('updated_at') or '')[:10]} for q in found]
        if not measured(queries):
            queries = setup._wordstat(cursor, row['business_id'], service, profile.get('city') or '', search)
        queries = measured(queries)
        if not queries and getattr(search, 'deferred', False):
            break
        status = 'ready' if queries else 'needs_attention'
        item = proposal(service, old, queries, status)
        results[service['identity']] = {'state': status, 'key': item['key'], 'service_id': service.get('id')}
        updates.append(item)
    replacements = {p['key']: p for p in updates}
    row['data']['services'] = [replacements.pop(p['key'], p) for p in previous] + list(replacements.values())
    return len(updates)


def content_plan(cursor, row, profile, actor_id):
    """Reuse a current, nonempty plan; otherwise invoke the canonical generator."""
    cursor.execute('''SELECT p.id,p.plan_status,p.generated_plan_json,COUNT(i.id) AS items,COUNT(DISTINCT LOWER(BTRIM(i.theme))) AS unique_topics FROM contentplans p JOIN contentplanitems i ON i.plan_id=p.id
        WHERE p.business_id=%s AND p.period_end>=CURRENT_DATE AND p.plan_status IN ('draft','generated','active','approved') AND p.period_days>=30
          AND (i.business_id=p.business_id OR (
              p.scope_type='network_parent' AND p.scope_target_id=p.business_id AND p.network_id=p.business_id
              AND EXISTS (SELECT 1 FROM businesses parent JOIN businesses branch ON branch.network_id=parent.id
                          WHERE parent.id=p.business_id AND parent.network_id=parent.id
                            AND parent.is_active IS NOT FALSE AND branch.id=i.business_id AND branch.is_active IS NOT FALSE)
          ))
          AND i.status NOT IN ('cancelled','skipped') AND NULLIF(BTRIM(i.theme),'') IS NOT NULL
        GROUP BY p.id ORDER BY MAX(p.created_at) DESC LIMIT 1''', (row['business_id'],))
    plan = cursor.fetchone()
    if plan and ((plan.get('generated_plan_json') or {}).get('meta', {}).get('ai_generation') or {}).get('status') == 'failed':
        return {'status': 'needs_attention', 'plan_id': str(plan['id']), 'reason': 'content_generation_failed'}
    if plan and plan['items'] >= 8 and plan['unique_topics'] >= 8:
        return {'status': 'ready', 'plan_id': str(plan['id']), 'items': plan['items'], 'reused': True}
    if plan and plan.get('items') and plan.get('plan_status'):
        return {'status':'needs_attention', 'plan_id':str(plan['id']), 'reason':'incomplete_plan',
                'items':plan['items']}
    return {'status': 'pending'}


def generate_content(row, profile, actor_id):
    from services.content_plan_service import create_generated_content_plan
    scope = 'network_parent' if str(profile.get('network_id') or '') == row['business_id'] else 'single_business'
    try:
        plan = create_generated_content_plan(actor_id, row['business_id'], scope_type=scope,
            scope_target_id=row['business_id'], period_days=30, density='standard', content_mix={},
            operator_request_id='initial-complete:' + row['business_id'] + ':' + str(date.today()),
            needs_setup_review=True, setup_starter=True)
        return {'status': 'ready', 'plan_id': str(plan['id'])}
    except PermissionError:
        return {'status': 'blocked', 'reason': 'content_access_required'}
    except Exception:
        logger.exception('Initial setup content plan remains incomplete')
        return {'status': 'needs_attention', 'reason': 'content_generation_failed'}


def partnership_offers(cursor, row, profile, actor):
    from services.initial_setup_partnerships import prepare
    return prepare(cursor, row, profile, actor)


def run_stage(cursor, name, fn):
    """Retain unrelated results if one internal section is unavailable."""
    cursor.execute('SAVEPOINT setup_materials')
    try:
        return fn()
    except PermissionError:
        cursor.execute('ROLLBACK TO SAVEPOINT setup_materials')
        return {'status':'blocked','reason':name+'_access_required'}
    except Exception:
        cursor.execute('ROLLBACK TO SAVEPOINT setup_materials')
        logger.exception('Setup section failed: %s', name)
        return {'status':'needs_attention','reason':name+'_failed'}
    finally:
        cursor.execute('RELEASE SAVEPOINT setup_materials')


def prepare_dependencies(cursor, row, profile, actor):
    """Use the existing workers. Branch data and delayed retries are isolated per cabinet."""
    from services import initial_business_setup, initial_setup_opportunities, initial_setup_reviews
    from services import initial_setup_registry_sources
    from subscription_manager import get_capability_access
    data = row['data']
    user_id = actor['user_id']
    bid = row['business_id']
    tracker = data['completion_job']
    sources = data.setdefault('sources', {})
    cursor.execute('SELECT url FROM businessmaplinks WHERE business_id=%s ORDER BY created_at DESC', (bid,))
    urls = [record['url'] for record in cursor.fetchall()]
    urls.extend(initial_setup_registry_sources.source_urls(cursor, bid))
    for url in urls:
        try:
            kind, provider, url = initial_business_setup.source_url(url)
            if kind != 'map' or not initial_setup_registry_sources.card_id(provider, url):
                continue
            if any(s.get('provider') == provider and not s.get('competitor') for s in sources.values()):
                continue
            initial_business_setup.register_source(row,url,automatic=True)
        except ValueError:
            continue
    for key, source in sources.items():
        if source.get('status') == 'added' and not source.get('competitor'):
            initial_business_setup.queue_source(cursor,row,user_id,key,native_only=True)
    if any(s.get('status')=='queued' and s.get('job_id') for s in sources.values()):
        cursor.execute("""SELECT 1 FROM operator_async_jobs WHERE business_id=%s
            AND kind='initial_setup_source' AND status IN ('queued','running') LIMIT 1""", (bid,))
        if cursor.fetchone():
            return True
    scope = stamp([initial_business_setup._photo_scope(row),profile.get('city'),profile.get('address'),
                   profile.get('geo_lat'),profile.get('geo_lon'),data.get('activity_type'),profile.get('business_type')])
    if tracker.get('dependencies') == scope:
        return False
    tracker['dependencies'] = scope
    for key, source in sources.items():
        if initial_setup_reviews.supports(source):
            initial_setup_reviews.queue(cursor,row,user_id,key)
    if (data.get('photo_report_scope') != initial_business_setup._photo_scope(row)
            or (data.get('photo_report') or {}).get('status') != 'ready'):
        try:
            initial_business_setup._queue_photos(cursor,row,user_id,native_only=True)
        except initial_business_setup.Conflict:
            pass
    if (not data.get('partnership_proposals')
            and get_capability_access(bid, 'partnerships', bool(actor.get('is_superadmin'))).get('allowed')):
        previous = data.get('opportunities') or {}
        refresh = previous.get('status') in ('failed','queued') or not previous.get('partners')
        initial_setup_opportunities.queue(cursor,row,profile,user_id,refresh=refresh,native_only=True)
    cursor.execute("""SELECT 1 FROM operator_async_jobs WHERE business_id=%s AND status IN ('queued','running')
        AND kind IN ('initial_setup_reviews','initial_setup_photos','initial_setup_opportunities') LIMIT 1""", (bid,))
    return bool(cursor.fetchone())


def process(job):
    from database_manager import DatabaseManager
    from services import initial_business_setup as setup
    from services.business_permissions import load_actor, require_permission
    db = DatabaseManager()
    try:
        cursor = db.conn.cursor()
        profile = setup.read_business(cursor, job['business_id'], lock=True)
        row = setup.load(cursor, job['business_id'], lock=True)
        if not profile or not row or not setup.runtime_allowed(cursor, job['business_id']):
            return {'state': 'obsolete'}
        actor = load_actor(cursor, job['user_id'])
        require_permission(cursor, job['business_id'], actor, 'business.settings.write')
        tracker = row['data'].get('completion_job') or {}
        if tracker.get('id') != str(job['id']):
            return {'state': 'obsolete'}
        cursor.execute("SELECT 1 FROM operator_async_jobs WHERE id=%s AND lease_token=%s AND status='running' FOR UPDATE",
                       (job['id'], job['lease_token']))
        if not cursor.fetchone():
            return {'state': 'obsolete'}
        if prepare_dependencies(cursor, row, profile, actor):
            tracker.pop('id', None)
            queue(cursor,row,job['user_id'])
            setup.persist(cursor,row)
            db.conn.commit()
            return {'state':'continuing', 'reason':'collecting'}
        services, scope = catalog(cursor, row)
        version = catalog_stamp(services, profile)
        checkpoint = row['data'].setdefault('completion_checkpoint', {})
        if checkpoint.get('catalog_stamp') != version:
            checkpoint.clear()
            checkpoint.update(catalog_stamp=version, results={})
        results = checkpoint.setdefault('results', {})
        # Provider work is outside row locks. Validate the entire source revision again before save.
        revision = row['revision']
        profile_version = stamp(profile)
        dependency_scope = tracker.get('dependencies')
        proposal_version = stamp(row['data'].get('services'))
        db.conn.rollback()
        search = ResearchSearch(checkpoint.setdefault('lookups', {}))
        processed = seo_batch(cursor, row, profile, services, results, search=search)
        if not processed and len(results)<len(services):
            # Avoid an unbounded chain when the first lookup always times out.
            checkpoint['timeouts'] = checkpoint.get('timeouts',0)+1
            if checkpoint['timeouts'] >= 3:
                gap = next(item for item in services if item['identity'] not in results)
                results[gap['identity']] = {'state':'needs_attention','reason':'wordstat_unavailable'}
                checkpoint['timeouts'] = 0
        else:
            checkpoint['timeouts'] = 0
        plan = content_plan(cursor, row, profile, job['user_id'])
        pending = len(results) < len(services)
        db.conn.rollback()  # Persist SEO queries together with the validated checkpoint below.
        # Plan generation reads the committed service proposals. Save the last
        # SEO slice before letting it use the new catalog in a separate transaction.
        flush_catalog = bool(processed and not pending and plan['status']=='pending')
        if not pending and not flush_catalog and plan['status'] == 'pending' and services:
            plan = generate_content(row, profile, job['user_id'])
            if plan.get('status') == 'ready':
                plan = content_plan(cursor, row, profile, job['user_id'])
                if plan['status'] != 'ready':
                    plan = {'status': 'needs_attention', 'reason': 'content_generation_failed'}
            db.conn.rollback()
        current_profile = setup.read_business(cursor, job['business_id'], lock=True)
        current = setup.load(cursor, job['business_id'], lock=True)
        if (not current or not current_profile or not setup.runtime_allowed(cursor,job['business_id'])
                or (current['data'].get('completion_job') or {}).get('id') != str(job['id'])):
            return {'state':'obsolete'}
        actor = load_actor(cursor,job['user_id'])
        require_permission(cursor,job['business_id'],actor,'business.settings.write')
        current_services, _ = catalog(cursor, current)
        cursor.execute("SELECT 1 FROM operator_async_jobs WHERE id=%s AND lease_token=%s AND status='running' FOR UPDATE",
                       (job['id'], job['lease_token']))
        if not cursor.fetchone():
            return {'state': 'obsolete'}
        if (current['revision'] != revision or stamp(current_profile) != profile_version
                or catalog_stamp(current_services, current_profile) != version
                or stamp(current['data'].get('services')) != proposal_version):
            if (current['data'].get('completion_job') or {}).get('id') == str(job['id']):
                current['data']['completion_job'].pop('id', None)
                queue(cursor, current, job['user_id'], restart=True)
                setup.persist(cursor, current)
                db.conn.commit()
            return {'state': 'continuing', 'services_total': len(current_services), 'processed': 0, 'reason': 'inputs_changed'}
        # Preserve all intervening fields; only these outputs belong to this job.
        current['data'].update(services=row['data']['services'], completion_checkpoint=checkpoint)
        current['data']['completion_job']['dependencies'] = dependency_scope
        from api.wordstat_api import _save_business_wordstat_items
        queries = {q['text']: q for p in current['data']['services'] for q in measured(p.get('keywords'))}
        if queries:
            _save_business_wordstat_items(cursor, job['business_id'],
                [{'keyword': q['text'], 'views': q['views'], 'category': 'initial_setup'} for q in queries.values()])
        from services import initial_setup_materials
        pending = pending or flush_catalog
        materials = {}
        offers = {'status':'pending'}
        if not pending:
            materials['catalog'] = initial_setup_materials.catalog_checks(current['data'])
            materials['maps'] = initial_setup_materials.map_stage(current['data'],current_profile)
            materials['photos'] = initial_setup_materials.photo_stage(current)
            materials['reviews'] = run_stage(cursor, 'reviews', lambda:
                initial_setup_materials.review_stage(cursor,current,actor))
            pending = materials['reviews'].get('continuing',False)
            if not pending:
                materials['posts'] = run_stage(cursor, 'posts', lambda:
                    initial_setup_materials.post_stage(cursor,current,current_profile,plan,actor))
                offers = run_stage(cursor, 'partnerships', lambda:
                    partnership_offers(cursor,current,current_profile,actor))
        state = completion_state(current['data'],len(services),results,plan,offers,materials=materials)
        current['data']['completion'] = state
        current['data']['completion_job'].pop('id', None)
        current['data'].update(seo_prepared=state['stages']['seo']['status'] == 'ready', seo_dirty=False)
        if pending:
            queue(cursor, current, job['user_id'])
        setup.persist(cursor, current)
        db.conn.commit()
        return {'state': 'continuing' if pending else state['status'], 'services_total': len(services),
                'processed': len(results), 'seo_ready': state['stages']['seo']['ready'],
                'stages': {key:{'status':stage['status']} for key,stage in state['stages'].items()}}
    finally:
        db.rollback_and_close()
