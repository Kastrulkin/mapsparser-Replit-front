"""Drafts for a completed listing report. No publication, account changes or customer debit."""
from hashlib import sha256
import json
import logging
import os
import time
import uuid

from psycopg2.extras import Json

from core.review_response_utils import extract_review_response_text
from services import first_listing_report
from services.admin_map_connections import pending_yandex_access, verified_yandex_connection, yandex_cabinet_access_date


def _digest(value):
    return sha256(json.dumps(value, sort_keys=True, ensure_ascii=False).encode()).hexdigest()


def _rows(cursor, business, payload, selection=None, lock=False):
    # Keep the original batch stable even if newer reviews arrive.
    cards = payload["evidence_ids"]
    if len(cards) != 1:
        return []
    cursor.execute("""SELECT c.id,c.title,c.address,c.url,c.company_location_id::text AS location
        """ + first_listing_report._CARD + " AND c.id=%s" + (" FOR SHARE" if lock else ""),
        (business, cards[0]))
    card = cursor.fetchone()
    if not card and selection:
        # A verified price update creates a new card snapshot. Retain only pinned
        # drafts of the same original branch, not arbitrary newer listings.
        cursor.execute("""SELECT c.id,c.title,c.address,c.url,c.company_location_id::text AS location
            """ + first_listing_report._CARD + """
            AND EXISTS (SELECT 1 FROM cards original JOIN journey_actions a
              ON a.business_id=original.business_id AND a.entity_type='today_map_work'
              AND a.action_type='update_yandex_services' AND a.status='completed'
              AND a.payload_json->'offer'->>'source_card'=original.id::text
              JOIN cards proof ON proof.id::text=a.payload_json->'result_proof'->>'card'
                AND proof.business_id=original.business_id AND proof.company_location_id=original.company_location_id
              WHERE original.business_id=c.business_id AND original.id=%s
              AND original.company_location_id=c.company_location_id AND original.url=c.url
              AND (proof.id=c.id OR proof.created_at < c.created_at))
            """ + (" FOR SHARE OF c" if lock else ""), (business, cards[0]))
        card = cursor.fetchone()
    if not card or card["title"] != payload["result"]["title"] or card["address"] != payload["result"]["address"]:
        return []
    if payload["offer"].get("branch"):
        evidence = dict(id=cards[0], revision=card["url"], branch=card["title"],
                        address=card["address"], location=card["location"])
    else:
        evidence = dict(id=cards[0], revision=card["url"])
    if _digest([business, "review_first_results", [evidence]]) != payload["offer"]["version"]:
        return []
    if selection is None:
        cursor.execute(first_listing_report.REPLY_BATCH, (business,))
        selection = {str(row["id"]): row["revision"] for row in cursor.fetchall()}
    if not selection:
        return []
    cursor.execute("""SELECT r.id::text AS id,r.text,r.rating,r.source,r.author_name,
            md5(jsonb_build_array(r.text,r.rating)::text) AS revision
        FROM externalbusinessreviews r WHERE r.business_id=%s AND r.company_location_id=%s
        AND r.id=ANY(%s) AND r.is_current IS NOT FALSE AND NULLIF(BTRIM(r.response_text),'') IS NULL
        AND r.source IN ('yandex','yandex_maps','yandex_business')
        ORDER BY (r.rating BETWEEN 1 AND 3) DESC NULLS LAST,
                 COALESCE(r.published_at,r.created_at) DESC NULLS LAST, r.id""" + (" FOR SHARE" if lock else ""),
        (business, card["location"], list(selection)))
    rows = [dict(row, url=card["url"], location=card["location"]) for row in cursor.fetchall() if selection.get(row["id"]) == row["revision"]]
    if not rows:
        return []
    cursor.execute("""SELECT id::text AS draft_id,review_id::text AS review_id,status,review_text,rating,
            COALESCE(NULLIF(BTRIM(edited_text),''), BTRIM(generated_text)) AS reply
        FROM reviewreplydrafts WHERE business_id=%s AND review_id=ANY(%s) ORDER BY review_id"""
        + (" FOR UPDATE" if lock else ""), (business, [row["id"] for row in rows]))
    saved = {draft["review_id"]: draft for draft in cursor.fetchall()}
    result = []
    for row in rows:
        draft = saved.get(row["id"])
        if draft:
            if (draft["status"] not in ("draft", "generated", "pending_review", "edited", "approved")
                    or not draft["reply"] or (draft["review_text"] or "").strip() != row["text"].strip()
                    or draft["rating"] != row["rating"]):
                continue
            row.update(draft_id=draft["draft_id"], reply=draft["reply"])
        result.append(row)
    return result


