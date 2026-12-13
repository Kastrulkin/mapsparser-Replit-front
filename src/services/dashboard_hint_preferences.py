"""Personal settings shared by contextual suggestions and map work."""

import json
from datetime import datetime, timedelta, timezone


def schema_available(cursor):
    cursor.execute("""SELECT to_regclass('journey_actions') IS NOT NULL AND EXISTS (
        SELECT 1 FROM pg_attribute WHERE attrelid=to_regclass('users')
        AND attname='map_hint_preferences' AND NOT attisdropped) AS present""")
    return bool(cursor.fetchone()["present"])


def preferences(cursor, user_id, *, lock=False):
    cursor.execute("SELECT map_hint_preferences FROM users WHERE id=%s" + (" FOR UPDATE" if lock else ""), (user_id,))
    row = cursor.fetchone()
    if not row:
        raise PermissionError("Аккаунт недоступен.")
    stored = row["map_hint_preferences"] or {}
    return {"enabled": stored.get("enabled", True), "maps_enabled": stored.get("maps_enabled", True),
            "dismissals": stored.get("dismissals", {})}


def set_preferences(cursor, user_id, command):
    if not command or any(key not in {"enabled", "maps_enabled"} or type(value) is not bool for key, value in command.items()):
        raise ValueError("Выберите настройку подсказок.")
    state = preferences(cursor, user_id, lock=True)
    state.update(command)
    _save_preferences(cursor, user_id, state)
    return state


def _save_preferences(cursor, user_id, state):
    cursor.execute("UPDATE users SET map_hint_preferences=%s::jsonb WHERE id=%s", (json.dumps(state), user_id))


def dismiss_offers(cursor, user_id, versions, *, hide):
    state = preferences(cursor, user_id, lock=True)
    value = "hidden" if hide else (datetime.now(timezone.utc) + timedelta(days=7)).isoformat()
    for version in versions:
        state["dismissals"].pop(version, None)
        state["dismissals"][version] = value
    state["dismissals"] = dict(list(state["dismissals"].items())[-200:])
    _save_preferences(cursor, user_id, state)


def restore_dismissed_offer(cursor, user_id, version):
    state = preferences(cursor, user_id, lock=True)
    if state["dismissals"].pop(version, None) is not None:
        _save_preferences(cursor, user_id, state)
