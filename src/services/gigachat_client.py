#!/usr/bin/env python3
"""
GigaChat клиент с ротацией ключей и retry логикой
"""
import os
import sys
import json
import time
import random
import base64
import requests
from typing import Dict, Any, List, Tuple, Optional
import json
from datetime import datetime, timedelta
from gigachat_config import get_gigachat_config


class GigaChatProviderError(RuntimeError):
    """Safe provider failure that preserves retry semantics without response bodies."""

    def __init__(self, *, code: str, status_code: int, retryable: bool):
        super().__init__('Лимит расхода AI достигнут или бюджет недоступен. Генерация остановлена; проверьте бюджет перед повтором.'
                         if code == 'gigachat_budget_exceeded' else f"GigaChat request rejected (HTTP {status_code})")
        self.code = code
        self.status_code = status_code
        self.retryable = retryable


class GigaChatClient:
    def __init__(self):
        """Compatibility facade; all generation uses Cloud.ru Foundation Models."""
        from services.cloud_ru_foundation import CloudRuFoundationClient
        self.cloud = CloudRuFoundationClient()
        self.base_url = self.cloud.config.base_url
        self.config = get_gigachat_config()
        self.verify_tls = True
        self.credentials_pool = []
        self.current_index = 0
        self.last_auth_error = None

    
    def _load_credentials(self):
        """Retired OAuth compatibility hook. Cloud.ru uses one configured API key."""
        return None

    
    def _rotate_credentials(self):
        """Retired OAuth compatibility hook. Cloud.ru uses one configured API key."""
        return None

    
    def _get_current_credentials(self):
        raise RuntimeError("SBER_OAUTH_RETIRED_USE_CLOUD_RU")

    
    def get_access_token(self) -> str:
        """Legacy callers receive the configured Cloud.ru credential; no OAuth request."""
        if not self.cloud.config.api_key:
            raise RuntimeError("CLOUD_RU_API_KEY_MISSING")
        return self.cloud.config.api_key

    
    def _post_with_retry(self, url, headers, json_body, max_retries=3, timeout=60, budget_context=None):
        """Translate the legacy payload, preserving privacy and spend gates in the Cloud client.

        Caller URLs and headers are deliberately ignored: retired endpoints cannot be used.
        Rejected calls never rotate credentials or fall back to the retired provider.
        """
        body = dict(json_body)
        parameters = body.pop("parameters", {})
        for key in ("temperature", "max_tokens", "top_p", "frequency_penalty", "presence_penalty"):
            if key in parameters and key not in body:
                body[key] = parameters[key]
        body["model"] = self.cloud.config.chat_model
        functions = body.pop("functions", None)
        if functions:
            body["tools"] = [{"type": "function", "function": fn} for fn in functions]
            body["tool_choice"] = "auto"
        try:
            result = self.cloud.chat_completion(body, timeout=timeout, context=budget_context)
        except requests.HTTPError:
            error = sys.exc_info()[1]
            status = int(error.response.status_code) if error.response is not None else 502
            raise GigaChatProviderError(
                code="gigachat_payment_required" if status == 402 else "cloudru_request_rejected",
                status_code=status, retryable=status in {408, 425, 429, 500, 502, 503, 504},
            ) from None
        for choice in result.get("choices", []):
            message = choice.get("message", {})
            calls = message.get("tool_calls") or []
            if calls:
                if len(calls) != 1:
                    raise RuntimeError("CLOUD_RU_MULTIPLE_TOOL_CALLS_UNSUPPORTED")
                function = calls[0].get("function", {})
                arguments = function.get("arguments", {})
                if isinstance(arguments, str):
                    arguments = json.loads(arguments)
                message["function_call"] = {"name": function.get("name"), "arguments": arguments}
        return result

    
    def upload_file_simple(self, file_data: bytes, filename: str) -> str:
        raise RuntimeError("SBER_FILE_UPLOAD_RETIRED_USE_CLOUD_RU_IMAGE_CONTENT")


    def analyze_screenshot(self, image_base64: str, prompt: str, task_type: str = None,
                          business_id: str = None, user_id: str = None) -> str:
        from services.cloud_ru_foundation import DEFAULT_VISION_MODEL
        model = str(os.getenv("CLOUD_RU_VISION_MODEL") or DEFAULT_VISION_MODEL).strip()
        body = {
            "model": model,
            "messages": [{"role": "user", "content": [
                {"type": "text", "text": prompt},
                {"type": "image_url", "image_url": {"url": "data:image/png;base64," + image_base64}},
            ]}],
            "temperature": 0.1,
            "max_tokens": 4000,
        }
        result = self.cloud.chat_completion(body, timeout=180, context={
            "task_key": task_type or "photo_analysis", "business_id": business_id, "user_id": user_id,
        })
        choice = (result.get("choices") or [{}])[0]
        if choice.get("finish_reason") in {"length", "content_filter"}:
            raise RuntimeError("CLOUD_RU_VISION_RESPONSE_INCOMPLETE")
        content = str(choice.get("message", {}).get("content") or "")
        if not content:
            raise RuntimeError("CLOUD_RU_VISION_EMPTY_RESPONSE")
        if business_id or user_id:
            self._save_token_usage(business_id=business_id, user_id=user_id,
                task_type=task_type or "photo_analysis", model=model,
                usage_info=result.get("usage", {}), provider="cloudru", endpoint="chat/completions")
        return content

    
    def analyze_text(self, prompt: str, task_type: str = None, functions: List[Dict] = None,
                     business_id: str = None, user_id: str = None,
                     usage_reference: str = None, prompt_version: str = None,
                     shadow: bool = False, record_usage: bool = True,
                     model_override: str = "", max_output_tokens: int = 0) -> Tuple[str, Dict[str, Any]]:
        """Анализ текста с поддержкой Function Calling
        
        Args:
            prompt: Текст промпта
            task_type: Тип задачи для выбора модели (service_optimization, review_reply, 
                      news_generation, ai_agent_marketing, ai_agent_booking, ai_agent_booking_complex)
            functions: Список функций для Function Calling (опционально)
            business_id: ID бизнеса для сохранения статистики токенов (опционально)
            user_id: ID пользователя для сохранения статистики токенов (опционально)
        
        Returns:
            Tuple[str, Dict]: (content, usage_info) - содержимое ответа и информация об использовании токенов
        """
        started_at = time.monotonic()
        try:
            token = self.get_access_token()
            
            url = f"{self.base_url}/chat/completions"
            headers = {
                "Authorization": f"Bearer {token}",
                "Content-Type": "application/json"
            }
            
            model_config = self.config.get_model_config(
                task_type=task_type,
                model_override=model_override,
            )
            data = {
                "model": model_config["model"],
                "messages": [
                    {
                        "role": "user",
                        "content": prompt
                    }
                ],
                "parameters": {
                    "temperature": model_config["temperature"],
                    "max_tokens": model_config["max_tokens"],
                    "top_p": model_config.get("top_p", 1),
                    "frequency_penalty": model_config.get("frequency_penalty", 0),
                    "presence_penalty": model_config.get("presence_penalty", 0)
                }
            }
            
            # Добавляем функции для Function Calling, если они указаны
            if functions:
                data["functions"] = functions
                data["parameters"]["function_call"] = "auto"
            
            data['max_tokens'] = min(model_config['max_tokens'], max_output_tokens) if max_output_tokens > 0 else model_config['max_tokens']
            context = {'task_key': task_type, 'business_id': business_id, 'user_id': user_id}
            if usage_reference:
                context['operation_id'] = usage_reference
            result = self._post_with_retry(url, headers, data, max_retries=3, budget_context=context)
            
            # Извлекаем usage из ответа
            usage_info = {}
            if "usage" in result:
                usage_info = {
                    "prompt_tokens": result["usage"].get("prompt_tokens", 0),
                    "completion_tokens": result["usage"].get("completion_tokens", 0),
                    "total_tokens": result["usage"].get("total_tokens", 0)
                }
            elif "alternatives" in result and len(result["alternatives"]) > 0:
                if "usage" in result["alternatives"][0]:
                    usage_info = {
                        "prompt_tokens": result["alternatives"][0]["usage"].get("prompt_tokens", 0),
                        "completion_tokens": result["alternatives"][0]["usage"].get("completion_tokens", 0),
                        "total_tokens": result["alternatives"][0]["usage"].get("total_tokens", 0)
                    }
            
            # Сохраняем использование токенов в БД
            if record_usage and usage_info and (business_id or user_id):
                self._save_token_usage(
                    business_id=business_id,
                    user_id=user_id,
                    task_type=task_type or "unknown",
                    model=self.cloud.config.chat_model,
                    usage_info=usage_info,
                    endpoint=usage_reference or "chat/completions",
                    provider="cloudru",
                    provider_request_id=str(result.get("id") or ""),
                    latency_ms=int((time.monotonic() - started_at) * 1000),
                    request_status="completed",
                    prompt_version=prompt_version or "",
                    shadow=shadow,
                )
            
            # Извлекаем содержимое ответа
            if "alternatives" in result:
                message = result["alternatives"][0]["message"]
                content = message.get("content", "")
                
                # Проверяем, есть ли вызов функции
                if "function_call" in message:
                    function_call = message["function_call"]
                    # Возвращаем информацию о вызове функции
                    return json.dumps({
                        "function_call": {
                            "name": function_call.get("name"),
                            "arguments": function_call.get("arguments", {})
                        }
                    }), usage_info
            elif "choices" in result:
                message = result["choices"][0]["message"]
                content = message.get("content", "")
                
                # Проверяем, есть ли вызов функции
                if "function_call" in message:
                    function_call = message["function_call"]
                    return json.dumps({
                        "function_call": {
                            "name": function_call.get("name"),
                            "arguments": function_call.get("arguments", {})
                        }
                    }), usage_info
            else:
                raise Exception("Неизвестная структура ответа от GigaChat")
            
            # Очищаем JSON от лишних символов (для обратной совместимости)
            import re
            cleaned_content = re.sub(r'}[^}]*$', '}', content) if content else ""
            
            return cleaned_content, usage_info
            
        except Exception as e:
            print(f"❌ Ошибка анализа текста: {e}")
            raise
    
    def _save_token_usage(self, business_id: str = None, user_id: str = None,
                         task_type: str = "unknown", model: str = "unknown",
                         usage_info: Dict[str, Any] = None, endpoint: str = "unknown",
                         provider: str = "cloudru", provider_request_id: str = "",
                         latency_ms: int = 0, request_status: str = "completed",
                         prompt_version: str = "", shadow: bool = False,
                         metadata: Dict[str, Any] = None):
        """Сохранить информацию об использовании токенов в БД"""
        try:
            import uuid
            from database_manager import DatabaseManager
            
            db = DatabaseManager()
            cursor = db.conn.cursor()
            
            # Проверяем, существует ли таблица (PostgreSQL: to_regclass)
            cursor.execute("SELECT to_regclass('public.tokenusage')")
            reg = cursor.fetchone()
            reg_value = None
            if reg:
                reg_value = reg.get("to_regclass") if isinstance(reg, dict) else reg[0]
            if not reg_value:
                db.close()
                return  # Таблица еще не создана
            
            usage_id = str(uuid.uuid4())
            cursor.execute("""
                INSERT INTO TokenUsage 
                (id, business_id, user_id, task_type, model, prompt_tokens, completion_tokens, total_tokens, endpoint,
                 provider, provider_request_id, latency_ms, request_status, prompt_version, shadow, metadata_json)
                VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s, %s)
            """, (
                usage_id,
                business_id,
                user_id,
                task_type,
                model,
                usage_info.get("prompt_tokens", 0),
                usage_info.get("completion_tokens", 0),
                usage_info.get("total_tokens", 0),
                endpoint,
                provider,
                provider_request_id or None,
                int(latency_ms or 0),
                request_status,
                prompt_version or None,
                bool(shadow),
                json.dumps(metadata or {}, ensure_ascii=False),
            ))
            
            db.conn.commit()
            db.close()
            
        except Exception as e:
            print(f"⚠️ Ошибка сохранения использования токенов: {e}")
            # Не прерываем выполнение, если не удалось сохранить статистику
    
    def parse_json_response(self, response_text: str) -> Dict[str, Any]:
        """Парсинг JSON ответа с автокоррекцией"""
        try:
            # Ищем JSON в ответе
            start_idx = response_text.find('{')
            end_idx = response_text.rfind('}') + 1
            
            if start_idx != -1 and end_idx != -1:
                json_str = response_text[start_idx:end_idx]
                return json.loads(json_str)
            else:
                # Если JSON не найден, создаем базовый ответ
                return {
                    "error": "Не удалось найти JSON в ответе",
                    "raw_response": response_text[:500]
                }
                
        except json.JSONDecodeError as e:
            print(f"⚠️ Ошибка парсинга JSON: {e}")
            print(f"⚠️ Позиция ошибки: {e.pos}, длина текста: {len(response_text)}")
            
            # Попробуем исправить обрезанный JSON
            try:
                # Если JSON обрезан, попробуем найти последний валидный элемент массива services
                if '"services"' in response_text and '[' in response_text:
                    # Находим начало массива services
                    services_start = response_text.find('"services"')
                    if services_start != -1:
                        array_start = response_text.find('[', services_start)
                        if array_start != -1:
                            # Пытаемся найти последний валидный объект в массиве
                            # Ищем все закрывающие скобки объектов }
                            brace_count = 0
                            last_valid_brace = -1
                            in_string = False
                            escape_next = False
                            
                            for i in range(array_start, len(response_text)):
                                char = response_text[i]
                                if escape_next:
                                    escape_next = False
                                    continue
                                if char == '\\':
                                    escape_next = True
                                    continue
                                if char == '"' and not escape_next:
                                    in_string = not in_string
                                    continue
                                if not in_string:
                                    if char == '{':
                                        brace_count += 1
                                    elif char == '}':
                                        brace_count -= 1
                                        if brace_count == 0:
                                            last_valid_brace = i
                            
                            if last_valid_brace != -1:
                                # Обрезаем до последнего валидного объекта
                                # Находим начало JSON объекта
                                json_start = response_text.find('{')
                                if json_start != -1:
                                    # Берем от начала до последнего валидного объекта
                                    fixed_json = response_text[json_start:last_valid_brace + 1]
                                    # Закрываем массив services и объект
                                    fixed_json += ']}'
                                    
                                    print(f"🔧 Попытка восстановить обрезанный JSON")
                                    print(f"🔧 Длина восстановленного JSON: {len(fixed_json)}")
                                    parsed = json.loads(fixed_json)
                                    services_count = len(parsed.get('services', []))
                                    print(f"✅ JSON успешно восстановлен, услуг: {services_count}")
                                    return parsed
            except Exception as fix_error:
                print(f"⚠️ Не удалось восстановить JSON: {fix_error}")
                import traceback
                traceback.print_exc()
            
            # Попробуем более простой способ - найти все валидные объекты в массиве
            try:
                import re
                # Ищем все объекты вида {"original_name": ..., "optimized_name": ...}
                # Используем регулярное выражение для поиска валидных JSON объектов
                services_pattern = r'\{"original_name"[^}]*"category"[^}]*\}'
                matches = re.findall(services_pattern, response_text)
                
                if matches:
                    # Собираем валидные объекты в массив
                    valid_services = []
                    for match in matches:
                        try:
                            service_obj = json.loads(match)
                            valid_services.append(service_obj)
                        except:
                            continue
                    
                    if valid_services:
                        print(f"🔧 Найдено {len(valid_services)} валидных услуг через regex")
                        return {
                            "services": valid_services,
                            "general_recommendations": []
                        }
            except Exception as regex_error:
                print(f"⚠️ Regex восстановление не удалось: {regex_error}")
            
            # Попробуем стандартную очистку
            try:
                cleaned = response_text.strip()
                if cleaned.startswith('```json'):
                    cleaned = cleaned[7:]
                if cleaned.endswith('```'):
                    cleaned = cleaned[:-3]
                cleaned = cleaned.strip()
                
                return json.loads(cleaned)
            except:
                # Последняя попытка - вернуть то, что удалось распарсить
                return {
                    "error": "Не удалось распарсить JSON. Возможно, ответ был обрезан из-за большого количества услуг. Попробуйте разбить на несколько скриншотов.",
                    "raw_response": response_text[:1000],
                    "note": f"Длина ответа: {len(response_text)} символов, возможно достигнут лимит токенов"
                }
        except Exception as e:
            return {
                "error": f"Ошибка обработки ответа: {str(e)}",
                "raw_response": response_text[:500]
            }

