"""Lease one initial service review through the normal Operator queue, with no provider writes."""
from time import monotonic
import sys

from psycopg2.extras import Json

from services import first_listing_report, initial_business_setup, setup_service_editor
from wordstat_client import WordstatRateLimited

KIND = 'initial_setup_seo'
_next_scan = 0


def enqueue_due(cursor):
    """One job per requested draft or accepted first report. Do not scan old client catalogs."""
    global _next_scan
    if not initial_business_setup.enabled() or monotonic() < _next_scan:
        return
    _next_scan = monotonic() + 15
    if not initial_business_setup.installed(cursor):
        return
    from services.operator_async_jobs import create_operator_async_job

    # A lost lease or a newer catalog may cancel an older job. Don't leave a
    # permanent spinner or replace a customer's intervening draft changes.
    for table, column, selector in (('initial_business_setups', 'data', 'TRUE'),
                                    ('journey_actions', 'payload_json', "t.action_type='review_first_results'")):
        cursor.execute(f"""UPDATE {table} t
            SET {column}=jsonb_set(t.{column}, '{{service_ai}}', %s)
            FROM operator_async_jobs j
            WHERE {selector} AND j.kind=%s AND j.status IN ('failed','cancelled')
              AND j.business_id=t.business_id AND t.{column}->'service_ai'->>'state'='queued'
              AND t.{column}->'service_ai'->>'job_id'=j.id::text""", (Json(dict(state='fallback')), KIND))

    cursor.execute("""
        SELECT s.business_id,b.owner_id,s.revision
        FROM initial_business_setups s JOIN businesses b ON b.id=s.business_id
        JOIN users u ON u.id=b.owner_id
        WHERE NOT s.provisional AND b.is_active IS NOT FALSE AND u.is_verified IS TRUE
          AND s.data->>'seo_dirty'='false' AND coalesce(s.data->>'saved','false')='false'
          AND jsonb_typeof(s.data->'services')='array' AND s.data->'services'->0 IS NOT NULL
          AND (s.data->'service_ai'->>'state'='pending' OR
               (s.data->'service_ai' IS NULL AND
                  (s.data->>'registration_check_id' IS NOT NULL OR
                   (s.data->'completion'->>'status' IN ('ready','needs_attention')
                    AND s.data->'completion'->'stages'->'seo'->>'processed' IS NOT NULL
                    AND EXISTS (SELECT 1 FROM operator_async_jobs request
                                WHERE request.business_id=s.business_id AND request.kind='initial_setup_complete'
                                AND request.payload_json->>'include_service_demand'='true'
                                AND request.status IN ('completed','waiting_for_review'))))) OR
               (s.data->'service_ai'->>'state' IN ('ready','fallback')
                AND (s.data->'service_ai'->>'coverage_version' IS NULL OR
                     (s.data->'service_ai'->>'coverage_version' IN ('2','3')
                      AND s.data->'service_ai'->'regional_checked' < s.data->'service_ai'->'total'))
                AND s.data->>'registration_check_id' IS NOT NULL
                AND EXISTS (SELECT 1 FROM journey_actions a WHERE a.business_id=s.business_id
                     AND a.entity_type='funnel_work' AND a.action_type='review_first_results'
                     AND a.status='completed' AND a.payload_json->>'result_proof' IS NOT NULL)))
          AND NOT EXISTS (SELECT 1 FROM operator_async_jobs j WHERE j.business_id=s.business_id
              AND j.kind IN ('initial_setup_source','initial_setup_draft','initial_setup_reviews','initial_setup_seo','initial_setup_complete')
              AND j.status IN ('running','queued'))
        ORDER BY (s.data->'service_ai'->>'state'='ready') DESC NULLS LAST, s.updated_at DESC
        LIMIT 1 FOR UPDATE OF s SKIP LOCKED""")
    target = cursor.fetchone()
    if target:
        key = 'setup:' + str(target['revision'])
        report_id = None
    else:
        # Older cabinets have no registration snapshot. Only an approved first
        # review of a single Yandex branch permits processing their saved menu.
        cursor.execute("""
            SELECT a.id::text AS report_id, a.business_id, b.owner_id
            FROM journey_actions a JOIN businesses b ON b.id=a.business_id JOIN users u ON u.id=b.owner_id
            WHERE a.entity_type='funnel_work' AND a.action_type='review_first_results'
              AND a.status='completed' AND a.completed_at IS NOT NULL AND a.payload_json->>'result_proof' IS NOT NULL
              AND (a.payload_json->'service_ai' IS NULL OR
                  (a.payload_json->'service_ai'->>'state'='ready' AND a.payload_json->'service_ai'->>'coverage_version' IS NULL))
              AND b.is_active IS NOT FALSE AND u.is_verified IS TRUE
              AND NOT EXISTS (SELECT 1 FROM initial_business_setups s WHERE s.business_id=b.id
                              AND (s.provisional OR s.data->>'registration_check_id' IS NOT NULL))
              AND EXISTS (SELECT 1 FROM userservices sv WHERE sv.business_id=b.id
                  AND sv.is_active IS NOT FALSE AND sv.source IN ('yandex_maps','yandex_business')
                  AND NULLIF(BTRIM(sv.external_id),'') IS NOT NULL)
            ORDER BY a.completed_at DESC LIMIT 1 FOR UPDATE OF a SKIP LOCKED""")
        target = cursor.fetchone()
        if not target:
            return
        report_id = target['report_id']
        key = 'report:' + report_id + ':coverage-2'
    business = target['business_id']
    if not initial_business_setup.runtime_allowed(cursor, business):
        return
    job = create_operator_async_job(
        cursor, user_id=target['owner_id'], business_id=business, action_id=None, kind=KIND,
        idempotency_key=f'service-seo:{business}:{key}', payload={'report_id': report_id},
        stage='Сверяем услуги с поисковыми запросами и отзывами', max_attempts=2)
    pending = Json(dict(state='queued', job_id=job['id']))
    if report_id:
        cursor.execute("""UPDATE journey_actions SET payload_json=jsonb_set(payload_json,'{service_ai}',%s)
                          WHERE business_id=%s AND id=%s""", (pending, business, report_id))
    else:
        cursor.execute("""UPDATE initial_business_setups SET data=jsonb_set(data,'{service_ai}',%s)
                           WHERE business_id=%s AND revision=%s""", (pending, business, target['revision']))


