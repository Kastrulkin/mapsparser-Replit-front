"""Draft-only import. Native preview/approval/runtime remain the execution boundary."""
from __future__ import annotations

import hashlib
import re
from urllib.parse import urlparse


def validate_ready_emails(items):
    if not isinstance(items, list) or not 1 <= len(items) <= 150:
        raise ValueError("Нужно от 1 до 150 писем")
    result, seen = [], set()
    for index, item in enumerate(items, 1):
        if not isinstance(item, dict):
            raise ValueError(f"Строка {index}: нужен объект письма")
        for key in ("company", "email", "sender", "subject", "body", "contact_source_url"):
            if not isinstance(item.get(key), str):
                raise ValueError(f"Строка {index}: поле {key} должно быть строкой")
        row = {key: str(item.get(key) or "") for key in (
            "company", "email", "sender", "subject", "body", "contact_source_url",
            "country", "category", "observation", "observation_source_url", "observation_basis",
        )}
        row["email"] = row["email"].strip()
        row["sender"] = row["sender"].strip().lower()
        if not re.fullmatch(r"[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+", row["email"]):
            raise ValueError(f"Строка {index}: некорректный email")
        if row["email"].lower() in seen:
            raise ValueError(f"Строка {index}: повтор адреса")
        seen.add(row["email"].lower())
        if row["sender"] != "localosgo@gmail.com":
            raise ValueError(f"Строка {index}: отправитель должен быть localosgo@gmail.com")
        if not row["company"].strip() or len(row["company"]) > 300:
            raise ValueError(f"Строка {index}: нужно название компании")
        if not row["subject"].strip() or len(row["subject"]) > 200 or "\n" in row["subject"] or "\r" in row["subject"]:
            raise ValueError(f"Строка {index}: некорректная тема")
        if not row["body"].strip() or len(row["body"]) > 3000:
            raise ValueError(f"Строка {index}: текст должен содержать от 1 до 3000 знаков")
        # Exact text is a contract; never silently normalize supplied copy.
        if row["body"] != row["body"].strip() or "\r" in row["body"]:
            raise ValueError(f"Строка {index}: уберите крайние пробелы и используйте переносы LF")
        source = urlparse(row["contact_source_url"])
        if source.scheme not in {"http", "https"} or not source.hostname or source.username or source.password:
            raise ValueError(f"Строка {index}: нужна публичная ссылка на источник контакта")
        digest = hashlib.sha256((row["email"] + "\n" + row["subject"] + "\n" + row["body"]).encode()).hexdigest()
        if item.get("content_sha256") and item["content_sha256"] != digest:
            raise ValueError(f"Строка {index}: контрольная сумма текста не совпадает")
        row["content_sha256"] = digest
        result.append(row)
    return result


