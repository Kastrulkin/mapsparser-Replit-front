from __future__ import annotations

import os
from dataclasses import replace
from typing import Any

from services.llm.contracts import LLMTaskDefinition


AGENT_COMPILER_SCHEMA: dict[str, Any] = {
    "type": "object",
    "properties": {
        "trigger": {"type": "string"},
        "compiled_template_key": {"type": "string"},
        "source": {"type": "string"},
        "destination": {"type": "string"},
        "read_capability": {"type": "string"},
        "write_capability": {"type": "string"},
        "required_connectors": {"type": "array", "items": {"type": "string"}},
        "workflow_draft": {"type": "object"},
        "approval_points": {"type": "array"},
        "unsupported_requests": {"type": "array"},
        "approval_reasons": {"type": "array", "items": {"type": "string"}},
        "limits": {"type": "object"},
        "clarifying_questions": {"type": "array", "items": {"type": "string"}},
        "confidence": {"type": "number"},
    },
    "required": ["source", "destination"],
}
DOCUMENT_SCHEMA: dict[str, Any] = {
    "type": "object",
    "properties": {
        "title": {"type": "string"},
        "summary": {"type": "array"},
        "risks": {"type": "array"},
        "facts": {"type": "array"},
        "fields": {"type": "object"},
        "next_questions": {"type": "array"},
        "rules_applied": {"type": "array"},
    },
    "required": ["title", "summary", "facts"],
}
TABLE_SCHEMA: dict[str, Any] = {
    "type": "object",
    "properties": {
        "title": {"type": "string"},
        "summary": {"type": "array"},
        "exceptions": {"type": "array"},
        "rows_to_review": {"type": "array"},
        "recommendations": {"type": "array"},
        "rules_applied": {"type": "array"},
    },
    "required": ["title", "summary", "exceptions", "rows_to_review"],
}
AVERAGE_TICKET_ANALYSIS_SCHEMA: dict[str, Any] = {
    "type": "object",
    "properties": {
        "growth_opportunities": {"type": "array"},
        "packages": {"type": "array"},
        "upsells": {"type": "array"},
        "evidence": {"type": "array"},
        "expected_effect_range": {"type": "object"},
        "risks": {"type": "array"},
        "questions": {"type": "array"},
    },
    "required": ["growth_opportunities", "packages", "upsells", "evidence", "risks"],
}
SERVICE_CATALOG_ANALYSIS_SCHEMA: dict[str, Any] = {
    "type": "object",
    "properties": {
        "duplicates": {"type": "array"},
        "groups": {"type": "array"},
        "price_gaps": {"type": "array"},
        "strategy": {"type": "array"},
        "source_service_ids": {"type": "array", "items": {"type": "string"}},
    },
    "required": ["duplicates", "groups", "price_gaps", "strategy", "source_service_ids"],
}
REVIEW_SIGNAL_SCHEMA: dict[str, Any] = {
    "type": "object",
    "properties": {
        "signals": {"type": "array"},
        "themes": {"type": "array"},
        "urgent_review_ids": {"type": "array", "items": {"type": "string"}},
    },
    "required": ["signals", "themes"],
}
FINANCE_SALES_RECOGNITION_SCHEMA: dict[str, Any] = {
    "type": "object",
    "properties": {
        "transactions": {
            "type": "array",
            "items": {
                "type": "object",
                "properties": {
                    "transaction_date": {"type": "string"},
                    "amount": {"type": "number"},
                    "title": {"type": "string"},
                    "sale_type": {"type": "string"},
                    "notes": {"type": "string"},
                },
                "required": ["transaction_date", "amount", "title", "sale_type"],
            },
        },
    },
    "required": ["transactions"],
}
LEAD_AUDIT_ENRICHMENT_SCHEMA: dict[str, Any] = {
    "type": "object",
    "properties": {
        "summary_text": {"type": "string"},
        "recommended_actions": {
            "type": "array",
            "items": {
                "type": "object",
                "properties": {
                    "title": {"type": "string"},
                    "description": {"type": "string"},
                },
                "required": ["title", "description"],
            },
        },
        "why_now": {"type": "string"},
    },
    "required": ["summary_text", "recommended_actions", "why_now"],
}
OUTREACH_PATTERN_SCHEMA: dict[str, Any] = {
    "type": "object",
    "properties": {
        "pattern_key": {"type": "string"},
        "observation_rule": {"type": "string"},
        "hypothesis_rule": {"type": "string"},
        "bridge_rule": {"type": "string"},
        "message_rules": {"type": "array", "items": {"type": "string"}},
        "contraindications": {"type": "array", "items": {"type": "string"}},
        "source_document_ids": {"type": "array", "items": {"type": "string"}},
    },
    "required": ["pattern_key", "observation_rule", "hypothesis_rule", "bridge_rule", "message_rules", "contraindications", "source_document_ids"],
}
OUTREACH_PATTERN_REVIEW_SCHEMA: dict[str, Any] = {
    "type": "object",
    "properties": {
        "approved": {"type": "boolean"},
        "issues": {"type": "array", "items": {"type": "string"}},
        "safe_message_rules": {"type": "array", "items": {"type": "string"}},
    },
    "required": ["approved", "issues", "safe_message_rules"],
}
COMMUNITY_TOPIC_LABEL_SCHEMA: dict[str, Any] = {
    "type": "object",
    "properties": {
        "topics": {
            "type": "array",
            "items": {
                "type": "object",
                "properties": {
                    "cluster_id": {"type": "integer"},
                    "title": {"type": "string"},
                },
                "required": ["cluster_id", "title"],
            },
        },
    },
    "required": ["topics"],
}
CONTENT_PLAN_GENERATION_SCHEMA: dict[str, Any] = {
    "type": "object",
    "properties": {
        "candidates": {
            "type": "array",
            "minItems": 1,
            "maxItems": 2,
            "items": {
                "type": "object",
                "properties": {
                    "id": {"type": "string"},
                    "angle": {"type": "string"},
                    "text": {"type": "string"},
                    "used_fact_ids": {"type": "array", "items": {"type": "string"}},
                    "unsupported_facts": {"type": "array", "items": {"type": "string"}},
                },
                "required": ["id", "angle", "text", "used_fact_ids", "unsupported_facts"],
            },
        },
    },
    "required": ["candidates"],
}

