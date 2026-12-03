"""Read-only operational history for a single authorized business."""

from services.operator_request_history import REQUESTS_SQL
from services.riderra_template_authorization_service import BUSINESS_ID as RIDERRA_BUSINESS_ID

PAGE_SIZE = 30
AREAS = frozenset({"all", "outreach", "operator", "automation", "content"})

# Each projection deliberately excludes prompts, message text, recipients, tokens,
# provider responses, and raw errors. Statuses and native receipts remain visible.
SOURCES = {
    "outreach": (
        """SELECT 'outreach' area, 'outreach_run' kind, id::text id, status,
                  'Запуск аутрича' title, created_at started_at, completed_at finished_at,
                  updated_at, jsonb_strip_nulls(jsonb_build_object(
                      'target', CASE WHEN jsonb_typeof(payload_json->'target_count')='number'
                          THEN payload_json->'target_count' END,
                      'found', CASE WHEN jsonb_typeof(result_json->'search_results_total')='number'
                          THEN result_json->'search_results_total' END,
                      'prepared', (SELECT COUNT(*) FROM jsonb_each(
                          CASE WHEN jsonb_typeof(result_json->'campaign_results')='object'
                               THEN result_json->'campaign_results' ELSE '{}'::jsonb END
                      ) item WHERE NULLIF(item.value->>'campaign_id','') IS NOT NULL)
                  )) counts
           FROM operator_async_jobs WHERE business_id=%s AND kind='outreach_continue'""",
        """SELECT 'outreach' area, 'campaign' kind, id::text id, status,
                  'Кампания аутрича' title, created_at started_at, NULL::timestamptz finished_at,
                  updated_at, '{}'::jsonb counts
           FROM outreach_campaigns WHERE business_id=%s AND scope_type='business'""",
    ),
    "operator": (
        """SELECT 'operator' area, 'command' kind, id::text id, status,
                  'Запрос Оператору' title, created_at started_at, NULL::timestamptz finished_at,
                  created_at updated_at, '{}'::jsonb counts
           FROM requests WHERE business_id=%s""",
        """SELECT 'operator' area, 'operator_action' kind, id::text id, status,
                  'Действие Оператора' title, created_at started_at, executed_at finished_at,
                  updated_at, '{}'::jsonb counts
           FROM operatoractions WHERE business_id=%s""",
    ),
    "automation": (
        """SELECT 'automation' area, 'agent_run' kind, r.id::text id, r.status,
                  COALESCE(NULLIF(LEFT(b.name, 160), ''), 'Запуск автоматизации') title,
                  r.started_at, r.completed_at finished_at, r.updated_at, '{}'::jsonb counts
           FROM agent_runs r
           LEFT JOIN agent_blueprints b ON b.id=r.blueprint_id AND b.business_id=r.business_id
           WHERE r.business_id=%s""",
    ),
    "content": (
        """SELECT 'content' area, 'post_task' kind, id::text id, status,
                  CASE kind WHEN 'content_draft_generate' THEN 'Подготовка черновика'
                       WHEN 'content_plan_revision' THEN 'Пересмотр контент-плана'
                       ELSE 'Подготовка контент-плана' END title,
                  created_at started_at, completed_at finished_at, updated_at, '{}'::jsonb counts
           FROM operator_async_jobs WHERE business_id=%s
             AND kind IN ('content_draft_generate','content_plan_generate','content_plan_revision','content_plan_network_renewal')""",
        """SELECT 'content' area, 'post' kind, id::text id, status,
                  COALESCE(NULLIF(LEFT(theme, 160), ''), 'Материал контент-плана') title,
                  created_at started_at, NULL::timestamptz finished_at, updated_at, '{}'::jsonb counts
           FROM contentplanitems WHERE business_id=%s""",
        """SELECT 'content' area, 'social_post' kind, id::text id, status,
                  'Пост для канала' title, created_at started_at, published_at finished_at,
                  updated_at, '{}'::jsonb counts
           FROM social_posts WHERE business_id=%s""",
    ),
}

