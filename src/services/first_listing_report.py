"""Evidence for the supervised review of a branch's first Yandex listing."""

from hashlib import sha256
import json

from services import service_price_quality, service_seo


# Only one current Yandex listing may represent the selected business. Older
# clients often have no registration job. Never infer a branch from its name.
# Use {0,1} here. A question mark switches the runtime cursor to legacy parameter binding.
_CARD = """
    FROM cards c
    WHERE c.business_id=%s AND c.is_latest IS TRUE
        AND c.url ~* '^https{0,1}://([a-z0-9-]+[.]){0,1}(yandex[.][a-z.]+|ya[.]ru)/'
        AND NULLIF(BTRIM(c.title),'') IS NOT NULL AND NULLIF(BTRIM(c.address),'') IS NOT NULL
        AND NOT EXISTS (SELECT 1 FROM cards other WHERE other.business_id=c.business_id
                        AND other.is_latest IS TRUE AND other.id<>c.id)
"""
_REVIEWS = """
    FROM externalbusinessreviews r
    WHERE r.business_id=c.business_id AND r.company_location_id=c.company_location_id
        AND r.source IN ('yandex','yandex_maps','yandex_business')
        AND r.is_current IS NOT FALSE AND NULLIF(BTRIM(r.text),'') IS NOT NULL
"""
LISTING = """
    SELECT c.id,c.url AS revision,c.title AS branch,c.address,c.company_location_id::text AS location,
           (SELECT COUNT(*) """ + _REVIEWS + """ AND NULLIF(BTRIM(r.response_text),'') IS NULL) AS remaining
""" + _CARD + """
    AND (EXISTS (SELECT 1 """ + _REVIEWS + """)
         OR EXISTS (SELECT 1 FROM userservices u WHERE u.business_id=c.business_id
                    AND u.is_active IS NOT FALSE AND NULLIF(BTRIM(u.name),'') IS NOT NULL))
"""

REPLY_BATCH = """
    SELECT r.id, md5(jsonb_build_array(r.text,r.rating)::text) AS revision, c.id::text AS card_id,
           c.title AS branch, COUNT(*) OVER () AS remaining
    FROM (SELECT c.* """ + _CARD + """) c
    JOIN LATERAL (SELECT r.* """ + _REVIEWS + """
        AND NULLIF(BTRIM(r.response_text),'') IS NULL) r ON TRUE
    ORDER BY (r.rating BETWEEN 1 AND 3) DESC NULLS LAST,
             COALESCE(r.published_at,r.created_at) DESC NULLS LAST, r.id LIMIT 10
"""


def _metadata(raw):
    if isinstance(raw, str):
        try:
            raw = json.loads(raw)
        except ValueError:
            return {}
    return raw if isinstance(raw, dict) else {}


def _changes(services, *, prepare=True):
    changes = []
    for service in service_seo.review_catalog(services, prepare=prepare):
        if service.get('accepted') or not service.get('reason'):
            continue
        change = dict(name=service['original'], before=service.get('description') or '',
                      proposed=service['proposed'], after=service['proposed_description'],
                      reason=service['reason'])
        if service.get('ai_edit'):
            change['ai_edit'] = service['ai_edit']
        if service.get('search_query'):
            change['search_query'] = service['search_query']
        changes.append(change)
    return changes