BOUNDED_AGENT_RESULT_SCHEMA: dict[str, Any] = {
    "type": "object",
    "properties": {
        "summary": {"type": "string"},
        "items": {"type": "array"},
        "exceptions": {"type": "array"},
        "drafts": {"type": "array"},
        "source_refs": {"type": "array", "items": {"type": "string"}},
    },
    "required": ["summary", "items", "exceptions", "drafts", "source_refs"],
}


def _task(
    key: str,
    *,
    provider: str = "gigachat",
    profile: str = "gigachat_pro",
    data_class: str = "business_internal",
    response_kind: str = "text",
    schema: dict[str, Any] | None = None,
    max_tokens: int = 4000,
    temperature: float = 0.1,
    timeout: int = 60,
    prompt_version: str = "v1",
    shadow_allowed: bool = False,
    allow_text_fallback: bool = False,
    fallback_data_class: str = "",
    pipeline_stage: str = "",
    thinking_enabled: bool | None = None,
) -> LLMTaskDefinition:
    return LLMTaskDefinition(
        task_key=key,
        thinking_enabled=thinking_enabled,
        primary_provider=provider,
        model_profile=profile,
        data_class=data_class,
        response_kind=response_kind,
        response_schema=schema,
        max_tokens=max_tokens,
        temperature=temperature,
        timeout_seconds=timeout,
        prompt_version=prompt_version,
        shadow_allowed=shadow_allowed,
        allow_text_fallback=allow_text_fallback,
        fallback_data_class=fallback_data_class,
        pipeline_stage=pipeline_stage,
        quality_gate="schema_valid" if schema else "non_empty",
    )