def ready_batch(cursor, business, payload):
    """Pin existing replies with the report. Never generate or approve replies here."""
    expected = min(10, payload["result"]["unanswered"])
    if not expected:
        return None
    cursor.execute("""SELECT to_regclass('reviewreplydrafts') IS NOT NULL AND NOT EXISTS (
        SELECT 1 FROM journey_actions WHERE business_id=%s AND entity_type='funnel_work'
        AND action_type='review_replies') AS eligible""", (business,))
    if not cursor.fetchone()["eligible"]:
        return None
    rows = _rows(cursor, business, payload)
    if len(rows) != expected or not all(row.get("draft_id") for row in rows):
        return None
    return dict(state="ready", selection={row["id"]: row["revision"] for row in rows})


def _save(cursor, action, batch):
    cursor.execute("""UPDATE journey_actions SET payload_json=jsonb_set(payload_json,'{reply_batch}',%s)
        WHERE id=%s AND status='completed'""", (Json(batch), action))


def prepare_next(conn, generate=None):
    """Claim one completed report in the normal card worker. Never hold a transaction across inference."""
    from services import funnel_hints
    if not funnel_hints.enabled():
        return
    if generate is None:
        from services.agent_review_reply_analysis import draft_listing_replies
        generate = draft_listing_replies
    cursor = conn.cursor()
    scope = os.getenv("LOCALOS_FUNNEL_HINTS_BUSINESS_ID", "").strip()
    if scope != "*":
        pilot = os.getenv("LOCALOS_MAP_WORK_PILOT_BUSINESS_ID", "").strip()
        if not pilot or not funnel_hints.allowed_scope(pilot) or not funnel_hints._report_enabled(pilot):
            return
        scope = pilot
    cursor.execute("""SELECT a.id::text AS id,a.business_id,a.user_id,a.payload_json FROM journey_actions a
        WHERE a.entity_type='funnel_work' AND a.flow_type='work_journal' AND a.action_type='review_first_results'
          AND a.status='completed' AND a.completed_at IS NOT NULL AND a.payload_json->>'result_proof' IS NOT NULL
          AND (a.payload_json->'result'->>'unanswered')::integer>0
          AND (%s OR a.business_id=%s)
          AND (COALESCE(a.payload_json->'reply_batch'->>'state','pending') IN ('pending','preparing')
               OR (a.payload_json->'reply_batch'->>'state'='failed'
                   AND a.payload_json->'reply_batch'->>'prompt_version' IS NULL
                   AND a.payload_json->'reply_batch'->>'attempts'='3'))
          AND COALESCE((a.payload_json->'reply_batch'->>'retry_at')::double precision,0) <= extract(epoch FROM now())
          AND EXISTS (SELECT 1 FROM journey_action_events e WHERE e.action_id=a.id AND e.command='accept'
                      AND e.event_type=a.entity_type AND e.actor_id=a.user_id AND e.to_status='ready')
          AND NOT EXISTS (SELECT 1 FROM journey_actions previous WHERE previous.business_id=a.business_id
                      AND previous.entity_type='funnel_work' AND previous.action_type='review_replies')
        ORDER BY a.completed_at LIMIT 1 FOR UPDATE SKIP LOCKED""", (scope == "*", scope))
    action = cursor.fetchone()
    if not action or not funnel_hints._report_enabled(action["business_id"]):
        conn.rollback()
        return
    business = action["business_id"]
    payload = action["payload_json"]
    batch = payload.get("reply_batch", {})
    rows = _rows(cursor, business, payload, batch.get("selection"))
    batch.setdefault("selection", {row["id"]: row["revision"] for row in rows})
    needed = [row for row in rows if not row.get("draft_id")]
    if batch.get("prompt_version") is None:
        # A partially completed v1 batch may retry its missing drafts with the new prompt.
        # Preserve the original selection, edits, and bounded retry counter for subsequent ticks.
        if batch.get("attempts"):
            batch["previous_attempts"] = batch.pop("attempts")
        batch["prompt_version"] = "v2"
    if not needed or batch.get("attempts", 0) >= 3:
        batch.update(state="failed" if needed else "ready")
        _save(cursor, action["id"], batch)
        conn.commit()
        return

    lease = str(uuid.uuid4())
    batch.update(lease=lease, state="preparing", retry_at=time.time()+600, attempts=batch.get("attempts", 0)+1)
    _save(cursor, action["id"], batch)
    conn.commit()
    try:
        replies = generate(needed, business, action["user_id"], action["id"])
    except Exception:
        logging.getLogger(__name__).warning("Listing reply generation unavailable for report %s", action["id"])
        replies = {}
    cursor.execute("""SELECT payload_json FROM journey_actions WHERE id=%s AND business_id=%s
        AND status='completed' AND payload_json->'reply_batch'->>'lease'=%s FOR UPDATE""",
        (action["id"], business, lease))
    current = cursor.fetchone()
    if not current or not funnel_hints.allowed_scope(business):
        conn.rollback()
        return
    rows = _rows(cursor, business, current["payload_json"], batch["selection"], lock=True)
    missing = False
    used = {row["reply"] for row in rows if row.get("draft_id")}
    for row in rows:
        if row.get("draft_id"):
            continue
        reply = replies.get(row["id"])
        if not reply or reply in used:
            missing = True
            continue
        used.add(reply)
        cursor.execute("""INSERT INTO reviewreplydrafts
            (id,business_id,review_id,user_id,source,rating,author_name,review_text,generated_text,
            status,tone,prompt_key,prompt_version,created_at,updated_at)
            VALUES (%s,%s,%s,%s,%s,%s,%s,%s,%s,'draft','professional','listing_report','v2',NOW(),NOW())
            ON CONFLICT (review_id) DO NOTHING""",
            (str(uuid.uuid4()),business,row["id"],action["user_id"],row["source"],row["rating"],
             row["author_name"],row["text"],reply))
    batch.pop("lease")
    batch.update(state=("pending" if batch["attempts"] < 3 else "failed") if missing else "ready",
                 retry_at=time.time()+60*batch["attempts"])
    _save(cursor, action["id"], batch)
    conn.commit()


