"""Owner-facing status of the first Yandex check started by registration."""

import json
import logging
import os
import uuid

from psycopg2.extras import Json

from core.parsing_runtime_config import REGISTRATION_YANDEX_SOURCE
from parsequeue_status import STATUS_AWAITING_REGISTRATION_EMAIL
from services.registration_business_lookup import _map_identity


logger = logging.getLogger(__name__)


def claim_registration_job(cursor, email):
    """Use the same queue and locks while keeping the pilot worker scoped."""
    cursor.execute("SELECT to_regclass('initial_business_setups') AS present")
    marker = """ OR EXISTS (SELECT 1 FROM initial_business_setups s
                             WHERE s.business_id=b.id AND s.data->>'branch_workspace_pilot'='true' AND NOT s.provisional)""" if cursor.fetchone()["present"] else ""
    cursor.execute(
        f"""WITH next_job AS (
            SELECT q.id, q.status
            FROM parsequeue q
            JOIN users u ON u.id=q.user_id AND u.is_verified IS TRUE
            JOIN businesses b ON b.id=q.business_id AND b.owner_id=u.id
            WHERE (lower(u.email)=%s{marker}) AND b.is_active IS NOT FALSE
              AND q.source=%s AND q.task_type='parse_card'
              AND q.company_location_id IS NOT NULL AND q.external_profile_id IS NOT NULL
              AND q.created_at > CURRENT_TIMESTAMP - INTERVAL '14 days'
              AND EXISTS (SELECT 1 FROM businessmaplinks m
                          WHERE m.business_id=b.id AND m.map_type='yandex' AND m.url=q.url)
              AND ((q.status='pending' AND (q.retry_after IS NULL OR q.retry_after<=CURRENT_TIMESTAMP))
                   OR (q.status='processing' AND q.updated_at<CURRENT_TIMESTAMP-INTERVAL '15 minutes'))
            ORDER BY q.created_at, q.id LIMIT 1 FOR UPDATE OF q SKIP LOCKED
        )
        UPDATE parsequeue q SET status='processing', updated_at=CURRENT_TIMESTAMP
        FROM next_job WHERE q.id=next_job.id RETURNING q.*, next_job.status AS selected_status""",
        (email, REGISTRATION_YANDEX_SOURCE),
    )
    return cursor.fetchone()


def save_registration_snapshot(cursor, job, card):
    """Save the overview and finish the same job atomically."""
    cursor.execute(
        """SELECT b.id FROM parsequeue q JOIN businesses b ON b.id=q.business_id AND b.owner_id=q.user_id
           WHERE q.id=%s AND q.business_id=%s AND q.source=%s AND q.status='processing'
             AND q.user_id=%s AND q.url=%s
           FOR UPDATE OF q, b""",
        (job["id"], job["business_id"], REGISTRATION_YANDEX_SOURCE, job["user_id"], job["url"]),
    )
    if not cursor.fetchone():
        return False

    cursor.execute(
        """SELECT COALESCE(MAX(version),0)+1 AS version, NOT COALESCE(bool_or(is_latest),FALSE) AS is_latest
           FROM cards WHERE business_id=%s""",
        (job["business_id"],),
    )
    version = cursor.fetchone()
    details = {"registration_check_id": job["id"], "snapshot_type": "metrics_update"}
    if "reviews_count" in card:
        details["reviews_count_verified"] = True
    pilot = has_workspace_marker(cursor, job["business_id"])
    products = service_items(card.get("products") or card.get("services")) if pilot else []
    cursor.execute(
        """INSERT INTO cards (id,business_id,url,title,address,rating,reviews_count,categories,overview,products,
                              company_location_id,external_profile_id,version,is_latest,created_at)
           VALUES (%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,CURRENT_TIMESTAMP)""",
        (
            str(uuid.uuid4()), job["business_id"], job["url"], card["title"], card["address"],
            card["rating"] or None, card.get("reviews_count"), Json(card["categories"]), Json(details),
            Json(products) if products else None, job["company_location_id"], job["external_profile_id"], version["version"], version["is_latest"],
        ),
    )
    cursor.execute(
        """UPDATE parsequeue SET status='completed', updated_at=CURRENT_TIMESTAMP,
               error_message=NULL, warnings=NULL, retry_after=NULL WHERE id=%s""",
        (job["id"],),
    )
    if pilot:
        _prepare_initial_review(cursor, job, {**card, "products": products})
    return True


def has_workspace_marker(cursor, business_id):
    if os.getenv("LOCALOS_INITIAL_SETUP_ENABLED", "").lower() not in ("1", "true", "yes"):
        return False
    cursor.execute("SELECT to_regclass('initial_business_setups') AS present")
    if not cursor.fetchone()["present"]:
        return False
    cursor.execute(
        """SELECT 1 FROM initial_business_setups
           WHERE business_id=%s AND data->>'branch_workspace_pilot'='true' AND NOT provisional""",
        (business_id,),
    )
    return bool(cursor.fetchone())


def service_items(value):
    if isinstance(value, str):
        try:
            value = json.loads(value)
        except ValueError:
            return []
    if isinstance(value, dict):
        return [{"category": category, "items": items} for category, items in value.items() if isinstance(items, list)]
    return value if isinstance(value, list) else []


