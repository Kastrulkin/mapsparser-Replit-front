"""Follow the selected listing after a verified reply order. No provider writes."""

from datetime import datetime, timezone

from services import first_listing_report, listing_replies
from services.admin_map_connections import _listing_id, _saved_provider
from services.operator_map_refresh import DEFAULT_MAP_REFRESH_ESTIMATED_CREDITS
from subscription_manager import build_subscription_capabilities


def _drafts(cursor, business, card, lock):
    cursor.execute("""SELECT r.id::text AS id, r.text, r.rating, d.id::text AS draft_id,
            COALESCE(NULLIF(BTRIM(d.edited_text),''), BTRIM(d.generated_text)) AS reply
        FROM externalbusinessreviews r JOIN reviewreplydrafts d
          ON d.business_id=r.business_id AND d.review_id=r.id
        WHERE r.business_id=%s AND r.company_location_id=%s AND r.is_current IS NOT FALSE
          AND r.source IN ('yandex','yandex_maps','yandex_business')
          AND NULLIF(BTRIM(r.response_text),'') IS NULL AND NULLIF(BTRIM(r.text),'') IS NOT NULL
          AND d.status IN ('draft','generated','pending_review','edited','approved')
          AND BTRIM(d.review_text)=BTRIM(r.text) AND d.rating IS NOT DISTINCT FROM r.rating
          AND COALESCE(NULLIF(BTRIM(d.edited_text),''),NULLIF(BTRIM(d.generated_text),'')) IS NOT NULL
        ORDER BY (r.rating BETWEEN 1 AND 3) DESC NULLS LAST,
                 COALESCE(r.published_at,r.created_at) DESC NULLS LAST, r.id LIMIT 100"""
        + (" FOR SHARE OF r,d" if lock else ""), (business, card["location"]))
    items = [dict(row) for row in cursor.fetchall()]
    if not items:
        return None
    url = card["url"]
    access = bool(listing_replies.yandex_cabinet_access_date(url)
                  or listing_replies.verified_yandex_connection(cursor, business, url))
    pending = None if access else listing_replies.pending_yandex_access(cursor, business, url, for_replies=True)
    version = listing_replies._digest([business, "remaining", card, items, access, pending])
    return dict(state="ready", items=items, access=access, pending_access=pending, version=version)


def current(cursor, business, *, lock=False):
    """Recompute against the current branch, independently of the welcome job and its age."""
    cursor.execute("""SELECT c.id::text AS card, c.company_location_id::text AS location,
        c.title AS branch, c.address, c.url """ + first_listing_report._CARD
        + (" FOR SHARE OF c" if lock else ""), (business,))
    card = cursor.fetchone()
    if not card or not card["location"]:
        return None
    cursor.execute("""SELECT a.id::text AS id, ARRAY(
            SELECT item->>'id' FROM jsonb_array_elements(a.payload_json->'approved_replies') item
        ) AS reviews
        FROM journey_actions a WHERE a.business_id=%s AND a.entity_type='funnel_work'
          AND a.flow_type='work_journal' AND a.action_type='review_replies'
          AND a.status='completed' AND a.completed_at IS NOT NULL
          AND a.payload_json->'offer'->>'publication'='true'
          AND a.payload_json->>'location'=%s AND a.payload_json->'offer'->>'listing_url'=%s
          AND EXISTS (SELECT 1 FROM journey_action_events e WHERE e.action_id=a.id
            AND e.event_type=a.entity_type AND e.to_status='completed'
            AND e.command IN ('verify_published','set_status'))
        ORDER BY a.completed_at DESC, a.id""", (business, card["location"], card["url"]))
    orders = cursor.fetchall()
    if not orders:
        return None
    confirmed = {review for row in orders for review in row["reviews"] if review}
    if not confirmed:
        return None
    cursor.execute("""SELECT COUNT(*) FILTER (WHERE NULLIF(BTRIM(response_text),'') IS NULL) AS remaining,
        COUNT(DISTINCT id) FILTER (WHERE id=ANY(%s) AND NULLIF(BTRIM(response_text),'') IS NOT NULL) AS present
        FROM externalbusinessreviews WHERE business_id=%s AND company_location_id=%s
          AND source IN ('yandex','yandex_maps','yandex_business')
          AND is_current IS NOT FALSE AND NULLIF(BTRIM(text),'') IS NOT NULL""",
        (list(confirmed), business, card["location"]))
    totals = cursor.fetchone()
    result = dict(card, confirmed=len(confirmed), remaining=totals["remaining"],
                  latest=orders[0]["id"], order_ids=[row["id"] for row in orders])
    if totals["present"] != len(confirmed):
        # Never re-offer an approved response when a partial snapshot loses it.
        result["incomplete"] = True
        return result
    if totals["remaining"]:
        result["batch"] = _drafts(cursor, business, card, lock)
        cursor.execute("SELECT to_regclass('businesscardautomationsettings') IS NOT NULL AS present")
        if cursor.fetchone()["present"]:
            cursor.execute("""SELECT 1 FROM businesscardautomationsettings s WHERE business_id=%s
                AND review_sync_enabled AND to_jsonb(s)->>'review_reply_enabled'='true'""", (business,))
            result["recurring"] = bool(cursor.fetchone())
    else:
        result.update(_monitoring(cursor, business, result, lock))
    return result