TASK_REGISTRY: dict[str, LLMTaskDefinition] = {
    "content_platform_variants_ru": _task("content_platform_variants_ru", profile="gigachat_content_pro", data_class="public", max_tokens=3000, pipeline_stage="copy", thinking_enabled=False),
    "content_platform_variants_foreign": _task("content_platform_variants_foreign", provider="deepseek", profile="deepseek_fast", data_class="public", response_kind="json", max_tokens=2000, pipeline_stage="copy", thinking_enabled=False),
    "compiled_script_generation": _task(
        "compiled_script_generation", provider="deepseek", profile="deepseek_reasoning",
        data_class="business_internal", response_kind="json",
        schema={"type": "object", "properties": {"source": {"type": "string"},
            "manifest": {"type": "object"}, "fixtures": {"type": "array"}},
            "required": ["source", "manifest", "fixtures"]},
        max_tokens=6000, timeout=60, temperature=0.1, prompt_version="compiled_script_v1",
        thinking_enabled=False,
    ),
    "review_reply": _task("review_reply", data_class="pii", prompt_version="review_reply_v1", allow_text_fallback=True, fallback_data_class="business_internal", pipeline_stage="copy"),
    "news_generation": _task("news_generation", thinking_enabled=False, data_class="public", prompt_version="news_generation_v1", allow_text_fallback=True, pipeline_stage="copy"),
    "content_plan_direction": _task(
        "content_plan_direction", profile="gigachat_max", response_kind="json",
        schema={"type": "object", "properties": {"groups": {"type": "array"}, "items": {"type": "array"}, "error": {"type": "string"}}},
        max_tokens=6000, temperature=0.2, timeout=60, prompt_version="content_plan_direction_v2", allow_text_fallback=True, thinking_enabled=False,
    ),
    "content_plan_generation_v2": _task(
        "content_plan_generation_v2",
        profile="gigachat_max",
        data_class="public",
        response_kind="json",
        schema=CONTENT_PLAN_GENERATION_SCHEMA,
        max_tokens=3000,
        temperature=0.2,
        timeout=60,
        prompt_version="content_plan_generation_v3_single_default",
        thinking_enabled=False,
        allow_text_fallback=True,
        pipeline_stage="copy",
    ),
    "social_post_generation": _task("social_post_generation", data_class="public", prompt_version="social_post_generation_v1", allow_text_fallback=True, pipeline_stage="copy", thinking_enabled=False),
    "service_optimization": _task("service_optimization", prompt_version="service_optimization_v1", allow_text_fallback=True, pipeline_stage="copy"),
    "service_copy_generation": _task("service_copy_generation", response_kind="json", allow_text_fallback=True, pipeline_stage="copy"),
    "outreach_audience_qualify": _task("outreach_audience_qualify", provider="deepseek", profile="deepseek_fast", data_class="business_internal", response_kind="json", schema={"type": "object", "properties": {"matches": {"type": "boolean"}, "country": {"type": "object", "properties": {"matches": {"type": "boolean"}, "evidence_id": {"type": "string"}, "quote": {"type": "string"}}}, "destination": {"type": "object", "properties": {"matches": {"type": "boolean"}, "evidence_id": {"type": "string"}, "quote": {"type": "string"}}}, "evidence_id": {"type": "string"}, "quote": {"type": "string"}, "reason": {"type": "string"}}, "required": ["matches", "reason"]}, max_tokens=1600, timeout=30, prompt_version="outreach_audience_qualify_v2", thinking_enabled=False),
    "outreach_public_copy": _task("outreach_public_copy", provider="deepseek", profile="deepseek_reasoning", data_class="business_internal", prompt_version="outreach_public_copy_v2", pipeline_stage="copy", thinking_enabled=False),
    "outreach_language_review": _task("outreach_language_review", provider="gigachat", profile="gigachat_max", data_class="business_internal", prompt_version="outreach_language_review_v1", pipeline_stage="review"),
    "outreach_personalization": _task("outreach_personalization", data_class="pii", prompt_version="outreach_personalization_v13", pipeline_stage="copy"),
    "outreach_corpus_pattern_extract": _task(
        "outreach_corpus_pattern_extract",
        provider="deepseek",
        profile="deepseek_reasoning",
        data_class="public",
        response_kind="json",
        schema=OUTREACH_PATTERN_SCHEMA,
        max_tokens=3000,
        temperature=0.0,
        timeout=45,
        prompt_version="outreach_corpus_pattern_extract_v1",
        pipeline_stage="analysis",
    ),
    "outreach_corpus_pattern_review": _task(
        "outreach_corpus_pattern_review",
        provider="gigachat",
        profile="gigachat_max",
        data_class="public",
        response_kind="json",
        schema=OUTREACH_PATTERN_REVIEW_SCHEMA,
        max_tokens=1800,
        temperature=0.0,
        timeout=45,
        prompt_version="outreach_corpus_pattern_review_v1",
        pipeline_stage="review",
    ),
    "community_topic_labeling": _task(
        "community_topic_labeling",
        provider="gigachat",
        profile="gigachat_max",
        data_class="public",
        response_kind="json",
        schema=COMMUNITY_TOPIC_LABEL_SCHEMA,
        max_tokens=1200,
        temperature=0.0,
        timeout=45,
        prompt_version="community_topic_labeling_v1",
        pipeline_stage="analysis",
    ),
    "lead_audit_enrichment": _task(
        "lead_audit_enrichment",
        provider="deepseek",
        profile="deepseek_fast",
        data_class="public",
        response_kind="json",
        schema=LEAD_AUDIT_ENRICHMENT_SCHEMA,
        max_tokens=2500,
        temperature=0.0,
        timeout=45,
        prompt_version="lead_audit_enrichment_v2",
        pipeline_stage="analysis",
    ),
    "agent_email_draft": _task("agent_email_draft", data_class="pii", prompt_version="agent_email_draft_v1", pipeline_stage="copy"),
    "agent_review_replies": _task("agent_review_replies", data_class="pii", prompt_version="agent_review_replies_v8", allow_text_fallback=True, fallback_data_class="business_internal", pipeline_stage="copy"),
    "ai_agent_booking": _task("ai_agent_booking", data_class="pii", prompt_version="ai_agent_booking_v1"),
    "ai_agent_booking_complex": _task("ai_agent_booking_complex", profile="gigachat_max", data_class="pii"),
    "ai_agent_marketing": _task("ai_agent_marketing", prompt_version="ai_agent_marketing_v1"),
    "photo_analysis": _task("photo_analysis", profile="gigachat_vision", prompt_version="photo_analysis_v1"),
    "agent_custom_message_draft": _task("agent_custom_message_draft"),
    "knowledge_semantic_analysis": _task(
        "knowledge_semantic_analysis",
        provider="deepseek",
        profile="deepseek_reasoning",
        prompt_version="knowledge_semantic_analysis_v1",
        shadow_allowed=True,
        pipeline_stage="analysis",
    ),
    "average_ticket_matrix": _task(
        "average_ticket_matrix", data_class="financial_sensitive", allow_text_fallback=True,
        fallback_data_class="financial_aggregated", pipeline_stage="copy",
    ),
    "finance_sales_recognition": _task(
        "finance_sales_recognition",
        profile="gigachat_max",
        data_class="financial_sensitive",
        response_kind="json",
        schema=FINANCE_SALES_RECOGNITION_SCHEMA,
        max_tokens=2500,
        temperature=0.0,
        timeout=45,
        prompt_version="finance_sales_recognition_v1",
        pipeline_stage="analysis",
    ),
    "average_ticket_analysis": _task(
        "average_ticket_analysis", provider="deepseek", profile="deepseek_reasoning",
        data_class="financial_aggregated", response_kind="json", schema=AVERAGE_TICKET_ANALYSIS_SCHEMA,
        max_tokens=5000, temperature=0.0, timeout=45, shadow_allowed=True, pipeline_stage="analysis",
    ),
    "service_catalog_analysis": _task(
        "service_catalog_analysis", provider="deepseek", profile="deepseek_reasoning",
        response_kind="json", schema=SERVICE_CATALOG_ANALYSIS_SCHEMA,
        max_tokens=5000, temperature=0.0, timeout=45, shadow_allowed=True, pipeline_stage="analysis",
    ),
    "review_signal_classify": _task(
        "review_signal_classify", provider="deepseek", profile="deepseek_fast",
        response_kind="json", schema=REVIEW_SIGNAL_SCHEMA,
        max_tokens=2500, temperature=0.0, timeout=20, shadow_allowed=True, pipeline_stage="analysis",
    ),
    "review_signal_synthesis": _task(
        "review_signal_synthesis", provider="deepseek", profile="deepseek_reasoning",
        response_kind="json", schema=REVIEW_SIGNAL_SCHEMA,
        max_tokens=4000, temperature=0.0, timeout=45, shadow_allowed=True, pipeline_stage="analysis",
    ),
    "operator_intent_classify": _task(
        "operator_intent_classify",
        provider="deepseek",
        profile="deepseek_fast",
        response_kind="json",
        schema={
            "type": "object",
            "properties": {"intent": {"type": "string"}},
            "required": ["intent"],
        },
        max_tokens=500,
        temperature=0.0,
        timeout=20,
        shadow_allowed=True,
    ),
    "operator_tool_plan": _task(
        "operator_tool_plan",
        provider="deepseek",
        profile="deepseek_fast",
        response_kind="json",
        schema={
            "type": "object",
            "properties": {
                "action": {"type": "string", "enum": ["tool_call", "final", "clarification"]},
                "tool": {"type": "string"},
                "arguments": {"type": "object"},
                "message": {"type": "string"},
            },
            "required": ["action"],
        },
        max_tokens=1200,
        thinking_enabled=False,
        temperature=0.0,
        timeout=20,
        shadow_allowed=False,
        pipeline_stage="planning",
    ),
    "agent_compiler": _task(
        "agent_compiler",
        provider="deepseek",
        profile="deepseek_reasoning",
        response_kind="json",
        schema=AGENT_COMPILER_SCHEMA,
        max_tokens=5000,
        temperature=0.0,
        timeout=45,
        prompt_version="agent_compiler_v1",
        shadow_allowed=True,
    ),
    "agent_document_analysis": _task(
        "agent_document_analysis",
        provider="deepseek",
        profile="deepseek_reasoning",
        response_kind="json",
        schema=DOCUMENT_SCHEMA,
        max_tokens=5000,
        temperature=0.0,
        timeout=45,
        prompt_version="agent_document_analysis_v1",
        shadow_allowed=True,
    ),
    "agent_table_analysis": _task(
        "agent_table_analysis",
        provider="deepseek",
        profile="deepseek_fast",
        response_kind="json",
        schema=TABLE_SCHEMA,
        max_tokens=4000,
        temperature=0.0,
        timeout=20,
        prompt_version="agent_table_analysis_v1",
        shadow_allowed=True,
    ),
    "agent_bounded_workflow_step": _task(
        "agent_bounded_workflow_step",
        provider="gigachat",
        profile="gigachat_pro",
        data_class="financial_sensitive",
        response_kind="json",
        schema=BOUNDED_AGENT_RESULT_SCHEMA,
        max_tokens=3000,
        temperature=0.0,
        timeout=45,
        prompt_version="agent_bounded_workflow_step_v1",
        pipeline_stage="analysis",
    ),
    "generic_russian_analysis": _task("generic_russian_analysis"),
}


