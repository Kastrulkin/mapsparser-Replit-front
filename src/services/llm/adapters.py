from __future__ import annotations

import os
import sys
import time
import uuid
from typing import Any

import requests
from services.pii_protection.gateway import PIIProtectionError
from services.ai_spend_budget import guarded_post, BudgetDenied
from services.llm.contracts import LLMTaskDefinition, LLMTaskRequest, LLMTaskResult
from services.llm.registry import model_for_definition


def _usage_dict(value: Any) -> dict[str, int]:
    usage = value if isinstance(value, dict) else {}
    prompt_tokens = int(usage.get("prompt_tokens") or 0)
    completion_tokens = int(usage.get("completion_tokens") or 0)
    return {
        "prompt_tokens": prompt_tokens,
        "completion_tokens": completion_tokens,
        "total_tokens": int(usage.get("total_tokens") or prompt_tokens + completion_tokens),
        "reasoning_tokens": int((usage.get("completion_tokens_details") or {}).get("reasoning_tokens") or 0),
    }


def _record_llm_usage(
    request: LLMTaskRequest,
    result: LLMTaskResult,
    *,
    prompt_version: str,
    metadata: dict[str, Any] | None = None,
) -> None:
    if not request.business_id and not request.user_id:
        return
    db = None
    try:
        from database_manager import DatabaseManager
        from psycopg2.extras import Json

        db = DatabaseManager()
        cursor = db.conn.cursor()
        cursor.execute("SELECT to_regclass('public.tokenusage')")
        row = cursor.fetchone()
        table_name = row.get("to_regclass") if isinstance(row, dict) else (row[0] if row else None)
        if not table_name:
            return
        cursor.execute(
            """
            INSERT INTO tokenusage (
                id, business_id, user_id, task_type, model,
                prompt_tokens, completion_tokens, total_tokens, endpoint,
                provider, provider_request_id, latency_ms, request_status,
                prompt_version, shadow, metadata_json
            ) VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s)
            """,
            (
                str(uuid.uuid4()),
                request.business_id or None,
                request.user_id or None,
                request.task_key,
                result.model,
                int(result.usage.get("prompt_tokens") or 0),
                int(result.usage.get("completion_tokens") or 0),
                int(result.usage.get("total_tokens") or 0),
                request.usage_reference or "chat/completions",
                result.provider,
                result.provider_request_id or None,
                result.latency_ms,
                result.status,
                prompt_version,
                bool(result.shadow),
                Json(metadata or {}),
            ),
        )
        db.conn.commit()
    except Exception:
        return
    finally:
        if db is not None:
            try:
                db.close()
            except Exception:
                pass


class GigaChatAdapter:
    provider = "gigachat"

    def generate(
        self,
        request: LLMTaskRequest,
        definition: LLMTaskDefinition,
        *,
        prompt: str,
        shadow: bool = False,
        model_override: str = "",
    ) -> LLMTaskResult:
        from services.gigachat_client import GigaChatProviderError, get_gigachat_client
        from gigachat_config import get_gigachat_config

        started = time.monotonic()
        model = str(
            get_gigachat_config().get_model_config(
                task_type=request.task_key,
                model_override=model_override,
            ).get("model")
            or ""
        )
        try:
            content, usage = get_gigachat_client().analyze_text(
                prompt,
                task_type=request.task_key,
                business_id=request.business_id or None,
                user_id=request.user_id or None,
                usage_reference=request.usage_reference or None,
                prompt_version=request.prompt_version or definition.prompt_version,
                shadow=shadow,
                record_usage=False,
                model_override=model,
                max_output_tokens=definition.max_tokens,
            )
            result = LLMTaskResult(
                status="completed",
                content=str(content or ""),
                provider=self.provider,
                model=model,
                usage=_usage_dict(usage),
                latency_ms=int((time.monotonic() - started) * 1000),
                shadow=shadow,
            )
            return result
        except PIIProtectionError:
            raise
        except GigaChatProviderError as error:
            return LLMTaskResult(
                status="provider_terminal_error",
                provider=self.provider,
                model=model,
                latency_ms=int((time.monotonic() - started) * 1000),
                fallback_reason=error.code,
                shadow=shadow,
            )
        except Exception:
            result = LLMTaskResult(
                status="provider_error",
                provider=self.provider,
                model=model,
                latency_ms=int((time.monotonic() - started) * 1000),
                fallback_reason="GIGACHAT_REQUEST_FAILED",
                shadow=shadow,
            )
            return result


