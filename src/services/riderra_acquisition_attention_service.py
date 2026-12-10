"""Quiet, durable attention alerts for approved Riderra acquisition runs.

This module deliberately reads the existing operator queue.  It never creates
work, sends customer messages, or changes an acquisition run's lifecycle.
"""
from __future__ import annotations

import hashlib
import json
from datetime import datetime, timezone
from typing import Any

from psycopg2.extras import Json

from services.riderra_template_authorization_service import BUSINESS_ID


_REASONS = {
    "riderra_acquisition_sent_tracking_pending": "Письмо отправлено, но учёт в CRM или Юджайле требует проверки",
    "pricebook_refresh_unavailable": "Не удалось получить актуальный прайс 005",
    "delivery_requires_attention": "Одно из согласованных писем остановлено перед отправкой",
    "acquisition_permission_or_price_changed": "Проверьте разрешение сценария и актуальность цен 005",
    "access_revoked": "Потерян доступ к рабочему пространству Riderra",
    "ai_rules_revoked_or_changed": "Правила автоматической отправки изменились или отозваны",
    "candidate_budget_exhausted": "Лимит обработки кандидатов исчерпан до достижения цели",
    "draft_generation_failed": "Черновики требуют проверки",
    "draft_model_not_enabled": "Для подготовки писем не включена модель",
    "draft_quality_review_required": "Черновики не прошли проверку качества",
    "draft_sender_setup": "Для подготовки писем нужна настройка отправителя",
    "enrichment_timeout": "Проверка контактов и доказательств не завершилась вовремя",
    "feature_disabled": "Продолжение поиска отключено для Riderra",
    "insufficient_credits": "Недостаточно кредитов для проверки или подготовки",
    "model_budget_exhausted": "Лимит проверки или подготовки текстов исчерпан",
    "payment_required": "Нет доступа к модулю партнёрств",
    "qualification_unavailable": "Проверка соответствия аудитории временно недоступна",
    "search_budget_exhausted": "Лимит поиска исчерпан до достижения цели",
    "search_cost_receipt_missing": "Не подтверждён расход поиска; повтор требует проверки",
    "search_poll_timeout": "Поиск не завершился вовремя и требует проверки",
    "search_provider_minimum_exceeds_call_limit": "Минимальная стоимость поиска выше согласованного лимита",
    "search_provider_run_failed": "Провайдер поиска не выполнил запрос",
    "search_provider_timed_out": "Провайдер поиска не ответил вовремя",
    "search_result_uncertain": "Результат поиска требует проверки перед повтором",
    "sources_exhausted": "Источники исчерпаны до достижения цели",
    "sources_or_budget_exhausted": "Источники или бюджет исчерпаны до достижения цели",
    "web_search_not_configured": "Веб-поиск не подключён",
    "outreach_active_version_required": "Автоматизация требует активной согласованной версии",
    "riderra_acquisition_previous_run_needs_attention": "Предыдущий запуск требует проверки перед продолжением",
    "riderra_acquisition_reviewed_config_required": "Параметры автоматизации требуют повторного согласования",
}


def _text(value: Any) -> str:
    return str(value or "").strip()


def _qualified_count(state: dict[str, Any]) -> int:
    from services.outreach_continuation import qualified_contact_ids
    return len(set(qualified_contact_ids(state)))


def _attention_key(row: dict[str, Any], reason: str) -> str:
    payload = {
        "blueprint_id": _text(row.get("blueprint_id")),
        "blueprint_version_id": _text(row.get("blueprint_version_id")),
        "reason": reason,
    }
    if reason.startswith("riderra_acquisition_sent_tracking_pending:"):
        payload["job_id"] = _text(row.get("id"))
    return hashlib.sha256(json.dumps(payload, sort_keys=True, separators=(",", ":")).encode()).hexdigest()


