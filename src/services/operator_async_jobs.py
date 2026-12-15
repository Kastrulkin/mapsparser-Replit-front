from __future__ import annotations

import json
import os
import threading
import uuid
from datetime import datetime, timezone
from typing import Any


JOB_STATUSES = {"queued", "running", "waiting_for_review", "completed", "failed", "cancelled"}
TERMINAL_JOB_STATUSES = {"completed", "failed", "cancelled"}
RETRYABLE_JOB_KINDS = {
    "audio_transcription", "audio_speech", "voice_receive", "voice_execute",
    "content_plan_generate", "content_plan_revision", "content_plan_network_renewal",
    "content_draft_generate",
    "finance_document_recognize",
    "finance_crm_sync",
    "diagnostics_retry", "partner_copy_prepare", "outreach_mail_preview",
    "partner_search_drafts",
}
CANCELLABLE_JOB_KINDS = {
    "audio_transcription", "audio_speech", "voice_receive", "voice_execute",
    "content_plan_generate", "content_plan_revision", "content_plan_network_renewal",
    "content_draft_generate",
    "finance_document_recognize",
    "finance_crm_sync",
    "partner_search_drafts", "outreach_mail_preview",
}
OPERATOR_JOB_LEASE_SECONDS = max(30, int(os.getenv("OPERATOR_ASYNC_JOB_LEASE_SECONDS", "300")))
OPERATOR_JOB_HEARTBEAT_SECONDS = max(5, int(os.getenv("OPERATOR_ASYNC_JOB_HEARTBEAT_SECONDS", "30")))


def _row(cursor: Any, value: Any) -> dict[str, Any]:
    if value is None:
        return {}
    if isinstance(value, dict):
        return dict(value)
    if hasattr(value, "keys"):
        return dict(value)
    columns = [item[0] for item in (getattr(cursor, "description", None) or [])]
    return {columns[index]: value[index] for index in range(min(len(columns), len(value)))}


def _json(value: Any, fallback: Any) -> Any:
    if isinstance(value, (dict, list)):
        return value
    if isinstance(value, str):
        try:
            return json.loads(value)
        except Exception:
            return fallback
    return fallback


def _iso(value: Any) -> Any:
    return value.isoformat() if hasattr(value, "isoformat") else value


def _scope_allows(scope: dict[str, Any], business_id: str) -> bool:
    if scope.get("kind") == "platform":
        return True
    return business_id in {str(item) for item in scope.get("business_ids") or []}


def _public_job(row: dict[str, Any]) -> dict[str, Any]:
    status = str(row.get("status") or "queued")
    kind = str(row.get("kind") or "operator_job")
    return {
        "id": str(row.get("id") or ""),
        "action_id": str(row.get("action_id") or "") or None,
        "business_id": str(row.get("business_id") or "") or None,
        "kind": kind,
        "status": status,
        "progress": max(0, min(100, int(row.get("progress") or 0))),
        "stage": str(row.get("stage") or ""),
        "result": _json(row.get("result_json"), {}),
        "error": str(row.get("error_text") or "") or None,
        "attempt_count": int(row.get("attempt_count") or 0),
        "max_attempts": int(row.get("max_attempts") or 0),
        "started_at": _iso(row.get("created_at")),
        "updated_at": _iso(row.get("updated_at")),
        "completed_at": _iso(row.get("completed_at")),
        "terminal": status in TERMINAL_JOB_STATUSES,
        "execution_status": status,
        "delivery_status": _json(row.get("result_json"), {}).get("delivery_status", "pending" if kind in {"voice_receive", "voice_execute"} else "not_applicable"),
        "available_actions": [
            *(["retry"] if status == "failed" and kind in RETRYABLE_JOB_KINDS else []),
            *(["cancel"] if status in {"queued", "running", "waiting_for_review"} and kind in CANCELLABLE_JOB_KINDS else []),
        ],
    }