# This legacy ledger belongs exclusively to Riderra and has no tenant column.
RIDERRA_RUNS_SQL = """SELECT 'outreach' area, 'systematic_run' kind, id::text id, status,
           'Плановый запуск аутрича' title, created_at started_at, updated_at finished_at,
           updated_at, jsonb_build_object('target', target_count, 'eligible', eligible_count,
               'selected', selected_count, 'queued', queued_count) counts
    FROM riderra_outreach_runs WHERE %s=%s"""


def _campaign_counts(cursor, business_id, campaigns):
    cursor.execute("""SELECT c.id::text id,
            COUNT(*) FILTER (WHERE q.delivery_status IN ('queued','sending','retry','retry_wait')) queued,
            COUNT(*) FILTER (WHERE q.delivery_status IN ('sent','delivered')
                AND NULLIF(q.provider_message_id,'') IS NOT NULL) confirmed_sent,
            COUNT(*) FILTER (WHERE q.delivery_status IN ('delivery_unknown','unknown','uncertain')
                OR lower(COALESCE(q.error_text,'')) LIKE '%%send_uncertain%%'
                OR (q.delivery_status IN ('sent','delivered') AND NULLIF(q.provider_message_id,'') IS NULL)) uncertain,
            COUNT(*) FILTER (WHERE q.delivery_status='failed') failed
        FROM outreach_campaigns c
        LEFT JOIN outreach_campaign_touches t ON t.campaign_id=c.id
        LEFT JOIN outreachsendqueue q ON q.campaign_touch_id=t.id
        WHERE c.business_id=%s AND c.scope_type='business' AND c.id=ANY(%s::uuid[])
        GROUP BY c.id""", (business_id, campaigns))
    counts = {row["id"]: {key: row[key] for key in ("queued", "confirmed_sent", "uncertain", "failed")}
              for row in cursor.fetchall()}
    cursor.execute("""SELECT c.id::text id, COUNT(*) replies,
            COUNT(*) FILTER (WHERE e.classification IN ('interested','positive','positive_reply')) interested
        FROM outreach_campaigns c
        JOIN outreach_inbound_events e ON e.campaign_id=c.id AND e.is_human IS TRUE
        WHERE c.business_id=%s AND c.scope_type='business' AND c.id=ANY(%s::uuid[])
        GROUP BY c.id""", (business_id, campaigns))
    for row in cursor.fetchall():
        counts[row["id"]].update(replies=row["replies"], interested=row["interested"])
    return counts


def list_activity(cursor, business_id, area, offset):
    areas = SOURCES if area == "all" else (area,)
    queries = []
    values = []
    for name in areas:
        for source in SOURCES[name]:
            queries.append(source)
            values.append(business_id)
    if "outreach" in areas and business_id == RIDERRA_BUSINESS_ID:
        queries.append(RIDERRA_RUNS_SQL)
        values.extend((business_id, RIDERRA_BUSINESS_ID))

    prefix = REQUESTS_SQL + "," if "operator" in areas else "WITH "
    cursor.execute(
        prefix + " activity AS (" + " UNION ALL ".join(queries) + """
        )
        SELECT * FROM activity ORDER BY updated_at DESC, kind, id DESC LIMIT %s OFFSET %s
        """,
        (*values, PAGE_SIZE + 1, offset),
    )
    rows = cursor.fetchall()
    items = [dict(row) for row in rows[:PAGE_SIZE]]
    campaigns = [item["id"] for item in items if item["kind"] == "campaign"]
    counts = _campaign_counts(cursor, business_id, campaigns) if campaigns else {}
    for item in items:
        if item["id"] in counts and item["kind"] == "campaign":
            item["counts"] = {"replies": 0, "interested": 0, **counts[item["id"]]}
    return {
        "items": items,
        "next_offset": offset + PAGE_SIZE if len(rows) > PAGE_SIZE and offset + PAGE_SIZE <= 10000 else None,
        "previous_offset": max(0, offset - PAGE_SIZE) if offset else None,
    }
