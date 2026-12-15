"""Lease one initial service review through the normal Operator queue, with no provider writes."""
from time import monotonic

from psycopg2.extras import Json

from services import first_listing_report, initial_business_setup, setup_service_editor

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
          AND s.data->>'seo_prepared'='true' AND s.data->>'seo_dirty'='false'
          AND coalesce(s.data->>'saved','false')='false' AND jsonb_typeof(s.data->'services')='array'
          AND s.data->'services' <> '[]'::jsonb
          AND (s.data->'service_ai'->>'state'='pending' OR
               (s.data->'service_ai' IS NULL AND s.data->>'registration_check_id' IS NOT NULL
                AND EXISTS (SELECT 1 FROM journey_actions a WHERE a.business_id=s.business_id
                     AND a.entity_type='funnel_work' AND a.action_type='review_first_results'
                     AND a.status='completed' AND a.payload_json->>'result_proof' IS NOT NULL)))
          AND NOT EXISTS (SELECT 1 FROM operator_async_jobs j WHERE j.business_id=s.business_id
              AND j.kind IN ('initial_setup_source','initial_setup_draft','initial_setup_reviews','initial_setup_seo')
              AND j.status IN ('running','queued'))
        ORDER BY s.updated_at DESC LIMIT 1 FOR UPDATE OF s SKIP LOCKED""")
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
              AND a.payload_json->'service_ai' IS NULL AND b.is_active IS NOT FALSE AND u.is_verified IS TRUE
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
        key = 'report:' + report_id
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
    cursor.execute('SELECT keyword FROM wordstatkeywordsexcluded WHERE business_id=%s ORDER BY keyword', (business,))
    profile['excluded'] = [setup_service_editor._clean(r['keyword']) for r in cursor.fetchall()]
    cursor.execute('''SELECT phrase, scope, category FROM seonegativekeywords
                      WHERE business_id=%s AND is_active IS TRUE ORDER BY phrase,scope,category''', (business,))
    profile['negative'] = [(setup_service_editor._clean(r['phrase']), r['scope'], setup_service_editor._clean(r['category']))
                           for r in cursor.fetchall()]
    stamp = initial_business_setup.fingerprint(version, profile['excluded'], profile['negative'], profile.get('website'), profile.get('city'),
                                              profile.get('network_id'), (card or {}).get('id'),
                                              (card or {}).get('company_location_id'), reviews)
    return dict(row=row, items=items, profile=profile, reviews=reviews, sources=sources,
                stamp=stamp, version=version)


def process(job):
    from database_manager import DatabaseManager
    db = DatabaseManager()
    try:
        return run(db.conn, job)
    finally:
        db.rollback_and_close()


def run(conn, job):
    cursor = conn.cursor()
    snapshot = _inputs(cursor, job)
    conn.rollback()
    if not snapshot:
        return {'state': 'obsolete'}
    items, summary = setup_service_editor.edit_catalog(
        snapshot['items'], snapshot['profile'], snapshot['sources'], snapshot['reviews'],
        job['business_id'], job['user_id'], 'setup-seo-' + str(job['id']))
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
    if current['row']:
        row = current['row']
        row['data'].update(services=items, service_ai=summary)
        initial_business_setup.persist(cursor, row)
    else:
        result = dict(summary, menu=items, menu_version=snapshot['version'])
        cursor.execute("""UPDATE journey_actions SET payload_json=jsonb_set(payload_json,'{service_ai}',%s)
            WHERE business_id=%s AND id=%s""", (Json(result), job['business_id'], job['payload_json']['report_id']))
    conn.commit()
    return summary