class PhotoProviderError(RuntimeError):
    retryable = False

    def __init__(self, code: str):
        self.code = code
        super().__init__(code)


class DeepSeekAdapter:
    provider = "deepseek"

    def __init__(self) -> None:
        self.api_key = str(os.getenv("DEEPSEEK_API_KEY") or "").strip()
        self.base_url = str(os.getenv("DEEPSEEK_BASE_URL") or "https://api.deepseek.com").rstrip("/")

    def analyze_library_photo(self, image_base64: str, prompt: str, *, business_id: str, user_id: str) -> str:
        from base64 import b64decode, b64encode
        from io import BytesIO
        from urllib.parse import urlsplit

        from PIL import Image, ImageOps
        from services.ai_spend_budget import DEEPSEEK_PHOTO_MAX_OUTPUT, DEEPSEEK_PHOTO_MODEL, DEEPSEEK_PHOTO_PROVIDER

        endpoint = urlsplit(self.base_url)
        if not self.api_key or endpoint.scheme != 'https' or endpoint.netloc != 'api.deepseek.com':
            raise PhotoProviderError('deepseek_photo_unavailable')
        if len(image_base64) > 14_000_000:
            raise PhotoProviderError('photo_too_large')
        try:
            with Image.open(BytesIO(b64decode(image_base64, validate=True))) as photo:
                if photo.width * photo.height > 40_000_000:
                    raise PhotoProviderError('photo_too_large')
                preview = ImageOps.exif_transpose(photo)
                preview.thumbnail((480, 480))
                with BytesIO() as output:
                    preview.convert('RGB').save(output, format='JPEG', quality=80)
                    image = b64encode(output.getvalue()).decode('ascii')
        except (OSError, ValueError, Image.DecompressionBombError):
            raise PhotoProviderError('photo_invalid') from None

        body = {
            'model': DEEPSEEK_PHOTO_MODEL, 'max_tokens': DEEPSEEK_PHOTO_MAX_OUTPUT,
            'thinking': {'type': 'disabled'}, 'response_format': {'type': 'json_object'},
            'messages': [{'role': 'user', 'content': [
                {'type': 'text', 'text': prompt},
                {'type': 'image_url', 'image_url': {'url': 'data:image/jpeg;base64,' + image, 'detail': 'low'}},
            ]}],
        }
        try:
            response = guarded_post(
                lambda: requests.post(f'{self.base_url}/chat/completions', json=body,
                                      headers={'Authorization': 'Bearer ' + self.api_key},
                                      timeout=30, allow_redirects=False),
                body, {'provider': DEEPSEEK_PHOTO_PROVIDER, 'task_key': 'photo_analysis',
                       'business_id': business_id, 'user_id': user_id},
            )
            if response.status_code == 402:
                raise PhotoProviderError('deepseek_payment_required')
            if response.status_code != 200:
                raise PhotoProviderError('deepseek_photo_unavailable')
            import json

            choice = response.json()['choices'][0]
            content = choice['message']['content']
            result = json.loads(content)
            if (choice.get('finish_reason') != 'stop' or not isinstance(result, dict)
                    or not isinstance(result.get('caption'), str) or not result['caption'].strip()
                    or not isinstance(result.get('category'), str)):
                raise PhotoProviderError('deepseek_photo_invalid_response')
            return content
        except BudgetDenied:
            raise PhotoProviderError('deepseek_photo_budget_exceeded') from None
        except (requests.RequestException, KeyError, IndexError, TypeError, ValueError):
            raise PhotoProviderError('deepseek_photo_unavailable') from None

    def generate(
        self,
        request: LLMTaskRequest,
        definition: LLMTaskDefinition,
        *,
        prompt: str,
        shadow: bool = False,
        model_override: str = "",
    ) -> LLMTaskResult:
        model = (
            model_for_definition(definition)
            if definition.model_profile.startswith("deepseek_")
            else str(os.getenv("DEEPSEEK_MODEL_FAST") or "deepseek-flash")
        )
        if not self.api_key:
            result = LLMTaskResult(
                status="provider_unavailable",
                provider=self.provider,
                model=model,
                fallback_reason="DEEPSEEK_API_KEY_MISSING",
                shadow=shadow,
            )
            return result
        expects_json = bool(
            definition.response_kind == "json"
            or request.response_schema
            or definition.response_schema
        )
        effective_prompt = prompt
        if expects_json and "json" not in prompt.lower():
            effective_prompt = prompt + "\n\nReturn only a valid JSON object without markdown."
        body: dict[str, Any] = {
            "model": model,
            "messages": [{"role": "user", "content": effective_prompt}],
            "temperature": definition.temperature,
            "max_tokens": definition.max_tokens,
        }
        if definition.thinking_enabled is not None:
            body["thinking"] = {"type": "enabled" if definition.thinking_enabled else "disabled"}
        if expects_json:
            body["response_format"] = {"type": "json_object"}
        headers = {
            "Authorization": f"Bearer {self.api_key}",
            "Content-Type": "application/json",
        }
        started = time.monotonic()
        last_error = ""
        attempts = 1 if request.task_key in {"operator_tool_plan", "content_plan_direction", "content_platform_variants_foreign"} else 2
        for attempt in range(attempts):
            try:
                response = guarded_post(
                    lambda: requests.post(
                        f"{self.base_url}/chat/completions",
                        headers=headers, json=body, timeout=definition.timeout_seconds),
                    body, {'provider': 'deepseek', 'task_key': request.task_key,
                           'business_id': request.business_id, 'user_id': request.user_id})
                if response.status_code in {429, 500, 502, 503, 504} and attempt + 1 < attempts:
                    last_error = f"HTTP_{response.status_code}"
                    time.sleep(0.4)
                    continue
                response.raise_for_status()
                payload = response.json()
                choices = payload.get("choices") if isinstance(payload.get("choices"), list) else []
                message = choices[0].get("message") if choices and isinstance(choices[0], dict) else {}
                content = str(message.get("content") or "") if isinstance(message, dict) else ""
                finish = str(choices[0].get("finish_reason") or "") if choices and isinstance(choices[0], dict) else ""
                result = LLMTaskResult(
                    status="provider_refusal" if finish == "content_filter" or (isinstance(message,dict) and message.get("refusal")) else "truncated_response" if finish == "length" else "completed" if content else "empty_response",
                    finish_reason=finish,
                    content=content,
                    provider=self.provider,
                    model=str(payload.get("model") or model),
                    usage=_usage_dict(payload.get("usage")),
                    latency_ms=int((time.monotonic() - started) * 1000),
                    fallback_reason="DEEPSEEK_OUTPUT_LIMIT" if finish == "length" else "" if content else "DEEPSEEK_EMPTY_RESPONSE",
                    shadow=shadow,
                    provider_request_id=str(payload.get("id") or ""),
                )
                return result
            except BudgetDenied:
                return LLMTaskResult(
                    status="budget_exceeded", provider=self.provider, model=model,
                    fallback_reason="deepseek_budget_exceeded", shadow=shadow,
                    latency_ms=int((time.monotonic() - started) * 1000))
            except PIIProtectionError:
                raise
            except Exception:
                last_error = str(sys.exc_info()[1])[:240]
                failure = sys.exception()
                failure_status = "provider_timeout" if isinstance(failure, requests.Timeout) else "provider_error"
                if attempt + 1 < attempts:
                    time.sleep(0.4)
        result = LLMTaskResult(
            status=failure_status,
            provider=self.provider,
            model=model,
            latency_ms=int((time.monotonic() - started) * 1000),
            fallback_reason="DEEPSEEK_REQUEST_FAILED",
            shadow=shadow,
        )
        return result