def _prepare_initial_review(cursor, job, card):
    if os.getenv("LOCALOS_INITIAL_SETUP_ENABLED", "").lower() not in ("1", "true", "yes"):
        return
    cursor.execute("SAVEPOINT registration_setup_draft")
    try:
        from services.initial_business_setup import adopt_registration_check
        adopt_registration_check(cursor, job, card)
    except Exception:
        cursor.execute("ROLLBACK TO SAVEPOINT registration_setup_draft")
        logger.exception("Unable to add the first map snapshot to initial setup")
    finally:
        cursor.execute("RELEASE SAVEPOINT registration_setup_draft")


def _job(cursor, business_id, user_id, *, lock=False):
    cursor.execute(
        """
        SELECT q.id, q.business_id, q.status, q.url, q.created_at, q.updated_at,
               COALESCE(NULLIF(TRIM(l.display_name), ''), c.canonical_name) AS branch_name,
               l.city AS branch_city, l.address AS branch_address,
               q.company_location_id, q.external_profile_id,
               q.updated_at <= CURRENT_TIMESTAMP - INTERVAL '30 seconds' AS can_retry
        FROM parsequeue q
        JOIN businesses b ON b.id = q.business_id
        LEFT JOIN company_locations l ON l.id = q.company_location_id
        LEFT JOIN companies c ON c.id = l.company_id
        WHERE q.business_id = %s AND q.user_id = %s AND q.user_id = b.owner_id
          AND b.is_active IS NOT FALSE AND q.source = %s AND q.task_type = 'parse_card'
          AND q.company_location_id IS NOT NULL AND q.external_profile_id IS NOT NULL
          AND q.status <> %s AND q.created_at > CURRENT_TIMESTAMP - INTERVAL '14 days'
          AND EXISTS (SELECT 1 FROM businessmaplinks m
                      WHERE m.business_id = q.business_id AND m.map_type = 'yandex' AND m.url = q.url)
        ORDER BY q.created_at DESC, q.id DESC LIMIT 1
        """ + (" FOR UPDATE OF q" if lock else ""),
        (business_id, user_id, REGISTRATION_YANDEX_SOURCE, STATUS_AWAITING_REGISTRATION_EMAIL),
    )
    row = cursor.fetchone()
    return row if row and _map_identity(row["url"]) else None


def registration_card(cursor, job, *, lock=False):
    cursor.execute(
        """
        SELECT id, reviews_count, products, overview::jsonb AS metadata FROM cards
        WHERE business_id = %s AND url = %s
          AND company_location_id = %s AND external_profile_id = %s
          AND created_at >= %s AND overview::jsonb ->> 'registration_check_id' = %s
        ORDER BY created_at DESC LIMIT 1
        """ + (" FOR UPDATE" if lock else ""),
        (job["business_id"], job["url"], job["company_location_id"], job["external_profile_id"],
         job["created_at"], job["id"]),
    )
    return cursor.fetchone()


def _snapshot(cursor, job):
    row = registration_card(cursor, job)
    if not row:
        return None
    metadata = row["metadata"]
    result = {}
    details = metadata.get("registration_details")
    if details:
        state = details["status"]
        if state == "running":
            cursor.execute("""SELECT 1 FROM operator_async_jobs WHERE id=%s AND business_id=%s
                              AND kind='initial_setup_reviews' AND status IN ('queued','running')""",
                           (details["job_id"], job["business_id"]))
            if not cursor.fetchone():
                state = "partial"
        result.update(details_status=state, review_texts=details["review_texts"])
    if isinstance(row["reviews_count"], int) and (row["reviews_count"] > 0 or metadata.get("reviews_count_verified") is True):
        result["reviews"] = row["reviews_count"]
    services = 0
    for entry in service_items(row["products"]):
        if not isinstance(entry, dict):
            continue
        items = entry.get("items")
        if isinstance(items, list):
            services += sum(1 for item in items if isinstance(item, dict) and (item.get("name") or item.get("title")))
        elif entry.get("name") or entry.get("title"):
            services += 1
    if services:
        result["services"] = services
    return result


def status(cursor, business_id, user_id):
    job = _job(cursor, business_id, user_id)
    if not job:
        return None
    report = {"id": job["id"], "business_id": job["business_id"], "updated_at": job["updated_at"].isoformat(),
              "listing_url": job["url"]}
    if job["branch_name"] and job["branch_address"]:
        report["branch"] = {
            "name": job["branch_name"], "city": job["branch_city"] or "", "address": job["branch_address"],
        }
    if job["status"] in {"pending", "processing", "queued", "running"}:
        return {**report, "status": "running"}
    if job["status"] in {"completed", "done"}:
        result = _snapshot(cursor, job)
        if result is not None:
            return {**report, "status": "completed", "result": result}
    if job["status"] in {"error", "failed", "completed", "done"}:
        return {**report, "status": "failed"}
    return {**report, "status": "blocked"}


def retry(cursor, business_id, user_id):
    job = _job(cursor, business_id, user_id, lock=True)
    if not job:
        return "not_found"
    if job["status"] in {"pending", "processing", "queued", "running"}:
        return "running"
    missing_result = job["status"] in {"completed", "done"} and _snapshot(cursor, job) is None
    if (job["status"] not in {"error", "failed"} and not missing_result) or not job["can_retry"]:
        return "retry_unavailable"
    cursor.execute(
        """UPDATE parsequeue SET status = 'pending', retry_after = NULL, error_message = NULL,
               warnings = NULL, captcha_required = 0, captcha_url = NULL, captcha_session_id = NULL,
               captcha_started_at = NULL, captcha_status = NULL, resume_requested = 0,
               updated_at = CURRENT_TIMESTAMP
           WHERE id = %s""",
        (job["id"],),
    )
    return "running"