def preview(cursor, business_id, payload, *, include_edits=False, include_inputs=False):
    cards = payload.get("evidence_ids", [])
    if len(cards) != 1:
        return None
    # A single statement reads the setup and its review evidence at the same instant.
    cursor.execute("""
        SELECT c.title,c.address,c.url,c.company_location_id::text AS location,c.overview,
               c.created_at,s.data->>'registration_check_id' AS check_id,
               s.data->'service_ai' AS service_ai, s.data->>'saved' AS setup_saved,
               s.data->'price_review' AS price_review, s.data->'sources' AS quality_sources,
               s.data->'services' AS drafts, s.data->>'seo_prepared' AS prepared,
               s.data->>'seo_dirty' AS dirty, s.provisional, reviews.*,
               (SELECT jsonb_agg(jsonb_build_object('original',u.name,'description',u.description,
                         'proposed',u.optimized_name,'proposed_description',u.optimized_description,
                         'service_id',u.id,'external_id',to_jsonb(u)->>'external_id','source',to_jsonb(u)->>'source') ORDER BY u.id)
                FROM userservices u WHERE u.business_id=c.business_id AND u.is_active IS NOT FALSE
                AND NULLIF(BTRIM(u.name),'') IS NOT NULL) AS saved
        FROM (SELECT c.* """ + _CARD + """ AND c.id=%s) c
        LEFT JOIN initial_business_setups s ON s.business_id=c.business_id
        CROSS JOIN LATERAL (
            SELECT COUNT(*) AS texts,
                   COUNT(*) FILTER (WHERE NULLIF(BTRIM(r.response_text),'') IS NULL) AS unanswered,
                   COUNT(*) FILTER (WHERE NULLIF(BTRIM(r.response_text),'') IS NULL
                                    AND r.rating BETWEEN 1 AND 3) AS priority,
                   md5(string_agg(md5(jsonb_build_array(r.id,r.rating,r.text,r.response_text)::text),
                                  ',' ORDER BY r.id)) AS review_version
            """ + _REVIEWS + """
        ) reviews
    """, (business_id, cards[0]))
    row = cursor.fetchone()
    if not row or row["provisional"]:
        return None
    meta = _metadata(row["overview"])
    services = row["saved"] or []
    if meta.get("registration_check_id") or row["check_id"]:
        details = meta.get("registration_details") or {}
        if (not row["check_id"] or row["check_id"] != meta.get("registration_check_id")
                or details.get("status") != "ready" or row["dirty"] == "true"
                or (row["prepared"] != "true" and (row["service_ai"] or {}).get("state") != 'ready')
                or not isinstance(row["drafts"], list) or not row["drafts"]
                or not isinstance(details.get("review_texts"), int) or row["texts"] < details["review_texts"]):
            return None
        services = row["drafts"]
    if not services and not row["texts"]:
        return None
    # Previously accepted pilot orders only included the card id and URL.
    card = {"id": cards[0], "revision": row["url"]}
    if payload["offer"].get("branch"):
        card.update(branch=row["title"], address=row["address"], location=row["location"])
    card_evidence = [business_id, "review_first_results", [card]]
    version = sha256(json.dumps(card_evidence, sort_keys=True, ensure_ascii=False).encode()).hexdigest()
    if version != payload["offer"]["version"]:
        return None
    ai = row.get('service_ai') if row['check_id'] else payload.get('service_ai')
    menu = []
    menu_version = None
    if not row['check_id'] and (include_inputs or ai):
        menu = [dict(item, previous_name=item.get('proposed'), previous_description=item.get('proposed_description'))
                for item in services if item.get('source') in ('yandex_maps', 'yandex_business')
                and (item.get('external_id') or '').strip()]
        menu_version = sha256(json.dumps([version, menu], sort_keys=True, ensure_ascii=False).encode()).hexdigest()
        if (ai and menu_version == ai.get('menu_version') and ai.get('menu')
                and [i['service_id'] for i in menu] == [i.get('service_id') for i in ai['menu']]):
            services = ai['menu']
        elif not ai or ai.get('state') not in ('queued', 'pending'):
            ai = None
    changes = _changes(services, prepare=bool(row["check_id"]))
    example = max(changes, key=lambda item: (bool((item.get('search_query') or {}).get('region_id')),
                                             bool(item.get('ai_edit')), bool(item.get('search_query')), item['name'] != item['proposed'],
                                             not item['before']), default=None)
    result = {key: row[key] for key in ("title", "address", "texts", "unanswered", "priority")}
    result.update(listing_date=row["created_at"].isoformat() if row["created_at"] else None,
                  services=len(services), changes=len(changes),
                  example=example, seo_revision=service_seo.REVISION)
    if ai:
        result['service_ai'] = {key: ai[key] for key in ('state', 'reviews', 'assessed', 'written', 'selected',
                                                        'sites', 'city', 'regional', 'regional_checked',
                                                        'regional_related', 'regional_variants',
                                                        'total', 'processed', 'skipped', 'rejected', 'missing') if key in ai}
    evidence = [business_id, cards, row["check_id"], row["location"], row["url"],
                row["review_version"], services, result]
    proof = sha256(json.dumps(evidence, sort_keys=True, ensure_ascii=False).encode()).hexdigest()
    preview_data = {"report": result, "proof": proof}
    if (row['check_id'] and row.get('setup_saved') != 'true'
            and (ai or {}).get('state') not in ('pending', 'queued')):
        quality = service_price_quality.analyze(services, business=business_id,
            answers=row.get('price_review'), sources=row.get('quality_sources'))
        if quality:
            preview_data['price_quality'] = quality
    if include_inputs and not row['check_id']:
        preview_data.update(menu=menu, menu_version=menu_version)
    if include_edits:
        # Only setup changes are bound to this exact Yandex check. Saved services
        # from other sources require separate provider and external-id checks.
        # A legacy AI menu has also passed the source, external-id and current-menu checks above.
        preview_data.update(edits=changes if row['check_id'] or (ai and ai.get('menu')) else None, listing_url=row['url'])
    return preview_data


def current_service_summary(cursor, business_id, payload):
    """Upgrade the service section of older automatic reports without changing proof or review history."""
    result = payload['result']
    if not result.get('automatic'):
        return result
    latest = preview(cursor, business_id, payload)
    if not latest or any(latest['report'][key] != result.get(key) for key in ('title', 'address')):
        stale = dict(result, services=0, changes=0, example=None)
        stale.pop('price_quality', None)
        return stale
    refreshed = {**result, **{key: latest['report'][key] for key in ('services', 'changes', 'example', 'seo_revision')}}
    refreshed.pop('service_ai', None)
    refreshed.pop('price_quality', None)
    if latest.get('price_quality'):
        refreshed['price_quality'] = latest['price_quality']
    if latest['report'].get('service_ai'):
        refreshed['service_ai'] = latest['report']['service_ai']
    return refreshed