def create_operator_async_job(
    cursor: Any,
    *,
    user_id: str,
    action_id: str | None,
    business_id: str,
    kind: str,
    payload: dict[str, Any],
    idempotency_key: str,
    stage: str,
    max_attempts: int = 3,
    next_attempt_at: datetime | None = None,
) -> dict[str, Any]:
    job_id = str(uuid.uuid4())
    if kind == 'initial_setup_complete':
        # A new setup request can include the regional pass. Old saved drafts
        # must not be bulk-resubmitted just because the release is installed.
        payload = dict(payload, include_service_demand=True)
    cursor.execute(
        """
        INSERT INTO operator_async_jobs (
            id, action_id, user_id, business_id, kind, status, progress, stage,
            payload_json, idempotency_key, max_attempts, next_attempt_at
        )
        VALUES (%s, %s, %s, %s, %s, 'queued', 0, %s, %s::jsonb, %s, %s, COALESCE(%s, NOW()))
        ON CONFLICT (user_id, idempotency_key)
        DO UPDATE SET updated_at = operator_async_jobs.updated_at
        RETURNING *
        """,
        (
            job_id,
            action_id,
            user_id,
            business_id or None,
            kind,
            stage,
            json.dumps(payload, ensure_ascii=False, default=str),
            idempotency_key,
            max(1, min(10, int(max_attempts))),
            next_attempt_at,
        ),
    )
    return _public_job(_row(cursor, cursor.fetchone()))


def load_operator_async_job(
    cursor: Any,
    *,
    job_id: str,
    user_id: str,
    scope: dict[str, Any],
    is_superadmin: bool = False,
) -> dict[str, Any] | None:
    cursor.execute("SELECT * FROM operator_async_jobs WHERE id = %s AND (payload_json->'team_task_delivery') IS NULL", (job_id,))
    row = _row(cursor, cursor.fetchone())
    if not row:
        return None
    business_id = str(row.get("business_id") or "")
    owns_job = str(row.get("user_id") or "") == user_id
    if not owns_job and not (is_superadmin and scope.get("kind") == "platform"):
        return None
    if business_id and not _scope_allows(scope, business_id):
        return None
    return _public_job(row)


def list_operator_async_jobs(
    cursor: Any,
    *,
    user_id: str,
    scope: dict[str, Any],
    is_superadmin: bool = False,
    status: str = "",
    cursor_value: str = "",
    limit: int = 25,
) -> dict[str, Any]:
    clean_limit = max(1, min(100, int(limit)))
    clauses = ["(job.payload_json->'team_task_delivery') IS NULL"]
    params: list[Any] = []
    if not (is_superadmin and scope.get("kind") == "platform"):
        clauses.append("job.user_id = %s")
        params.append(user_id)
    business_ids = [str(item) for item in scope.get("business_ids") or [] if str(item)]
    if scope.get("kind") != "platform":
        clauses.append("job.business_id = ANY(%s)")
        params.append(business_ids)
    if status in JOB_STATUSES:
        clauses.append("job.status = %s")
        params.append(status)
    if cursor_value:
        try:
            cursor_time = datetime.fromisoformat(cursor_value.replace("Z", "+00:00"))
        except ValueError:
            cursor_time = None
        if cursor_time:
            clauses.append("job.updated_at < %s")
            params.append(cursor_time)
    params.append(clean_limit + 1)
    cursor.execute(
        f"""
        SELECT job.*
        FROM operator_async_jobs job
        WHERE {' AND '.join(clauses)}
        ORDER BY job.updated_at DESC, job.id DESC
        LIMIT %s
        """,
        tuple(params),
    )
    rows = [_row(cursor, item) for item in (cursor.fetchall() or [])]
    has_more = len(rows) > clean_limit
    page = rows[:clean_limit]
    next_cursor = _iso(page[-1].get("updated_at")) if has_more and page else None
    counts = {key: 0 for key in JOB_STATUSES}
    for item in page:
        item_status = str(item.get("status") or "queued")
        counts[item_status] = counts.get(item_status, 0) + 1
    return {
        "scope": scope,
        "items": [_public_job(item) for item in page],
        "counts": counts,
        "cursor": next_cursor,
        "as_of": datetime.now(timezone.utc).isoformat(),
        "freshness": "live",
        "data_warnings": [],
        "available_actions": ["open", "retry", "cancel"],
        "filters": {"statuses": sorted(JOB_STATUSES)},
    }