def get_task_definition(task_key: str) -> LLMTaskDefinition | None:
    return TASK_REGISTRY.get(str(task_key or "").strip())


def business_task_definition(definition: LLMTaskDefinition | None, business_id: str) -> LLMTaskDefinition | None:
    # Explicit EREVANTRANSFER pilot: use the already purchased Pro profile.
    # No registry mutation, env change, spend-guard bypass or other tenant change.
    if definition and business_id == 'd4354347-4ac7-4f49-b682-7eac9fd78a76' and definition.task_key in {'content_plan_direction','content_plan_generation_v2'}:
        return replace(definition,model_profile='gigachat_pro')
    return definition


def list_task_definitions() -> list[LLMTaskDefinition]:
    return list(TASK_REGISTRY.values())


def model_for_definition(definition: LLMTaskDefinition) -> str:
    profiles = {
        "gigachat_default": os.getenv("GIGACHAT_MODEL", "GigaChat-2-Pro"),
        "gigachat_lite": os.getenv("GIGACHAT_MODEL_LITE", "GigaChat-2"),
        "gigachat_pro": os.getenv("GIGACHAT_MODEL_PRO", "GigaChat-2-Pro"),
        "gigachat_vision": os.getenv("GIGACHAT_MODEL_VISION", "GigaChat-2-Pro"),
        "gigachat_content_pro": "GigaChat-2-Pro",
        "gigachat_max": os.getenv("GIGACHAT_MODEL_MAX", "GigaChat-2-Max"),
        "gigachat_ultra": os.getenv("GIGACHAT_MODEL_ULTRA", "GigaChat-3-Ultra"),
        "deepseek_fast": os.getenv("DEEPSEEK_MODEL_FAST", "deepseek-v4-flash"),
        "deepseek_reasoning": os.getenv("DEEPSEEK_MODEL_REASONING", "deepseek-v4-pro"),
    }
    selected = profiles.get(definition.model_profile, definition.model_profile)
    aliases = {
        "GigaChat-Lite": "GigaChat-2",
        "GigaChat-Pro": "GigaChat-2-Pro",
        "GigaChat-Max": "GigaChat-2-Max",
        "GigaChat-3": "GigaChat-2-Pro",
        "GigaChat-2.5": "GigaChat-2-Pro",
    }
    return aliases.get(selected, selected)