def view(cursor, business, payload, lock=False):
    batch = payload.get("reply_batch", {})
    state = batch.get("state", "pending")
    if not batch.get("selection"):
        return dict(state=state, items=[])
    rows = _rows(cursor, business, payload, batch["selection"], lock)
    items = [dict(id=row["id"], draft_id=row["draft_id"], text=row["text"], rating=row["rating"],
                  reply=row["reply"]) for row in rows if row.get("draft_id")]
    access = bool(rows and (yandex_cabinet_access_date(rows[0]["url"])
                           or verified_yandex_connection(cursor, business, rows[0]["url"])))
    pending = pending_yandex_access(cursor, business, rows[0]["url"], for_replies=True) if rows and not access else None
    return dict(state=state, items=items, access=access, pending_access=pending,
                version=_digest([business, payload["result_proof"], items, access, pending,
                                 rows[0]["location"] if rows else None]))


def welcome_batch(cursor, business, user_id, check_id, *, lock=False):
    """Re-read the exact welcome drafts. No synthetic report, generation or approval on open."""
    from services import registration_map_onboarding
    job = registration_map_onboarding._job(cursor, business, user_id, lock=lock)
    if (not job or not check_id or str(job["id"]) != check_id
            or job["status"] not in ("done", "completed")):
        return None
    card = registration_map_onboarding.registration_card(cursor, job, lock=lock)
    if not card or (card["metadata"].get("registration_details") or {}).get("status") not in ("ready", "partial"):
        return None
    location = str(job["company_location_id"])
    if lock:
        cursor.execute("""SELECT business_id FROM initial_business_setups
            WHERE business_id=%s AND NOT provisional FOR SHARE""", (business,))
        cursor.execute("""SELECT r.id FROM externalbusinessreviews r JOIN reviewreplydrafts d
            ON d.business_id=r.business_id AND d.review_id=r.id
            WHERE r.business_id=%s AND r.company_location_id=%s
              AND r.source IN ('yandex','yandex_maps','yandex_business') AND r.is_current IS NOT FALSE
              AND NULLIF(BTRIM(r.response_text),'') IS NULL ORDER BY r.id FOR SHARE OF r,d""",
            (business, location))
    analysis = registration_map_onboarding._registration_analysis(cursor, job, True)
    if not analysis or analysis["working"] or not analysis["replies"]:
        return None
    items = [dict(item, id=str(item["id"])) for item in analysis["replies"]]
    access = bool(yandex_cabinet_access_date(job["url"]) or verified_yandex_connection(cursor, business, job["url"]))
    pending = None if access else pending_yandex_access(cursor, business, job["url"], for_replies=True)
    branch = job.get("branch_name") or ""
    address = job.get("branch_address") or ""
    version = _digest([business, check_id, str(card["id"]), location, str(job["external_profile_id"]),
                       job["url"], branch, address, items, access, pending])
    return dict(items=items, state="ready", version=version, access=access, pending_access=pending, location=location,
                branch=branch, address=address, url=job["url"])