def _monitoring(cursor, business, result, lock):
    cursor.execute("""SELECT to_regclass('businesscardautomationsettings') IS NOT NULL
        AND to_regclass('businessmaplinks') IS NOT NULL AND EXISTS (
          SELECT 1 FROM pg_attribute WHERE attrelid=to_regclass('businesscardautomationsettings')
          AND attname='review_reply_enabled' AND NOT attisdropped) AS available""")
    if not cursor.fetchone()["available"]:
        return {}
    cursor.execute("""SELECT url FROM businessmaplinks WHERE business_id=%s AND map_type='yandex'
        AND NULLIF(BTRIM(url),'') IS NOT NULL ORDER BY created_at DESC NULLS LAST LIMIT 1"""
        + (" FOR SHARE" if lock else ""), (business,))
    link = cursor.fetchone()
    target = _listing_id("yandex", result["url"])
    if (not link or not target or _saved_provider(link["url"]) != "yandex"
            or target != _listing_id("yandex", link["url"])):
        return {"monitoring": "check_link"}
    cursor.execute("""SELECT review_sync_enabled, review_reply_enabled, updated_at::text AS revision,
        review_sync_next_run_at FROM businesscardautomationsettings WHERE business_id=%s"""
        + (" FOR UPDATE" if lock else ""), (business,))
    settings = cursor.fetchone() or {}
    sync = bool(settings.get("review_sync_enabled"))
    drafts = bool(settings.get("review_reply_enabled"))
    if sync and drafts:
        due = settings.get("review_sync_next_run_at")
        return dict(monitoring="enabled", next_run=due.isoformat() if due else None)
    cursor.execute("""SELECT status,payload_json->>'review_order' AS review_order FROM journey_actions
        WHERE business_id=%s AND entity_type='funnel_work' AND action_type='review_monitoring'
        AND status<>'cancelled' ORDER BY updated_at DESC LIMIT 1""", (business,))
    previous = cursor.fetchone()
    if previous and previous["status"] != "completed":
        return dict(monitoring="requested")
    if previous and previous["review_order"] == result["latest"]:
        return dict(monitoring="paused")
    cursor.execute("""SELECT subscription_tier, subscription_status, subscription_ends_at
        FROM businesses WHERE id=%s AND is_active IS NOT FALSE""" + (" FOR SHARE" if lock else ""), (business,))
    subscription = cursor.fetchone()
    if not subscription:
        return {}
    access = build_subscription_capabilities(business_id=business, tier=subscription["subscription_tier"],
        status=subscription["subscription_status"], subscription_ends_at=subscription["subscription_ends_at"])
    if not {"automation", "maps.reviews"}.issubset(access["capabilities"]):
        return dict(monitoring="plan")
    version = listing_replies._digest([business, "review_monitoring", result["location"], result["url"],
        result["latest"], sync, drafts, settings.get("revision"), DEFAULT_MAP_REFRESH_ESTIMATED_CREDITS])
    return dict(monitoring="available", version=version, sync=sync, drafts=drafts,
                estimated_credits=DEFAULT_MAP_REFRESH_ESTIMATED_CREDITS)


def personalize(result, preferences):
    if result.get("monitoring") == "available":
        dismissal = preferences["dismissals"].get(result["version"], "")
        if not preferences["enabled"] or dismissal == "hidden" or dismissal > datetime.now(timezone.utc).isoformat():
            result.pop("monitoring")


def enable(cursor, business, actor, result):
    """Only enable missing parts of the existing schedule. The caller owns the transaction."""
    from services.funnel_hints import Conflict
    # An existing row may also have custom news, digest or weekly schedules.
    cursor.execute("""INSERT INTO businesscardautomationsettings (business_id,created_by,updated_by)
        VALUES (%s,%s,%s) ON CONFLICT (business_id) DO NOTHING""", (business, actor, actor))
    cursor.execute("""UPDATE businesscardautomationsettings SET
        review_sync_enabled=TRUE,
        review_sync_schedule_mode=CASE WHEN review_sync_enabled THEN review_sync_schedule_mode ELSE 'interval' END,
        review_sync_interval_hours=CASE WHEN review_sync_enabled THEN review_sync_interval_hours ELSE 24 END,
        review_sync_next_run_at=CASE WHEN review_sync_enabled THEN review_sync_next_run_at ELSE NOW()+interval '24 hours' END,
        review_reply_enabled=TRUE,
        review_reply_trigger=CASE WHEN review_reply_enabled THEN review_reply_trigger ELSE 'after_review_sync' END,
        review_reply_next_run_at=CASE WHEN review_reply_enabled THEN review_reply_next_run_at ELSE NULL END,
        updated_at=NOW(),updated_by=%s
        WHERE business_id=%s AND review_sync_enabled=%s AND review_reply_enabled=%s""",
        (actor, business, result["sync"], result["drafts"]))
    if cursor.rowcount != 1:
        raise Conflict("Расписание изменилось. Проверьте настройки ещё раз.")
