"""Strict timestamp handling for the browser-published Yandex calendar."""

from __future__ import annotations

from datetime import datetime, timezone
from typing import Any


def parse_yandex_scheduled_for(value: Any) -> datetime | None:
    candidate = value
    if isinstance(candidate, str):
        text = candidate.strip()
        if text.endswith("Z"):
            text = text[:-1] + "+00:00"
        try:
            candidate = datetime.fromisoformat(text)
        except ValueError:
            return None
    if not isinstance(candidate, datetime) or candidate.tzinfo is None:
        return None
    return candidate.astimezone(timezone.utc)


def yandex_scheduled_is_due(value: Any, now: datetime | None = None) -> bool:
    scheduled_for = parse_yandex_scheduled_for(value)
    return bool(scheduled_for and scheduled_for <= (now or datetime.now(timezone.utc)))