def retry_operator_async_job(
    cursor: Any,
    *,
    job_id: str,
    user_id: str,
    scope: dict[str, Any],
    is_superadmin: bool = False,
    renew_partner_copy_attempts: bool = False,
) -> dict[str, Any] | None:
    cursor.execute(
        """
        SELECT job.*, action.external_effects, action.idempotency_key AS action_idempotency_key
        FROM operator_async_jobs job
        LEFT JOIN operatoractions action ON action.id = job.action_id
        WHERE job.id = %s
        FOR UPDATE OF job
        """,
        (job_id,),
    )
    row = _row(cursor, cursor.fetchone())
    if not row:
        return None
    business_id = str(row.get("business_id") or "")
    owns_job = str(row.get("user_id") or "") == user_id
    if not owns_job and not (is_superadmin and scope.get("kind") == "platform"):
        return None
    if business_id and not _scope_allows(scope, business_id):
        return None
    if str(row.get("status") or "") != "failed" or str(row.get("kind") or "") not in RETRYABLE_JOB_KINDS:
        return {**_public_job(row), "blocked_reason": "retry_not_available"}
    if bool(row.get("external_effects")) and not str(row.get("action_idempotency_key") or ""):
        return {**_public_job(row), "blocked_reason": "idempotency_key_required"}
    exhausted = int(row.get("attempt_count") or 0) >= int(row.get("max_attempts") or 0)
    renew = exhausted and renew_partner_copy_attempts and row.get("kind") == "partner_copy_prepare"
    if exhausted and not renew:
        return {**_public_job(row), "blocked_reason": "retry_limit_reached"}
    cursor.execute(
        """
        UPDATE operator_async_jobs
        SET status = 'queued', progress = 0, stage = 'Повтор поставлен в очередь',
            error_text = NULL, next_attempt_at = NOW(), completed_at = NULL, lease_token = NULL,
            attempt_count = CASE WHEN %s THEN 0 ELSE attempt_count END,
            result_json = CASE WHEN kind IN ('partner_search_drafts', 'partner_copy_prepare') THEN '{}'::jsonb ELSE result_json END,
            updated_at = NOW()
        WHERE id = %s
        RETURNING *
        """,
        (renew, job_id),
    )
    return _public_job(_row(cursor, cursor.fetchone()))


def cancel_operator_async_job(
    cursor: Any,
    *,
    job_id: str,
    user_id: str,
    scope: dict[str, Any],
    is_superadmin: bool = False,
) -> dict[str, Any] | None:
    cursor.execute("SELECT * FROM operator_async_jobs WHERE id = %s FOR UPDATE", (job_id,))
    row = _row(cursor, cursor.fetchone())
    if not row:
        return None
    business_id = str(row.get("business_id") or "")
    owns_job = str(row.get("user_id") or "") == user_id
    if not owns_job and not (is_superadmin and scope.get("kind") == "platform"):
        return None
    if business_id and not _scope_allows(scope, business_id):
        return None
    if str(row.get("status") or "") not in {"queued", "running", "waiting_for_review"} or str(row.get("kind") or "") not in CANCELLABLE_JOB_KINDS:
        return {**_public_job(row), "blocked_reason": "cancel_not_available"}
    cursor.execute(
        """
        UPDATE operator_async_jobs
        SET status = 'cancelled', progress = 100, stage = 'Остановлено',
            completed_at = NOW(), lease_token = NULL, updated_at = NOW()
        WHERE id = %s
        RETURNING *
        """,
        (job_id,),
    )
    return _public_job(_row(cursor, cursor.fetchone()))