def attention_item(row: dict[str, Any]) -> dict[str, Any] | None:
    """Return a concrete, approved-run blocker; routine shortage is silent."""
    state = row.get("result_json") if isinstance(row.get("result_json"), dict) else {}
    acquisition = state.get("riderra_acquisition") if isinstance(state.get("riderra_acquisition"), dict) else {}
    if acquisition.get("notification_policy") != "attention_only":
        return None
    if _text(row.get("blueprint_status")) != "active":
        return None
    if _text(row.get("active_version_id")) != _text(row.get("blueprint_version_id")):
        return None
    delivery_reason = _text(row.get("delivery_reason"))
    if _text(row.get("status")) not in {"waiting_for_review", "failed", "completed"} and not delivery_reason:
        return None
    reason = "delivery_requires_attention" if delivery_reason else _text(state.get("blocker"))
    if reason not in _REASONS and _text(row.get("status")) == "failed":
        error_code = _text(row.get("error_text")).split(":", 1)[0]
        if error_code in _REASONS:
            reason = error_code
    if reason not in _REASONS:
        return None
    target = int(acquisition.get("total_target_count") or 0)
    qualified = _qualified_count(state)
    # A completed run is actionable only when it ended below the reviewed goal.
    if (not delivery_reason and reason != "riderra_acquisition_sent_tracking_pending"
            and _text(row.get("status")) == "completed" and (target < 1 or qualified >= target)):
        return None
    return {
        "job_id": _text(row.get("id")),
        "business_id": _text(row.get("business_id")),
        "reason": reason,
        "delivery_campaign_id": _text(row.get("delivery_campaign_id")),
        "delivery_reason": delivery_reason,
        "reason_text": _REASONS[reason] + (f" ({delivery_reason})" if delivery_reason else ""),
        "target": target,
        "qualified": qualified,
        "location": ", ".join(str(value) for value in acquisition.get("ordered_locations") or [] if str(value)),
        "key": _attention_key(row, reason + ":" + _text(row.get("delivery_campaign_id")) + ":" + delivery_reason),
    }


def needs_notification(item: dict[str, Any], state: dict[str, Any]) -> bool:
    delivered = state.get("attention_notification") if isinstance(state.get("attention_notification"), dict) else {}
    return _text(delivered.get("key")) != _text(item.get("key"))