# Глобальный экземпляр клиента
_gigachat_client = None

def get_gigachat_client() -> GigaChatClient:
    """Получить глобальный экземпляр GigaChat клиента"""
    global _gigachat_client
    if _gigachat_client is None:
        _gigachat_client = GigaChatClient()
    return _gigachat_client

# Функции-хелперы для обратной совместимости
def analyze_text_with_gigachat(prompt: str, task_type: str = None,
                               business_id: str = None, user_id: str = None,
                               usage_reference: str = None) -> str:
    """
    Упрощенная функция для анализа текста (обратная совместимость)
    Возвращает только строку, без информации об использовании токенов
    
    Args:
        prompt: Текст промпта
        task_type: Тип задачи для выбора модели
        business_id: ID бизнеса для отслеживания токенов (опционально)
        user_id: ID пользователя для отслеживания токенов (опционально)
    """
    client = get_gigachat_client()
    content, _ = client.analyze_text(
        prompt, 
        task_type=task_type,
        business_id=business_id,
        user_id=user_id,
        usage_reference=usage_reference,
    )
    return content

def analyze_screenshot_with_gigachat(image_base64: str, prompt: str, task_type: str = None,
                                     business_id: str = None, user_id: str = None) -> str:
    """
    Упрощенная функция для анализа скриншота (обратная совместимость)
    Возвращает только строку, без информации об использовании токенов
    
    Args:
        image_base64: Base64 изображения
        prompt: Текст промпта
        task_type: Тип задачи для выбора модели
        business_id: ID бизнеса для отслеживания токенов (опционально)
        user_id: ID пользователя для отслеживания токенов (опционально)
    """
    client = get_gigachat_client()
    return client.analyze_screenshot(
        image_base64, 
        prompt, 
        task_type=task_type,
        business_id=business_id,
        user_id=user_id
    )