def publication(cursor, business, command, user_id=None):
    """Lock and snapshot only the exact visible replies selected for human publication."""
    from services.funnel_hints import Conflict
    from services import review_followup
    selected = command.get("selected")
    remaining = command.get("remaining") is True
    if (not isinstance(selected, list) or not 1 <= len(selected) <= (100 if remaining or command.get("registration_id") else 10)
            or not all(isinstance(key, str) for key in selected) or len(set(selected)) != len(selected)):
        raise ValueError("Выберите ответы для публикации.")
    check_id = command.get("registration_id")
    if remaining:
        followup = review_followup.current(cursor, business, lock=True, include_scheduled=True)
        if check_id is not None or not followup or not followup.get("batch"):
            raise Conflict("Список отзывов изменился. Проверьте оставшиеся ответы.")
        data = dict(followup["batch"], location=followup["location"], branch=followup["branch"],
                    address=followup["address"], url=followup["url"])
    elif check_id is not None:
        data = welcome_batch(cursor, business, user_id, check_id, lock=True)
        if not data:
            raise Conflict("Откройте актуальный результат проверки филиала.")
    else:
        cursor.execute("""SELECT payload_json FROM journey_actions WHERE business_id=%s
            AND entity_type='funnel_work' AND action_type='review_first_results'
            AND status='completed' AND completed_at IS NOT NULL AND payload_json->>'result_proof' IS NOT NULL
            ORDER BY completed_at DESC LIMIT 1 FOR UPDATE""", (business,))
        row = cursor.fetchone()
        if not row:
            raise Conflict("Разбор недоступен.")
        payload = row["payload_json"]
        data = view(cursor, business, payload, lock=True)
        cursor.execute("SELECT company_location_id::text AS location,url FROM cards WHERE business_id=%s AND id=%s",
                       (business, payload["evidence_ids"][0]))
        card = cursor.fetchone()
        data.update(location=card["location"], url=card["url"], branch=payload["result"]["title"],
                    address=payload["result"]["address"])
    items = [item for item in data["items"] if item["id"] in selected]
    if (not data.get("version") or data["version"] != command.get("version")
            or len(items) != len(selected) or data["state"] not in ("ready","failed")):
        raise Conflict("Отзывы, тексты или доступ изменились. Проверьте ответы ещё раз.")
    offer = dict(kind="review_replies", stage="first_assignment", publication=True, count=len(items),
                 version=_digest([data["version"],sorted(selected)]), platform="yandex_maps",
                 branch=data["branch"], address=data["address"], access=data["access"],
                 listing_url=data["url"])
    if data.get("pending_access"):
        offer["pending_access"] = data["pending_access"]
    elif not data["access"]:
        offer["confirmation"] = confirmation_choice(command)
    return dict(offer=offer, evidence_ids=[item["id"] for item in items], approved_replies=items,
                location=data["location"], registration_id=check_id)


def confirmation_choice(command):
    choice = command.get("confirmation", "arrange")
    if choice not in ("ready", "arrange", "self"):
        raise ValueError("Выберите способ подтверждения доступа.")
    return choice


def verified_ids(cursor, business, action, payload, *, lock=False):
    """A manual local flag is insufficient. Require an owner response from a subsequent sync."""
    items = payload["approved_replies"]
    cursor.execute("""SELECT r.id::text AS id,r.text,r.rating,r.response_text,r.raw_payload
        FROM externalbusinessreviews r JOIN journey_actions a ON a.business_id=r.business_id AND a.id=%s
        WHERE r.business_id=%s AND r.company_location_id=%s AND r.id=ANY(%s) AND r.is_current IS NOT FALSE
          AND r.source IN ('yandex','yandex_maps','yandex_business')
          AND EXISTS (SELECT 1 FROM journey_action_events e WHERE e.action_id=a.id
              AND e.actor_id=a.user_id AND e.event_type=a.entity_type AND e.command='accept'
              AND e.to_status='ready' AND e.occurred_at<=r.last_seen_at)""" + (" FOR SHARE OF r" if lock else ""),
        (action, business, payload["location"], [item["id"] for item in items]))
    actual = {}
    for row in cursor.fetchall():
        raw = first_listing_report._metadata(row["raw_payload"])
        reply = raw.get("ownerReplyText") or extract_review_response_text(raw)
        if reply and isinstance(reply, str) and reply.strip() == (row["response_text"] or "").strip():
            actual[row["id"]] = (row["text"], row["rating"], reply.strip())
    return {item["id"] for item in items
            if actual.get(item["id"]) == (item["text"], item["rating"], item["reply"])}


def published(cursor, business, action, payload):
    items = payload["approved_replies"]
    return bool(items) and len(verified_ids(cursor, business, action, payload, lock=True)) == len(items)