def _filters(cursor, business):
    cursor.execute('SELECT keyword FROM wordstatkeywordsexcluded WHERE business_id=%s ORDER BY keyword', (business,))
    excluded = [setup_service_editor._clean(r['keyword']) for r in cursor.fetchall()]
    cursor.execute('''SELECT phrase, scope, category FROM seonegativekeywords
                      WHERE business_id=%s AND is_active IS TRUE ORDER BY phrase,scope,category''', (business,))
    negative = [(setup_service_editor._clean(r['phrase']), r['scope'], setup_service_editor._clean(r['category']))
                           for r in cursor.fetchall()]
    return dict(excluded=excluded, negative=negative)


def _inputs(cursor, job, lock=False):
    business = job['business_id']
    profile = initial_business_setup.read_business(cursor, business, lock=lock)
    if not profile or profile['owner_id'] != job['user_id'] or not initial_business_setup.runtime_allowed(cursor, business):
        return None
    report_id = job['payload_json'].get('report_id')
    if report_id:
        cursor.execute("""SELECT payload_json FROM journey_actions WHERE id=%s AND business_id=%s
                           AND status='completed' AND action_type='review_first_results' AND entity_type='funnel_work'"""
                       + (' FOR UPDATE' if lock else ''), (report_id, business))
        payload = (cursor.fetchone() or {}).get('payload_json') or {}
        if (payload.get('service_ai') or {}).get('job_id') != str(job['id']):
            return None
        snapshot = first_listing_report.preview(cursor, business, payload, include_inputs=True)
        if not snapshot or not snapshot.get('menu'):
            return None
        row = None
        items = snapshot['menu']
        sources = []
        card_id = payload['evidence_ids'][0]
        version = snapshot['menu_version']
    else:
        row = initial_business_setup.load(cursor, business, lock=lock)
        data = row.get('data') or {}
        if (row.get('provisional') or data.get('saved') or data.get('seo_dirty')
                or (data.get('service_ai') or {}).get('job_id') != str(job['id'])):
            return None
        items = data.get('services') or []
        sources = list((data.get('sources') or {}).values())
        card_id = None
        version = initial_business_setup.fingerprint(row['revision'], items, sources)
    cursor.execute("""SELECT c.id,c.company_location_id,c.url,c.overview,to_jsonb(c)->>'site' AS site
                     """ + first_listing_report._CARD, (business,))
    card = cursor.fetchone()
    check_id = None if report_id else data.get('registration_check_id')
    if card and card_id and str(card['id']) != str(card_id):
        return None
    if check_id and (not card or first_listing_report._metadata(card['overview']).get('registration_check_id') != check_id):
        return None
    if card and not (check_id or card_id or any(
            source.get('kind') == 'map' and not source.get('competitor') and source.get('status') == 'ready'
            and source.get('url') == card['url'] for source in sources)):
        card = None
    reviews = []
    if card and card.get('company_location_id'):
        cursor.execute("""SELECT r.text FROM externalbusinessreviews r
            WHERE r.business_id=%s AND r.company_location_id=%s AND r.is_current IS NOT FALSE
              AND r.source IN ('yandex','yandex_maps','yandex_business') AND NULLIF(BTRIM(r.text),'') IS NOT NULL
            ORDER BY r.published_at DESC NULLS LAST, r.id LIMIT 200""", (business, card['company_location_id']))
        reviews = [r['text'] for r in cursor.fetchall()]
    if card and not profile.get('website'):
        profile['website'] = card.get('site')
    profile.update(_filters(cursor, business))
    # A network overview can contain other locations. Never use the parent's
    # city, reviews, website or exclusions for one of its branches.
    branches = {}
    for child in sorted({item['source_business_id'] for item in items
                         if item.get('source_business_id') and item['source_business_id'] != business}):
        cursor.execute("""SELECT city FROM businesses WHERE id=%s AND network_id=%s AND is_active IS NOT FALSE""",
                       (child, business))
        branch = cursor.fetchone()
        if not branch:
            return None
        branches[child] = dict(city=branch['city'], **_filters(cursor, child))
    stamp = initial_business_setup.fingerprint(version, branches, profile['excluded'], profile['negative'], profile.get('website'), profile.get('city'),
                                              profile.get('network_id'), (card or {}).get('id'),
                                              (card or {}).get('company_location_id'), reviews)
    return dict(row=row, items=items, profile=profile, reviews=reviews, sources=sources, branches=branches,
                stamp=stamp, version=version)


