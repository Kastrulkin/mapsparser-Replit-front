"""Normalize partnership match suggestions before persistence or review."""
from __future__ import annotations

from typing import Any


def _normalize_match_result(
    raw_match: dict[str, Any] | None,
    *,
    own_services_count: int,
    partner_services_count: int,
) -> dict[str, Any]:
    """Normalize match payload and enrich it with reason-codes + human-readable explanation."""
    data = raw_match if isinstance(raw_match, dict) else {}

    overlap = data.get("overlap")
    if not isinstance(overlap, list):
        overlap = []
    overlap = [str(x).strip() for x in overlap if str(x).strip()]

    complement_raw = data.get("complement")
    if not isinstance(complement_raw, dict):
        complement_raw = {}
    our_strength = complement_raw.get("our_strength_tokens")
    partner_strength = complement_raw.get("partner_strength_tokens")
    if not isinstance(our_strength, list):
        our_strength = []
    if not isinstance(partner_strength, list):
        partner_strength = []
    our_strength = [str(x).strip() for x in our_strength if str(x).strip()]
    partner_strength = [str(x).strip() for x in partner_strength if str(x).strip()]

    try:
        score = int(round(float(data.get("match_score") or 0)))
    except Exception:
        score = 0
    score = max(0, min(100, score))

    reason_codes = [
        str(item).strip()
        for item in data.get("reason_codes") or []
        if str(item or "").strip()
    ]
    if own_services_count <= 0:
        reason_codes.append("NO_OUR_SERVICES")
    if partner_services_count <= 0:
        reason_codes.append("NO_PARTNER_SERVICES")
    if own_services_count < 3 or partner_services_count < 3:
        reason_codes.append("LOW_SIGNAL_DATA")
    if overlap:
        reason_codes.append("HAS_OVERLAP")
    else:
        reason_codes.append("NO_DIRECT_OVERLAP")
    if partner_strength:
        reason_codes.append("HAS_COMPLEMENT")

    if score >= 70:
        reason_codes.append("STRONG_MATCH")
    elif score >= 40:
        reason_codes.append("MEDIUM_MATCH")
    else:
        reason_codes.append("LOW_MATCH")

    explanation_parts = []
    explanation_parts.append(
        f"Сопоставлено услуг: ваши {own_services_count}, партнёра {partner_services_count}."
    )
    if overlap:
        explanation_parts.append(f"Прямые пересечения: {', '.join(overlap[:5])}.")
    else:
        explanation_parts.append("Прямых пересечений по названиям услуг почти нет.")
    if partner_strength:
        explanation_parts.append(
            f"Комплементарные направления у партнёра: {', '.join(partner_strength[:5])}."
        )
    explanation_parts.append(
        f"Итоговый score {score}% рассчитан по балансу пересечений и комплементарности."
    )

    risks = data.get("risks")
    if not isinstance(risks, list):
        risks = []
    risks = [str(x).strip() for x in risks if str(x).strip()]

    offer_angles = data.get("offer_angles")
    if not isinstance(offer_angles, list):
        offer_angles = []
    offer_angles = [str(x).strip() for x in offer_angles if str(x).strip()]

    sender_profile_incomplete = "SENDER_PROFILE_INCOMPLETE" in reason_codes
    source_url = str(data.get("source_url") or "").strip() or None
    recipient_observation = str(data.get("recipient_observation") or "").strip() or None
    if sender_profile_incomplete:
        readiness_code = "needs_sender_profile"
        next_action = "Заполните и подтвердите профиль отправителя"
    elif score < 40 or not recipient_observation or not str(source_url or "").lower().startswith(("http://", "https://")):
        readiness_code = "needs_evidence"
        next_action = "Соберите недостающие публичные факты и повторите проверку"
    else:
        readiness_code = "ready"
        next_action = "Проверьте предложение и подготовьте цепочку касаний"

    normalized = {
        "match_score": score,
        "overlap": overlap[:30],
        "complement": {
            "our_strength_tokens": our_strength[:30],
            "partner_strength_tokens": partner_strength[:30],
        },
        "risks": risks[:10],
        "offer_angles": offer_angles[:10],
        "source_counts": {
            "our_services": own_services_count,
            "partner_services": partner_services_count,
        },
        "reason_codes": reason_codes,
        "score_explanation": " ".join(explanation_parts).strip(),
        "recipient_observation": recipient_observation,
        "compatibility_hypothesis": str(data.get("compatibility_hypothesis") or "").strip() or None,
        "relevance_bridge": str(data.get("relevance_bridge") or "").strip() or None,
        "source_url": source_url,
        "score_breakdown": data.get("score_breakdown") if isinstance(data.get("score_breakdown"), dict) else {},
        "profile_completeness": data.get("profile_completeness") if isinstance(data.get("profile_completeness"), dict) else {},
        "direct_competitor": bool(data.get("direct_competitor")),
        "readiness_code": readiness_code,
        "next_action": next_action,
    }
    return normalized


def _partnership_match_needs_evidence(match: dict[str, Any] | None) -> bool:
    data = match if isinstance(match, dict) else {}
    try:
        score = int(data.get("match_score") or 0)
    except (TypeError, ValueError):
        score = 0
    source_url = str(data.get("source_url") or "").strip().lower()
    return (
        score < 40
        or not str(data.get("recipient_observation") or "").strip()
        or not source_url.startswith(("http://", "https://"))
    )
