"""Narrow bridge for one approval-bound Yandex browser publication.

The browser service owns UI interaction.  This module only serializes a frozen
ledger attempt and never retries an ambiguous provider effect.
"""

from __future__ import annotations

import base64
import hashlib
import hmac
import json
import os
import sys
import urllib.error
import urllib.request
from typing import Any

from services.media_file_storage import load_media_file


def _json_dict(value: Any) -> dict[str, Any]:
    return value if isinstance(value, dict) else {}


def _browser_token() -> str:
    secret = str(os.getenv("EXTERNAL_AUTH_SECRET_KEY") or "").strip()
    if not secret:
        return ""
    return hmac.new(secret.encode(), b"localos-yandex-browser-control-v1", hashlib.sha256).hexdigest()


def _files(snapshot: dict[str, Any]) -> list[dict[str, str]]:
    files: list[dict[str, str]] = []
    for item in snapshot.get("media") or []:
        if not isinstance(item, dict):
            raise ValueError("approval_media_invalid")
        path = str(item.get("storage_path") or "").strip()
        content_hash = str(item.get("content_hash") or "").strip()
        mime_type = str(item.get("mime_type") or "").strip()
        asset_id = str(item.get("asset_id") or "").strip()
        data = load_media_file(path) if path else b""
        if not path or not content_hash or not mime_type or not asset_id or not data or hashlib.sha256(data).hexdigest() != content_hash:
            raise ValueError("approved_photo_unavailable")
        extension = {"image/jpeg": "jpg", "image/png": "png", "image/webp": "webp"}.get(mime_type)
        if not extension:
            raise ValueError("approved_photo_type_unsupported")
        files.append({"name": f"{asset_id}.{extension}", "mimeType": mime_type, "content_hash": content_hash,
                      "data_base64": base64.b64encode(data).decode("ascii")})
    return files


def _outcome(response: dict[str, Any]) -> dict[str, Any]:
    outcome = str(response.get("publish_outcome") or "").strip()
    if outcome not in {"accepted", "not_attempted", "rejected", "uncertain"}:
        outcome = "uncertain"
    result = {
        "publish_outcome": outcome,
        "status": str(response.get("status") or "").strip(),
        "provider_post_id": str(response.get("provider_post_id") or "").strip(),
        "provider_post_url": str(response.get("provider_post_url") or "").strip(),
        "last_error": str(response.get("last_error") or "").strip(),
        "metadata_json": {"provider_status": str(response.get("provider_status") or response.get("status") or "").strip()},
    }
    receipt = response.get("provider_receipt")
    if isinstance(receipt, dict):
        safe_receipt = {
            key: receipt[key]
            for key in ("org_id", "post_id", "permanent_id", "publication_time", "moderation_status", "text_moderation_status", "image_status", "image_count", "image_binding_hash")
            if isinstance(receipt.get(key), (str, int, float, bool))
        }
        if safe_receipt:
            result["metadata_json"]["provider_receipt"] = safe_receipt
    if outcome == "accepted" and not (result["provider_post_id"] or result["provider_post_url"]):
        result["publish_outcome"] = "uncertain"
    if outcome == "accepted" and result["status"] not in {"published", "pending_moderation"}:
        result["publish_outcome"] = "uncertain"
    return result


def _publication_payload(post: dict[str, Any], snapshot: dict[str, Any], attempt_id: str) -> dict[str, Any]:
    binding = _json_dict(snapshot.get("binding"))
    recipient = _json_dict(binding.get("recipient"))
    target = _json_dict(binding.get("target"))
    if str(binding.get("provider") or "") != "yandex_maps" or not str(recipient.get("org_id") or "").isdigit():
        raise ValueError("yandex_browser_binding_invalid")
    return {
        "attempt_id": str(attempt_id), "post_id": str(post.get("id") or ""),
        "approval_id": str(post.get("approval_id") or ""), "snapshot_hash": str(snapshot.get("hash") or ""),
        "branch": {"org_id": str(recipient.get("org_id") or ""), "name": str(target.get("name") or ""), "address": str(target.get("address") or ""), "online": target.get("online") is True},
        "text": str(post.get("platform_text") or post.get("base_text") or "").strip(), "files": _files(snapshot),
    }


def publish_yandex_browser_post(cursor: Any, post: dict[str, Any], snapshot: dict[str, Any], attempt_id: str) -> dict[str, Any]:
    """Call the private browser once; errors after request creation are uncertain."""
    token = _browser_token()
    if not token:
        return {"publish_outcome": "not_attempted", "status": "needs_manual_publish", "last_error": "yandex_browser_not_configured"}
    try:
        payload = _publication_payload(post, snapshot, attempt_id)
    except ValueError:
        return {"publish_outcome": "not_attempted", "status": "needs_review", "last_error": "approved_media_unavailable"}
    request = urllib.request.Request(
        "http://yandex-browser:8096/publication/execute",
        data=json.dumps(payload, ensure_ascii=False).encode("utf-8"),
        headers={"Authorization": "Bearer " + token, "Content-Type": "application/json"}, method="POST",
    )
    try:
        response = urllib.request.urlopen(request, timeout=90)
        try:
            raw = response.read().decode("utf-8")
            decoded = json.loads(raw)
            return _outcome(decoded) if isinstance(decoded, dict) else {"publish_outcome": "uncertain", "last_error": "browser_response_invalid"}
        finally:
            response.close()
    except urllib.error.HTTPError:
        error = sys.exc_info()[1]
        code = int(getattr(error, "code", 0) or 0)
        if 400 <= code < 500 and code not in {408, 409}:
            return {"publish_outcome": "rejected", "status": "failed", "last_error": f"browser_http_{code}"}
        return {"publish_outcome": "uncertain", "last_error": f"browser_http_{code}"}
    except (OSError, ValueError, json.JSONDecodeError):
        return {"publish_outcome": "uncertain", "last_error": "browser_transport_ambiguous"}


def reconcile_yandex_browser_post(post: dict[str, Any], snapshot: dict[str, Any], attempt_id: str) -> dict[str, Any]:
    """Read a known attempt once; this endpoint cannot create a new publish intent."""
    token = _browser_token()
    if not token:
        return {"publish_outcome": "not_attempted", "status": "needs_review", "last_error": "yandex_browser_reconcile_unavailable"}
    try:
        payload = _publication_payload(post, snapshot, attempt_id)
    except ValueError:
        return {"publish_outcome": "not_attempted", "status": "needs_review", "last_error": "yandex_browser_reconcile_payload_invalid"}
    request = urllib.request.Request("http://yandex-browser:8096/publication/reconcile",
        data=json.dumps(payload, ensure_ascii=False).encode("utf-8"),
        headers={"Authorization": "Bearer " + token, "Content-Type": "application/json"}, method="POST")
    try:
        response = urllib.request.urlopen(request, timeout=90)
        try:
            decoded = json.loads(response.read().decode("utf-8"))
            return _outcome(decoded) if isinstance(decoded, dict) else {"publish_outcome": "uncertain", "last_error": "browser_reconcile_response_invalid"}
        finally:
            response.close()
    except urllib.error.HTTPError:
        error = sys.exc_info()[1]
        code = int(getattr(error, "code", 0) or 0)
        if 400 <= code < 500 and code not in {408, 409}:
            return {"publish_outcome": "rejected", "status": "failed", "last_error": f"browser_reconcile_http_{code}"}
        return {"publish_outcome": "uncertain", "last_error": f"browser_reconcile_http_{code}"}
    except (OSError, ValueError, json.JSONDecodeError):
        return {"publish_outcome": "uncertain", "last_error": "browser_reconcile_transport_ambiguous"}