def process(job):
    from database_manager import DatabaseManager
    db = DatabaseManager()
    try:
        return run(db.conn, job)
    finally:
        db.rollback_and_close()


def _slice(snapshot, job, work):
    """One bounded batch per lease. Only the finished catalog becomes a reviewable draft."""
    offset = len(work['items'])
    batch = snapshot['items'][offset:offset + setup_service_editor.BATCH_SIZE]
    branch = (batch[0].get('source_business_id') if batch else None) or job['business_id']
    for index, item in enumerate(batch):
        if (item.get('source_business_id') or job['business_id']) != branch:
            batch = batch[:index]
            break
    own = branch == job['business_id']
    profile = snapshot['profile'] if own else snapshot['branches'][branch]
    done = work.setdefault('measurements', {}).setdefault(branch, {})
    pending = [row for row in batch if row.get('original') and row['original'] not in done]
    delay = 2
    limited = False
    if pending:
        try:
            cache = work.setdefault('search_cache', {}).setdefault(branch, {})
            measurements = setup_service_editor.regional_queries(
                profile.get('city'), pending, checkpoint=cache, profile=profile)
        except WordstatRateLimited:
            quota = sys.exc_info()[1]
            measurements = quota.partial
            delay = quota.retry_after
            limited = True
        failed = set()
        for row in pending:
            name = row['original']
            if measurements.get(name) is None and (limited or name in measurements):
                failed.add(name)
            else:
                done[name] = measurements.get(name)
        if limited and work.get('quota_pauses', 0) < 5:
            work['quota_pauses'] = work.get('quota_pauses', 0) + 1
            return delay
        if failed:
            retries = work.get('retries', 0)
            if retries < 2:
                work['retries'] = retries + 1
                return max(delay, 5 * (retries + 1))
            for name in failed:
                done[name] = None
    work.pop('retries', None)
    work.pop('quota_pauses', None)
    if own and 'sites' not in work:
        work['sites'] = setup_service_editor._site_sources(snapshot['sources'], profile)
    items, stats = setup_service_editor.edit_catalog(
        batch, profile, snapshot['sources'] if own else [], snapshot['reviews'] if own else [],
        job['business_id'], job['user_id'], 'setup-seo-' + str(job['id']) + '-' + str(offset),
        regional=lambda *_: done, sites=work['sites'] if own else [],
        budget_limit=work['summary'].get('budget_limit'))
    work['items'].extend(items)
    summary = work['summary']
    if offset and 'decisions' not in summary:
        # A lease from the old editor has totals only. Do not infer individual rejections.
        summary['decisions'] = [dict(position=n, status='untracked', reason='legacy_batch')
                                for n in range(1, offset + 1)]
    summary.setdefault('decisions', []).extend(
        dict(record, position=offset + n) for n, record in enumerate(stats['decisions'], 1))
    if stats.get('fallback_reason'):
        summary['fallback_reason'] = stats['fallback_reason']
        summary['budget_limit'] = stats['budget_limit']
    for key in ('total', 'regional_checked', 'regional', 'regional_related', 'regional_variants',
                'assessed', 'skipped', 'missing'):
        summary[key] = summary.get(key, 0) + stats[key]
    cities = work.setdefault('cities', [])
    if stats['city'] and stats['city'] not in cities:
        cities.append(stats['city'])
    summary.update(reviews=max(stats['reviews'], summary.get('reviews', 0)),
                   sites=max(stats['sites'], summary.get('sites', 0)), city=', '.join(cities))
    return delay if len(work['items']) < len(snapshot['items']) else 0