def claim_next_operator_async_job(cursor: Any, *, background: bool = False, background_only: bool = False) -> dict[str, Any] | None:
    lease_token = str(uuid.uuid4())
    cursor.execute(
        """
        SELECT *
        FROM operator_async_jobs
        WHERE status = 'queued'
          AND (%s OR kind NOT IN ('disk_import_scan','disk_import_file','setup_content_photos'))
          AND (NOT %s OR kind IN ('disk_import_scan','disk_import_file','setup_content_photos'))
          AND (next_attempt_at IS NULL OR next_attempt_at <= NOW())
          AND (kind NOT IN ('initial_setup_draft', 'initial_setup_reviews')
            OR (kind='initial_setup_reviews' AND payload_json->>'network_import'='true') OR NOT EXISTS (
            SELECT 1 FROM operator_async_jobs source_job
            WHERE source_job.business_id = operator_async_jobs.business_id
              AND source_job.kind = 'initial_setup_source'
              AND source_job.status IN ('queued', 'running')
          ))
        ORDER BY CASE WHEN kind IN ('disk_import_scan','disk_import_file') THEN
          COALESCE((SELECT MAX(previous.updated_at) FROM operator_async_jobs previous
            WHERE previous.business_id=operator_async_jobs.business_id
            AND previous.kind IN ('disk_import_scan','disk_import_file')
            AND previous.status IN ('running','completed','failed')), created_at)
          ELSE created_at END, CASE WHEN kind='disk_import_scan' THEN 0 ELSE 1 END, created_at
        FOR UPDATE SKIP LOCKED
        LIMIT 1
        """,
        (background, background_only),
    )
    row = _row(cursor, cursor.fetchone())
    if not row:
        return None
    cursor.execute(
        """
        UPDATE operator_async_jobs
        SET status = 'running', progress = GREATEST(progress, 5), stage = 'LocalOS начал работу',
            attempt_count = attempt_count + 1, heartbeat_at = NOW(), lease_token = %s, updated_at = NOW()
        WHERE id = %s
        RETURNING *
        """,
        (lease_token, row.get("id")),
    )
    claimed = _row(cursor, cursor.fetchone())
    claimed["payload_json"] = _json(claimed.get("payload_json"), {})
    return claimed


def recover_stale_operator_async_jobs(cursor: Any, *, limit: int = 50) -> int:
    """Return expired leases to the queue without waiting on a live job lock."""
    cursor.execute(
        """
        WITH stale_jobs AS (
            SELECT id
            FROM operator_async_jobs
            WHERE status = 'running'
              AND heartbeat_at < NOW() - (%s * INTERVAL '1 second')
            ORDER BY heartbeat_at ASC
            FOR UPDATE SKIP LOCKED
            LIMIT %s
        )
        UPDATE operator_async_jobs job
        SET status = CASE WHEN job.attempt_count < job.max_attempts THEN 'queued' ELSE 'failed' END,
            progress = CASE WHEN job.attempt_count < job.max_attempts THEN job.progress ELSE 100 END,
            stage = CASE WHEN job.attempt_count < job.max_attempts THEN 'Исполнитель перезапущен' ELSE 'Нужно внимание' END,
            error_text = CASE
                WHEN job.attempt_count < job.max_attempts THEN 'worker heartbeat expired; retry scheduled'
                ELSE 'worker heartbeat expired; retry limit reached'
            END,
            next_attempt_at = CASE WHEN job.attempt_count < job.max_attempts THEN NOW() ELSE NULL END,
            completed_at = CASE WHEN job.attempt_count < job.max_attempts THEN NULL ELSE NOW() END,
            lease_token = NULL,
            updated_at = NOW()
        FROM stale_jobs
        WHERE job.id = stale_jobs.id
        RETURNING job.*
        """,
        (OPERATOR_JOB_LEASE_SECONDS, max(1, min(int(limit), 500))),
    )
    recovered = max(0, int(getattr(cursor, "rowcount", 0) or 0))
    for item in (cursor.fetchall() if hasattr(cursor, "fetchall") else []) or []:
        row = _row(cursor, item)
        if row.get("kind") == "outreach_continue" and row.get("status") == "failed" and (row.get("result_json") or {}).get("agent_run_id"):
            from services.agent_outreach_continuation import terminate
            terminate(cursor, row, reason="outreach_worker_retry_limit")
    return recovered


def heartbeat_operator_async_job(cursor: Any, *, job_id: str, lease_token: str) -> bool:
    cursor.execute(
        """
        UPDATE operator_async_jobs
        SET heartbeat_at = NOW(), updated_at = NOW()
        WHERE id = %s AND status = 'running' AND lease_token = %s
        """,
        (job_id, lease_token),
    )
    return bool(getattr(cursor, "rowcount", 0))