def import_ready_email(row, *, user_id):
    from psycopg2.extras import RealDictCursor
    from database_manager import DatabaseManager
    from services.lead_workstream_service import create_workstream
    from services.outreach_campaign_service import build_preview, persist_preview
    from services.contact_intelligence_service import upsert_contact_points, verify_contact_points, build_native_research_payload
    from services.prospecting_research_service import _insert_research

    with DatabaseManager() as db:
        conn = db.conn
        cursor = conn.cursor(cursor_factory=RealDictCursor)
        lock_key = "ready-email:" + row["email"].lower()
        cursor.execute("SELECT pg_advisory_lock(hashtextextended(%s, 0))", (lock_key,))
        try:
            cursor.execute("""
                SELECT id FROM outreach_sender_accounts
                WHERE scope_type = 'platform' AND channel = 'email'
                  AND LOWER(sender_identity) = %s AND status = 'connected'
                  AND health_status = 'healthy' AND outreach_enabled = TRUE
                ORDER BY updated_at DESC LIMIT 1
            """, (row["sender"],))
            sender = cursor.fetchone()
            if not sender:
                raise ValueError("Отправитель не подключён или проверка подключения не пройдена")
            cursor.execute("SELECT id FROM prospectingleads WHERE LOWER(TRIM(email)) = %s ORDER BY created_at LIMIT 1", (row["email"].lower(),))
            lead = cursor.fetchone()
            lead_id = str(lead["id"]) if lead else None
            if lead_id:
                cursor.execute("""
                    SELECT c.id, c.status FROM outreach_campaigns c
                    JOIN lead_workstreams w ON w.id = c.workstream_id
                    JOIN prospectingleads recipient ON recipient.id = c.lead_id
                    WHERE LOWER(TRIM(recipient.email)) = %s AND w.workstream_type = 'localos_sales'
                    ORDER BY c.created_at DESC LIMIT 1
                """, (row["email"].lower(),))
                existing = cursor.fetchone()
                if existing:
                    return {"status": "skipped_existing_campaign", "lead_id": lead_id,
                            "campaign_id": str(existing["id"]), "campaign_status": existing["status"]}
            if not lead_id:
                lead_id = db.save_lead({
                    "name": row["company"], "email": row["email"],
                    "source": "ready_email_import", "source_url": row["contact_source_url"],
                    "source_external_id": "ready-email:" + hashlib.sha256(row["email"].lower().encode()).hexdigest(),
                    "category": row["category"], "city": "", "website": row["observation_source_url"] or None,
                    "status": "new", "pipeline_status": "unprocessed",
                    "search_payload_json": {"ready_email_import": row},
                })
            workstream = create_workstream(conn, lead_id=lead_id, workstream_type="localos_sales", actor_id=user_id)
            website = row["observation_source_url"] or ""
            upsert_contact_points(cursor, lead_id, [{
                "contact_type": "email", "value": row["email"], "owner_type": "company",
                "source_url": row["contact_source_url"], "source_type": "saved_public_research",
                "provider": "ready_email_import", "confidence": 0.7, "verification_status": "found",
                "metadata": {"imported_by": user_id, "content_sha256": row["content_sha256"]},
            }])
            verify_contact_points(cursor, lead_id, website)
            # The imported row is the recipient explicitly selected by the human.
            # Selection does not upgrade verification or bypass channel eligibility.
            cursor.execute("SELECT id FROM lead_contact_points WHERE lead_id=%s AND contact_type='email' AND normalized_value=%s AND verification_status <> 'invalid'", (lead_id, row["email"].lower()))
            selected = cursor.fetchone()
            if selected:
                cursor.execute("UPDATE lead_workstreams SET selected_contact_point_id=%s, updated_at=NOW() WHERE id=%s", (selected["id"], workstream["id"]))
                workstream["selected_contact_point_id"] = selected["id"]
            cursor.execute("SELECT COUNT(*) FILTER (WHERE verification_status IN ('verified','confirmed_source')) AS verified, COUNT(*) AS found FROM lead_contact_points WHERE lead_id=%s", (lead_id,))
            contact_summary = dict(cursor.fetchone() or {})
            fact_date = re.search(r"(20\d{6})", row.get("observation_basis") or "")
            observed_at = (fact_date.group(1)[:4] + "-" + fact_date.group(1)[4:6] + "-" + fact_date.group(1)[6:8] + "T00:00:00+00:00") if fact_date else None
            research = build_native_research_payload(
                {"id": lead_id, "name": row["company"], "category": row["category"],
                 "website": website, "source_url": row["contact_source_url"]}, workstream,
                {"contact_summary": contact_summary, "imported_by": user_id,
                 "public_research_facts": [{"fact": row["observation"], "source_url": website,
                                            "observed_at": observed_at, "basis": row.get("observation_basis")}]},
            )
            _insert_research(cursor, str(workstream["id"]), {
                "score": research["score"], "qualification_stage": research["qualification_stage"],
                "signal_label": research["signal_label"], "score_breakdown": research["score_breakdown"],
                "why_now": research["why_now"], "signals": research["signals_json"],
                "sources": research["sources_json"], "contact_evidence": [],
                "suggested_opener": row["observation"], "opener_source_url": website,
                "limitations": research["limitations_json"], "message_brief": research["message_brief_json"],
                "report_hash": research["report_hash"],
            }, None)
            preview = build_preview(
                cursor, str(workstream["id"]), sender_mode="localos", generate_ai=False,
                sequence=[{"channel": "email", "angle": "proof", "day_offset": 0}],
                touch_overrides=[{"sequence_index": 0, "subject": row["subject"], "text": row["body"],
                                  "original_subject": row["subject"], "original_text": row["body"], "human_edited": True}],
                preserve_manual_text=True, manual_reviewer_role="superadmin",
            )
            touches = preview.get("touches") or []
            if not touches:
                reasons = list(preview.get("missing") or []) + list((preview.get("decision") or {}).get("reason_codes") or [])
                raise ValueError("Подготовка заблокирована: " + str(preview.get("status")) + "; " + ", ".join(reasons))
            if len(touches) != 1 or touches[0].get("subject") != row["subject"] or touches[0].get("text") != row["body"]:
                raise ValueError("Текст изменился при подготовке: черновик не сохранён")
            if str(touches[0].get("sender_account_id") or "") != str(sender["id"]):
                raise ValueError("Кампания выбрала другого отправителя: черновик не сохранён")
            campaign = persist_preview(cursor, preview, user_id=user_id)
            conn.commit()
            return {"status": "draft", "lead_id": lead_id, "workstream_id": str(workstream["id"]),
                    "campaign_id": str(campaign["id"]), "readiness": preview["status"],
                    "risks": preview.get("risks") or [], "content_sha256": row["content_sha256"]}
        except Exception:
            conn.rollback()
            raise
        finally:
            cursor.execute("SELECT pg_advisory_unlock(hashtextextended(%s, 0))", (lock_key,))
            conn.commit()