def _pause(cursor, job, work, total, delay):
    summary = dict(state='queued', processed=len(work['items']), total=total, job_id=str(job['id']),
                   regional_checked=work['summary'].get('regional_checked', 0))
    stage = f"Проверяем услуги · {summary['processed']} из {total}"
    cursor.execute("""UPDATE operator_async_jobs SET status='queued', lease_token=NULL,
        payload_json=jsonb_set(payload_json,'{seo_work}',%s), stage=%s, progress=%s,
        attempt_count=GREATEST(0,attempt_count-1), updated_at=NOW(),
        next_attempt_at=NOW() + %s * INTERVAL '1 second'
        WHERE id=%s AND status='running' AND lease_token=%s""",
        (Json(work), stage, max(5, 95 * len(work['items']) // total), delay, job['id'], job['lease_token']))
    if cursor.rowcount != 1:
        raise RuntimeError('Service review lease changed')
    report = job['payload_json'].get('report_id')
    if report:
        cursor.execute("""UPDATE journey_actions SET payload_json=jsonb_set(payload_json,'{service_ai}',%s)
                          WHERE business_id=%s AND id=%s""", (Json(summary), job['business_id'], report))
    else:
        cursor.execute("""UPDATE initial_business_setups SET data=jsonb_set(data,'{service_ai}',%s)
                          WHERE business_id=%s""", (Json(summary), job['business_id']))
    return summary


def reconcile_registration_demand(data):
    """The regional editor finishes after the first catalog pass, under the same revision lock."""
    state = data.get('completion') or {}
    stages = state.get('stages') or {}
    seo = stages.get('seo') or {}
    results = (data.get('completion_checkpoint') or {}).get('results') or {}
    if (not data.get('registration_check_id') or not results or data.get('seo_dirty')
            or seo.get('total') != len(results) or state.get('status') == 'working'):
        return

    def measured(query):
        return (query.get('source') == 'Wordstat' and query.get('region_id') and query.get('dated')
                and query.get('text') and type(query.get('views')) is int and query['views'] > 0)

    for item in data.get('services') or []:
        record = results.get(item.get('completion_identity'))
        if not record or not item.get('key') or record.get('key') != item['key']:
            continue
        exact = [q for q in item.get('keywords') or [] if measured(q) and q.get('match_type') != 'broader']
        topic = item.get('related_query') or {}
        if not exact and not (measured(topic) and topic.get('match_type') == 'broader'):
            continue
        scope = 'direct' if exact else 'related'
        record.update(state='ready', scope=scope)
        check = item.setdefault('seo_check', {})
        check.update(state='ready', scope=scope, queries=len(exact))
        if not exact:
            check['recommendation'] = 'Есть данные по более широкому запросу. Спрос на точную формулировку не подтверждён.'
        elif item.get('reason'):
            check['recommendation'] = item['reason']
    gaps = [key for key, record in results.items() if record.get('state') != 'ready']
    seo.update(gaps=gaps, ready=len(results) - len(gaps), processed=len(results),
               related=sum(record.get('scope') == 'related' for record in results.values()),
               status='needs_attention' if gaps else 'ready')
    data['seo_prepared'] = not gaps
    if not gaps and all(stage.get('status') == 'ready' for stage in stages.values()):
        state['status'] = 'ready'


def run(conn, job):
    cursor = conn.cursor()
    snapshot = _inputs(cursor, job)
    conn.rollback()
    work = job['payload_json'].get('seo_work')
    if not snapshot or (work and work['stamp'] != snapshot['stamp']):
        return {'state': 'obsolete'}
    if not work:
        work = dict(stamp=snapshot['stamp'], items=[], summary={}, version=setup_service_editor.COVERAGE_VERSION)
    delay = _slice(snapshot, job, work)
    cursor = conn.cursor()
    cursor.execute("""SELECT 1 FROM operator_async_jobs WHERE id=%s AND business_id=%s AND lease_token=%s
                      AND status='running' AND kind=%s FOR UPDATE""",
                   (job['id'], job['business_id'], job['lease_token'], KIND))
    if not cursor.fetchone():
        conn.rollback()
        return {'state': 'obsolete'}
    current = _inputs(cursor, job, lock=True)
    if not current or current['stamp'] != snapshot['stamp']:
        conn.rollback()
        return {'state': 'obsolete'}
    if delay:
        progress = _pause(cursor, job, work, len(snapshot['items']), delay)
        conn.commit()
        return progress
    items, summary = setup_service_editor.finish_catalog(work['items'], work['summary'])
    # A partially processed job may have been leased by the prior release.
    summary['coverage_version'] = work.get('version', 2)
    cursor.execute("UPDATE operator_async_jobs SET payload_json=payload_json - 'seo_work' WHERE id=%s", (job['id'],))
    if current['row']:
        row = current['row']
        row['data'].update(services=items, service_ai=summary)
        reconcile_registration_demand(row['data'])
        initial_business_setup.persist(cursor, row)
    else:
        result = dict(summary, menu=items, menu_version=snapshot['version'])
        cursor.execute("""UPDATE journey_actions SET payload_json=jsonb_set(payload_json,'{service_ai}',%s)
            WHERE business_id=%s AND id=%s""", (Json(result), job['business_id'], job['payload_json']['report_id']))
    conn.commit()
    return summary