def update_operator_async_job(
    cursor: Any,
    *,
    job_id: str,
    status: str,
    progress: int,
    stage: str,
    result: dict[str, Any] | None = None,
    error: str = "",
    lease_token: str = "",
) -> bool:
    clean_status = status if status in JOB_STATUSES else "failed"
    terminal = clean_status in TERMINAL_JOB_STATUSES
    cursor.execute(
        """
        UPDATE operator_async_jobs
        SET status = %s, progress = %s, stage = %s, result_json = %s::jsonb,
            error_text = %s, heartbeat_at = NOW(), updated_at = NOW(),
            completed_at = CASE WHEN %s THEN NOW() ELSE completed_at END,
            lease_token = CASE WHEN %s THEN NULL ELSE lease_token END
        WHERE id = %s AND status = 'running'
          AND (%s = '' OR lease_token = %s)
        """,
        (
            clean_status,
            max(0, min(100, int(progress))),
            stage,
            json.dumps(result or {}, ensure_ascii=False, default=str),
            error or None,
            terminal,
            terminal,
            job_id,
            lease_token,
            lease_token,
        ),
    )
    return bool(getattr(cursor, "rowcount", 0))


class _OperatorJobHeartbeat:
    """Keep a short lease alive while a synchronous domain service is running."""

    def __init__(self, job_id: str, lease_token: str) -> None:
        self.job_id = job_id
        self.lease_token = lease_token
        self._stop = threading.Event()
        self._thread: threading.Thread | None = None

    def start(self) -> None:
        if not self.lease_token:
            return
        self._thread = threading.Thread(target=self._run, name=f"operator-job-{self.job_id}", daemon=True)
        self._thread.start()

    def stop(self) -> None:
        self._stop.set()
        if self._thread:
            self._thread.join(timeout=min(2, OPERATOR_JOB_HEARTBEAT_SECONDS))

    def _run(self) -> None:
        from database_manager import DatabaseManager

        while not self._stop.wait(OPERATOR_JOB_HEARTBEAT_SECONDS):
            database = DatabaseManager()
            try:
                if not heartbeat_operator_async_job(
                    database.conn.cursor(), job_id=self.job_id, lease_token=self.lease_token
                ):
                    database.conn.rollback()
                    return
                database.conn.commit()
            except Exception:
                try:
                    database.conn.rollback()
                except Exception:
                    pass
            finally:
                database.close()


def requeue_transient_mail_job(cursor, job, error):
    from services.outreach_gmail_reader import GmailReadError
    if (job.get('kind') not in {'outreach_mail_preview','outreach_mail_sync'}
            or not isinstance(error,GmailReadError) or str(error)!='gmail_temporarily_unavailable'
            or job.get('attempt_count',1)>=job.get('max_attempts',3)):
        return False
    delay=min(900,60*(2**max(0,job.get('attempt_count',1)-1)))
    cursor.execute("""UPDATE operator_async_jobs SET status='queued',error_text=NULL,completed_at=NULL,
        next_attempt_at=NOW()+make_interval(secs => %s),stage='Google временно ограничил запросы. Повторим после паузы',
        updated_at=NOW() WHERE id=%s AND kind=%s AND status='failed' AND lease_token IS NULL""",
        (delay,job['id'],job['kind']))
    return bool(cursor.rowcount)