def collect_pending(cursor: Any, *, limit: int = 20, quiet_capacity_campaign_ids=None) -> list[dict[str, Any]]:
    cursor.execute("SELECT pg_try_advisory_xact_lock(hashtext(%s)) AS locked", ("riderra-acquisition-attention",))
    if not (cursor.fetchone() or {}).get("locked"):
        return []
    cursor.execute(
        """SELECT job.id,job.business_id,job.status,job.stage,job.error_text,job.result_json,
                  run.blueprint_id,run.blueprint_version_id,
                  blueprint.status AS blueprint_status,
                  blueprint.metadata_json->>'active_version_id' AS active_version_id,
                  delivery.id AS delivery_campaign_id,delivery.reason AS delivery_reason
           FROM operator_async_jobs job
           JOIN agent_runs run ON run.id::text=job.result_json->>'agent_run_id'
           JOIN agent_blueprints blueprint ON blueprint.id=run.blueprint_id
           JOIN agent_blueprint_versions version ON version.id=run.blueprint_version_id
                AND version.blueprint_id=blueprint.id
           LEFT JOIN LATERAL (
               SELECT campaign.id,COALESCE(NULLIF(campaign.needs_attention_reason,''),NULLIF(campaign.stop_reason,''),'delivery_paused') AS reason
               FROM outreach_campaigns campaign
               WHERE campaign.business_id=job.business_id
                 AND campaign.policy_json->>'approval_mode'='ai_rules'
                 AND campaign.policy_json->>'continuation_job_id'=job.id::text
                 AND campaign.status IN ('paused','failed')
                 AND NOT (campaign.id::text=ANY(%s::text[]) AND campaign.needs_attention_reason IN ('riderra_daily_limit_reached','sender_daily_limit_reached'))
                 AND COALESCE(campaign.stop_reason,'') NOT IN ('recipient_replied','recipient_declined','recipient_unsubscribed','suppressed_contact')
                 AND COALESCE(
                     job.result_json->'attention_delivery_receipts'->campaign.id::text->>'reason',
                     CASE WHEN job.result_json->'attention_notification'->>'delivery_campaign_id'=campaign.id::text
                          THEN job.result_json->'attention_notification'->>'delivery_reason' END
                 ) IS DISTINCT FROM COALESCE(NULLIF(campaign.needs_attention_reason,''),NULLIF(campaign.stop_reason,''),'delivery_paused')
               ORDER BY campaign.updated_at ASC,campaign.id LIMIT 1
           ) delivery ON TRUE
           WHERE job.kind='outreach_continue' AND job.business_id=%s
             AND job.status IN ('queued','running','waiting_for_review','failed','completed')
             AND blueprint.status='active'
             AND blueprint.metadata_json->>'active_version_id'=version.id::text
             AND version.runtime_config_json->'riderra_acquisition'->>'schema'='riderra_acquisition_v1'
             AND version.runtime_config_json->'riderra_acquisition'->>'config_hash'=job.result_json->'riderra_acquisition'->>'config_hash'
             AND (job.result_json->>'blocker'=ANY(%s)
                  OR split_part(COALESCE(job.error_text,''),':',1)=ANY(%s)
                  OR delivery.id IS NOT NULL)
             AND ((delivery.id IS NOT NULL AND (
                    job.result_json->'attention_notification'->>'delivery_campaign_id' IS DISTINCT FROM delivery.id::text
                    OR job.result_json->'attention_notification'->>'delivery_reason' IS DISTINCT FROM delivery.reason))
                  OR (delivery.id IS NULL AND job.result_json->'attention_notification'->>'reason' IS DISTINCT FROM
                    COALESCE(NULLIF(job.result_json->>'blocker',''),split_part(COALESCE(job.error_text,''),':',1))))
           ORDER BY job.updated_at ASC
           LIMIT %s""",
        (list(quiet_capacity_campaign_ids or []), BUSINESS_ID, list(_REASONS), list(_REASONS), max(1, min(int(limit), 100))),
    )
    items = []
    for raw in cursor.fetchall() or []:
        row = dict(raw)
        item = attention_item(row)
        if item and needs_notification(item, row.get("result_json") or {}):
            cursor.execute("""SELECT 1 FROM operator_async_jobs prior
                WHERE prior.business_id=%s AND prior.kind='outreach_continue'
                  AND prior.result_json->'attention_notification'->>'key'=%s LIMIT 1""",
                (BUSINESS_ID, item["key"]))
            if not cursor.fetchone():
                items.append(item)
    return items


def format_notification(item: dict[str, Any]) -> str:
    scope = f" Направления: {item['location']}." if item.get("location") else ""
    target = int(item.get("target") or 0)
    progress = f" Подтверждённых контактов: {int(item.get('qualified') or 0)} из {target}." if target else ""
    return f"⚠️ Riderra: требуется внимание. {item['reason_text']}.{scope}{progress}"


def mark_sent(cursor: Any, item: dict[str, Any], recipients: list[str]) -> bool:
    receipt = {
        "key": item["key"],
        "reason": item["reason"],
        "delivery_campaign_id": item.get("delivery_campaign_id") or "",
        "delivery_reason": item.get("delivery_reason") or "",
        "recipient_ids": list(recipients),
        "sent_at": datetime.now(timezone.utc).isoformat(),
    }
    cursor.execute(
        """UPDATE operator_async_jobs
           SET result_json=jsonb_set(
                 jsonb_set(COALESCE(result_json,'{}'::jsonb),'{attention_notification}',%s::jsonb,TRUE),
                 '{attention_delivery_receipts}',COALESCE(result_json->'attention_delivery_receipts','{}'::jsonb) || %s::jsonb,TRUE),
               updated_at=NOW()
           WHERE id=%s AND business_id=%s AND kind='outreach_continue'""",
        (Json(receipt), Json({item["delivery_campaign_id"]: {"reason": item["delivery_reason"], "sent_at": receipt["sent_at"]}} if item.get("delivery_campaign_id") else {}), item["job_id"], item["business_id"]),
    )
    return cursor.rowcount == 1