class CloudRuAdapter:
    """Opt-in Cloud.ru route; defaults to an internal ai-sage model only."""

    provider = "cloudru"

    def generate(
        self,
        request: LLMTaskRequest,
        definition: LLMTaskDefinition,
        *,
        prompt: str,
        shadow: bool = False,
        model_override: str = "",
    ) -> LLMTaskResult:
        from services.cloud_ru_foundation import (
            CloudRuConfigurationError,
            CloudRuFoundationClient,
        )

        started = time.monotonic()
        try:
            client = CloudRuFoundationClient()
        except CloudRuConfigurationError as error:
            return LLMTaskResult(
                status="provider_unavailable",
                provider=self.provider,
                model=str(model_override or os.getenv("CLOUD_RU_CHAT_MODEL") or ""),
                fallback_reason=str(error),
                shadow=shadow,
                latency_ms=int((time.monotonic() - started) * 1000),
            )
        model = str(model_override or client.config.chat_model).strip()
        expects_json = bool(
            definition.response_kind == "json"
            or request.response_schema
            or definition.response_schema
        )
        effective_prompt = prompt
        if expects_json and "json" not in prompt.lower():
            effective_prompt = prompt + "\n\nReturn only a valid JSON object without markdown."
        body: dict[str, Any] = {
            "model": model,
            "messages": [{"role": "user", "content": effective_prompt}],
            "temperature": definition.temperature,
            "max_tokens": definition.max_tokens,
        }
        if expects_json:
            body["response_format"] = {"type": "json_object"}
        try:
            payload = client.chat_completion(
                body,
                timeout=definition.timeout_seconds,
                context={
                    "task_key": request.task_key,
                    "business_id": request.business_id,
                    "user_id": request.user_id,
                },
            )
            choices = payload.get("choices") if isinstance(payload.get("choices"), list) else []
            choice = choices[0] if choices and isinstance(choices[0], dict) else {}
            message = choice.get("message") if isinstance(choice.get("message"), dict) else {}
            content = str(message.get("content") or "")
            finish = str(choice.get("finish_reason") or "")
            return LLMTaskResult(
                status=(
                    "provider_refusal"
                    if finish == "content_filter" or message.get("refusal")
                    else "truncated_response"
                    if finish == "length"
                    else "completed"
                    if content
                    else "empty_response"
                ),
                finish_reason=finish,
                content=content,
                provider=self.provider,
                model=str(payload.get("model") or model),
                usage=_usage_dict(payload.get("usage")),
                latency_ms=int((time.monotonic() - started) * 1000),
                fallback_reason=(
                    "CLOUD_RU_OUTPUT_LIMIT"
                    if finish == "length"
                    else ""
                    if content
                    else "CLOUD_RU_EMPTY_RESPONSE"
                ),
                shadow=shadow,
                provider_request_id=str(payload.get("id") or ""),
            )
        except BudgetDenied:
            return LLMTaskResult(
                status="budget_exceeded",
                provider=self.provider,
                model=model,
                fallback_reason="cloudru_budget_exceeded",
                shadow=shadow,
                latency_ms=int((time.monotonic() - started) * 1000),
            )
        except PIIProtectionError:
            raise
        except CloudRuConfigurationError as error:
            return LLMTaskResult(
                status="provider_unavailable",
                provider=self.provider,
                model=model,
                fallback_reason=str(error),
                shadow=shadow,
                latency_ms=int((time.monotonic() - started) * 1000),
            )
        except requests.Timeout:
            return LLMTaskResult(
                status="provider_timeout",
                provider=self.provider,
                model=model,
                fallback_reason="CLOUD_RU_REQUEST_TIMEOUT",
                shadow=shadow,
                latency_ms=int((time.monotonic() - started) * 1000),
            )
        except Exception:
            return LLMTaskResult(
                status="provider_error",
                provider=self.provider,
                model=model,
                fallback_reason="CLOUD_RU_REQUEST_FAILED",
                shadow=shadow,
                latency_ms=int((time.monotonic() - started) * 1000),
            )