def process_next_operator_async_job(*, background: bool = False, background_only: bool = False) -> dict[str, Any] | None:
    """Claim and execute one LocalOS-owned durable job.

    Domain queues remain authoritative for parsing and agent runs. This worker only
    handles operations that previously ran synchronously inside the mobile request.
    """
    from database_manager import DatabaseManager

    claim_db = DatabaseManager()
    claimed: dict[str, Any] | None = None
    try:
        from services.operator_audio import cleanup_audio
        cleanup_audio(claim_db.conn.cursor())
        recover_stale_operator_async_jobs(claim_db.conn.cursor())
        claimed = claim_next_operator_async_job(claim_db.conn.cursor(), background=background, background_only=background_only)
        if not claimed and not background and not background_only:
            from services.setup_service_job import enqueue_due
            enqueue_due(claim_db.conn.cursor())
        claim_db.conn.commit()
    except Exception:
        claim_db.conn.rollback()
        raise
    finally:
        claim_db.close()
    if not claimed:
        return None

    job_id = str(claimed.get("id") or "")
    lease_token = str(claimed.get("lease_token") or "")
    kind = str(claimed.get("kind") or "")
    user_id = str(claimed.get("user_id") or "")
    business_id = str(claimed.get("business_id") or "")
    payload = claimed.get("payload_json") if isinstance(claimed.get("payload_json"), dict) else {}
    result: dict[str, Any]
    heartbeat = _OperatorJobHeartbeat(job_id, lease_token)
    heartbeat.start()
    try:
        if kind == "outreach_continue":
            from services.outreach_continuation import process_job
            return {"id": job_id, "kind": kind, **process_job(claimed)}
        if kind == "outreach_mail_preview":
            from services.outreach_mail_preview import process_job
            result = process_job(claimed)
            status, stage, progress = ("completed", "Сверка Gmail завершена без импорта", 100) if result.get('complete') else ("queued", "Продолжаем сверку Gmail без импорта", 25)
        elif kind == "outreach_mail_sync":
            from services.outreach_mail_history import process_sync_job
            result = process_sync_job(claimed)
            status, stage, progress = ("queued", "Продолжаем проверку Gmail", 25) if result.get('status') in {'partial','busy'} else ("completed", "Проверка Gmail сохранена", 100)
        elif kind == "partner_copy_prepare":
            from services.partnership_prepared_campaigns import process_preparation_job
            result = process_preparation_job(claimed)
            status, stage, progress = "completed", "Касания сохранены без отправки", 100
        elif kind == "partner_search_drafts":
            from services.partner_search_drafts import process_job
            result = process_job(claimed)
            status = "waiting_for_review" if result.get("blocked") else "queued" if result.get("remaining") else "completed"
            stage = f"Подготовлено {result.get('created', 0)} из {result.get('total', 0)}; требуют внимания {result.get('failed', 0)}"
            progress = round(100 * (result.get("created", 0) + result.get("failed", 0)) / max(result.get("total", 1), 1))
        elif kind in {"voice_receive", "voice_execute"}:
            from services.operator_voice_queue import process_job
            result = process_job(claimed)
            status, stage, progress = "completed", "Обработка завершена", 100
        elif kind in {"audio_transcription", "audio_speech"}:
            from services.operator_audio import process_audio_job
            result = process_audio_job(claimed)
            status, stage, progress = "completed", "Аудио обработано", 100
        elif kind == "operator_colleague_send":
            from services.operator_colleagues import process_job
            result = process_job(claimed)
            status, stage, progress = "completed", "Проверен результат отправки", 100
        elif kind in {"disk_import_scan", "disk_import_file"}:
            from services.disk_import import process_job
            result = process_job(claimed)
            status = "cancelled" if result.get("status") in {"cancelled", "stale"} else "completed"
            stage, progress = "Проверено поступление материалов" if status == "completed" else "Задание отменено после изменения источника", 100
        elif kind == "google_drive_sync":
            from services.google_drive import process_job
            result = process_job(claimed)
            status, stage, progress = "completed", "Проверено сохранение фото Google Диска", 100
        elif kind == "yandex_disk_sync":
            from services.yandex_disk import process_job
            result = process_job(claimed)
            status, stage, progress = "completed", "Проверено сохранение фото", 100
        elif kind == "content_plan_network_renewal":
            from services.content_network_renewal import process_job
            result = process_job(claimed)
            status = 'queued' if result.get('pending_sources') else 'waiting_for_review'
            stage = 'Ждём обновления источников' if result.get('pending_sources') else 'Следующий план требует проверки владельца'
            progress = 10 if result.get('pending_sources') else 100
        elif kind == "content_plan_revision":
            from services.operator_plan_revision import process_job
            result = process_job(claimed)
            status, stage, progress = "completed", "Предпросмотр готов", 100
        elif kind == "initial_setup_source":
            from services.initial_business_setup import process_source
            result = process_source(claimed)
            status = "failed" if result.get("state") == "unavailable" else "completed"
            stage, progress = "Чтение источника проверено", 100
        elif kind == 'initial_setup_seo':
            from services.setup_service_job import process
            result = process(claimed)
            if result['state'] == 'queued':
                # The checkpoint and release of this lease were committed together.
                return {'id': job_id, 'kind': kind, 'status': 'queued', 'result': result}
            status = 'cancelled' if result['state'] == 'obsolete' else 'completed'
            stage, progress = 'Проверка вариантов услуг завершена', 100
        elif kind == "initial_setup_draft":
            from services.initial_business_setup import process_draft
            result = process_draft(claimed)
            status = "cancelled" if result.get("state") == "obsolete" else "completed"
            stage = "Нужен источник данных" if result.get("state") == "needs_source" else "Черновик кабинета подготовлен"
            progress = 100
        elif kind == "initial_setup_photos":
            from services.initial_business_setup import process_photos
            result = process_photos(claimed)
            status, stage, progress = "completed", "Проверка фото завершена", 100
        elif kind == 'setup_content_photos':
            from services.setup_content_photos import process
            result = process(claimed)
            status = 'cancelled' if result.get('status') == 'cancelled' else 'completed'
            stage, progress = 'Подбор фото завершён', 100
        elif kind == 'initial_setup_reviews':
            from services.initial_setup_reviews import process
            result = process(claimed)
            status = 'cancelled' if result['state'] == 'obsolete' else 'failed' if result['state'] == 'unavailable' else 'completed'
            stage, progress = 'Загрузка отзывов проверена', 100
        elif kind == 'initial_setup_opportunities':
            from services.initial_setup_opportunities import process
            result = process(claimed)
            status, stage, progress = 'completed', 'Подборки проверены', 100
        elif kind == 'initial_setup_network_discover':
            from services.initial_setup_network import process_discovery
            result = process_discovery(claimed)
            status = 'cancelled' if result['state'] == 'obsolete' else 'completed'
            stage, progress = 'Поиск точек завершён', 100
        elif kind == "content_plan_generate" and payload.get('setup_content') is True:
            from services.setup_content_journey import generate_for_review
            result = generate_for_review(claimed)
            status = 'cancelled' if result.get('status') == 'cancelled' else 'waiting_for_review'
            stage = 'Подготовка остановлена' if status == 'cancelled' else 'Темы контент-плана ждут утверждения'
            progress = 100
        elif kind == "content_plan_generate":
            from services.content_plan_service import create_generated_content_plan

            result = create_generated_content_plan(
                user_id,
                business_id,
                scope_type=str(payload.get("scope_type") or "business"),
                scope_target_id=str(payload.get("scope_target_id") or business_id),
                period_days=int(payload.get("period_days") or 30),
                density=str(payload.get("density") or "standard"),
                language=str(payload.get("language") or "ru"),
                content_mix=payload.get("content_mix") if isinstance(payload.get("content_mix"), dict) else {},
            )
            status, stage, progress = "completed", "Контент-план готов", 100
        elif kind == "content_draft_generate":
            from services.content_plan_service import generate_draft_for_plan_item

            item_id = str(payload.get("item_id") or "")
            language = str(payload.get("language") or "") or None
            if payload.get('setup_content') is True:
                from services.setup_content_drafts import for_review
                result = for_review(user_id, item_id, language or 'ru', payload['version'])
            else:
                result = generate_draft_for_plan_item(user_id, item_id, language)
            outcome = (result.get('generation') or {}).get('status')
            status, stage, progress = "completed", {
                'needs_context': 'Нужны детали для поста',
                'failed': 'Текст не подготовился',
            }.get(outcome, 'Текст публикации готов'), 100
        else:
            raise ValueError("Для этой операции ещё нет безопасного фонового исполнителя")
        finish_db = DatabaseManager()
        try:
            updated = update_operator_async_job(
                finish_db.conn.cursor(),
                job_id=job_id,
                status=status,
                progress=progress,
                stage=stage,
                result=result,
                lease_token=lease_token,
            )
            if kind == 'content_plan_network_renewal' and result.get('pending_sources') and updated:
                finish_db.conn.cursor().execute("UPDATE operator_async_jobs SET next_attempt_at=NOW()+INTERVAL '30 seconds',attempt_count=GREATEST(0,attempt_count-1) WHERE id=%s AND status='queued'", (job_id,))
            if updated and kind in {'outreach_mail_sync','outreach_mail_preview'} and status == 'queued':
                finish_db.conn.cursor().execute("UPDATE operator_async_jobs SET next_attempt_at=NOW()+INTERVAL '15 seconds',attempt_count=GREATEST(0,attempt_count-1) WHERE id=%s", (job_id,))
            finish_db.conn.commit()
        finally:
            finish_db.close()
        if not updated:
            return {"id": job_id, "kind": kind, "status": "lease_lost", "result": result}
        return {"id": job_id, "kind": kind, "status": status, "result": result}
    except Exception as exc:
        fail_db = DatabaseManager()
        try:
            current = None
            if kind == "outreach_continue":
                fail_cur = fail_db.conn.cursor()
                fail_cur.execute("SELECT * FROM operator_async_jobs WHERE id=%s AND lease_token=%s FOR UPDATE", (job_id, lease_token))
                found = fail_cur.fetchone()
                if found:
                    current = dict(found)
                    from services.agent_outreach_continuation import terminate
                    terminate(fail_cur, {**current, "status": "failed"}, reason="outreach_worker_failed")
            failure_result = (current.get("result_json") if current else {}) if kind == "outreach_continue" else None
            if kind == "outreach_mail_preview":
                checkpoint_cursor = fail_db.conn.cursor()
                checkpoint_cursor.execute("SELECT result_json FROM operator_async_jobs WHERE id=%s AND lease_token=%s", (job_id,lease_token))
                checkpoint_row = checkpoint_cursor.fetchone()
                failure_result = _row(checkpoint_cursor,checkpoint_row).get('result_json') if checkpoint_row else {}
            if kind == "partner_copy_prepare":
                from services.partnership_prepared_campaigns import PartnerContactError
                if isinstance(exc, PartnerContactError):
                    failure_result = {"error_code": "partner_contact_needs_correction"}
            failed_update = update_operator_async_job(
                fail_db.conn.cursor(),
                job_id=job_id,
                status="failed",
                progress=100,
                stage="Нужно внимание",
                error=str(exc),
                result=failure_result,
                lease_token=lease_token,
            )
            mail_requeued = requeue_transient_mail_job(fail_db.conn.cursor(), claimed, exc) if failed_update else False
            if failed_update and kind in {"disk_import_scan","disk_import_file"} and claimed.get('attempt_count',1) < claimed.get('max_attempts',5):
                delay=min(300,5*(2**claimed.get('attempt_count',1)))
                fail_db.conn.cursor().execute("""UPDATE operator_async_jobs SET status='queued',next_attempt_at=NOW()+make_interval(secs => %s),completed_at=NULL
                    WHERE id=%s AND status='failed' AND EXISTS(SELECT 1 FROM disk_import_sources
                    WHERE id=%s AND state='active' AND version=%s)""",(delay,job_id,payload.get('source_id'),payload.get('version')))
            if failed_update and kind in {"voice_receive", "voice_execute"} and int(claimed.get('attempt_count') or 0) < int(claimed.get('max_attempts') or 3) and not isinstance(exc, PermissionError):
                fail_db.conn.cursor().execute("UPDATE operator_async_jobs SET status='queued',next_attempt_at=NOW()+INTERVAL '15 seconds',completed_at=NULL WHERE id=%s AND status='failed'",(job_id,))
            elif failed_update and kind == 'voice_execute':
                fail_db.conn.cursor().execute("UPDATE operator_audio_assets SET metadata_json=metadata_json || %s::jsonb WHERE id=%s",(json.dumps({'operator_payload':{'text':'Не удалось выполнить команду. Откройте диалог для проверки результата.','result':{'status':'failed'}}}),payload['asset_id']))
            if failed_update and kind == 'content_plan_network_renewal':
                from services.content_network_renewal import record_failure
                record_failure(fail_db.conn, claimed, exc)
            if failed_update and kind=="content_plan_revision":
                from services.operator_plan_revision import record_failure
                record_failure(fail_db.conn.cursor(),claimed)
            if failed_update and kind in {"audio_transcription", "audio_speech"}:
                fail_db.conn.cursor().execute("UPDATE operator_audio_assets SET status='failed' WHERE job_id=%s AND status IN ('queued','processing')", (job_id,))
            fail_db.conn.commit()
        finally:
            fail_db.close()
        return {"id": job_id, "kind": kind, "status": "queued" if mail_requeued else "failed", "error": str(exc)}
    finally:
        heartbeat.stop()
