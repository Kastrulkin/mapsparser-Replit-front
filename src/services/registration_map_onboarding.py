"""Owner-facing status of the first Yandex check started by registration."""

import json
import uuid

from psycopg2.extras import Json

from core.parsing_runtime_config import REGISTRATION_YANDEX_SOURCE
from parsequeue_status import STATUS_AWAITING_REGISTRATION_EMAIL
from services.registration_business_lookup import _map_identity


def claim_registration_job(cursor, email):
    """Use the same queue and locks while keeping the pilot worker scoped."""
    cursor.execute(
        """WITH next_job AS (
            SELECT q.id, q.status
            FROM parsequeue q
            JOIN users u ON u.id=q.user_id AND u.is_verified IS TRUE
            JOIN businesses b ON b.id=q.business_id AND b.owner_id=u.id
            WHERE lower(u.email)=%s AND b.is_active IS NOT FALSE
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
    cursor.execute(
        """INSERT INTO cards (id,business_id,url,title,address,rating,reviews_count,categories,overview,
                              company_location_id,external_profile_id,version,is_latest,created_at)
           VALUES (%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,CURRENT_TIMESTAMP)""",
        (
            str(uuid.uuid4()), job["business_id"], job["url"], card["title"], card["address"],
            card["rating"] or None, card.get("reviews_count"), Json(card["categories"]), Json(details),
            job["company_location_id"], job["external_profile_id"], version["version"], version["is_latest"],
        ),
    )
    cursor.execute(
        """UPDATE parsequeue SET status='completed', updated_at=CURRENT_TIMESTAMP,
               error_message=NULL, warnings=NULL, retry_after=NULL WHERE id=%s""",
        (job["id"],),
    )
    return True


def _job(cursor, business_id, user_id, *, lock=False):
    cursor.execute(
        """
        SELECT q.id, q.business_id, q.status, q.url, q.created_at, q.updated_at,
               q.company_location_id, q.external_profile_id,
               q.updated_at <= CURRENT_TIMESTAMP - INTERVAL '30 seconds' AS can_retry
        FROM parsequeue q
        JOIN businesses b ON b.id = q.business_id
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


def _snapshot(cursor, job):
    cursor.execute(
        """
        SELECT reviews_count, products, overview::jsonb->'reviews_count_verified' AS reviews_count_verified FROM cards
        WHERE business_id = %s AND url = %s
          AND company_location_id = %s AND external_profile_id = %s
          AND created_at >= %s AND overview::jsonb ->> 'registration_check_id' = %s
        ORDER BY created_at DESC LIMIT 1
        """,
        (job["business_id"], job["url"], job["company_location_id"], job["external_profile_id"],
         job["created_at"], job["id"]),
    )
    row = cursor.fetchone()
    if not row:
        return None
    products = row["products"]
    if isinstance(products, str):
        try:
            products = json.loads(products)
        except ValueError:
            products = None
    result = {}
    if isinstance(row["reviews_count"], int) and (row["reviews_count"] > 0 or row["reviews_count_verified"] is True):
        result["reviews"] = row["reviews_count"]
    if isinstance(products, list):
        service_count = sum(
            len(group["items"]) for group in products
            if isinstance(group, dict) and isinstance(group.get("items"), list)
        )
        if service_count:
            result["services"] = service_count
    return result


def status(cursor, business_id, user_id):
    job = _job(cursor, business_id, user_id)
    if not job:
        return None
    report = {"id": job["id"], "updated_at": job["updated_at"].isoformat(), "listing_url": job["url"]}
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
