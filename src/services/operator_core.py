from __future__ import annotations

import re
import json
import hashlib
import os
import uuid
from dataclasses import asdict, dataclass
from datetime import date, datetime, timedelta
from decimal import Decimal, InvalidOperation
from typing import Any, Callable
from zoneinfo import ZoneInfo

from core.action_orchestrator import ActionOrchestrator
from services.agent_capability_handlers import CANONICAL_CAPABILITIES, build_capability_handlers, capability_runtime_contract
from services.operator_capabilities import (
    build_operator_help_response,
    classify_operator_help_intent,
    classify_unanswered_reviews_status_intent,
    get_unanswered_reviews_status,
)
from services.operator_fresh_reviews import classify_fresh_reviews_intent, refresh_reviews_from_operator
from services.operator_finance_ingest import (
    build_finance_sales_preview,
    finance_result_ref,
    finance_sales_ingest_tool_contract,
)
from services.operator_intent_ai_router import classify_operator_intent_with_ai, should_use_ai_intent_router
from services.operator_manual_review import classify_operator_chat_intent, process_operator_chat_message
from services.operator_news_generation import classify_news_generate_intent, generate_news_draft_from_operator
from services.operator_review_reply_bulk import (
    classify_bulk_review_reply_intent,
    generate_review_reply_drafts_for_unanswered_reviews,
)
from services.operator_services_optimization import (
    apply_service_optimization_suggestions,
    classify_services_apply_intent,
    classify_services_optimize_intent,
    optimize_services_from_operator,
)
from services.operator_social_post_generation import classify_social_post_generate_intent, generate_social_post_draft_from_operator
from services.operator_conversations import finish_operator_action, get_operator_action, reject_operator_action
from services.operator_content_history import list_operator_content_history
from services.operator_mobile_today import build_mobile_progress
from services.operator_mobile_modules import list_operator_mobile_module
from services.operator_query import execute_operator_query, operator_query_tool_contract
from services.operator_product_knowledge import (
    build_product_feature_explanation,
    classify_product_explanation_intent,
    read_saved_competitors,
)
from services.operator_scope_summary import build_operator_scope_summary
from services.operator_tool_loop import run_operator_tool_loop
from services.operator_tool_billing import run_paid_operator_tool_loop
from subscription_manager import capability_access_payload


def operator_subscription_block(access, capability):
    """Chat is a shared surface; domain tools retain their paid access."""
    if access is None:
        return None
    prefix = str(capability).split('.')[0]
    required = {
        'maps': 'maps', 'services': 'maps.services', 'reviews': 'maps.reviews',
        'news': 'maps.news', 'competitors': 'maps.competitors',
        'social_post': 'social_content', 'content': 'social_content',
        'finance': 'finance', 'average_ticket': 'average_ticket',
        'partnerships': 'partnerships', 'communications': 'partnerships', 'outreach':'partnerships',
        'agents': 'agents', 'crm': 'progress', 'network': 'progress',
        'appointments': 'management', 'settings': 'operator', 'team': 'operator', 'support': 'operator',
    }.get(prefix, 'management')
    if capability in {'work.journal', 'work.policy', 'work.schedule', 'work.owner_action', 'work.day_brief', 'work.colleague', 'work.review_inbox', 'work.review_decision', 'work.create_action', 'work.action_results', 'work.complete_action'}:
        required = 'team_work' if 'team_work' in set(access.get('capabilities') or []) else 'management'
    if capability in {'operator.help', 'operator.product_explain'}:
        required = 'operator'
    decision = capability_access_payload(access, required)
    if decision['allowed']:
        return None
    return {
        'status': 'blocked', 'capability': capability, 'access': decision,
        'chat_response': decision['reason'], 'blocked_reasons': ['payment_required'],
        'external_writes_performed': False, 'credit_charged': False,
    }


@dataclass(frozen=True)
class OperatorCapability:
    name: str
    title: str
    status: str
    risk_class: str
    approval_policy: str
    result_href: str
    examples: tuple[str, ...]
    backend_capability: str | None = None


CAPABILITIES: tuple[OperatorCapability, ...] = (
    OperatorCapability("operator.help", "Возможности Оператора", "available", "read_only", "none", "/dashboard/operator", ("Что ты умеешь?",)),
    OperatorCapability("operator.product_explain", "Справка по функциям LocalOS", "available", "read_only", "none", "/dashboard/operator", ("Как работает Telegram-радар?", "Что умеет раздел Финансы?")),
    OperatorCapability("operator.query", "Поиск по данным LocalOS", "available", "read_only", "none", "/dashboard/operator", ("Покажи услуги нужной категории", "Покажи последний отзыв", "Найди посты за период")),
    OperatorCapability("maps.status", "Состояние карточки", "available", "read_only", "none", "/dashboard/card", ("В каком состоянии карточка?",)),
    OperatorCapability("maps.refresh", "Обновление карточки и отзывов", "available", "paid_external", "credit_policy", "/dashboard/card", ("Обнови карточку", "Проверь новые отзывы")),
    OperatorCapability("competitors.read", "Сохранённые конкуренты", "available", "read_only", "none", "/dashboard/card?tab=competitors", ("Посмотри, как дела у соседа", "Покажи сохранённых конкурентов")),
    OperatorCapability("competitors.manage", "Наблюдение за конкурентами", "manual", "paid_external", "manual_handoff", "/dashboard/card?tab=competitors", ("Добавь конкурента", "Запусти новую проверку конкурента")),
    OperatorCapability("reviews.read", "Отзывы без ответа", "available", "read_only", "none", "/dashboard/card?tab=reviews&review_filter=needs_reply", ("Есть отзывы без ответа?",)),
    OperatorCapability("reviews.reply.draft", "Черновики ответов", "draft_only", "paid_compute", "credit_policy", "/dashboard/card?tab=reviews&review_filter=needs_reply", ("Подготовь ответы на отзывы",)),
    OperatorCapability("reviews.manual.add", "Добавление отзыва и черновика ответа", "available", "write_internal", "explicit_command", "/dashboard/card?tab=reviews&review_filter=needs_reply", ("Добавь отзыв и подготовь ответ",)),
    OperatorCapability("news.generate", "Черновик новости", "draft_only", "paid_compute", "credit_policy", "/dashboard/content", ("Создай новость про акцию",)),
    OperatorCapability("social_post.generate", "Черновик поста", "draft_only", "paid_compute", "credit_policy", "/dashboard/content", ("Подготовь пост для соцсетей",)),
    OperatorCapability("content_plan.generate", "Контент-план", "available", "write_internal", "explicit_command", "/dashboard/content", ("Сделай контент-план на 30 дней",), "content_plan.item.create_draft"),
    OperatorCapability("content.create_plan", "Черновик контент-плана", "draft_only", "write_internal", "explicit_command", "/dashboard/content", ("Подготовь контент-план",), "content_plan.item.create_draft"),
    OperatorCapability("content.item.edit", "Правка темы поста", "available", "write_internal", "explicit_command", "/dashboard/content", ("Измени тему поста на 15 сентября",)),
    OperatorCapability("content.rules.network", "Правила контента для сети", "available", "bulk_write", "separate_confirmation", "/dashboard/profile", ("Применить ограничение ко всей сети",)),
    OperatorCapability("content.plan.refocus", "Изменение акцента плана", "available", "bulk_write", "separate_confirmation", "/dashboard/content", ("В этом месяце делаем акцент на новой услуге",)),
    OperatorCapability("content.memory.add", "Факты, история и тон бизнеса", "available", "write_internal", "explicit_command", "/dashboard/content", ("Запомни для будущих текстов историю компании",)),
    OperatorCapability("content.history", "История контента и черновиков", "available", "read_only", "none", "/dashboard/content", ("Покажи последние черновики",)),
    OperatorCapability("services.read", "Список услуг", "available", "read_only", "none", "/dashboard/card?tab=services", ("Выдай 3 верхние услуги", "Покажи первые 5 услуг")),
    OperatorCapability("services.prepare_updates", "Подготовка изменений услуг", "draft_only", "paid_compute", "credit_policy", "/dashboard/card?tab=services", ("Найди услуги без цен и подготовь исправления",)),
    OperatorCapability("services.optimize", "Оптимизация услуг", "draft_only", "paid_compute", "credit_policy", "/dashboard/card?tab=services", ("Оптимизируй услуги",)),
    OperatorCapability("services.apply_updates", "Применение изменений услуг", "approval_required", "bulk_write", "separate_confirmation", "/dashboard/card?tab=services", ("Примени подготовленные изменения услуг",)),
    OperatorCapability("services.apply", "Применение предложений по услугам", "approval_required", "bulk_write", "separate_confirmation", "/dashboard/card?tab=services", ("Примени предложения по услугам",)),
    OperatorCapability("services.existing_price", "Изменение цены существующей услуги", "approval_required", "write_internal", "separate_confirmation", "/dashboard/card?tab=services", ("Измени цену существующей услуги",)),
    OperatorCapability("services.create", "Добавление услуги", "available", "write_internal", "explicit_command", "/dashboard/card?tab=services", ("Добавь услугу Трансфер за 50 EUR",)),
    OperatorCapability("services.google.add", "Добавление услуги в Google", "approval_required", "external_write", "separate_confirmation", "/dashboard/card?tab=services", ("Обнови новую услугу в Google",)),
    OperatorCapability("services.price.update", "Изменение цены одной услуги", "available", "write_internal", "explicit_command", "/dashboard/card?tab=services", ("Измени цену услуги Маникюр на 1500",)),
    OperatorCapability("work.journal", "Рабочий журнал", "available", "internal_observation_write", "none", "/dashboard/work-journal", ("Клиент отказался от ухода, дорого",)),
    OperatorCapability('business.knowledge', 'Изменение знаний о бизнесе', 'approval_required', 'internal_write', 'separate_confirmation', '/dashboard/profile?section=knowledge', ('Измени количество кресел',)),
    OperatorCapability("work.schedule", "Планёрка и расписание", "approval_required", "internal_write", "separate_confirmation", "/dashboard/operator", ("Проведи планёрку на сегодня",)),
    OperatorCapability("work.owner_action", "Задачи, напоминания и временный график", "approval_required", "internal_write", "separate_confirmation", "/dashboard/today", ("Напомни мне завтра", "Создай задачу с дедлайном")),
    OperatorCapability("work.day_brief", "Фокус дня и задачи команды", "approval_required", "external_send", "separate_confirmation", "/dashboard/work-journal?item_type=day_brief", ("Фокус дня: внимательно встречаем клиентов", "Мои задачи дня", "Статус задач")),
    OperatorCapability("work.colleague", "Сообщение по планёрке", "approval_required", "external_send", "separate_confirmation", "/dashboard/operator", ("Подготовь сообщение коллеге",)),
    OperatorCapability("work.policy", "Правила рекомендаций", "approval_required", "owner_policy_write", "separate_confirmation", "/dashboard/work-journal", ("Не предлагайте домашний набор",), "work.policy.apply"),
    OperatorCapability("settings.input", "Город, валюта и часовой пояс бизнеса", "approval_required", "internal_write", "separate_confirmation", "/dashboard/operator", ("Укажи валюту и часовой пояс бизнеса",), "finance.daily.apply_operator"),
    OperatorCapability('settings.profile', 'Настройки бизнеса', 'approval_required', 'owner_profile_write', 'separate_confirmation', '/dashboard/profile', ('Измени адрес бизнеса', 'Проставь часовые пояса'), 'business.settings.apply_operator'),
    OperatorCapability('team.read', 'Пользователи бизнеса', 'available', 'read_only', 'none', '/dashboard/profile', ('Покажи пользователей бизнеса',)),
    OperatorCapability('team.manage', 'Добавление сотрудников и роли', 'approval_required', 'access_change', 'separate_confirmation', '/dashboard/profile', ('Добавь Анну администратором',), 'business.team.apply_operator'),
    OperatorCapability("finance.daily.write", "Финансовые итоги и операции", "approval_required", "financial", "separate_confirmation", "/dashboard/finance", ("Сегодня 10 продаж, 2 допа, выручка 350 евро",), "finance.daily.apply_operator"),
    OperatorCapability("finance.manage", "Финансы и импорты", "request_only", "financial", "separate_confirmation", "/dashboard/finance", ("Добавь расход", "Покажи финансовый итог"), "finance.transaction.create"),
    OperatorCapability("finance.read", "Финансовая сводка", "available", "read_only", "none", "/dashboard/finance", ("Покажи выручку и расходы за 30 дней",)),
    OperatorCapability("finance.prepare_transaction", "Подготовка финансовой операции", "approval_required", "financial_write_request", "separate_confirmation", "/dashboard/finance", ("Добавь расход 5000 на рекламу",), "finance.transaction.apply_operator"),
    OperatorCapability("finance.sales_import", "Импорт списка продаж", "approval_required", "financial_write_request", "separate_confirmation", "/dashboard/finance", ("Добавь сегодняшние продажи из этого списка",), "finance.sales_import.apply_operator"),
    OperatorCapability("average_ticket.manage", "Средний чек и допродажи", "manual", "read_or_draft", "manual_handoff", "/dashboard/average-ticket", ("Как увеличить средний чек?",)),
    OperatorCapability("average_ticket.read", "Средний чек и допродажи", "available", "read_only", "none", "/dashboard/average-ticket", ("Что со средним чеком?",)),
    OperatorCapability("crm.stats", "Статистика CRM", "available", "read_only", "none", "/dashboard/progress", ("Покажи статистику записей и загрузки",)),
    OperatorCapability("appointments.read", "Записи клиентов", "available", "read_only", "none", "/dashboard/progress", ("Покажи записи на завтра",), "appointments.read"),
    OperatorCapability("communications.manage", "Чаты и сообщения", "request_only", "communication", "separate_confirmation", "/dashboard/chats", ("Подготовь сообщение клиентам",), "communications.draft"),
    OperatorCapability("communications.draft", "Черновик сообщения", "draft_only", "draft", "none", "/dashboard/chats", ("Подготовь текст напоминания",), "communications.draft"),
    OperatorCapability("communications.control_email", "Контрольное письмо", "approval_required", "external_send", "separate_confirmation", "/dashboard/partnerships", ("Подготовь контрольное письмо",)),
    OperatorCapability("communications.prepare_send", "Подготовка отправки", "approval_required", "external_send_request", "separate_confirmation", "/dashboard/chats", ("Подготовь отправку напоминания клиенту",), "communications.send_reminder"),
    OperatorCapability("partnerships.manage", "Партнёрства и outreach", "request_only", "external_send", "separate_confirmation", "/dashboard/partnerships", ("Найди партнёров рядом",), "partnership.draft_offer"),
    OperatorCapability("partnerships.read", "Партнёрские лиды", "available", "read_only", "none", "/dashboard/partnerships", ("Покажи партнёров в работе",)),
    OperatorCapability("partnerships.search", "Поиск партнёров в LocalOS", "available", "read_only", "none", "/dashboard/partnerships", ("Найди партнёров в нашем списке",)),
    OperatorCapability("partnerships.prepare_message", "Черновик партнёрского сообщения", "draft_only", "draft", "none", "/dashboard/partnerships", ("Подготовь сообщение партнёру",), "partnership.draft_offer"),
    OperatorCapability("partnerships.prepare_search_drafts", "Черновики по группе поиска", "draft_only", "paid_compute", "credit_policy", "/dashboard/partnerships", ("Подготовь письма по отобранным компаниям поиска",)),
    OperatorCapability("partnerships.send_review", "Отправка проверенных писем", "approval_required", "external_send", "separate_confirmation", "/dashboard/partnerships", ("Подготовь просмотр отправки",)),
    OperatorCapability("partnerships.continue_outreach", "Поиск партнёров", "approval_required", "paid_external", "separate_confirmation", "/dashboard/partnerships", ("Найди и проверь новых партнёров",)),
    OperatorCapability("network.manage", "Сеть и локации", "manual", "write_internal", "manual_handoff", "/dashboard/network", ("Покажи проблемные локации",)),
    OperatorCapability("network.read", "Состояние сети и локаций", "available", "read_only", "none", "/dashboard/network", ("Покажи проблемные локации",)),
    OperatorCapability("agents.manage", "Условия автоматизаций", "draft_only", "write_internal", "none", "/dashboard/agents", ("Покажи моих ИИ-сотрудников",)),
    OperatorCapability("agents.create", "Создание ИИ-сотрудника", "approval_required", "paid_compute", "separate_confirmation", "/dashboard/agents", ("Создай автоматизацию, которая каждый день готовит сводку",)),
    OperatorCapability("outreach.ai_rules", "Правила AI-писем Riderra", "approval_required", "internal_write", "separate_confirmation", "/dashboard/partnerships", ("Согласовать правила AI-писем", "Отозвать разрешение AI-аутрича")),
    OperatorCapability("content.handoff", "Передача материалов сотруднику", "approval_required", "internal_write", "separate_confirmation", "/dashboard/content", ("За день до публикации отправляй Ирине материалы через подключённого бота",)),
    OperatorCapability("agents.lifecycle", "Управление ИИ-сотрудником", "approval_required", "internal_write", "separate_confirmation", "/dashboard/agents", ("Поставь ИИ-сотрудника на паузу", "Возобнови автоматизацию")),
    OperatorCapability("agents.run", "Разовый запуск автоматизации", "approval_required", "paid_compute", "separate_confirmation", "/dashboard/agents", ("Запусти эту автоматизацию один раз",)),
    OperatorCapability("agents.read", "Состояние ИИ-сотрудников", "available", "read_only", "none", "/dashboard/agents", ("Какие ИИ-сотрудники активны?",)),
    OperatorCapability("settings.manage", "Настройки и подключения", "manual", "identity_access", "manual_handoff", "/dashboard/settings", ("Проверь подключения",)),
    OperatorCapability("settings.read", "Состояние подключений", "available", "read_only", "none", "/dashboard/settings", ("Какие подключения работают?",)),
    OperatorCapability("support.manage", "Поддержка и диагностика", "manual", "support_read", "manual_handoff", "/dashboard/settings/integrations", ("Почему не работает подключение?",)),
    OperatorCapability("support.read", "Диагностика LocalOS", "available", "support_read", "none", "/dashboard/settings/integrations", ("Что сейчас требует внимания?",)),
    OperatorCapability("reviews.publish_external", "Публикация ответов в карты", "gap", "write_external", "separate_confirmation", "/dashboard/card?tab=reviews", ("Опубликуй ответы в Яндекс",)),
    OperatorCapability("content.publish_external", "Публикация контента", "approval_required", "write_external", "separate_confirmation", "/dashboard/content", ("Опубликуй проверенный пост в выбранные каналы",)),
)


CAPABILITY_BY_NAME = {item.name: item for item in CAPABILITIES}
OPERATOR_ACTION_ORCHESTRATOR = ActionOrchestrator(build_capability_handlers())


MANUAL_MATCHERS: tuple[tuple[str, tuple[str, ...]], ...] = (
    ("competitors.manage", ("конкурент", "сосед")),
    ("finance.manage", ("финанс", "расход", "доход", "выруч", "транзакц")),
    ("average_ticket.manage", ("средн", "допрод", "чек")),
    ("crm.stats", ("бронир", "запис", "визит", "неявк", "загрузк")),
    ("communications.manage", ("чат", "сообщен", "напоминан", "клиентам")),
    ("partnerships.manage", ("партнер", "партнёр", "outreach", "предложен")),
    ("network.manage", ("локац", "филиал", "сеть")),
    ("agents.manage", ("агент", "ии-сотруд", "ии сотруд")),
    ("settings.manage", ("настрой", "подключен", "интеграц")),
    ("support.manage", ("диагност", "не работает", "ошибк")),
)


OPERATOR_ACTION_MARKERS = (
    "проведи",
    "добав",
    "измени",
    "поменя",
    "установ",
    "созд",
    "сдел",
    "состав",
    "подготов",
    "проверь",
    "обнов",
    "покажи",
    "посмотр",
    "найди",
    "отправ",
    "оптимиз",
    "примени",
    "удали",
    "выдай",
    "назови",
    "перечисл",
    "фокус дня",
    "фокус на день",
    "планёрка дня",
    "планерка дня",
    "мои задачи дня",
    "статус задач",
    "сотрудники:",
    "сотрудники max:",
    "сотрудники telegram:",
    "сотрудники кабинет:",
    "задача для",
    "выполнено:",
)


def should_route_operator_message(message: Any) -> bool:
    lowered = str(message or "").strip().lower()
    conversational_queries = (
        "что ты умее",
        "есть отзыв",
        "сколько отзыв",
        "что такое",
        "как работает",
        "расскажи про",
        "объясни",
        "для чего",
        "можно ли",
        "есть ли в localos",
    )
    return len(lowered) >= 5 and (
        any(marker in lowered for marker in OPERATOR_ACTION_MARKERS)
        or any(query in lowered for query in conversational_queries)
    )


def operator_capability_catalog(business_id=None, subscription_access=None) -> list[dict[str, Any]]:
    catalog = []
    for item in CAPABILITIES:
        serialized = asdict(item)
        backend_name = item.backend_capability or item.name
        backend_meta = CANONICAL_CAPABILITIES.get(backend_name)
        if backend_meta:
            serialized["runtime"] = capability_runtime_contract(backend_name)
            serialized["backend_contract"] = dict(backend_meta)
        else:
            serialized["runtime"] = {"capability": backend_name, "runtime_status": "operator_native", "beta_enabled": True}
        if business_id:
            from services import finance_daily, work_journal, operator_request_history
            disabled = ((item.name.startswith('work.') and not work_journal.enabled(business_id))
                        or (item.name == 'finance.daily.write' and not finance_daily.enabled(business_id)))
            if item.name in {'work.schedule','work.colleague'}:
                from services import operator_workday
                disabled = disabled or not operator_workday.enabled(business_id)
            if disabled:
                serialized['status'] = 'disabled'
                serialized['unavailable_reason'] = 'Пилот не включён для этого бизнеса'
            if operator_subscription_block(subscription_access, item.name):
                serialized['status'] = 'disabled'
                serialized['unavailable_reason'] = 'Недоступно на текущем тарифе'
            serialized['channels'] = ['web', 'telegram', 'telegram_mini_app']
            from services.operator_audio import enabled
            serialized['input_types'] = ['text', 'voice'] if enabled('transcription', business_id) else ['text']
            from services.max_webapp_auth import max_enabled
            if max_enabled():
                serialized['channels'].extend(['max_bot', 'max_mini_app'])
        catalog.append(serialized)
    return catalog


def _result_ref(capability: str, entity_id: Any = None, href: Any = None, label: Any = None) -> dict[str, Any]:
    spec = CAPABILITY_BY_NAME.get(capability)
    target_href = str(href or (spec.result_href if spec else "/dashboard/operator")).strip()
    return {
        "entity_type": capability,
        "entity_id": str(entity_id or "").strip() or None,
        "label": str(label or (f"Открыть {spec.title.lower()}" if spec else "Открыть результат")),
        "href": target_href,
    }


def _action(action: str, label: str, *, href: str = "", payload: dict[str, Any] | None = None) -> dict[str, Any]:
    return {"action": action, "label": label, "href": href, "payload": payload or {}}


def standardize_operator_result(result: dict[str, Any], capability: str) -> dict[str, Any]:
    if capability == 'partnerships.continue_outreach' and (result.get('approval') or {}).get('capability') == 'partnerships.send_review':
        capability = 'partnerships.send_review'
    if capability=='services.create' and result.get('status')=='approval_required' and (result.get('approval') or {}).get('envelope',{}).get('distribution_id'):
        capability='services.google.add'
    value = dict(result)
    spec = CAPABILITY_BY_NAME.get(capability)
    value["capability"] = capability
    value["capability_status"] = spec.status if spec else "gap"
    value["summary"] = str(value.get("chat_response") or value.get("summary") or "Команда обработана.")
    existing_ref = value.get("result_ref") if isinstance(value.get("result_ref"), dict) else {}
    entity_id = existing_ref.get("entity_id")
    if not entity_id:
        for key in ("news_draft", "social_post_draft", "draft", "optimization_job", "review"):
            item = value.get(key)
            if isinstance(item, dict) and item.get("id"):
                entity_id = item.get("id")
                break
    value["result_ref"] = _result_ref(
        capability,
        entity_id=entity_id,
        href=existing_ref.get("href"),
        label=existing_ref.get("label"),
    )
    # A control preview or validation error has no persisted email to open.
    if capability == 'communications.control_email' and not entity_id:
        value['result_ref']['href'] = ''
    ui_actions = list(value.get("ui_actions") or [])
    if value["result_ref"]["href"] and not any(str(item.get("href") or "") == value["result_ref"]["href"] for item in ui_actions if isinstance(item, dict)):
        ui_actions.append(
            _action(
                "open_result",
                value["result_ref"]["label"],
                href=value["result_ref"]["href"],
            )
        )
    value["ui_actions"] = ui_actions
    return value


def _registered_capability_envelope(
    *,
    capability: str,
    business_id: str,
    user_id: str,
    channel: str,
    message: str,
    payload: dict[str, Any],
    backend_capability: str | None = None,
) -> dict[str, Any]:
    backend_name = str(backend_capability or CAPABILITY_BY_NAME[capability].backend_capability or capability)
    from services.operator_chat_service import current_request_key
    request_key = current_request_key.get()
    idempotency_source = json.dumps([business_id, user_id, channel, backend_name, request_key, message.strip(), payload], sort_keys=True, default=str)
    return {
        "tenant_id": business_id,
        "actor": {"id": user_id, "type": "user", "channel": channel},
        "trace_id": str(uuid.uuid4()),
        "idempotency_key": "operator:" + hashlib.sha256(idempotency_source.encode("utf-8")).hexdigest(),
        "capability": backend_name,
        "payload": payload,
        "approval": {"mode": "auto", "ttl_sec": 1800},
        "billing": {"tariff_id": "operator", "reserve_tokens": 1},
    }


def _operator_action_actor(user_id, business_id, cursor=None):
    from services.operator_audio import authorize_actor
    if cursor is None:
        from database_manager import DatabaseManager
        db = DatabaseManager()
        try:
            return _operator_action_actor(user_id, business_id, db.conn.cursor())
        finally:
            db.close()
    actor, _ = authorize_actor(cursor, user_id, business_id)
    return {"user_id": user_id, "is_superadmin": bool(actor.get("is_superadmin"))}


def _execute_registered_capability(
    *,
    cursor=None,
    capability: str,
    business_id: str,
    user_id: str,
    channel: str,
    message: str,
    payload: dict[str, Any],
    backend_capability: str | None = None,
    orchestrator: ActionOrchestrator | None = None,
) -> dict[str, Any]:
    envelope = _registered_capability_envelope(
        capability=capability,
        business_id=business_id,
        user_id=user_id,
        channel=channel,
        message=message,
        payload=payload,
        backend_capability=backend_capability,
    )
    execution = (orchestrator or OPERATOR_ACTION_ORCHESTRATOR).execute(
        envelope,
        _operator_action_actor(user_id, business_id, cursor),
    )
    if execution.get("success") and execution.get("status") == "pending_human":
        return standardize_operator_result(
            {
                "status": "approval_required",
                "chat_response": "Действие подготовлено в защищённом контуре LocalOS и ожидает подтверждения.",
                "action_id": execution.get("action_id"),
                "approval": execution.get("approval") or {},
                "external_writes_performed": False,
            },
            capability,
        )
    if not execution.get("success"):
        failed = {
            "status": "error",
            "chat_response": "Не удалось выполнить команду через безопасный контур LocalOS.",
            "error": execution.get("error"),
            "error_code": execution.get("error_code"),
            "action_id": execution.get("action_id"),
            "external_writes_performed": False,
        }
        return standardize_operator_result(failed, capability)
    backend_result = execution.get("result") if isinstance(execution.get("result"), dict) else {}
    count = int(backend_result.get("count") or 0)
    drafts = backend_result.get("drafts") or []
    response_text = ("Подготовил черновик. Ничего не отправлено.\n\n" + "\n\n".join(str(draft.get("message") or "") for draft in drafts)) if drafts else f"Нашёл записей: {count}."
    completed = {
        **backend_result,
        "status": "completed",
        "chat_response": response_text,
        "action_id": execution.get("action_id"),
        "billing": execution.get("billing") or {},
        "external_writes_performed": False,
    }
    return standardize_operator_result(completed, capability)


def _prepare_registered_capability_approval(
    *,
    cursor=None,
    capability: str,
    tool_name: str,
    business_id: str,
    user_id: str,
    channel: str,
    message: str,
    payload: dict[str, Any],
    backend_capability: str | None = None,
    orchestrator: ActionOrchestrator | None = None,
) -> dict[str, Any]:
    prepared = _execute_registered_capability(cursor=cursor,
        capability=capability,
        business_id=business_id,
        user_id=user_id,
        channel=channel,
        message=message,
        payload=payload,
        backend_capability=backend_capability,
        orchestrator=orchestrator,
    )
    if prepared.get("status") != "approval_required" or not prepared.get("action_id"):
        return prepared
    backend_name = str(backend_capability or CAPABILITY_BY_NAME[capability].backend_capability or capability)
    return {
        **prepared,
        "approval": {
            "status": "pending",
            "capability": tool_name,
            "summary": str(message or "").strip(),
            "envelope": {
                "tool": tool_name,
                "orchestrator_action_id": str(prepared.get("action_id") or ""),
                "backend_capability": backend_name,
            },
        },
    }


def _prepare_finance_sales_approval(
    cursor: Any,
    *,
    business_id: str,
    user_id: str,
    channel: str,
    message: str,
    arguments: Any,
    orchestrator: ActionOrchestrator | None,
) -> dict[str, Any]:
    preview = build_finance_sales_preview(
        cursor,
        business_id=business_id,
        message=message,
        arguments=arguments,
    )
    if preview.get("status") != "ready":
        return preview
    prepared = _prepare_registered_capability_approval(cursor=cursor,
        capability="finance.sales_import",
        tool_name="finance.ingest_sales",
        business_id=business_id,
        user_id=user_id,
        channel=channel,
        message=message,
        payload={
            "rows": list(preview.get("rows") or []),
            "source": "operator_chat",
            "source_hash": preview.get("source_hash"),
            "import_batch_id": preview.get("import_batch_id"),
        },
        backend_capability="finance.sales_import.apply_operator",
        orchestrator=orchestrator,
    )
    finance_preview = {
        "rows": list(preview.get("rows") or []),
        "duplicate_count": int(preview.get("duplicate_count") or 0),
        "recognized_count": int(preview.get("recognized_count") or 0),
        "import_count": int(preview.get("import_count") or 0),
        "total_amount": preview.get("total_amount"),
    }
    if prepared.get("status") != "approval_required":
        return {
            **prepared,
            "finance_preview": finance_preview,
            "result_ref": finance_result_ref(),
            "external_writes_performed": False,
        }
    return {
        **prepared,
        "chat_response": preview.get("chat_response"),
        "finance_preview": finance_preview,
        "result_ref": finance_result_ref(),
        "external_writes_performed": False,
    }


def _appointments_payload(message: str, limit: Any) -> dict[str, Any]:
    lowered = message.lower()
    payload: dict[str, Any] = {"limit": max(1, min(int(limit or 5), 50))}
    if "завтр" in lowered:
        target = date.today() + timedelta(days=1)
        payload.update({"from": target.isoformat(), "to": target.isoformat()})
    elif "сегодн" in lowered:
        target = date.today()
        payload.update({"from": target.isoformat(), "to": target.isoformat()})
    return payload


def _clarification(capability: str, question: str, pending_context: dict[str, Any]) -> dict[str, Any]:
    result = {
        "status": "clarification_required",
        "intent": capability,
        "chat_response": question,
        "clarification": {"question": question, "pending_context": pending_context},
        "blocked_reasons": ["required_parameter_missing"],
        "external_writes_performed": False,
    }
    return standardize_operator_result(result, capability)


def _extract_service_price(message: str) -> tuple[str, Decimal | None]:
    clean = str(message or "").strip()
    price_match = re.search(r"(?:цен\w*[^\d]{0,20}|\sна\s)(\d+(?:[.,]\d{1,2})?)", clean, re.IGNORECASE)
    price: Decimal | None = None
    if price_match:
        try:
            price = Decimal(price_match.group(1).replace(",", "."))
        except InvalidOperation:
            price = None
    name_match = re.search(
        r"услуг(?:у|и|е)?\s+[«\"']?(.+?)[»\"']?\s+(?:на|до|=)\s*\d",
        clean,
        re.IGNORECASE,
    )
    if not name_match:
        name_match = re.search(r"услуг(?:у|и|е)?\s+[«\"']?(.+?)[»\"']?$", clean, re.IGNORECASE)
    service_name = str(name_match.group(1) if name_match else "").strip(" «»\"'")
    return service_name, price


def _is_service_price_intent(message: str) -> bool:
    lowered = str(message or "").lower()
    return "услуг" in lowered and "цен" in lowered and any(marker in lowered for marker in ("измени", "поменя", "установ", "постав"))


def _is_services_read_intent(message: str) -> bool:
    lowered = str(message or "").lower()
    return "услуг" in lowered and any(
        marker in lowered for marker in ("выдай", "покаж", "назови", "перечисл", "какие", "каких")
    )


def _is_services_inventory_intent(message: str) -> bool:
    lowered = str(message or "").lower()
    return "услуг" in lowered and "сколько" in lowered


def _service_source_title(source: Any) -> str:
    normalized = str(source or "localos").strip().lower().replace("-", "_")
    titles = {
        "yandex": "Яндекс Карты",
        "yandex_maps": "Яндекс Карты",
        "yandex_business": "Яндекс Бизнес",
        "2gis": "2ГИС",
        "two_gis": "2ГИС",
        "google": "Google Maps",
        "google_maps": "Google Maps",
        "apple": "Apple Maps",
        "apple_maps": "Apple Maps",
        "localos": "LocalOS",
    }
    return titles.get(normalized, str(source or "LocalOS").strip())


def _read_services_inventory(cursor: Any, *, business_id: str) -> dict[str, Any]:
    cursor.execute(
        """
        SELECT COALESCE(NULLIF(LOWER(TRIM(source)), ''), 'localos') AS source,
               COUNT(*) AS cnt
        FROM userservices
        WHERE business_id = %s AND COALESCE(is_active, TRUE) = TRUE
        GROUP BY COALESCE(NULLIF(LOWER(TRIM(source)), ''), 'localos')
        ORDER BY COUNT(*) DESC, source ASC
        """,
        (business_id,),
    )
    columns = [item[0] for item in (getattr(cursor, "description", None) or [])]
    source_counts = []
    for raw in cursor.fetchall() or []:
        row = dict(raw) if isinstance(raw, dict) else {
            columns[index]: raw[index] for index in range(min(len(columns), len(raw)))
        }
        count = int(row.get("cnt") or 0)
        if count <= 0:
            continue
        source = str(row.get("source") or "localos")
        source_counts.append({"source": source, "title": _service_source_title(source), "count": count})
    total_count = sum(item["count"] for item in source_counts)
    if source_counts:
        breakdown = ", ".join(f"{item['title']} — {item['count']}" for item in source_counts)
        chat_response = f"Активных записей услуг: {total_count}. По источникам: {breakdown}."
    else:
        chat_response = "В выбранном бизнесе пока нет активных услуг из LocalOS или подключённых карт."
    return standardize_operator_result(
        {
            "status": "completed",
            "intent": "services.inventory",
            "chat_response": chat_response,
            "count": total_count,
            "source_counts": source_counts,
            "external_writes_performed": False,
        },
        "services.read",
    )


def _read_business_profile(cursor: Any, *, business_id: str) -> dict[str, Any]:
    cursor.execute("SELECT * FROM businesses WHERE id = %s LIMIT 1", (business_id,))
    raw = cursor.fetchone()
    if isinstance(raw, dict):
        row = dict(raw)
    elif hasattr(raw, "keys"):
        row = {key: raw[key] for key in raw.keys()}
    else:
        columns = [item[0] for item in (getattr(cursor, "description", None) or [])]
        row = {
            columns[index]: raw[index]
            for index in range(min(len(columns), len(raw or ())))
        }
    allowed = ("id", "name", "description", "address", "phone", "site", "industry", "categories")
    profile = {key: row.get(key) for key in allowed if row.get(key) not in (None, "")}
    return {
        "status": "completed" if profile else "not_found",
        "business": profile,
        "external_writes_performed": False,
    }


def _rows_from_cursor(cursor: Any) -> list[dict[str, Any]]:
    columns = [item[0] for item in (getattr(cursor, "description", None) or [])]
    rows = []
    for raw in cursor.fetchall() or []:
        if isinstance(raw, dict):
            rows.append(dict(raw))
        elif hasattr(raw, "keys"):
            rows.append({key: raw[key] for key in raw.keys()})
        else:
            rows.append({columns[index]: raw[index] for index in range(min(len(columns), len(raw)))})
    return rows


def _read_finance_summary(cursor: Any, *, business_id: str, days: Any) -> dict[str, Any]:
    clean_days = max(1, min(int(days or 30), 366))
    from services import finance_daily
    if finance_daily.installed(cursor):
        config=finance_daily.day_context(cursor,business_id)
        cursor.execute('SELECT 1 FROM finance_daily_events WHERE business_id=%s LIMIT 1',(business_id,))
        has_financial_facts=bool(cursor.fetchone())
        if not config.get('today') and (finance_daily.enabled(business_id) or has_financial_facts):
            return {'status':'clarification_required','chat_response':'Укажите точные даты периода или сохраните часовой пояс бизнеса.','external_writes_performed':False}
        if config.get('today'):
            period_end=date.fromisoformat(config['today'])
            period_start=period_end-timedelta(days=clean_days-1)
            report=finance_daily.read_period(cursor,business_id,period_start,period_end)
            values=next(iter(report['currencies'].values())) if len(report['currencies'])==1 else {}
            return {'status':'completed','chat_response':'Финансовые данные по дням и валютам: '+json.dumps(report['currencies'],ensure_ascii=False),
                    'financial_daily':report,'income':values.get('revenue'),'expense':values.get('expenses'),'average_ticket':values.get('average_check'),
                    'transactions_count':values.get('checks'),'external_writes_performed':False}
    period_end = datetime.now(ZoneInfo("UTC")).date()
    period_start = period_end - timedelta(days=clean_days - 1)
    cursor.execute(
        """
        SELECT COUNT(*) AS transactions_count,
               COALESCE(SUM(amount) FILTER (WHERE transaction_type = 'income'), 0) AS income,
               COALESCE(SUM(amount) FILTER (WHERE transaction_type = 'expense'), 0) AS expense,
               COALESCE(AVG(amount) FILTER (WHERE transaction_type = 'income'), 0) AS average_ticket
        FROM financialtransactions
        WHERE business_id = %s
          AND transaction_date BETWEEN %s AND %s
        """,
        (business_id, period_start, period_end),
    )
    raw = cursor.fetchone()
    columns = [item[0] for item in (getattr(cursor, "description", None) or [])]
    row = dict(raw) if isinstance(raw, dict) else {
        columns[index]: raw[index] for index in range(min(len(columns), len(raw or ())))
    }
    income = Decimal(str(row.get("income") or 0))
    expense = Decimal(str(row.get("expense") or 0))
    average_ticket = Decimal(str(row.get("average_ticket") or 0))
    return {
        "status": "completed",
        "period_days": clean_days,
        "transactions_count": int(row.get("transactions_count") or 0),
        "income": income,
        "expense": expense,
        "balance": income - expense,
        "average_ticket": average_ticket,
        "period_start": period_start.isoformat(),
        "period_end": period_end.isoformat(),
        "external_writes_performed": False,
    }


def _read_partnership_leads(cursor: Any, *, business_id: str, limit: Any, query: Any = "") -> dict[str, Any]:
    clean_limit = max(1, min(int(limit or 10), 50))
    clean_query = str(query or "").strip()[:200]
    search_clause = ""
    params: list[Any] = [business_id]
    if clean_query:
        search_clause = "AND (name ILIKE %s OR city ILIKE %s OR category ILIKE %s)"
        pattern = f"%{clean_query}%"
        params.extend([pattern, pattern, pattern])
    params.append(clean_limit)
    cursor.execute(
        f"""
        SELECT id, name, city, category, status, selected_channel, rating, reviews_count, updated_at
        FROM prospectingleads
        WHERE business_id = %s
          AND COALESCE(intent, 'client_outreach') = 'partnership_outreach'
          {search_clause}
        ORDER BY updated_at DESC NULLS LAST
        LIMIT %s
        """,
        tuple(params),
    )
    leads = _rows_from_cursor(cursor)
    return {
        "status": "completed",
        "query": clean_query,
        "leads": leads,
        "count": len(leads),
        "external_writes_performed": False,
    }


def _read_agents(cursor: Any, *, business_id: str, limit: Any) -> dict[str, Any]:
    clean_limit = max(1, min(int(limit or 20), 50))
    cursor.execute(
        """
        SELECT id, name, description, category, status, updated_at
        FROM agent_blueprints
        WHERE business_id = %s AND status <> 'archived'
        ORDER BY updated_at DESC NULLS LAST
        LIMIT %s
        """,
        (business_id, clean_limit),
    )
    agents = _rows_from_cursor(cursor)
    return {"status": "completed", "agents": agents, "count": len(agents), "external_writes_performed": False}


def _read_scope_status(cursor: Any, *, business_id: str, user_id: str) -> dict[str, Any]:
    summary = build_operator_scope_summary(
        cursor,
        scope={"kind": "business", "id": business_id, "business_ids": [business_id]},
        user_id=user_id,
    )
    return {
        "status": "completed",
        "as_of": summary.get("as_of"),
        "freshness": summary.get("freshness"),
        "metrics": list(summary.get("metrics") or [])[:20],
        "attention_items": list(summary.get("attention_items") or [])[:10],
        "data_warnings": list(summary.get("data_warnings") or [])[:10],
        "external_writes_performed": False,
    }


def _read_progress_status(cursor: Any, *, business_id: str, user_id: str) -> dict[str, Any]:
    progress = build_mobile_progress(
        cursor,
        scope={"kind": "business", "id": business_id, "business_ids": [business_id]},
        user_id=user_id,
    )
    return {
        "status": str(progress.get("status") or "available"),
        "as_of": progress.get("as_of"),
        "summary": progress.get("summary"),
        "growth_loop": progress.get("growth_loop"),
        "data_health": progress.get("data_health"),
        "areas": list(progress.get("areas") or [])[:20],
        "network_summary": progress.get("network_summary"),
        "problem_locations": list(progress.get("problem_locations") or [])[:20],
        "location_breakdown": list(progress.get("location_breakdown") or [])[:20],
        "data_warnings": list(progress.get("data_warnings") or [])[:10],
        "external_writes_performed": False,
    }


def _read_connections(cursor: Any, *, business_id: str) -> dict[str, Any]:
    cursor.execute(
        """
        SELECT id, source, external_id, display_name, is_active,
               last_sync_at, last_error, updated_at
        FROM externalbusinessaccounts
        WHERE business_id = %s
        ORDER BY source, updated_at DESC NULLS LAST
        """,
        (business_id,),
    )
    accounts = _rows_from_cursor(cursor)
    normalized = []
    for account in accounts:
        normalized.append({
            "id": account.get("id"),
            "source": account.get("source"),
            "external_id": account.get("external_id"),
            "display_name": account.get("display_name"),
            "is_active": bool(account.get("is_active")),
            "last_sync_at": account.get("last_sync_at"),
            "last_error": str(account.get("last_error") or "")[:500],
            "updated_at": account.get("updated_at"),
        })
    active_count = sum(1 for account in normalized if account.get("is_active"))
    error_count = sum(1 for account in normalized if account.get("last_error"))
    return {
        "status": "completed",
        "accounts": normalized,
        "count": len(normalized),
        "active_count": active_count,
        "error_count": error_count,
        "external_writes_performed": False,
    }


def _read_mobile_module(cursor: Any, *, business_id: str, module: str) -> dict[str, Any]:
    result = list_operator_mobile_module(
        cursor,
        module=module,
        scope={"kind": "business", "id": business_id, "business_ids": [business_id]},
    )
    return {
        "status": str(result.get("status") or "read_only"),
        "module": module,
        "items": list(result.get("items") or [])[:100],
        "counts": result.get("counts") or {},
        "as_of": result.get("as_of"),
        "freshness": result.get("freshness") or {},
        "data_warnings": list(result.get("data_warnings") or [])[:20],
        "external_writes_performed": False,
    }


def _normalize_tool_contract(tool: dict[str, Any], *, business_id: str) -> dict[str, Any]:
    from services.pii_protection.operator_context import tool_restore_fields
    risk_class = str(tool.get("risk_class") or "read_only")
    default_timeout = 60 if risk_class in {"paid_compute", "paid_external_read"} else 30
    return {
        **tool,
        "pii_restore_fields": tool_restore_fields(tool),
        "input_schema": tool.get("input_schema") if isinstance(tool.get("input_schema"), dict) else {"type": "object", "properties": {}},
        "output_schema": tool.get("output_schema") if isinstance(tool.get("output_schema"), dict) else {
            "type": "object",
            "required": ["status"],
            "properties": {
                "status": {"type": "string"},
                "error_code": {"type": "string"},
                "blocked_reasons": {"type": "array", "items": {"type": "string"}},
            },
        },
        "scope": {"type": "business", "business_id": business_id},
        "required_permission": str(tool.get("required_permission") or "business.access"),
        "risk_class": risk_class,
        "timeout_seconds": int(tool.get("timeout_seconds") or default_timeout),
        "approval_required": bool(tool.get("approval_required")),
    }


def _operator_tool_catalog(
    cursor: Any,
    *,
    business_id: str,
    user_id: str,
    message: str,
    channel: str,
    limit: Any,
    refresh_handler: Callable[..., dict[str, Any]],
    action_orchestrator: ActionOrchestrator | None = None,
    work_request_key=None, work_message_id=None, work_saved=None, actor_context=None, selected_search_task=None,
) -> list[dict[str, Any]]:
    def group_arguments(arguments):
        if not selected_search_task or arguments.get('task_id') or arguments.get('operation') in {'create', 'preview', 'list'} and arguments.get('config'):
            return arguments
        return {**arguments, 'task_id': selected_search_task['id'],
                'revision': arguments.get('revision') or selected_search_task['revision']}
    query_tool = operator_query_tool_contract()
    query_tool["execute"] = lambda arguments: execute_operator_query(
        cursor,
        business_id=business_id,
        arguments=arguments,
        user_id=user_id,
    )
    from services.operator_knowledge_search import knowledge_search_tool
    tools = [
        knowledge_search_tool(cursor, business_id, user_id),
        query_tool,
        {
            "name": "business.get_profile",
            "capability": "operator.help",
            "title": "Профиль выбранного бизнеса",
            "description": "Читает основные сведения только о выбранном бизнесе LocalOS.",
            "input_schema": {"type": "object", "properties": {}},
            "risk_class": "read_only",
            "approval_required": False,
            "execute": lambda _arguments: _read_business_profile(cursor, business_id=business_id),
        },
        {
            "name": "services.inventory",
            "capability": "services.read",
            "title": "Количество услуг по источникам",
            "description": "Считает активные услуги выбранного бизнеса и группирует их по источникам карт.",
            "input_schema": {"type": "object", "properties": {}},
            "risk_class": "read_only",
            "approval_required": False,
            "execute": lambda _arguments: _read_services_inventory(cursor, business_id=business_id),
        },
        {
            "name": "services.list",
            "capability": "services.read",
            "title": "Список услуг",
            "description": "Возвращает активные услуги выбранного бизнеса.",
            "input_schema": {
                "type": "object",
                "properties": {"limit": {"type": "integer", "minimum": 1, "maximum": 20}},
            },
            "risk_class": "read_only",
            "approval_required": False,
            "planner_visible": False,
            "execute": lambda arguments: _read_services(
                cursor,
                business_id=business_id,
                message=f"Покажи {arguments.get('limit') or limit or 5} услуг",
                fallback_limit=arguments.get("limit") or limit,
            ),
        },
        {
            "name": "reviews.list_unanswered",
            "capability": "reviews.read",
            "title": "Отзывы без ответа",
            "description": "Читает сохранённые отзывы без ответа только выбранного бизнеса.",
            "input_schema": {
                "type": "object",
                "properties": {"limit": {"type": "integer", "minimum": 1, "maximum": 20}},
            },
            "risk_class": "read_only",
            "approval_required": False,
            "planner_visible": False,
            "execute": lambda arguments: get_unanswered_reviews_status(
                cursor,
                business_id=business_id,
                limit=arguments.get("limit") or limit,
            ),
        },
        {
            "name": "reviews.generate_reply_drafts",
            "capability": "reviews.reply.draft",
            "title": "Черновики ответов на отзывы",
            "description": "Создаёт внутренние черновики ответов выбранного бизнеса. Ничего не публикует во внешние карты.",
            "input_schema": {
                "type": "object",
                "properties": {"limit": {"type": "integer", "minimum": 1, "maximum": 20}},
            },
            "risk_class": "paid_compute",
            "approval_required": False,
            "explicit_intent_markers": ("подготов", "созд", "сгенерир", "напиш", "ответ"),
            "execute": lambda arguments: generate_review_reply_drafts_for_unanswered_reviews(
                cursor,
                business_id=business_id,
                user_id=user_id,
                limit=arguments.get("limit") or limit,
                channel=channel,
            ),
        },
        {
            "name": "reviews.prepare_replies",
            "capability": "reviews.reply.draft",
            "title": "Черновики ответов на отзывы",
            "description": "Готовит внутренние черновики ответов. Во внешние карты ничего не публикует.",
            "input_schema": {
                "type": "object",
                "properties": {"limit": {"type": "integer", "minimum": 1, "maximum": 20}},
            },
            "risk_class": "paid_compute",
            "approval_required": False,
            "explicit_intent_markers": ("подготов", "созд", "сгенерир", "напиш", "ответ"),
            "execute": lambda arguments: generate_review_reply_drafts_for_unanswered_reviews(
                cursor,
                business_id=business_id,
                user_id=user_id,
                limit=arguments.get("limit") or limit,
                channel=channel,
            ),
        },
        {
            "name": "content.generate_news_draft",
            "capability": "news.generate",
            "title": "Черновик новости",
            "description": "Создаёт внутренний черновик новости выбранного бизнеса без публикации.",
            "input_schema": {
                "type": "object",
                "properties": {"brief": {"type": "string", "maxLength": 2000}},
            },
            "risk_class": "paid_compute",
            "approval_required": False,
            "explicit_intent_markers": ("подготов", "созд", "сгенерир", "напиш", "новост"),
            "execute": lambda arguments: generate_news_draft_from_operator(
                cursor,
                business_id=business_id,
                user_id=user_id,
                message=str(arguments.get("brief") or message),
                channel=channel,
            ),
        },
        {
            "name": "content.create_news_draft",
            "capability": "news.generate",
            "title": "Черновик новости",
            "description": "Создаёт внутренний черновик новости без публикации.",
            "input_schema": {
                "type": "object",
                "properties": {"brief": {"type": "string", "maxLength": 2000}},
            },
            "risk_class": "paid_compute",
            "approval_required": False,
            "explicit_intent_markers": ("подготов", "созд", "сгенерир", "напиш", "новост"),
            "execute": lambda arguments: generate_news_draft_from_operator(
                cursor,
                business_id=business_id,
                user_id=user_id,
                message=str(arguments.get("brief") or message),
                channel=channel,
            ),
        },
        {
            "name": "content.generate_social_post_draft",
            "capability": "social_post.generate",
            "title": "Черновик поста",
            "description": "Создаёт внутренний черновик поста без внешней отправки. Если указан другой филиал, передай его точное название в business. Для объявления о свободных местах сначала прочитай work.day_plan и учти график точки в brief. Перед подготовкой подтверждения составного поручения сначала создай этот черновик.",
            "input_schema": {
                "type": "object",
                "properties": {"brief": {"type": "string", "maxLength": 2000}, "business": {"type":"string","maxLength":240}},
            },
            "risk_class": "paid_compute",
            "approval_required": False,
            "explicit_intent_markers": ("подготов", "созд", "сгенерир", "напиш", "пост"),
            "execute": lambda arguments: generate_social_post_draft_from_operator(
                cursor,
                business_id=business_id,
                user_id=user_id,
                message=str(arguments.get("brief") or message),
                channel=channel,
                business_reference=str(arguments.get("business") or ""),
                original_message=message,
            ),
        },
        {
            "name": "content.create_plan",
            "capability": "content.create_plan",
            "title": "Черновик контент-плана",
            "description": "Создаёт в LocalOS внутренний черновик плана. Ничего не публикует во внешние каналы.",
            "input_schema": {
                "type": "object",
                "properties": {"brief": {"type": "string", "maxLength": 2000}},
            },
            "risk_class": "write_internal_draft",
            "approval_required": False,
            "explicit_intent_markers": ("подготов", "созд", "сдел", "состав", "план"),
            "execute": lambda arguments: _create_content_plan(
                business_id=business_id,
                user_id=user_id,
                message=message,
            ),
        },
        {
            "name": "services.prepare_updates",
            "capability": "services.prepare_updates",
            "title": "Предпросмотр изменений услуг",
            "description": "Создаёт внутренний job с предложениями и возвращает preview. Ни одна услуга не изменяется до отдельного подтверждения.",
            "input_schema": {
                "type": "object",
                "properties": {"limit": {"type": "integer", "minimum": 1, "maximum": 20}},
            },
            "risk_class": "paid_compute",
            "approval_required": False,
            "explicit_intent_markers": ("подготов", "исправ", "оптимиз", "улучш", "предлож"),
            "execute": lambda arguments: optimize_services_from_operator(
                cursor,
                business_id=business_id,
                user_id=user_id,
                limit=arguments.get("limit") or limit,
                channel=channel,
            ),
        },
        {
            "name": "services.optimize",
            "capability": "services.optimize",
            "title": "Предложения по улучшению услуг",
            "description": "Создаёт внутренние предложения по услугам выбранного бизнеса; изменения ещё не применяются.",
            "input_schema": {
                "type": "object",
                "properties": {"limit": {"type": "integer", "minimum": 1, "maximum": 20}},
            },
            "risk_class": "paid_compute",
            "approval_required": False,
            "explicit_intent_markers": ("оптимиз", "улучш", "предлож"),
            "execute": lambda arguments: optimize_services_from_operator(
                cursor,
                business_id=business_id,
                user_id=user_id,
                limit=arguments.get("limit") or limit,
                channel=channel,
            ),
        },
        {
            "name": "maps.refresh",
            "capability": "maps.refresh",
            "title": "Обновление данных карт",
            "description": "Запускает платный сбор свежих данных карт выбранного бизнеса; внешние данные не изменяет.",
            "input_schema": {
                "type": "object",
                "properties": {"url": {"type": "string", "maxLength": 2000}},
            },
            "risk_class": "paid_external_read",
            "approval_required": False,
            "explicit_intent_markers": ("обнов", "свеж", "проверь", "собер", "синхрон"),
            "execute": lambda arguments: refresh_handler(
                cursor,
                business_id=business_id,
                user_id=user_id,
                explicit_url=arguments.get("url"),
                channel=channel,
            ),
        },
        {
            "name": "services.apply_updates",
            "capability": "services.apply_updates",
            "title": "Применение подготовленных изменений услуг",
            "description": "Подготавливает подтверждение для ранее созданного preview. Запись в LocalOS выполняется только после нажатия кнопки подтверждения.",
            "input_schema": {
                "type": "object",
                "properties": {
                    "job_id": {"type": "string"},
                    "item_ids": {"type": "array", "items": {"type": "string"}},
                    "limit": {"type": "integer", "minimum": 1, "maximum": 20},
                },
            },
            "risk_class": "bulk_write",
            "approval_required": True,
            "explicit_intent_markers": ("примени", "подтверд", "внес", "измени"),
        },
        {
            "name": "services.apply",
            "capability": "services.apply",
            "title": "Применение предложений по услугам",
            "description": "Подготавливает применение уже созданных предложений. Выполнение возможно только после отдельного подтверждения пользователя.",
            "input_schema": {
                "type": "object",
                "properties": {
                    "job_id": {"type": "string"},
                    "item_ids": {"type": "array", "items": {"type": "string"}},
                    "limit": {"type": "integer", "minimum": 1, "maximum": 20},
                },
            },
            "risk_class": "bulk_write",
            "approval_required": True,
            "explicit_intent_markers": ("примени", "подтверд", "внес", "измени"),
        },
        {
            "name": "content.list_history",
            "capability": "content.history",
            "title": "История контента и черновиков",
            "description": "Читает последние черновики, ответы и предложения только выбранного бизнеса.",
            "input_schema": {
                "type": "object",
                "properties": {"limit": {"type": "integer", "minimum": 1, "maximum": 50}},
            },
            "risk_class": "read_only",
            "approval_required": False,
            "execute": lambda arguments: list_operator_content_history(
                cursor,
                business_id=business_id,
                user_id=user_id,
                limit=arguments.get("limit") or limit,
            ),
        },
        {
            "name": "finance.get_summary",
            "capability": "finance.read",
            "title": "Финансовая сводка",
            "description": "Считает доходы, расходы и баланс выбранного бизнеса за указанный период.",
            "input_schema": {
                "type": "object",
                "properties": {"days": {"type": "integer", "minimum": 1, "maximum": 366}},
            },
            "risk_class": "financial_read",
            "approval_required": False,
            "execute": lambda arguments: _read_finance_summary(
                cursor,
                business_id=business_id,
                days=arguments.get("days") or 30,
            ),
        },
        {
            **finance_sales_ingest_tool_contract(),
            "prepare_approval": lambda arguments: _prepare_finance_sales_approval(
                cursor,
                business_id=business_id,
                user_id=user_id,
                channel=channel,
                message=message,
                arguments=arguments,
                orchestrator=action_orchestrator,
            ),
        },
        {
            "name": "finance.prepare_transaction",
            "capability": "finance.prepare_transaction",
            "title": "Подготовка финансовой операции",
            "description": "Готовит ровно одну финансовую операцию. Для списка продаж всегда используйте finance.ingest_sales. Запись не выполняется до отдельного подтверждения.",
            "input_schema": {
                "type": "object",
                "properties": {
                    "amount": {"type": "number", "minimum": 0.01},
                    "transaction_type": {"type": "string", "enum": ["income", "expense"]},
                    "transaction_date": {"type": "string", "maxLength": 10},
                    "category": {"type": "string", "maxLength": 200},
                    "description": {"type": "string", "maxLength": 1000},
                },
                "required": ["amount", "transaction_type"],
            },
            "risk_class": "financial_write_request",
            "approval_required": True,
            "timeout_seconds": 30,
            "explicit_intent_markers": ("добав", "запиш", "созд", "внес", "расход", "доход"),
            "prepare_approval": lambda arguments: _prepare_registered_capability_approval(cursor=cursor,
                capability="finance.prepare_transaction",
                tool_name="finance.prepare_transaction",
                business_id=business_id,
                user_id=user_id,
                channel=channel,
                message=message,
                payload={"rows": [dict(arguments)], "source": "operator_chat"},
                orchestrator=action_orchestrator,
            ),
        },
        {
            "name": "appointments.list",
            "capability": "appointments.read",
            "title": "Записи клиентов",
            "description": "Читает записи только выбранного бизнеса с необязательными фильтрами даты и статуса.",
            "input_schema": {
                "type": "object",
                "properties": {
                    "from": {"type": "string", "maxLength": 10},
                    "to": {"type": "string", "maxLength": 10},
                    "status": {"type": "string", "maxLength": 50},
                    "limit": {"type": "integer", "minimum": 1, "maximum": 50},
                },
            },
            "risk_class": "read_only",
            "approval_required": False,
            "execute": lambda arguments: _execute_registered_capability(cursor=cursor,
                capability="appointments.read",
                business_id=business_id,
                user_id=user_id,
                channel=channel,
                message=message,
                payload=arguments,
            ),
        },
        {
            "name": "communications.draft",
            "capability": "communications.draft",
            "title": "Черновик сообщения клиентам",
            "description": "Готовит текст сообщения внутри LocalOS. Ничего не отправляет.",
            "input_schema": {
                "type": "object",
                "properties": {
                    "message": {"type": "string", "maxLength": 3000},
                    "channel": {"type": "string", "maxLength": 30},
                    "audience": {"type": "string", "maxLength": 200},
                },
                "required": ["message"],
            },
            "risk_class": "draft_only",
            "approval_required": False,
            "explicit_intent_markers": ("подготов", "созд", "напиш", "чернов"),
            "execute": lambda arguments: _execute_registered_capability(cursor=cursor,
                capability="communications.draft",
                business_id=business_id,
                user_id=user_id,
                channel=channel,
                message=message,
                payload=arguments,
            ),
        },
        {
            "name": "communications.prepare_send",
            "capability": "communications.prepare_send",
            "title": "Подготовка отправки сообщения",
            "description": "Создаёт защищённый request на отправку. Внешняя отправка без явного подтверждения невозможна.",
            "input_schema": {
                "type": "object",
                "properties": {
                    "message": {"type": "string", "maxLength": 3000},
                    "channel": {"type": "string", "maxLength": 30},
                    "audience": {"type": "string", "maxLength": 200},
                },
                "required": ["message"],
            },
            "risk_class": "external_send_request",
            "approval_required": True,
            "timeout_seconds": 30,
            "explicit_intent_markers": ("отправ", "разошл", "напомни клиент"),
            "prepare_approval": lambda arguments: _prepare_registered_capability_approval(cursor=cursor,
                capability="communications.prepare_send",
                tool_name="communications.prepare_send",
                business_id=business_id,
                user_id=user_id,
                channel=channel,
                message=message,
                payload=dict(arguments),
                orchestrator=action_orchestrator,
            ),
        },
        {
            "name": "partnerships.list_leads",
            "capability": "partnerships.read",
            "title": "Партнёрские лиды",
            "description": "Читает партнёрские лиды только выбранного бизнеса.",
            "input_schema": {
                "type": "object",
                "properties": {"limit": {"type": "integer", "minimum": 1, "maximum": 50}},
            },
            "risk_class": "read_only",
            "approval_required": False,
            "execute": lambda arguments: _read_partnership_leads(
                cursor,
                business_id=business_id,
                limit=arguments.get("limit") or limit,
            ),
        },
        {
            "name": "partnerships.search",
            "capability": "partnerships.search",
            "title": "Поиск партнёров в LocalOS",
            "description": "Ищет по имени, городу или категории среди партнёрских лидов только выбранного бизнеса.",
            "input_schema": {
                "type": "object",
                "properties": {
                    "query": {"type": "string", "maxLength": 200},
                    "limit": {"type": "integer", "minimum": 1, "maximum": 50},
                },
            },
            "risk_class": "read_only",
            "approval_required": False,
            "execute": lambda arguments: _read_partnership_leads(
                cursor,
                business_id=business_id,
                query=arguments.get("query"),
                limit=arguments.get("limit") or limit,
            ),
        },
        {
            "name":"content.handoff", "capability":"content.handoff", "title":"Передача материалов через подключённого бота",
            "description":"Общая compiled-AI автоматизация контента: configure создаёт черновик; compile предлагает сохранённую программу; preview проверяет текущий план без отправки; approve предлагает утверждение точной версии; run предлагает тестовую передачу после подтверждения. pause/resume управляют тем же расписанием. Для сети передайте content_handoff_scope с явно выбранными business_ids, recipient_user_ids, plan_ids по точкам и renewal (period_days=30,reviewer_user_id). ID берите из доступных данных, не выдумывайте. Все получатели должны иметь доступ к каждой точке. Новые планы остаются на проверку владельца.",
            "input_schema":{"type":"object","additionalProperties":False,"properties":{
                "operation":{"type":"string","enum":["status","configure","compile","preview","approve","run","pause","resume","approve_plan"]},"plan_id":{"type":"string"},"recipient_user_id":{"type":"string"},"blueprint_id":{"type":"string"},"expected_version_id":{"type":"string"},
                "description":{"type":"string"},
                "content_handoff_scope":{"type":"object","additionalProperties":False,"properties":{
                    "business_ids":{"type":"array","items":{"type":"string"},"minItems":1,"maxItems":10},
                    "recipient_user_ids":{"type":"array","items":{"type":"string"},"minItems":1,"maxItems":10},
                    "plan_ids":{"type":"object","additionalProperties":{"type":"array","items":{"type":"string"}}},
                    "renewal":{"type":"object","properties":{"period_days":{"type":"integer","enum":[30]},"reviewer_user_id":{"type":"string"}},"required":["period_days","reviewer_user_id"],"additionalProperties":False}},"required":["business_ids","recipient_user_ids","plan_ids"]},
                "settings":{"type":"object","additionalProperties":False,"properties":{
                    "lead_days":{"type":"integer","minimum":0,"maximum":7},"time":{"type":"string"},
                    "platforms":{"type":"array","items":{"type":"string","enum":["vk","telegram","max"]},"minItems":1,"maxItems":3},"enabled":{"type":"boolean"}}}},"required":["operation"]},
            "risk_class":"write_internal","approval_required":False,
            "deterministic_response": True,
            "execute":lambda arguments: __import__('services.operator_content_handoffs',fromlist=['operator_task']).operator_task(
                cursor,business_id=business_id,user_id=user_id,arguments=arguments,actor_context=actor_context),
        },
        {
            "name":"outreach.ai_rules","capability":"outreach.ai_rules","title":"Согласование правил AI-писем",
            "description":"Отдельное разрешение Riderra на первые AI-письма, привязанное к точной задаче или версии автоматизации. Сначала покажи сохранённые условия задачи. Не используй шаблонное разрешение как AI-разрешение. Нужны проверенные утверждения с источниками, отправитель, аудитория и бюджеты. Сам инструмент ничего не разрешает до подтверждения пользователя.",
            "input_schema":{"type":"object","additionalProperties":False,"properties":{
                "enabled":{"type":"boolean"},"authorization_id":{"type":"string"},
                "rules":{"type":"object","description":"Точные сохранённые условия mode=auto_send, business_id, sender_account_id, channels=[email], audience, agency_country, sold_destination, offer, language, target_count, daily_limit, max_qualification_calls, max_draft_attempts, max_search_calls, search_budget_cents, allowed_claims=[{text,source,valid_until?}], process={type:one_off|automation,id,revision}. Не придумывать идентификаторы и источники."}},"required":["enabled"]},
            "risk_class":"write_internal","approval_required":False,
            "deterministic_response": True,
            "execute":lambda arguments: __import__('services.outreach_ai_authorization',fromlist=['operator_preview']).operator_preview(
                cursor,business_id=business_id,user_id=user_id,arguments=arguments,actor_context=actor_context),
        },
        {
            "name": "partnerships.continue_outreach",
            "capability": "partnerships.continue_outreach",
            "title": "Продолжающийся поиск партнёров",
            "description": "Если пользователь сказал только «найди лидов» без конечного этапа, сначала уточни: найти и проверить или также подготовить письма. Явное «только поиск» сохраняй как find_only. Для ссылки на сайт с просьбой найти контакты и подготовить письмо используй этот же инструмент с config.source_urls и operation=preview; уточни предложение, язык и требования до согласования. Ссылки исследуются без дополнительного поиска. Для нового поиска вызови operation=preview: покажи условия и одно подтверждение запуска. До подтверждения задача не создаётся. Чтобы изменить объём, предложение или конечный этап выбранного поиска, используй revise_preview с task_id: одно подтверждение обновит условия и продолжит в той же группе. operation=create оставлен для старых клиентов. Режим find_only не готовит и не отправляет письма. Используй search_geography и requirements для любых клиентов, специалистов, поставщиков или партнёров. По умолчанию search_source=web: поиск в интернете. search_source=maps допускается только при явном запросе пользователя искать на картах; предварительный просмотр обязан показать отдельное предупреждение о дополнительных кредитах. При недоступном веб-поиске не подменяй его Apify или картами. Изменение аудитории, географии или требований через revise_preview предложит новый поиск, сохранив прежнюю группу. Не задавай туристическое направление для нетуристического поиска. auto_send требует отдельного outreach.ai_rules.",
            "input_schema": {
                "type": "object", "additionalProperties": False,
                "properties": {
                    "operation": {"type": "string", "enum": ["preview", "revise_preview", "create", "list", "status", "letters", "review_send", "pause", "stop", "resume", "start", "rename", "retry_failed", "acknowledge_search", "use_shared_balance"]},
                    "task_ids": {"type": "array", "maxItems": 10, "items": {"type": "string"}, "description": "Для review_send: выбранные группы одного бизнеса. Просмотр первых писем для отдельного согласования."},
                    "task_id": {"type": "string"}, "revision": {"type": "string"},
                    "display_name": {"type": "string", "maxLength": 120},
                    "config": {"type": "object", "properties": {
                        "search_source": {"type": "string", "enum": ["web", "maps"], "description": "web по умолчанию. maps только по явной просьбе искать на карте и с отдельным согласованием стоимости."},
                        "source_urls": {"type": "array", "maxItems": 3, "items": {"type": "string", "maxLength": 2000}, "description": "Явно переданные публичные ссылки: исследовать и подготовить черновики без дополнительного поиска и отправки"},
                        "audience": {"type": "string", "maxLength": 500},
                        "target_count": {"type": "integer", "minimum": 1, "maximum": 1000, "description": "Цель: новые подходящие компании с подтверждённым каналом, не сырые результаты поиска"},
                        "search_geography": {"type": "array", "maxItems": 20, "items": {"type": "string", "maxLength": 120}, "description": "Страны, регионы или города поиска"},
                        "requirements": {"type": "array", "maxItems": 10, "items": {"type": "string", "maxLength": 300}, "description": "Обязательные условия пригодности компаний или специалистов; не выдумывать"},
                        "agency_country": {"type": "string", "description": "Совместимость со старыми поисками: страна компании"},
                        "sold_destination": {"type": "string", "description": "Продаваемое направление, отдельно от страны поиска"},
                        "mode": {"type": "string", "enum": ["find_only", "prepare_only", "auto_send"]},
                        "max_qualification_calls": {"type": "integer", "minimum": 1, "maximum": 10000},
                        "max_draft_attempts": {"type": "integer", "minimum": 1, "maximum": 10000},
                        "offer": {"type": "string", "maxLength": 2000},
                        "language": {"type": "string"},
                        "evidence_terms": {"type": "array", "maxItems": 5, "items": {"type": "string"}},
                        "riderra_shortage_only": {"type": "boolean", "description": "Для Riderra: запускать поиск только после подтверждённой нехватки готового пула"},
                        "search_budget_cents": {"type": "integer", "minimum": 1, "maximum": 1000},
                        "billing_mode": {"type": "string", "enum": ["shared_balance_actual"], "description": "Поиск оплачивается после подтверждения фактической стоимости из общего баланса; указанная сумма является оценкой"},
                        "search_call_cap_cents": {"type": "integer", "minimum": 50, "maximum": 1000, "description": "Внутренний предел стоимости одного вызова провайдера; по умолчанию 50 центов"},
                        "queries": {"type": "array", "maxItems": 20, "items": {
                            "type": "object", "properties": {"query": {"type": "string"}, "city": {"type": "string"}},
                            "required": ["query", "city"]}},
                        "max_search_calls": {"type": "integer", "minimum": 1, "maximum": 20},
                        "max_candidates": {"type": "integer", "minimum": 1, "maximum": 10000},
                        "batch_size": {"type": "integer", "minimum": 1, "maximum": 100}
                    }, "required": ["audience"]}
                }, "required": ["operation"]
            },
            "risk_class": "draft_only", "approval_required": False, "deterministic_response": True,
            "execute": lambda arguments: __import__("services.outreach_continuation", fromlist=["operator_task"]).operator_task(
                cursor, business_id=business_id, user_id=user_id, arguments=group_arguments(arguments), actor_context=actor_context),
        },
        {
            "name": "partnerships.prepare_template_draft",
            "capability": "partnerships.prepare_search_drafts",
            "title": "Письмо по готовому шаблону",
            "description": "Предпочитай готовые шаблоны вместо новой генерации. list показывает варианты, preview собирает полный текст из сохранённых фактов, save сохраняет только черновик. Сборка бесплатна, без модели, поиска и отправки. Шаблон, бизнес, направление, публичный контакт и актуальные цены проверяет сервер. При нехватке данных уточни их, не запускай платную генерацию или исследование автоматически. Для бесплатного управления пользователь может написать: Покажи письмо по шаблону Пхукет для задачи ID; Сохрани письмо по шаблону Пхукет для задачи ID.",
            "input_schema": {"type": "object", "additionalProperties": False, "properties": {
                "operation": {"type": "string", "enum": ["list", "preview", "save"]},
                "template": {"type": "string", "enum": ["phuket", "la", "localos"]},
                "task_id": {"type": "string"}, "workstream_id": {"type": "string", "description": "Карточка LocalOS из существующего CRM, только для администратора платформы"}, "revision": {"type": "string"},
                "variant": {"type": "string", "enum": ["A", "B"]}}, "required": ["operation"]},
            "risk_class": "draft_only", "approval_required": False, "deterministic_response": True,
            "execute": lambda arguments: __import__("services.outreach_saved_templates", fromlist=["execute"]).execute(
                cursor, business_id=business_id, user_id=user_id, arguments=group_arguments(arguments), actor_context=actor_context),
        },
        {
            "name": "partnerships.prepare_search_drafts",
            "capability": "partnerships.prepare_search_drafts",
            "title": "Черновики по компаниям поиска",
            "description": "Для команды о нескольких письмах из поиска используй этот инструмент, а не partnerships.prepare_message. Сначала preview: покажи число уникальных компаний и цену, затем start только после подтверждения пользователя. По умолчанию бери подходящих с подтверждённым контактом или отмеченных «Выбрана для работы»; scope=all_new только при явном запросе всех результатов. Непроверенные остаются только черновиками. Не отправляет письма, исключённые дубли не входят.",
            "input_schema": {"type": "object", "additionalProperties": False, "properties": {
                "operation": {"type": "string", "enum": ["preview", "start", "status"]},
                "task_id": {"type": "string"},
                "scope": {"type": "string", "enum": ["shortlist", "all_new"]},
                "count": {"type": "integer", "minimum": 1, "maximum": 100},
                "offer": {"type": "string", "maxLength": 1000},
                "revision": {"type": "string"},
            }, "required": ["operation"]},
            "risk_class": "draft_only", "approval_required": False,
            "deterministic_response": True,
            "execute": lambda arguments: __import__("services.partner_search_drafts", fromlist=["operator_task"]).operator_task(
                cursor, business_id=business_id, user_id=user_id, arguments=group_arguments(arguments), actor_context=actor_context),
        },
        {
            "name": "partnerships.prepare_message",
            "capability": "partnerships.prepare_message",
            "title": "Черновик партнёрского сообщения",
            "description": "Готовит текст для партнёра. Ничего не отправляет.",
            "input_schema": {
                "type": "object",
                "properties": {
                    "partner_name": {"type": "string", "maxLength": 300},
                    "business_name": {"type": "string", "maxLength": 300},
                    "channel": {"type": "string", "maxLength": 30},
                    "tone": {"type": "string", "maxLength": 50},
                    "draft_text": {"type": "string", "maxLength": 3000},
                },
                "required": ["partner_name"],
            },
            "risk_class": "draft_only",
            "approval_required": False,
            "explicit_intent_markers": ("подготов", "напиш", "чернов", "сообщен"),
            "execute": lambda arguments: _execute_registered_capability(cursor=cursor,
                capability="partnerships.prepare_message",
                business_id=business_id,
                user_id=user_id,
                channel=channel,
                message=message,
                payload={**arguments, "intent": "partnership_outreach"},
                orchestrator=action_orchestrator,
            ),
        },
        {
            "name": "agents.list",
            "capability": "agents.read",
            "title": "ИИ-сотрудники",
            "description": "Читает список и статус ИИ-сотрудников только выбранного бизнеса.",
            "input_schema": {
                "type": "object",
                "properties": {"limit": {"type": "integer", "minimum": 1, "maximum": 50}},
            },
            "risk_class": "privileged_read",
            "approval_required": False,
            "execute": lambda arguments: _read_agents(
                cursor,
                business_id=business_id,
                limit=arguments.get("limit") or limit,
            ),
        },
        {
            "name": "agents.run", "capability": "agents.run", "title": "Запустить автоматизацию один раз",
            "description": "Разовый запуск существующей активной версии. Возвращает предварительный просмотр и требует подтверждения. Не создаёт новую автоматизацию.",
            "input_schema": {"type": "object", "additionalProperties": False, "properties": {
                "blueprint_id": {"type": "string"}, "inputs": {"type": "object"}, "input_snapshot_id": {"type": "string"},
                "preview_mode": {"type": "boolean", "description": "Безопасная проверка кандидата перед активацией: без внешних действий"}, "version_id": {"type": "string"}}, "required": ["blueprint_id"]},
            "risk_class": "paid_compute", "approval_required": True, "required_permission": "business.write",
            "prepare_approval": lambda arguments: __import__("services.operator_agent_runs", fromlist=["prepare"]).prepare(
                cursor, business_id=business_id, user_id=user_id, arguments=arguments, actor_context=actor_context),
        },
        {
            "name": "agents.configure",
            "capability": "agents.manage",
            "title": "Условия и состояние автоматизации",
            "description": "Показывает список, условия, запуски и preview ИИ-сотрудников или сохраняет расписание-кандидат. Назовите автоматизацию или опишите её цель.",
            "input_schema": {"type": "object", "additionalProperties": False, "properties": {
                "operation": {"type": "string", "enum": ["list", "status", "preview", "schedule", "conditions"]},
                "blueprint_id": {"type": "string"}, "name": {"type": "string"}, "description": {"type": "string"},
                "category": {"type": "string"}, "expected_version_id": {"type": "string"},
                "outreach_config": {"type": "object", "description": "Изменяемые поля уже показанных условий: например target_count=50. Сначала status; изменение создаёт кандидата, не меняет активную версию."},
                "schedule": {"type": "object", "properties": {
                    "time": {"type": "string"}, "timezone": {"type": "string"},
                    "trigger": {"type": "string", "enum": ["schedule.daily", "schedule.weekly"]},
                    "weekday": {"type": "integer", "minimum": 0, "maximum": 6}, "times": {"type": "array", "items": {"type": "string"}, "minItems": 1, "maxItems": 2}, "date": {"type": "string", "description": "Дата ограниченных запусков ГГГГ-ММ-ДД; times — один или два момента в этот день"}}}
            }, "required": ["operation"]},
            "risk_class": "write_internal", "approval_required": False, "required_permission": "business.write",
            "deterministic_response": True,
            "execute": lambda arguments: __import__("services.operator_agent_management", fromlist=["configure"]).configure(
                cursor, business_id=business_id, user_id=user_id, arguments=arguments, actor_context=actor_context),
        },
        {
            "name": "agents.create", "capability": "agents.create", "title": "Подготовить нового ИИ-сотрудника",
            "description": "Проверяет цель, подключения, допустимые provider routes и стоимость, затем просит отдельное подтверждение перед созданием черновика. Ничего не активирует и не запускает.",
            "input_schema": {"type": "object", "additionalProperties": False, "properties": {
                "name": {"type": "string", "maxLength": 160}, "description": {"type": "string", "minLength": 8, "maxLength": 4000},
                "category": {"type": "string", "maxLength": 80}, "execution_mode": {"type": "string", "enum": ["one_off", "manual", "scheduled"]},
                "schedule_time": {"type": "string"}, "schedule_timezone": {"type": "string"},
                "schedule": {"type": "object", "properties": {"trigger": {"type": "string", "enum": ["schedule.daily", "schedule.weekly"]}, "time": {"type": "string"}, "timezone": {"type": "string"}, "weekday": {"type": "integer", "minimum": 0, "maximum": 6}, "times": {"type": "array", "items": {"type": "string"}, "minItems": 1, "maxItems": 2}, "date": {"type": "string", "description": "Дата ограниченных запусков ГГГГ-ММ-ДД; times — один или два момента в этот день"}}},
                "outreach_config": {"type": "object", "description": "Для повторяющегося аутрича: queries — короткие поисковые запросы на языке целевого рынка, а не текст поручения. География обозначает местонахождение искомых компаний или специалистов, не направление их услуг. Сохраняй обязательный продукт или услугу в запросе; не включай слова о количестве, уникальности, проверке и черновиках. audience, search_geography, requirements, queries [{query,city}], target_count, legacy agency_country/sold_destination, offer, language, mode find_only/prepare_only/auto_send, search_budget_cents, max_search_calls, max_candidates, max_qualification_calls, max_draft_attempts. Условия будут показаны до согласования. auto_send требует отдельного разрешения outreach.ai_rules на активную версию."},
                "selected_connection_bindings": {"type": "object"}, "selected_provider_routes": {"type": "object"},
                "accepted_provider_routes": {"type": "boolean"}, "clone_from_blueprint_id": {"type": "string"}},
                "required": ["description"]},
            "risk_class": "paid_compute", "approval_required": True, "required_permission": "business.write",
            "prepare_approval": lambda arguments: __import__("services.agent_blueprint_creation", fromlist=["prepare_creation"]).prepare_creation(
                cursor, business_id=business_id, user_id=user_id, actor_context=actor_context, payload=arguments),
        },
        {
            "name": "agents.lifecycle", "capability": "agents.lifecycle", "title": "Включить, приостановить, остановить или возобновить автоматизацию",
            "description": "Готовит подтверждение включения проверенной версии, паузы или возобновления выбранного ИИ-сотрудника. Перед подтверждением состояние и версия сверяются повторно.",
            "input_schema": {"type": "object", "additionalProperties": False, "properties": {
                "operation": {"type": "string", "enum": ["activate", "pause", "resume", "stop"]},
                "blueprint_id": {"type": "string"}, "name": {"type": "string"}, "version_id": {"type": "string"}},
                "required": ["operation"]},
            "risk_class": "internal_write", "approval_required": True, "required_permission": "business.write",
            "prepare_approval": lambda arguments: __import__("services.operator_agent_management", fromlist=["prepare_lifecycle"]).prepare_lifecycle(
                cursor, business_id=business_id, user_id=user_id, arguments=arguments, actor_context=actor_context),
        },
        {
            "name": "maps.get_status",
            "capability": "maps.status",
            "title": "Состояние карточки и сохранённых данных",
            "description": "Возвращает рейтинг, количество отзывов, свежесть данных и текущие предупреждения выбранного бизнеса без внешнего обновления.",
            "input_schema": {"type": "object", "properties": {}},
            "risk_class": "read_only",
            "approval_required": False,
            "execute": lambda _arguments: _read_scope_status(cursor, business_id=business_id, user_id=user_id),
        },
        {
            "name": "maps.get_latest_snapshot",
            "capability": "maps.status",
            "title": "Последний сохранённый снимок карточки",
            "description": "Читает последние сохранённые метрики, свежесть и предупреждения без запуска нового парсинга.",
            "input_schema": {"type": "object", "properties": {}},
            "risk_class": "read_only",
            "approval_required": False,
            "execute": lambda _arguments: _read_scope_status(cursor, business_id=business_id, user_id=user_id),
        },
        {
            "name": "cards.list",
            "capability": "maps.status",
            "title": "Карточки, парсинг и график обновлений",
            "description": "Читает сохранённые карточки, статус парсинга и расписание автообновлений выбранного бизнеса.",
            "input_schema": {"type": "object", "properties": {}},
            "risk_class": "read_only",
            "approval_required": False,
            "execute": lambda _arguments: _read_mobile_module(cursor, business_id=business_id, module="cards"),
        },
        {
            "name": "competitors.list",
            "capability": "competitors.read",
            "title": "Сохранённые конкуренты и соседи",
            "description": "Используйте для вопросов о конкуренте, конкурентах, соседнем бизнесе или «соседе». Читает только последний сохранённый снимок; новую внешнюю проверку не запускает. Если имя не указано и конкурентов несколько, вернёт варианты для уточнения.",
            "input_schema": {
                "type": "object",
                "properties": {"name": {"type": "string", "maxLength": 300}},
            },
            "risk_class": "read_only",
            "approval_required": False,
            "deterministic_response": True,
            "execute": lambda arguments: read_saved_competitors(
                cursor,
                business_id=business_id,
                name=arguments.get("name"),
            ),
        },
        {
            "name": "content.list_items",
            "capability": "content.history",
            "title": "Элементы контент-плана",
            "description": "Читает текущие темы, сроки, статусы и черновики контент-плана.",
            "input_schema": {"type": "object", "properties": {}},
            "risk_class": "read_only",
            "approval_required": False,
            "planner_visible": False,
            "execute": lambda _arguments: _read_mobile_module(cursor, business_id=business_id, module="content"),
        },
        {
            "name": "analytics.get_overview",
            "capability": "crm.stats",
            "title": "Аналитика бизнеса",
            "description": "Читает сохранённые метрики аналитики и данные об источниках.",
            "input_schema": {"type": "object", "properties": {}},
            "risk_class": "read_only",
            "approval_required": False,
            "execute": lambda _arguments: _read_mobile_module(cursor, business_id=business_id, module="analytics"),
        },
        {
            "name": "diagnostics.list_issues",
            "capability": "support.read",
            "title": "Ошибки и зависшие задачи",
            "description": "Читает ошибки, зависшие задачи и несвежие источники без повторного запуска.",
            "input_schema": {"type": "object", "properties": {}},
            "risk_class": "support_read",
            "approval_required": False,
            "execute": lambda _arguments: _read_mobile_module(cursor, business_id=business_id, module="diagnostics"),
        },
        {
            "name": "progress.get_summary",
            "capability": "crm.stats",
            "title": "Прогресс и CRM-показатели",
            "description": "Читает сохранённые показатели прогресса, загрузки и результаты выбранного бизнеса.",
            "input_schema": {"type": "object", "properties": {}},
            "risk_class": "read_only",
            "approval_required": False,
            "execute": lambda _arguments: _read_progress_status(cursor, business_id=business_id, user_id=user_id),
        },
        {
            "name": "average_ticket.get_overview",
            "capability": "average_ticket.read",
            "title": "Средний чек и допродажи",
            "description": "Читает доступные показатели среднего чека, допродаж и рекомендации из прогресса выбранного бизнеса.",
            "input_schema": {"type": "object", "properties": {}},
            "risk_class": "read_only",
            "approval_required": False,
            "execute": lambda _arguments: _read_progress_status(cursor, business_id=business_id, user_id=user_id),
        },
        {
            "name": "network.get_status",
            "capability": "network.read",
            "title": "Состояние сети и локаций",
            "description": "Читает сетевую сводку, проблемные точки и сравнение локаций в области выбранного бизнеса.",
            "input_schema": {"type": "object", "properties": {}},
            "risk_class": "read_only",
            "approval_required": False,
            "execute": lambda _arguments: _read_progress_status(cursor, business_id=business_id, user_id=user_id),
        },
        {
            "name": "settings.check_connections",
            "capability": "settings.read",
            "title": "Состояние внешних подключений",
            "description": "Проверяет активность, последнюю синхронизацию и ошибки подключений выбранного бизнеса. Секреты и токены не возвращаются.",
            "input_schema": {"type": "object", "properties": {}},
            "risk_class": "identity_read",
            "approval_required": False,
            "execute": lambda _arguments: _read_connections(cursor, business_id=business_id),
        },
        {
            "name": "support.get_attention",
            "capability": "support.read",
            "title": "Диагностика и внимание",
            "description": "Читает предупреждения, свежесть данных и задачи, требующие внимания в выбранном бизнесе.",
            "input_schema": {"type": "object", "properties": {}},
            "risk_class": "support_read",
            "approval_required": False,
            "execute": lambda _arguments: _read_scope_status(cursor, business_id=business_id, user_id=user_id),
        },
        {
            "name": "product.explain_feature",
            "capability": "operator.product_explain",
            "title": "Объяснение функций LocalOS",
            "description": "Используйте, когда пользователь спрашивает, что делает функция LocalOS, как работает раздел, поддерживается ли задача или куда перейти. Покрывает карты, конкурентов, услуги, SEO и Wordstat, отзывы, контент, финансы, средний чек, прогресс и CRM-метрики, аналитику сайта, партнёрства и outreach, продвижение, Telegram owner-bot, Telegram-радар, брендированного бота бизнеса, AI-видимость, агентов, чаты, сеть, интеграции, подписку, кредиты и публичные материалы. Возвращает только каноническое описание, ограничения и маршрут из PRODUCT.md и README.md.",
            "input_schema": {
                "type": "object",
                "properties": {
                    "query": {"type": "string", "maxLength": 1000},
                    "feature_key": {"type": "string", "maxLength": 80},
                },
            },
            "risk_class": "read_only",
            "approval_required": False,
            "deterministic_response": True,
            "execute": lambda arguments: build_product_feature_explanation(
                arguments.get("query") or message,
                arguments.get("feature_key"),
            ),
        },
        {
            "name": "operator.get_capabilities",
            "capability": "operator.help",
            "title": "Возможности Оператора",
            "description": "Возвращает честный каталог доступных, ручных и пока недоступных действий.",
            "input_schema": {"type": "object", "properties": {}},
            "risk_class": "read_only",
            "approval_required": False,
            "execute": lambda _arguments: build_operator_help_response(),
        },
    ]
    from services import operator_business_knowledge
    tools.extend(operator_business_knowledge.tools(cursor,business_id,user_id,channel,actor_context,message))
    from services import operator_business_management
    tools.extend(operator_business_management.tools(cursor,business_id,user_id,message,channel,action_orchestrator,actor_context))
    from services import operator_owner_actions, operator_workday
    if operator_workday.enabled(business_id):
        tools.extend(operator_owner_actions.tools(cursor,business_id,user_id,message,actor_context))
    from services.operator_editorial import editorial_tools
    tools.extend(editorial_tools(cursor,business_id,user_id,message,channel))
    from services import finance_daily, operator_finance_daily
    if finance_daily.enabled(business_id):
        tools.extend(operator_finance_daily.tools(cursor,business_id,user_id,message,channel,None,action_orchestrator))
    from services import operator_service_creation
    tools.extend(operator_service_creation.tools(cursor,business_id,user_id,message,'message:'+hashlib.sha256(message.encode()).hexdigest()))
    from services import work_journal, operator_work_journal
    if work_journal.enabled(business_id):
        tools.extend(operator_work_journal.tools(cursor,business_id,user_id,channel,message,work_message_id,work_request_key or str(uuid.uuid4()),work_saved if work_saved is not None else [],action_orchestrator))
    # One service action shared by web/Telegram; send approval stays separate.
    continuation_tool = next((item for item in tools if item["name"] == "partnerships.continue_outreach"), None)
    if continuation_tool:
        link_properties = dict(continuation_tool["input_schema"]["properties"]["config"]["properties"])
        tools.append({
            "name": "partnerships.import_url", "capability": "partnerships.continue_outreach",
            "title": "Исследовать компанию по ссылке и подготовить черновик",
            "description": "Показывает условия обработки явно переданных ссылок. Уточни предложение и язык, если они неизвестны. Не запускает дополнительный поиск или отправку. После отдельного подтверждения используется существующая фоновая задача.",
            "input_schema": {"type": "object", "additionalProperties": False,
                "properties": {"config": {"type": "object", "properties": link_properties,
                    "required": ["source_urls", "audience", "offer", "language"]}}, "required": ["config"]},
            "risk_class": "draft_only", "approval_required": False,
            "execute": lambda arguments: __import__("services.outreach_continuation", fromlist=["operator_task"]).operator_task(
                cursor, business_id=business_id, user_id=user_id,
                arguments={"operation": "preview", "config": arguments.get("config")}, actor_context=actor_context),
        })
    from services.outreach_continuation import continuation_enabled
    if not continuation_enabled(business_id):
        tools = [tool for tool in tools if tool["name"] not in {"partnerships.continue_outreach", "partnerships.import_url"}]
    from services import operator_search_demand
    tools.extend(operator_search_demand.tools(cursor, business_id, user_id))
    return [_normalize_tool_contract(tool, business_id=business_id) for tool in tools]


def _operator_tool_loop_enabled() -> bool:
    return str(os.getenv("OPERATOR_TOOL_LOOP_ENABLED") or "").strip().lower() in {"1", "true", "yes", "on"}


def _requested_services_limit(message: str, fallback: Any = 5) -> int:
    number_match = re.search(r"\b(\d{1,2})\b", str(message or ""))
    if number_match:
        return max(1, min(int(number_match.group(1)), 20))
    word_limits = {
        "одну": 1,
        "две": 2,
        "три": 3,
        "четыре": 4,
        "пять": 5,
        "десять": 10,
    }
    lowered = str(message or "").lower()
    for word, value in word_limits.items():
        if re.search(rf"\b{word}\b", lowered):
            return value
    try:
        return max(1, min(int(fallback or 5), 20))
    except (TypeError, ValueError):
        return 5


def _read_services(cursor: Any, *, business_id: str, message: str, fallback_limit: Any) -> dict[str, Any]:
    requested_limit = _requested_services_limit(message, fallback_limit)
    cursor.execute(
        """
        SELECT id, category, name, price, description
        FROM userservices
        WHERE business_id = %s AND COALESCE(is_active, TRUE) = TRUE
        ORDER BY category NULLS LAST, name NULLS LAST, updated_at DESC NULLS LAST
        LIMIT %s
        """,
        (business_id, requested_limit),
    )
    columns = [item[0] for item in (getattr(cursor, "description", None) or [])]
    services: list[dict[str, Any]] = []
    for raw in cursor.fetchall() or []:
        row = dict(raw) if isinstance(raw, dict) else {
            columns[index]: raw[index] for index in range(min(len(columns), len(raw)))
        }
        services.append(
            {
                "id": str(row.get("id") or ""),
                "category": str(row.get("category") or "").strip(),
                "name": str(row.get("name") or "").strip(),
                "price": str(row.get("price") or "").strip(),
                "description": str(row.get("description") or "").strip(),
            }
        )
    cursor.execute("SELECT name FROM businesses WHERE id = %s LIMIT 1", (business_id,))
    business_row = cursor.fetchone()
    if isinstance(business_row, dict):
        business_label = str(business_row.get("name") or "").strip()
    elif isinstance(business_row, (tuple, list)) and business_row:
        business_label = str(business_row[0] or "").strip()
    else:
        business_label = ""
    account_context = f"аккаунте «{business_label}»" if business_label else "выбранном аккаунте"
    found_count = len(services)
    chat_response = (
        f"Показываю {found_count} первых услуг в {account_context} в текущем порядке списка."
        if services
        else f"В {account_context} нет активных услуг. Если услуги находятся в другом бизнесе, переключите аккаунт сверху и повторите команду."
    )
    return standardize_operator_result(
        {
            "status": "completed",
            "intent": "services.read",
            "chat_response": chat_response,
            "services": services,
            "count": found_count,
            "requested_limit": requested_limit,
            "business_label": business_label,
            "external_writes_performed": False,
            "result_ref": _result_ref("services.read", label="Открыть услуги"),
        },
        "services.read",
    )


def _update_one_service_price(cursor: Any, *, business_id: str, message: str) -> tuple[dict[str, Any], dict[str, Any]]:
    service_name, price = _extract_service_price(message)
    pending = {"capability": "services.price.update", "original_message": message}
    if not service_name:
        return _clarification("services.price.update", "Какую именно услугу нужно изменить?", pending), pending
    if price is None or price < 0:
        pending["service_name"] = service_name
        return _clarification("services.price.update", f"Какую новую цену установить для услуги «{service_name}»?", pending), pending
    cursor.execute(
        """
        SELECT id, name, price FROM userservices
        WHERE business_id = %s AND COALESCE(is_active, TRUE) = TRUE AND name ILIKE %s
        ORDER BY CASE WHEN lower(name) = lower(%s) THEN 0 ELSE 1 END, name
        LIMIT 6
        """,
        (business_id, f"%{service_name}%", service_name),
    )
    columns = [item[0] for item in (getattr(cursor, "description", None) or [])]
    rows = []
    for raw in cursor.fetchall() or []:
        if isinstance(raw, dict):
            rows.append(dict(raw))
        else:
            rows.append({columns[index]: raw[index] for index in range(min(len(columns), len(raw)))})
    if not rows:
        pending["service_name"] = service_name
        return _clarification(
            "services.price.update",
            f"Не нашёл активную услугу «{service_name}». Уточните название как оно указано в LocalOS.",
            pending,
        ), pending
    exact = [item for item in rows if str(item.get("name") or "").lower() == service_name.lower()]
    if len(rows) > 1 and len(exact) != 1:
        choices = ", ".join(f"«{item.get('name')}»" for item in rows[:5])
        pending.update({"service_name": service_name, "price": str(price)})
        return _clarification("services.price.update", f"Нашёл несколько услуг: {choices}. Какую выбрать?", pending), pending
    selected = exact[0] if exact else rows[0]
    result = _approval_preview(
        "services.price.update",
        message,
        {
            "tool": "services.price.update",
            "service_id": str(selected.get("id") or ""),
            "service_name": str(selected.get("name") or service_name),
            "previous_price": selected.get("price"),
            "new_price": price,
        },
    )
    result["chat_response"] = (
        f"Подготовил изменение цены услуги «{selected.get('name')}»: "
        f"с {selected.get('price') or 0} ₽ на {price} ₽. Изменение ещё не применено."
    )
    result["preview"] = {
        "service_id": str(selected.get("id") or ""),
        "service_name": str(selected.get("name") or service_name),
        "previous_price": selected.get("price"),
        "new_price": price,
    }
    return result, {}


def _is_content_plan_intent(message: str) -> bool:
    lowered = str(message or "").lower().replace("-", " ")
    if 'content.prepare_channels' in lowered:
        return False
    if re.search(r'\bне\s+(?:создавай|создавать|делай|готовь|продолжай)\b', lowered):
        return False
    return "контент план" in lowered and bool(re.search(
        r'\b(?:создай|создать|сделай|сделать|составь|составить|подготовь|подготовить|продолжи|продолжить|сгенерируй)\b|нужен\s+(?:новый|следующий)', lowered))


def _content_plan_period(message: str) -> int:
    match = re.search(r"\b(14|30|60|90)\s*(?:дн|день|дней)", str(message or ""), re.IGNORECASE)
    return int(match.group(1)) if match else 30


def _create_content_plan(*, business_id: str, user_id: str, message: str, request_id: str | None = None) -> dict[str, Any]:
    from services.content_plan_service import create_generated_content_plan

    period_days = _content_plan_period(message)
    from services.operator_plan_continuation import continuation_requested, PlanClarification
    try:
        plan = create_generated_content_plan(
            user_id,
            business_id,
            scope_type="single_location",
            scope_target_id=business_id,
            period_days=period_days,
            density="standard",
            content_mix={},
            continuation_message=message if continuation_requested(message) else None,
            editorial_brief=message,
            operator_request_id=request_id,
        )
    except PlanClarification as error:
        return standardize_operator_result({'status': 'clarification_required', 'chat_response': str(error), 'external_writes_performed': False}, 'content_plan.generate')
    direction = (plan.get("generated_plan_json") or {}).get("meta", {}).get("editorial_summary") or ""
    plan_id = str(plan.get("id") or plan.get("plan", {}).get("id") or "")
    href = f"/dashboard/content?plan_id={plan_id}" if plan_id else "/dashboard/content"
    result = {
        "status": "completed",
        "intent": "content_plan.generate",
        "chat_response": f"Создал новый контент-план на {((plan.get('generated_plan_json') or {}).get('meta', {}).get('explicit_schedule') or {}).get('period_days') or plan.get('period_days') or period_days} дней: {plan.get('period_start')} — {plan.get('period_end')}. Старые планы сохранены."
            + (' Темы предыдущего плана учтены; одинаковые названия исключены.' if continuation_requested(message) else '')
            + (' Распределение тем: ' + direction + '.' if direction else '')
            + ' Это план тем; тексты постов и публикация выполняются отдельно.' ,
        "content_plan": plan,
        "external_writes_performed": False,
        "result_ref": _result_ref("content_plan.generate", plan_id, href=href, label="Открыть контент-план"),
    }
    return standardize_operator_result(result, "content_plan.generate")


def _manual_result(capability: str) -> dict[str, Any]:
    spec = CAPABILITY_BY_NAME[capability]
    capability_copy = {
        "crm.stats": "LocalOS не управляет записями. Статистика загружается из CRM и отображается в «Прогрессе» и «Финансах».",
    }
    copy_by_status = {
        "request_only": "Для этого действия нужен контролируемый запрос и подтверждение. Откройте раздел, чтобы проверить параметры.",
        "manual": "Этот раздел пока управляется вручную. Откройте его — Оператор не будет имитировать выполнение.",
        "gap": "Эта возможность пока не подключена к Оператору.",
    }
    result = {
        "status": "approval_required" if spec.status == "approval_required" else "manual_handoff",
        "intent": capability,
        "chat_response": capability_copy.get(capability) or copy_by_status.get(spec.status, "Откройте раздел для продолжения."),
        "external_writes_performed": False,
        "result_ref": _result_ref(capability, label="Открыть Прогресс" if capability == "crm.stats" else None),
    }
    return standardize_operator_result(result, capability)


def _approval_preview(capability: str, message: str, envelope: dict[str, Any]) -> dict[str, Any]:
    spec = CAPABILITY_BY_NAME[capability]
    result = {
        "status": "approval_required",
        "intent": capability,
        "chat_response": f"Подготовил действие «{spec.title}». Проверьте его и подтвердите отдельно.",
        "approval": {
            "status": "pending",
            "capability": capability,
            "summary": message,
            "envelope": envelope,
        },
        "external_writes_performed": False,
        "result_ref": _result_ref(capability),
    }
    return standardize_operator_result(result, capability)


def _manual_capability(message: str) -> str | None:
    lowered = str(message or "").lower()
    for capability, markers in MANUAL_MATCHERS:
        if any(marker in lowered for marker in markers):
            return capability
    return None


def _attach_ai_router(result: dict[str, Any], ai_router: dict[str, Any]) -> dict[str, Any]:
    combined = dict(result)
    combined["ai_router"] = {
        "status": ai_router.get("status"),
        "intent": ai_router.get("normalized_intent"),
        "charged_credits": ai_router.get("charged_credits"),
        "credit_charged": ai_router.get("credit_charged"),
        "finalization_result": ai_router.get("finalization_result"),
    }
    return combined


def _content_read_request(message):
    lowered = message.lower().replace('-', ' ').strip(' .?!')
    if re.search(r'\b(опубликуй|опубликовать|публикуй|размести|отправь|создай|составь|подготовь|сделай)\b', lowered):
        return False
    if ('запланир' in lowered and re.search(r'пост|публикаци', lowered)
            and re.search(r'есть|како|покажи|посмотри|пришли|увиде|посмотр|можно', lowered)):
        return True
    if lowered in {'контент план', 'мой контент план', 'наш контент план'}:
        return True
    if (re.search(r'сегодня|завтра', lowered)
            and re.search(r'пост|публикаци', lowered)
            and re.search(r'покажи|показать|посмотри|какие|что', lowered)):
        return True
    return ((('контент план' in lowered) or any(word in lowered for word in ('следующ', 'ближайш', 'предстоящ', 'последн', 'крайний')))
            and any(word in lowered for word in ('покажи', 'показать', 'посмотри', 'пришли', 'видишь', 'увидеть', 'посмотреть', 'какой', 'какие', 'когда'))
            and any(word in lowered for word in ('пост', 'контент план', 'публикаци', 'новост')))


def _content_package_summary(cursor, business_id, items, *, include_text=False):
    """Read saved versions and the same effective photo selection as handoff."""
    from services.content_publish_notifications import _selected_photos
    from services.operator_content_publication import PLATFORM_LABELS
    ids = [str(item['id']) for item in items if item.get('id')]
    if not ids:
        return []
    cursor.execute('''SELECT * FROM social_posts
        WHERE business_id=%s AND content_plan_item_id=ANY(%s)
        ORDER BY content_plan_item_id,platform,id''', (business_id, ids))
    grouped = {}
    for post in _rows_from_cursor(cursor):
        photos = _selected_photos(cursor, post)
        grouped.setdefault(str(post['content_plan_item_id']), []).append({
            'platform': post['platform'],
            'label': PLATFORM_LABELS.get(post['platform'], post['platform']),
            'status': post.get('status'),
            'has_text': bool(str(post.get('platform_text') or post.get('base_text') or '').strip()),
            'photo_asset_ids': [str(photo['id']) for photo in photos],
            'text': str(post.get('platform_text') or post.get('base_text') or '').strip(),
        })
    lines = ['Комплектность сохранённых версий (не оценка качества фото):']
    for item in items:
        versions = grouped.get(str(item.get('id')), [])
        item['channel_versions'] = versions
        lines.append(str(item.get('title') or item.get('theme') or item.get('id')) + ':')
        if not versions:
            lines.append('— Версии площадок не подготовлены.')
        for version in versions:
            lines.append('— ' + version['label'] + ': текст ' + ('есть' if version['has_text'] else 'отсутствует')
                         + ', фото ' + ('выбрано' if version['photo_asset_ids'] else 'не выбрано')
                         + ', статус ' + str(version['status'] or 'не задан') + '.')
            if include_text and version['text'] and version['text'] != str(item.get('draft_text') or '').strip():
                lines.append(version['text'])
    return lines


def _read_requested_content(cursor, business_id, message):
    from services.operator_query import render_operator_query
    lowered = message.lower()
    latest = bool(re.search(r'\b(последн\w*|крайний)\b', lowered))
    requested_next = any(word in lowered for word in ('следующ', 'ближайш', 'предстоящ', 'запланир')) or bool(re.search(r'\bпосле\b', lowered))
    full_text_requested = bool(re.search(r'\b(?:полны\w*|сохран[её]нн\w*)\s+текст\w*|\bтекст\w*\s+(?:всех|пост\w*|публикаци\w*)', lowered))
    upcoming = not latest and (requested_next or ('контент' in lowered and not re.search(r'прошл|истори|архив', lowered)))
    filters = []
    zone = None
    explicit_date = False
    if upcoming:
        from services.business_input_settings import resolve
        zone = resolve(cursor, business_id).get('timezone')
        # Reading a saved plan must not require business setup. Without a
        # timezone use its stored ordering, not an invented local 'today'.
        cutoff = datetime.now(ZoneInfo(zone)).date() if zone else None
        months = ('января', 'февраля', 'марта', 'апреля', 'мая', 'июня', 'июля', 'августа', 'сентября', 'октября', 'ноября', 'декабря')
        match = re.search(r'после\s+(\d{1,2})\s+('+'|'.join(months)+r')(?:\s+(20\d{2}))?', lowered)
        if match:
            explicit_date = True
            try:
                cutoff = date(int(match.group(3) or (cutoff.year if cutoff else datetime.now(ZoneInfo('UTC')).year)), months.index(match.group(2))+1, int(match.group(1))) + timedelta(days=1)
            except ValueError:
                return {'status': 'needs_input', 'chat_response': 'Уточните дату: такого дня нет в календаре.'}
        if cutoff:
            filters = [{'field': 'scheduled_for', 'operator': 'gte', 'value': cutoff.isoformat()}]
    result = execute_operator_query(cursor, business_id=business_id, arguments={
        'resource': 'content', 'filters': filters, 'sort_by': 'scheduled_for',
        'sort_direction': 'asc' if upcoming else 'desc', 'limit': 1 if latest else 50, 'view': 'full' if requested_next or latest or full_text_requested else 'compact'})
    if result.get('status') != 'completed':
        return result
    if latest and result.get('items'):
        result['chat_response']='Последний по дате материал в сохранённом плане:\n\n'+render_operator_query(result['query'],result['items'],len(result['items']))
    if upcoming:
        items = [item for item in result['items'] if item.get('status') not in {'published', 'cancelled', 'archived'}]
        if requested_next:
            quantity = re.search(r'(?:покажи|показать|пришли)\s+(\d+|один|два|две|три|четыре|пять|десять)\b', lowered)
            counts = {'один':1,'два':2,'две':2,'три':3,'четыре':4,'пять':5,'десять':10}
            requested_count = min(50, int(quantity[1]) if quantity and quantity[1].isdigit() else counts.get(quantity[1],1) if quantity else (50 if re.search(r'запланир\w*\s+(?:посты|публикации)',lowered) else 1))
            items = items[:requested_count]
        result['items'] = items
        result['count'] = len(items)
        heading = ('Следующий материал в сохранённом контент-плане:\n\n' if requested_next else 'Предстоящие материалы сохранённого контент-плана:\n\n') if zone or explicit_date else 'Материалы сохранённого контент-плана (без отбора по будущим датам):\n\n'
        result['chat_response'] = (heading+
            render_operator_query(result['query'], items, len(items)) if items else
            'В сохранённом контент-плане не нашёл неопубликованного материала по указанным условиям.')
        if not items:
            saved = execute_operator_query(cursor, business_id=business_id, arguments={
                'resource': 'content', 'filters': [], 'sort_by': 'scheduled_for',
                'sort_direction': 'desc', 'limit': 50, 'view': 'compact'})
            if saved.get('status') == 'completed':
                if result.get('result_is_partial') or saved.get('result_is_partial'):
                    result['chat_response'] = 'В проверенной части контент-плана будущих постов нет. Поиск неполный; откройте полный план для проверки остальных материалов.'
                elif not saved.get('items'):
                    result['chat_response'] = 'В текущем контент-плане пока нет постов. Можно подготовить новый контент-план.'
                else:
                    result['chat_response'] = ('В текущем контент-плане нет неопубликованных постов после указанной даты.' if explicit_date else
                        'В текущем контент-плане нет постов, запланированных на сегодня или будущие даты.' if zone else
                        'В текущем контент-плане нет неопубликованных постов.')
                    dates = [str(item['scheduled_for'])[:10] for item in saved['items'] if item.get('scheduled_for')]
                    if dates:
                        result['chat_response'] += ' Последняя дата в плане — ' + max(dates) + '.'
                    if any(item.get('status') not in {'published', 'cancelled', 'archived'} for item in saved['items']):
                        result['chat_response'] += ' Есть материалы с прошедшими датами или без даты, не отмеченные опубликованными.'
                    result['chat_response'] += ' Можно подготовить следующий план, сохранив старый.'
        if not zone and not explicit_date:
            result['chat_response'] += '\n\nПорядок — по датам в плане, без отсечения прошедших дней: часовой пояс бизнеса не задан.'
        if items and re.search(r'\b(?:автопубликац|опубликован|опубликуется)', lowered):
            result['chat_response'] += '\n\nЭто дата из плана. Статус публикации не проверял.'
    if re.search(r'верси\w*|комплект\w*|выбранн\w*\s+фото|фото\s+(?:есть|выбран)', lowered):
        package = _content_package_summary(cursor, business_id, result.get('items') or [], include_text=full_text_requested)
        if package:
            result['chat_response'] += '\n\n' + '\n'.join(package)
    return result


def _is_all_business_content_request(message: str) -> bool:
    if not _content_read_request(message):
        return False
    lowered = str(message or "").lower()
    return bool(re.search(r"\bпо\s+всем\s+(?:доступным\s+|добавленным\s+)?(?:бизнесам|клиентам|точкам|филиалам)\b|\bво\s+всех\s+(?:доступных\s+|добавленных\s+)?(?:бизнесах|клиентах|точках|филиалах)\b", lowered))


def _read_all_business_content(cursor, message: str) -> dict[str, Any]:
    if re.search(r'сегодня|завтра', message, re.I):
        return _read_all_business_daily_content(cursor, message)
    cursor.execute(
        """SELECT id, name, address FROM businesses
           WHERE entity_group = 'client' AND COALESCE(is_active, TRUE) = TRUE
           ORDER BY name, address LIMIT 200"""
    )
    businesses = [dict(row) for row in cursor.fetchall() or []]
    items: list[dict[str, Any]] = []
    warnings: list[str] = []
    partial = False
    for business in businesses:
        business_id = str(business.get("id") or "")
        if not business_id:
            continue
        result = _read_requested_content(cursor, business_id, message)
        if result.get("status") != "completed":
            warnings.append(f"{business.get('name') or business_id}: не удалось прочитать план.")
            continue
        rows = result.get("items") if isinstance(result.get("items"), list) else []
        for item in rows:
            if len(items) >= 500:
                partial = True
                break
            enriched = dict(item)
            enriched["business"] = {
                "id": business_id,
                "name": str(business.get("name") or "Без названия"),
                "address": str(business.get("address") or ""),
            }
            items.append(enriched)
        if partial:
            break
    if len(businesses) == 200:
        partial = True
    if not items:
        response = "По активным бизнесам LocalOS не нашёл подходящих публикаций в планах."
    else:
        lines = []
        for item in items:
            business = item.get("business") if isinstance(item.get("business"), dict) else {}
            address = str(business.get("address") or "").strip()
            location = f" — {address}" if address else ""
            scheduled = str(item.get("scheduled_for") or item.get("date") or "без даты")[:16]
            channel = str(item.get("channel") or item.get("platform") or "канал не указан")
            status = str(item.get("status") or "статус не указан")
            title = str(item.get("title") or item.get("theme") or "Без темы")
            lines.append(f"• {business.get('name') or 'Бизнес'}{location} — {scheduled} · {channel} · {status}: {title}")
        response = "Публикации по всем бизнесам LocalOS:\n" + "\n".join(lines)
    if partial:
        response += "\n\nПоказана только первая часть списка; уточните период или сузьте запрос."
    if warnings:
        response += "\n\nНе удалось проверить: " + "; ".join(warnings[:10])
    return {
        "status": "completed",
        "chat_response": response,
        "items": items,
        "count": len(items),
        "result_is_partial": partial or bool(warnings),
        "external_writes_performed": False,
    }


def _read_all_business_daily_content(cursor, message: str) -> dict[str, Any]:
    from services.content_delivery_status import delivery_status
    offset = 1 if re.search(r'завтра', message, re.I) else 0
    cursor.execute("""SELECT b.id, b.name, b.address, settings.timezone
        FROM businesses b LEFT JOIN business_finance_settings settings ON settings.business_id = b.id
        WHERE b.entity_group = 'client' AND COALESCE(b.is_active, TRUE) ORDER BY b.name, b.address""")
    businesses = [dict(row) for row in cursor.fetchall() or []]
    items = []
    warnings = []
    for business in businesses:
        zone_name = str(business.get('timezone') or '')
        warning = None
        try:
            zone = ZoneInfo(zone_name)
        except (ValueError, KeyError):
            zone = ZoneInfo('UTC')
            warning = f"{business['name']}: часовой пояс не задан или неверен, использован UTC."
        day = datetime.now(zone).date() + timedelta(days=offset)
        cursor.execute("""SELECT p.id, p.platform AS channel, p.status, p.scheduled_for, p.metadata_json,
            COALESCE(NULLIF(i.theme, ''), NULLIF(p.platform_text, ''), 'Без темы') AS title
            FROM social_posts p LEFT JOIN contentplanitems i ON i.id = p.content_plan_item_id
            LEFT JOIN contentplans post_plan ON post_plan.id = i.plan_id
            WHERE p.business_id = %s AND (p.scheduled_for AT TIME ZONE %s)::date = %s
              AND COALESCE(post_plan.plan_status, '') <> 'archived'
            UNION ALL SELECT i.id, 'каналы не подготовлены', i.status, i.scheduled_for, '{}'::jsonb, i.theme
            FROM contentplanitems i JOIN contentplans plan ON plan.id = i.plan_id
            WHERE i.business_id = %s AND COALESCE(plan.plan_status, '') <> 'archived'
              AND COALESCE(i.status, '') NOT IN ('archived', 'published')
              AND i.scheduled_for::date = %s
              AND NOT EXISTS (SELECT 1 FROM social_posts p WHERE p.content_plan_item_id = i.id
                AND (p.scheduled_for AT TIME ZONE %s)::date = %s)
            ORDER BY scheduled_for, channel""", (str(business['id']), zone.key, day,
                str(business['id']), day, zone.key, day))
        rows = cursor.fetchall() or []
        if rows and warning:
            warnings.append(warning)
        for row in rows:
            item = dict(row)
            item['business'] = business
            item['local_date'] = day.isoformat()
            item['handoff_status'] = delivery_status(item.pop('metadata_json', {}))
            items.append(item)
    lines = [f"• {item['business']['name']} — {item['business'].get('address') or 'адрес не задан'}: "
             f"{item['title']} · {item['local_date']} · {item['channel']} · {item['status']}" for item in items]
    response = ('Публикации по всем бизнесам LocalOS на ' + ('завтра' if offset else 'сегодня') + ':\n' + '\n'.join(lines)
                if lines else 'На указанный день публикаций по активным бизнесам LocalOS не найдено.')
    response += '\n\nСтатус в плане не подтверждает публикацию на площадке. Передача через бот учитывается отдельно.'
    if warnings:
        response += '\n\n' + '\n'.join(warnings)
    return {'status': 'completed', 'chat_response': response, 'items': items, 'count': len(items),
            'external_writes_performed': False}


def route_operator_message(
    cursor: Any,
    *,
    business_id: str,
    user_id: str,
    message: Any,
    channel: str,
    limit: Any = 5,
    explicit_url: Any = None,
    pending_context: dict[str, Any] | None = None,
    action_payload: dict[str, Any] | None = None,
    conversation_id: str = "",
    conversation_history: Any = None,
    actor_context: dict[str, Any] | None = None,
    pending_approvals: list[dict[str, Any]] | None = None,
    refresh_handler: Callable[..., dict[str, Any]] | None = None,
    ai_router_handler: Callable[..., dict[str, Any]] | None = None,
    tool_planner: Callable[[dict[str, Any]], dict[str, Any]] | None = None,
    manual_review_handler: Callable[..., dict[str, Any]] | None = None,
    action_orchestrator: ActionOrchestrator | None = None,
    subscription_access: dict | None = None,
) -> tuple[dict[str, Any], dict[str, Any]]:
    from core.operator_response_copy import operator_response_locale, unsupported_operator_message

    response_locale = operator_response_locale((action_payload or {}).get("locale"))
    clean_message = str(message or "").strip()
    from services import work_journal, operator_work_journal
    literal=operator_work_journal.literal_note(clean_message)
    journal_composer=(action_payload or {}).get('input_context')=='work_journal' and not (action_payload or {}).get('work_entry_id')
    plain_composer=journal_composer and not re.match(r'\s*(?:исправ|отмен|удал|покаж|найди|найти|созда|подготов|разбер|измени|опубли|размест|отправ|разошл|вышли|передай|проведи|напомни|подтверд|не\s+(?:сохраняй|записывай|отправляй|надо)|стоп|если|например|допустим|что\b|как\b|почему\b)',clean_message,re.I) and not clean_message.endswith('?')
    if work_journal.enabled(business_id) and (literal is not None or plain_composer):
        message_id=next((item.get('id') for item in reversed(conversation_history or []) if item.get('role')=='user'),None)
        request_key=str((action_payload or {}).get('request_id') or message_id or uuid.uuid4())
        return standardize_operator_result(operator_work_journal.save_literal(cursor,business_id,user_id,channel,clean_message,literal or clean_message,request_key,message_id),'work.journal'),{}
    from services.operator_partner_source_review import request_for as imported_partner_request, execute as review_imported_partner
    source_request = imported_partner_request(clean_message)
    if source_request:
        outcome = review_imported_partner(cursor, business_id=business_id, user_id=user_id,
            arguments=source_request, actor_context=actor_context)
        return standardize_operator_result(outcome, 'partnerships.read'), {}
    from services.outreach_saved_templates import request as saved_template_request, execute as execute_saved_template
    template_request = saved_template_request(clean_message)
    if template_request:
        blocked = operator_subscription_block(subscription_access, 'partnerships.prepare_search_drafts')
        if blocked:
            return blocked, {}
        template_request['task_id'] = template_request.get('task_id') or str((action_payload or {}).get('search_task_id') or '')
        if template_request.get('operation') == 'save':
            prior = next((item.get('result_json') or {} for item in reversed(conversation_history or [])
                if item.get('role') in {'operator', 'assistant'} and isinstance(item.get('result_json'), dict)
                and item['result_json'].get('template_revision')), {})
            if prior.get('template') == template_request.get('template') and ((template_request.get('workstream_id') and prior.get('workstream_id') == template_request['workstream_id']) or (not template_request.get('workstream_id') and str(prior.get('search_task_id') or '') == template_request.get('task_id'))):
                template_request['revision'] = prior['template_revision']
        outcome = execute_saved_template(cursor, business_id=business_id, user_id=user_id,
            arguments=template_request, actor_context=actor_context)
        return standardize_operator_result(outcome, 'partnerships.prepare_search_drafts'), {}
    from services import work_journal, operator_work_journal
    if work_journal.enabled(business_id) and operator_work_journal.opens_journal(clean_message):
        work_journal.scope(cursor,business_id,user_id)
        from services.operator_work_handoff import mobile_work_url
        return standardize_operator_result({'status':'completed','chat_response':'Журнал — наблюдения и пожелания сотрудников. Напишите или надиктуйте «В журнал: у входа грязные окна, нужен мойщик». Запись появится у руководителя; поиск исполнителей и отправка сообщений сами не запускаются.','work_return_url':mobile_work_url(business_id,platform='max' if channel.startswith('max') else 'telegram',screen='work_journal'),'external_writes_performed':False},'work.journal'),{}

    from services import operator_business_requests
    request_kind = operator_business_requests.request_kind(clean_message)
    if request_kind:
        capability = 'partnerships.read' if request_kind == 'partners' else 'crm.stats'
        blocked = operator_subscription_block(subscription_access, capability)
        if blocked:
            return blocked, {}
        result = operator_business_requests.route(cursor, business_id=business_id, user_id=user_id, message=clean_message)
        return standardize_operator_result(result, capability), {}
    from services.operator_finance_daily import finance_input, period_input
    period_message = clean_message
    period_pending = pending_context or {}
    if period_pending.get('capability') in {'finance.period.clarification','finance.period.input'} and clean_message.casefold().strip() in {'отмена','отмени','стоп','не надо','/cancel'}:
        for action in pending_approvals or []:
            if action.get('capability')=='finance.daily.write':
                reject_pending_operator_action(cursor,action_id=str(action['id']),business_id=business_id,user_id=user_id,action_orchestrator=action_orchestrator)
        return standardize_operator_result({'status':'cancelled','chat_response':'Ввод показателей за период отменён. Подтверждённые данные сохранены.'},'finance.daily.write'), {}
    if period_pending.get('capability')=='finance.period.input' and period_pending.get('draft'):
        from services.operator_context import PlannerContext
        domains=PlannerContext(clean_message).domains
        correction=bool(re.match(r'\s*(?:нет\b|исправ|вернее|точнее|поменя|валют|период)',clean_message,re.I))
        financial_followup=(finance_input(clean_message) and not period_input(clean_message)) or correction or bool(re.fullmatch(r'\s*(?:рубл\w*|евро|RUB|EUR|USD)\s*[.!]?\s*',clean_message,re.I))
        if financial_followup and not domains.intersection({'work','content','partnerships','integrations'}):
            from services import finance_period
            return finance_period.route(cursor,business_id=business_id,user_id=user_id,message=clean_message,channel=channel,message_ref=conversation_id,
                subscription_access=subscription_access,orchestrator=action_orchestrator,previous_draft=period_pending['draft'])
    if period_pending.get('capability') == 'finance.period.clarification':
        from services.operator_context import PlannerContext
        domains = PlannerContext(clean_message).domains
        if not domains.intersection({'work', 'content', 'partnerships', 'integrations'}) and (finance_input(clean_message) or period_input(clean_message) or re.search(r'руб|евро|RUB|EUR|USD|\d{4}-\d{2}-\d{2}', clean_message, re.I)):
            period_message = str(period_pending.get('source_message') or '') + '\nУточнение: ' + clean_message
    if finance_input(clean_message) and period_input(clean_message) and re.search(r'покажи|сколько|сравни', clean_message, re.I):
        blocked = operator_subscription_block(subscription_access, 'finance.read')
        if blocked: return blocked, {}
        from services import finance_period, finance_daily, operator_finance_daily
        try:
            finance_daily.authorize(cursor,business_id,user_id)
            start,end=finance_period.dates(clean_message,finance_daily.settings(cursor,business_id).get('timezone'))
            return standardize_operator_result(operator_finance_daily.read(cursor,business_id,user_id,{'start':start,'end':end}),'finance.read'), {}
        except (ValueError,PermissionError):
            import sys
            return standardize_operator_result(operator_finance_daily.observation(str(sys.exception()),'clarification_required'),'finance.read'), {}
    if finance_input(period_message) and period_input(period_message) and not re.search(r'покажи|сколько|сравни', clean_message, re.I):
        from services import finance_period
        return finance_period.route(cursor, business_id=business_id, user_id=user_id, message=period_message,
            channel=channel, message_ref=conversation_id, subscription_access=subscription_access, orchestrator=action_orchestrator)
    from services import operator_day_brief
    daily = operator_day_brief.route(cursor, business=business_id, user=user_id, message=clean_message, channel=channel,
        pending=pending_context, conversation_id=conversation_id)
    if daily:
        return operator_day_brief.chat_result(daily[0]), daily[1]
    if (pending_context or {}).get('selected_partner'):
        from services import operator_partner_work
        result, next_context = operator_partner_work.route(cursor, user_id=user_id, business_id=business_id,
            message=clean_message, selected=pending_context['selected_partner'], conversation_id=conversation_id)
        return standardize_operator_result(result, result.get('capability') or 'partnerships.read'), next_context
    # Explicit task reviews replace unfinished clarifications; permissions remain in operator_task.
    from services.operator_outreach_read_request import send_review_request
    requested_send = send_review_request(clean_message)
    if requested_send:
        task_ids = requested_send['task_ids'] or ([str((action_payload or {}).get('search_task_id'))] if (action_payload or {}).get('search_task_id') else [])
        if not task_ids:
            return standardize_operator_result({'status': 'clarification_required', 'chat_response': 'Выберите задачу или укажите группу для просмотра отправки.'}, 'partnerships.send_review'), {}
        from services.outreach_continuation import operator_task
        result = operator_task(cursor, business_id=business_id, user_id=user_id,
            arguments={'operation': 'review_send', 'task_ids': task_ids}, actor_context=actor_context)
        if not result.get('chat_response') and result.get('status') in {'blocked', 'denied'}:
            reasons = set(result.get('blocked_reasons') or []) | {result.get('reason_code')}
            explanation = ('Для просмотра отправки нужен доступ к партнёрствам выбранного бизнеса.' if 'payment_required' in reasons else
                'Нет прав на согласование писем этого бизнеса.' if 'access_denied' in reasons or 'direct_session_required' in reasons else
                'Просмотр отправки недоступен в выбранном бизнесе. Откройте «Сменить бизнес», выберите бизнес этой задачи и повторите просмотр.')
            result = {**result, 'chat_response': explanation + ' Ничего не отправлено.'}
        return standardize_operator_result(result, 'partnerships.send_review'), {}
    from services import operator_control_email
    if operator_control_email.matches(clean_message):
        blocked = operator_subscription_block(subscription_access, operator_control_email.CAPABILITY)
        if blocked:
            return blocked, {}
        result = operator_control_email.preview(cursor, business_id=business_id, user_id=user_id, message=clean_message)
        return standardize_operator_result(result, operator_control_email.CAPABILITY), {}
    tool_loop_active = _operator_tool_loop_enabled() or tool_planner is not None
    run_refresh = refresh_handler or refresh_reviews_from_operator
    run_ai_router = ai_router_handler or classify_operator_intent_with_ai
    run_manual_review = manual_review_handler or process_operator_chat_message
    pending = pending_context if isinstance(pending_context, dict) else {}
    read_message = re.sub(r'\bне\s+(?:опубликуй|опубликовать|публикуй|размести|отправь|создай|составь|подготовь|сделай)\b', '', clean_message, flags=re.I)
    if (_content_read_request(read_message)
            and re.search(r'только\s+чтени[ея]|read[\s-]+only|ничего\s+не\s+(?:меня|измен)', clean_message, re.I)
            and not re.search(r'по\s+всем\s+(?:доступным\s+|добавленным\s+)?(?:бизнесам|клиентам|точкам|филиалам)|во\s+всех\s+(?:доступных\s+|добавленных\s+)?(?:бизнесах|клиентах|точках|филиалах)', clean_message, re.I)):
        blocked = operator_subscription_block(subscription_access, 'content.read')
        if blocked:
            return blocked, {}
        return standardize_operator_result(_read_requested_content(cursor, business_id, clean_message), 'operator.query'), {}
    if (actor_context or {}).get('role') == 'business_user' and not (actor_context or {}).get('is_superadmin'):
        from services.business_permissions import actor_roles, load_actor, roles_allow
        roles = actor_roles(cursor,business_id,load_actor(cursor,user_id))
        if not roles_allow(roles,'operations.write'):
            selected = _operator_tool_catalog(cursor,business_id=business_id,user_id=user_id,message=clean_message,
                channel=channel,limit=limit,refresh_handler=run_refresh,action_orchestrator=action_orchestrator,actor_context=actor_context)
            work_tools = {'work.context','work.results'}
            if roles_allow(roles,'work.facts.write'):
                work_tools.update({'work.save_observation','work.recommend'})
            selected = [tool for tool in selected if (tool['name'] in work_tools or
                (not tool['name'].startswith('work.') and tool.get('risk_class') in {'read_only','support_read','identity_read'}))
                and not operator_subscription_block(subscription_access,tool.get('capability') or tool['name'])]
            arguments = dict(business_id=business_id,user_id=user_id,message=clean_message,conversation_id=conversation_id,
                conversation_history=conversation_history,actor_context=actor_context,pending_approvals=pending_approvals,tools=selected)
            outcome = run_paid_operator_tool_loop(cursor,**arguments) if tool_planner is None else run_operator_tool_loop(**arguments,planner=tool_planner)
            return standardize_operator_result(outcome,outcome.get('capability') or 'operator.help'), {}
    from services import operator_content_copy
    if operator_content_copy.matches(clean_message) or operator_content_copy.connects_successor(clean_message):
        blocked = operator_subscription_block(subscription_access, 'content.item.edit')
        if blocked:
            return blocked, {}
        try:
            if operator_content_copy.connects_successor(clean_message):
                result = operator_content_copy.connect_saved_successor(cursor, business_id=business_id, user_id=user_id, message=clean_message)
            else:
                result = operator_content_copy.copy_saved_content(cursor, business_id=business_id, user_id=user_id,
                    message=clean_message, request_id=str((action_payload or {}).get('request_id') or ''))
        except (ValueError, PermissionError):
            import sys
            result = {'status': 'clarification_required', 'chat_response': str(sys.exception()), 'external_writes_performed': False}
        return standardize_operator_result(result, 'content.item.edit'), {}
    from services import operator_workday
    if operator_workday.enabled(business_id):
        from services import operator_workday_router
        workday_result = operator_workday_router.route(cursor,business_id=business_id,user_id=user_id,
            message=clean_message,channel=channel,payload=action_payload or {},pending=pending_context or {},
            conversation_id=conversation_id,conversation_history=conversation_history,actor_context=actor_context,
            pending_approvals=pending_approvals,orchestrator=action_orchestrator,planner=tool_planner)
        if workday_result:
            return workday_result
    from services import operator_business_management
    if pending.get('capability')=='content.plan.clarification' and 'content.prepare_channels' not in clean_message:
        from services.operator_context import PlannerContext
        if not PlannerContext(clean_message).domains or 'content' in PlannerContext(clean_message).domains:
            source=str(pending.get('source_message') or '')+'\nУточнение: '+clean_message
            outcome=_create_content_plan(business_id=business_id,user_id=user_id,message=source,
                request_id=str((action_payload or {}).get('request_id') or '') or None)
            return outcome,({'capability':'content.plan.clarification','source_message':source} if outcome.get('status')=='clarification_required' else {})
    if _is_content_plan_intent(clean_message):
        blocked = operator_subscription_block(subscription_access, 'content.create_plan')
        if blocked:
            return blocked, {}
        outcome=_create_content_plan(business_id=business_id,user_id=user_id,message=clean_message,
            request_id=str((action_payload or {}).get('request_id') or '') or None)
        return outcome,({'capability':'content.plan.clarification','source_message':clean_message} if outcome.get('status')=='clarification_required' else {})
    business_followup = pending.get('capability') == 'settings.profile.clarification' and not re.search(r'пост|контент|отзыв|новост|услуг|финанс|выруч|расход', clean_message, re.I)
    if business_followup and clean_message.casefold().strip() in {'отмена','отмени','стоп','/cancel'}:
        return standardize_operator_result({'status':'cancelled','chat_response':'Изменение отменено.'},'settings.profile'), {}
    if operator_business_management.matches(clean_message) or business_followup:
        selected = _operator_tool_catalog(cursor,business_id=business_id,user_id=user_id,message=clean_message,
            channel=channel,limit=limit,refresh_handler=run_refresh,action_orchestrator=action_orchestrator,actor_context=actor_context)
        selected = [tool for tool in selected if not operator_subscription_block(subscription_access,tool.get('capability') or tool['name'])]
        literal = operator_business_management.timezone_lines(clean_message)
        blocked = operator_subscription_block(subscription_access, 'settings.profile')
        if blocked:
            return blocked, {}
        if literal:
            outcome = operator_business_management.preview(cursor,business_id,user_id,literal,kind='settings',channel=channel,message=clean_message,orchestrator=action_orchestrator,session=actor_context)
        else:
            arguments = dict(business_id=business_id,user_id=user_id,message=clean_message,conversation_id=conversation_id,
                conversation_history=conversation_history,actor_context=actor_context,pending_approvals=pending_approvals,
                tools=[_normalize_tool_contract(tool,business_id=business_id) for tool in selected])
            outcome = run_paid_operator_tool_loop(cursor,**arguments) if tool_planner is None else run_operator_tool_loop(**arguments,planner=tool_planner)
        context = {'capability': 'settings.profile.clarification'} if outcome.get('status') == 'clarification_required' else {}
        return standardize_operator_result(outcome,outcome.get('capability') or 'settings.profile'), context
    from services.business_input_settings import route_setup
    setup = route_setup(cursor, business_id, user_id, channel, clean_message, pending, conversation_id, action_orchestrator)
    if setup:
        return setup
    selected_search_task = None
    selected_id = str((action_payload or {}).get('search_task_id') or '').strip()
    from services.operator_outreach_followup import resolve as resolve_outreach_followup
    outreach_followup = resolve_outreach_followup(clean_message, conversation_history)
    if outreach_followup and not selected_id:
        selected_id = outreach_followup['task_id']
    from services.operator_outreach_read_request import letter_request
    requested_letters = letter_request(clean_message)
    if requested_letters:
        if requested_letters.get('ambiguous'):
            return standardize_operator_result({'status': 'clarification_required', 'chat_response': 'Укажите одну задачу для просмотра писем.'}, 'partnerships.continue_outreach'), {}
        selected_id = requested_letters.get('task_id') or selected_id
        if not selected_id:
            return standardize_operator_result({'status': 'clarification_required', 'chat_response': 'Выберите задачу или укажите её ID, чтобы показать текущие письма.'}, 'partnerships.continue_outreach'), {}
    if selected_id:
        from services.outreach_continuation import KIND, view
        cursor.execute("SELECT * FROM operator_async_jobs WHERE id::text=%s AND business_id=%s AND kind=%s", (selected_id, business_id, KIND))
        selected_row = cursor.fetchone()
        if not selected_row:
            return standardize_operator_result({'status': 'blocked', 'chat_response': 'Выбранный поиск недоступен для этого бизнеса. Выберите другую группу.', 'blocked_reasons': ['search_task_not_found']}, 'partnerships.continue_outreach'), {}
        selected_search_task = view(dict(selected_row))
        from services.outreach_continuation import delivery_report
        from services.partnership_group_view import enrich_group
        selected_search_task['report'].update(delivery_report(cursor, selected_search_task))
        enrich_group(cursor, selected_search_task, viewer_id=user_id)
        if pending.get('task_id') and str(pending['task_id']) != selected_id:
            pending = {}
        command = outreach_followup['command'] if outreach_followup else clean_message.strip().rstrip('.!').casefold()
        operation = {'покажи этот поиск': 'status', 'покажи поиск': 'status', 'покажи отправку': 'review_send', 'подготовь просмотр отправки': 'review_send', 'пауза': 'pause', 'приостанови': 'pause', 'останови': 'stop', 'останови поиск': 'stop', 'продолжи': 'resume', 'продолжи поиск': 'resume', 'повтори проверку сайтов': 'retry_failed', 'повтори исследование': 'retry_failed', 'повтори подготовку писем': 'retry_failed'}.get(command)
        if requested_letters:
            operation = 'letters'
        if operation:
            from services.outreach_continuation import operator_task
            if operation == 'resume' and selected_search_task.get('draft_job') and selected_search_task.get('presentation', {}).get('phase') == 'letters':
                operation = 'resume_letters'
            result = operator_task(cursor, business_id=business_id, user_id=user_id,
                arguments={'operation': operation, 'task_id': selected_id, 'revision': selected_search_task['revision']}, actor_context=actor_context)
            return standardize_operator_result(result, 'partnerships.continue_outreach'), {}
    preview_config = pending.get('config') if pending.get('capability') == 'partnerships.continue_outreach' and pending.get('stage') == 'preview' else None
    if not isinstance(preview_config, dict):
        previous = next((item for item in reversed(conversation_history or []) if item.get('role') == 'operator'), {})
        previous_result = previous.get('result_json') or {}
        if (isinstance(previous_result, dict) and previous_result.get('capability') == 'partnerships.prepare_message'
                and previous_result.get('search_started') is False):
            preview_config = previous_result.get('config')
    if isinstance(preview_config, dict):
        if re.fullmatch(r'\s*(?:начни|начать|запусти|запустить|создай|создать|подтверждаю|да)(?:\s+(?:поиск|поручение|задачу))?\s*(?:по\s+(?:этим|показанным)\s+условиям)?[.!]?\s*', clean_message, re.I):
            from services.outreach_continuation import operator_task
            result = operator_task(cursor, business_id=business_id, user_id=user_id,
                arguments={'operation': 'create', 'config': preview_config}, actor_context=actor_context)
            return standardize_operator_result(result, 'partnerships.continue_outreach'), {}
    if pending.get('capability') == 'partnerships.prepare_search_drafts' and pending.get('stage') == 'preview':
        if re.fullmatch(r'\s*(?:создай|подготовь|начни|запусти|подтверждаю|да)(?:\s+(?:тексты|письма|черновики))?(?:\s+по\s+(?:этому|этим)\s+поиску)?[.!]?\s*', clean_message, re.I):
            from services.partner_search_drafts import operator_task
            result = operator_task(cursor, business_id=business_id, user_id=user_id,
                arguments={'operation': 'start', 'task_id': pending['task_id'], 'scope': pending['scope'],
                           'offer': pending['offer'], 'revision': pending['revision'], 'count': pending['count']},
                actor_context=actor_context)
            return standardize_operator_result(result, 'partnerships.prepare_search_drafts'), {}
    from services import outreach_web_search
    if outreach_web_search.readiness_request(clean_message):
        blocked = operator_subscription_block(subscription_access, 'partnerships.read')
        if blocked:
            return blocked, {}
        return standardize_operator_result(outreach_web_search.readiness(), 'partnerships.read'), {}
    from services import operator_search_demand
    if operator_search_demand.matches(clean_message):
        blocked = operator_subscription_block(subscription_access, 'services.read')
        if blocked:
            return blocked, {}
        proposal = bool(re.search(r'предлож|подготов|оптимиз|улучш|переимен|измен.{0,30}назван|помен.{0,30}назван', clean_message, re.I))
        if not proposal:
            return standardize_operator_result(operator_search_demand.read_demand(cursor, business_id, user_id, {}), 'services.read'), {}
        if tool_planner is None:
            from services.operator_services_optimization import _load_services
            candidates = _load_services(cursor, business_id=business_id, limit=2)
            if len(candidates) == 1:
                blocked = operator_subscription_block(subscription_access, 'services.prepare_updates')
                if blocked:
                    return blocked, {}
                outcome = optimize_services_from_operator(cursor, business_id=business_id, user_id=user_id, limit=1, channel=channel)
                return standardize_operator_result(outcome, 'services.prepare_updates'), {}
        selected = _operator_tool_catalog(cursor, business_id=business_id, user_id=user_id, message=clean_message,
            channel=channel, limit=limit, refresh_handler=run_refresh, action_orchestrator=action_orchestrator)
        selected = [tool for tool in selected if tool['name'].startswith(('seo.', 'services.', 'localos.', 'operator.'))
                    and not operator_subscription_block(subscription_access, tool.get('capability') or tool['name'])]
        selected = [{**tool, 'deterministic_response': False} if tool.get('risk_class') == 'read_only' else tool for tool in selected]
        arguments = dict(business_id=business_id, user_id=user_id, message=clean_message, conversation_id=conversation_id,
            conversation_history=conversation_history, actor_context=actor_context, pending_approvals=pending_approvals, tools=selected)
        outcome = run_paid_operator_tool_loop(cursor, **arguments) if tool_planner is None else run_operator_tool_loop(**arguments, planner=tool_planner)
        return standardize_operator_result(outcome, outcome.get('capability') or 'services.optimize'), {}
    if re.search(r'отзыв', clean_message, re.I) and re.search(r'до запуска|стоимост|не запускай|без подтверждения|возможност.{0,20}обнов', clean_message, re.I):
        blocked = operator_subscription_block(subscription_access, 'reviews.read')
        if blocked:
            return blocked, {}
        return standardize_operator_result(operator_search_demand.review_refresh_preview(cursor, business_id, user_id), 'reviews.read'), {}
    from services.operator_query import read_reviews_request
    if tool_planner is None and re.search(r'отзыв',clean_message,re.I):
        blocked=operator_subscription_block(subscription_access,'reviews.read')
        if blocked:return blocked, {}
        review_result=read_reviews_request(cursor,business_id,clean_message,user_id=user_id)
        if review_result is not None:return standardize_operator_result(review_result,'reviews.read'), {}
    if _is_all_business_content_request(clean_message):
        if not bool((actor_context or {}).get("is_superadmin")) or bool((actor_context or {}).get("impersonating")):
            return standardize_operator_result({
                "status": "blocked",
                "chat_response": "Обзор всех бизнесов доступен только в аккаунте LocalOS superadmin. В обычном аккаунте выберите нужную точку.",
                "external_writes_performed": False,
            }, "operator.query"), {}
        blocked = operator_subscription_block(subscription_access, "content.read")
        if blocked:
            return blocked, {}
        return standardize_operator_result(_read_all_business_content(cursor, clean_message), "operator.query"), {}
    if tool_planner is None and _content_read_request(clean_message):
        blocked = operator_subscription_block(subscription_access, 'content.read')
        if blocked:return blocked, {}
        return standardize_operator_result(_read_requested_content(cursor,business_id,clean_message),'operator.query'), {}
    from services import operator_followups
    followup = operator_followups.route(cursor,business_id=business_id,user_id=user_id,channel=channel,
        message=clean_message,history=conversation_history,conversation_id=conversation_id,
        payload=action_payload or {},actor=actor_context,access=subscription_access)
    if followup:
        return followup
    if pending.get('capability') == 'settings.input':
        pending = {}
    from services import work_journal, operator_work_journal
    if tool_planner is None and work_journal.enabled(business_id) and operator_work_journal.literal_note(clean_message) is None and (action_payload or {}).get('input_context')!='work_journal':
        ban=operator_work_journal.ban_request(cursor,business_id,user_id,channel,clean_message,action_orchestrator)
        if ban is not None:
            next_pending={'capability':'work.journal','source_message':clean_message,'stage':'clarification'} if ban.get('status')=='clarification_required' else {}
            return standardize_operator_result(ban,'work.policy'),next_pending
    from services.operator_context import PlannerContext
    incoming_domains=PlannerContext(clean_message).domains
    pending_domain={'work.journal':'work','finance.daily.input':'finance','services.creation.clarification':'services','content.editorial.clarification':'content','content.editorial.selected':'content'}.get(pending.get('capability'))
    if pending_domain and incoming_domains and pending_domain not in incoming_domains:
        pending={}
    work_pending=pending.get('capability')=='work.journal' and (pending.get('stage')!='approval' or (bool(pending_approvals) and bool(re.match(r'нет\b|исправ|вернее|точнее|отмен|[0-9]',clean_message,re.I))))
    if work_journal.enabled(business_id) and (operator_work_journal.matches(clean_message) or work_pending or (action_payload or {}).get('input_context')=='work_journal'):
        if clean_message.casefold() in {'стоп','/cancel','не надо'}:
            return standardize_operator_result(operator_work_journal.result('Уточнение отменено. Уже сохранённые заметки можно отменить отдельно.','cancelled'),'work.journal'),{}
        saved=[]
        source=(str(pending.get('source_message') or '')+'\nУточнение: '+clean_message) if work_pending else clean_message
        selected_entry=(action_payload or {}).get('work_entry_id')
        if selected_entry:
            actor=work_journal.scope(cursor,business_id,user_id)
            entry=work_journal.read_entry(cursor,business_id,actor,selected_entry)
            source+='\nВыбрана рабочая запись '+entry['id']+'; версия '+str(entry['version'])
            selected_action=(action_payload or {}).get('work_action_id')
            if selected_action:
                from services import work_review
                linked=work_review.links(cursor,business_id,user_id,selected_entry)
                action=next((item for item in linked if str(item['id'])==str(selected_action)),None)
                if not action:raise PermissionError('Нет доступа к связанной задаче.')
                source+='\nВыбрана задача '+str(action['id'])+'; версия '+str(action.get('version') or '')
        message_id=next((r.get('id') for r in reversed(conversation_history or []) if r.get('role')=='user'),None)
        request_key=str((action_payload or {}).get('request_id') or message_id or hashlib.sha256(source.encode()).hexdigest())
        selected=operator_work_journal.tools(cursor,business_id,user_id,channel,source,message_id,request_key,saved,action_orchestrator,previous_saved=pending.get('saved_entries'))
        from services import operator_finance_daily, finance_daily
        if 'content' in incoming_domains:
            from services.operator_editorial import editorial_tools
            selected.extend(editorial_tools(cursor,business_id,user_id,source,channel))
        if finance_daily.enabled(business_id):selected.extend(operator_finance_daily.tools(cursor,business_id,user_id,source,channel,message_id,action_orchestrator))
        arguments=dict(business_id=business_id,user_id=user_id,message=source,conversation_id=conversation_id,conversation_history=conversation_history,
            actor_context=actor_context,pending_approvals=pending_approvals,business_timezone=finance_daily.settings(cursor,business_id).get('timezone'),
            tools=[_normalize_tool_contract(t,business_id=business_id) for t in selected])
        outcome=run_paid_operator_tool_loop(cursor,**arguments) if tool_planner is None else run_operator_tool_loop(**arguments,planner=tool_planner)
        if saved:
            if outcome.get('status')=='completed' and any(not r.get('booking_id') and not r['is_voided'] and r['facts_json'].get('outcome') not in {None,'note'} for r in saved):outcome['status']='clarification_required'
            summary='\n'.join(('Отменил запись: ' if r['is_voided'] else 'Записал: ')+str(r['facts_json'].get('quote') or '') for r in saved)
            outcome['chat_response']=summary+'\n'+str(outcome.get('chat_response') or '')
            outcome['journal_entries']=saved
            outcome['result_ref']={'entity_id':saved[-1]['id'],'href':'/dashboard/work-journal?business_id='+business_id+'&entry='+saved[-1]['id'],'label':'Открыть запись'}
            outcome.setdefault('ui_actions',[]).extend({'action':'open_journal','label':label,'href':'/dashboard/work-journal?entry='+saved[-1]['id']+'&mode='+mode+'&business_id='+business_id} for label,mode in [('Исправить запись','edit'),('Отменить запись','void')])
        next_context={'capability':'work.journal','source_message':source,'saved_entries':(pending.get('saved_entries') or [])+saved,'stage':'approval' if outcome.get('status')=='approval_required' else 'clarification'} if outcome.get('status') in {'clarification_required','approval_required'} else {}
        return standardize_operator_result(outcome,outcome.get('capability') or 'work.journal'),next_context
    from services import finance_daily, operator_finance_daily
    finance_pending = pending.get('capability') == 'finance.daily.input' and (pending.get('stage')!='approval' or (bool(pending_approvals) and bool(re.match(r'нет\b|исправ|вернее|точнее|[0-9]',clean_message,re.I))))
    if finance_daily.enabled(business_id) and (operator_finance_daily.finance_input(clean_message) or finance_pending):
        if re.match(r'\s*(?:покажи|покажите|сколько|прочитай|выведи|какая|какой)\b',clean_message,re.I) and re.search(r'\b(?:сегодня|вчера)\b',clean_message,re.I):
            day='yesterday' if re.search(r'\bвчера\b',clean_message,re.I) else 'today'
            return standardize_operator_result(operator_finance_daily.read(cursor,business_id,user_id,{'start':day,'end':day}),'finance.read'), {}
        if operator_finance_daily.aggregate_input(clean_message):
            return standardize_operator_result(operator_finance_daily.aggregate_result(),'finance.daily.write'), {}
        if clean_message.casefold().strip() in {'отмена','отмени','стоп','не надо','не нужно','/cancel'}:
            return standardize_operator_result({'status':'cancelled','chat_response':'Финансовый ввод отменён.'},'finance.daily.write'), {}
        source_message = (str(pending.get('source_message') or '')+'\nУточнение: '+clean_message) if finance_pending else clean_message
        message_ref=next((item.get('id') for item in reversed(conversation_history or []) if item.get('role')=='user'),None)
        selected = operator_finance_daily.tools(cursor,business_id,user_id,source_message,channel,message_ref,action_orchestrator,pending.get('draft') if finance_pending else None)
        selected.extend(_operator_tool_catalog(cursor,business_id=business_id,user_id=user_id,message=source_message,channel=channel,limit=limit,refresh_handler=run_refresh,action_orchestrator=action_orchestrator,actor_context=actor_context))
        selected = list({tool['name']:tool for tool in reversed(selected) if not operator_subscription_block(subscription_access,tool.get('capability') or tool['name'])}.values())
        arguments = dict(business_id=business_id,user_id=user_id,message=source_message,conversation_id=conversation_id,
            conversation_history=conversation_history,actor_context=actor_context,pending_approvals=pending_approvals,
            business_timezone=finance_daily.settings(cursor,business_id).get("timezone"),
            tools=[_normalize_tool_contract(tool,business_id=business_id) for tool in selected])
        from services.operator_finance_amounts import daily_statement
        try:
            literal=daily_statement(source_message,pending.get('draft') if finance_pending else None) if tool_planner is None else None
            transaction_match=re.search(r'\b[0-9a-fA-F]{8}(?:-[0-9a-fA-F]{4}){3}-[0-9a-fA-F]{12}\b',clean_message)
            if tool_planner is None and transaction_match and re.search(r'отмен',clean_message,re.I) and re.search(r'операци',clean_message,re.I) and not re.search(r'не\s+отмен',clean_message,re.I):
                literal={'kind':'transaction','mode':'void','transaction_id':transaction_match.group()}
            if literal is not None:
                outcome=next(tool for tool in selected if tool['name']=='finance.prepare_facts')['prepare_approval'](literal)
            else:
                outcome = run_paid_operator_tool_loop(cursor,**arguments) if tool_planner is None else run_operator_tool_loop(**arguments,planner=tool_planner)
        except ValueError:
            import sys
            outcome={'status':'clarification_required','chat_response':str(sys.exception())}
        next_context={'capability':'finance.daily.input','source_message':source_message,'draft':outcome.get('financial_draft'),'stage':'approval' if outcome.get('status')=='approval_required' else 'clarification'} if outcome.get('status') in {'clarification_required','approval_required'} else {}
        return standardize_operator_result(outcome,outcome.get('capability') or 'finance.daily.write'),next_context
    from services import operator_service_creation
    service_pending = pending.get('capability') == 'services.creation.clarification'
    if operator_service_creation.service_input(clean_message) or service_pending:
        if clean_message.strip().lower() in {'отмена','отмени','не надо','стоп','cancel','/cancel'}:
            return standardize_operator_result({'status':'cancelled','chat_response':'Добавление услуги отменено.'},'services.create'), {}
        blocked = operator_subscription_block(subscription_access, 'services.create')
        if blocked:
            return blocked, pending
        source_message = (str(pending.get('source_message') or '') + '\nУточнение: ' + clean_message) if service_pending else clean_message
        if re.search(r'(?:за|цена|стоимость\w*)\s+(?:минус\s*|[-−]\s*)(?:\d|один|два|три|четыре|пять|десять)',source_message.rsplit('Уточнение:',1)[-1],re.I):
            return standardize_operator_result(operator_service_creation.result('Стоимость услуги не может быть отрицательной. Укажите цену от нуля.','clarification_required'),'services.create'), {'capability':'services.creation.clarification','source_message':source_message}
        request_key = str((action_payload or {}).get('request_id') or hashlib.sha256(source_message.encode()).hexdigest())
        request_key = str(conversation_id or channel)+':'+request_key
        selected_tools = [_normalize_tool_contract(tool,business_id=business_id) for tool in operator_service_creation.tools(cursor,business_id,user_id,source_message,request_key)]
        selected_tools.extend(_operator_tool_catalog(cursor,business_id=business_id,user_id=user_id,message=source_message,channel=channel,limit=limit,refresh_handler=run_refresh,action_orchestrator=action_orchestrator,actor_context=actor_context))
        selected_tools = list({tool['name']:tool for tool in reversed(selected_tools) if not operator_subscription_block(subscription_access,tool.get('capability') or tool['name'])}.values())
        arguments = dict(business_id=business_id,user_id=user_id,message=source_message,conversation_id=conversation_id,
            conversation_history=conversation_history,actor_context=actor_context,pending_approvals=pending_approvals,tools=selected_tools)
        outcome = run_paid_operator_tool_loop(cursor, **arguments) if tool_planner is None else run_operator_tool_loop(**arguments, planner=tool_planner)
        if outcome.get('status')=='approval_required' and (outcome.get('approval') or {}).get('envelope',{}).get('distribution_id'):
            outcome['capability']='services.google.add'
        next_context = {'capability':'services.creation.clarification','source_message':source_message} if outcome.get('status')=='clarification_required' else {}
        return standardize_operator_result(outcome,str(outcome.get('capability') or 'services.create')), next_context
    from services.operator_work_handoff import read_selected_content
    selected_read = read_selected_content(cursor, business_id=business_id, user_id=user_id,
        message=clean_message, selection=pending.get('selected_item'))
    if selected_read is not None:
        blocked = operator_subscription_block(subscription_access, 'content.history')
        if blocked:
            return blocked, pending
        return standardize_operator_result(selected_read, 'content.history'), pending
    from services.operator_editorial import editorial_input, editorial_tools
    editorial_pending = pending.get('capability') in {'content.editorial.clarification','content.editorial.selected'}
    if editorial_pending and (clean_message.strip().lower() in {'отмена','отмени','не надо','стоп','cancel','/cancel'} or re.match(r'не (?:надо|нужно|меняй|изменяй|сохраняй|продолжай)\b',clean_message.strip().lower())):
        return standardize_operator_result({'status':'cancelled','chat_response':'Правка отменена.'},'content.item.edit'), {}
    if pending.get('selected_item'):
        from services.operator_editorial import selected_read_input, read_selected_item
        if selected_read_input(clean_message):
            blocked = operator_subscription_block(subscription_access, 'content.read')
            if blocked: return blocked, pending
            result = read_selected_item(cursor, business_id, user_id, pending['selected_item'])
            return standardize_operator_result(result, 'content.read'), {'capability': 'content.editorial.selected', 'selected_item': result['selected_item']}
    if editorial_input(clean_message) or editorial_pending:
        blocked = operator_subscription_block(subscription_access, 'content.item.edit')
        if blocked:
            return blocked, pending
        source_message = (str(pending.get('source_message') or '') + '\nУточнение: ' + clean_message) if editorial_pending else clean_message
        if pending.get('selected_item'):
            source_message+='\nВыбранный пост (серверный контекст): '+json.dumps(pending['selected_item'],ensure_ascii=False)
        tools = _operator_tool_catalog(cursor,business_id=business_id,user_id=user_id,message=source_message,
            channel=channel,limit=limit,refresh_handler=run_refresh,action_orchestrator=action_orchestrator,actor_context=actor_context)
        tools = [tool for tool in tools if not operator_subscription_block(subscription_access,tool.get('capability') or tool['name'])]
        if 'content.prepare_channels' in clean_message:
            allowed = {'content.editorial_context', 'content.channel_posts', 'content.prepare_channels'}
            tools = [tool for tool in tools if tool.get('name') in allowed]
        arguments = dict(business_id=business_id,user_id=user_id,message=source_message,conversation_id=conversation_id,
            conversation_history=conversation_history,actor_context=actor_context,pending_approvals=pending_approvals,tools=tools)
        from services.operator_plan_revision import explicit_schedule
        schedule=explicit_schedule(source_message) if not editorial_pending and any(tool.get("name")=="content.rebuild_plan" for tool in tools) else None
        if tool_planner is None and schedule:
            result=run_paid_operator_tool_loop(cursor,**arguments,planner=lambda state:{'action':'tool_call','tool':'content.rebuild_plan','arguments':schedule})
        elif tool_planner is None:
            result = run_paid_operator_tool_loop(cursor, **arguments)
        else:
            result = run_operator_tool_loop(**arguments, planner=tool_planner)
        capability = str(result.get('capability') or 'content.item.edit')
        next_context = {'capability':'content.editorial.clarification','source_message':source_message} if result.get('status')=='clarification_required' else {}
        if result.get('selected_item'):
            next_context={'capability':'content.editorial.selected','source_message':source_message,'selected_item':result['selected_item']}
        return standardize_operator_result(result,capability), next_context
    direct_commands = (
        (pending.get('capability') == 'services.price.update' or _is_service_price_intent(clean_message), 'services.price.update'),
        (_is_services_inventory_intent(clean_message) or _is_services_read_intent(clean_message), 'services.read'),
        (_is_content_plan_intent(clean_message), 'content.create_plan'),
        (classify_unanswered_reviews_status_intent(clean_message), 'reviews.read'),
        (classify_bulk_review_reply_intent(clean_message), 'reviews.reply.draft'),
        (classify_fresh_reviews_intent(clean_message), 'maps.refresh'),
        (classify_services_apply_intent(clean_message) or classify_services_optimize_intent(clean_message), 'services.optimize'),
        (classify_social_post_generate_intent(clean_message), 'social_post.generate'),
        (classify_news_generate_intent(clean_message), 'news.generate'),
        (classify_operator_chat_intent(clean_message) != 'unsupported', 'reviews.manual.add'),
    )
    for matched, domain_capability in direct_commands:
        if matched:
            blocked = operator_subscription_block(subscription_access, domain_capability)
            if blocked:
                return blocked, pending
            break
    if pending.get("capability") == "services.price.update":
        original = str(pending.get("original_message") or "").strip()
        service_name = str(pending.get("service_name") or "").strip()
        price = str(pending.get("price") or "").strip()
        if price and not re.search(r"\d", clean_message):
            return _update_one_service_price(
                cursor,
                business_id=business_id,
                message=f"Измени цену услуги {clean_message} на {price}",
            )
        if service_name and re.search(r"\d", clean_message):
            return _update_one_service_price(
                cursor,
                business_id=business_id,
                message=f"Измени цену услуги {service_name} на {clean_message}",
            )
        fragments = [original]
        if service_name and service_name.lower() not in clean_message.lower():
            fragments.append(f"услугу {service_name}")
        fragments.append(clean_message)
        if price and not re.search(r"\d", clean_message):
            fragments.append(f"на {price}")
        return _update_one_service_price(cursor, business_id=business_id, message=" ".join(fragments))

    if _is_service_price_intent(clean_message):
        return _update_one_service_price(cursor, business_id=business_id, message=clean_message)
    if _is_services_inventory_intent(clean_message) and not tool_loop_active:
        return _read_services_inventory(cursor, business_id=business_id), {}
    if _is_services_read_intent(clean_message) and not tool_loop_active:
        return _read_services(
            cursor,
            business_id=business_id,
            message=clean_message,
            fallback_limit=limit,
        ), {}
    if _content_read_request(clean_message):
        blocked = operator_subscription_block(subscription_access, 'content.read')
        if blocked:
            return blocked, pending
        response = _read_requested_content(cursor, business_id, clean_message)
        context = {'capability': 'settings.input', 'source_message': clean_message} if response.get('status') == 'clarification_required' else {}
        return standardize_operator_result(response, 'operator.query'), context
    lowered_message = clean_message.lower()
    if "опублик" in lowered_message and any(marker in lowered_message for marker in ("отзыв", "яндекс", "картах", "карты")):
        return standardize_operator_result({"status":"completed","chat_response":"Откройте раздел «Отзывы», выберите отзыв и подготовленный ответ. Проверьте текст и опубликуйте его вручную в кабинете площадки. Автоматическая публикация из Оператора пока не подключена. Сейчас ничего не опубликовано.","external_writes_performed":False,"result_ref":{"href":"/dashboard/reviews","label":"Открыть отзывы"}},"reviews.publish_external"), {}
    if "опублик" in lowered_message and any(marker in lowered_message for marker in ("новост", "пост", "канал", "соцсет")):
        return _manual_result("content.publish_external"), {}
    if _is_content_plan_intent(clean_message):
        outcome=_create_content_plan(business_id=business_id,user_id=user_id,message=clean_message,request_id=str((action_payload or {}).get('request_id') or '') or None)
        return outcome,({'capability':'content.plan.clarification','source_message':clean_message} if outcome.get('status')=='clarification_required' else {})
    if classify_product_explanation_intent(clean_message):
        return standardize_operator_result(
            build_product_feature_explanation(clean_message),
            "operator.product_explain",
        ), {}
    if classify_operator_help_intent(clean_message):
        result = build_operator_help_response()
        result["capability_catalog"] = operator_capability_catalog(business_id, subscription_access)
        from services.operator_request_history import enabled
        if enabled(business_id):
            options = []
            for capability, text in [('reviews.read', 'Показать отзывы и подготовить ответы'),
                ('services.create', 'Добавить услугу с ценой, показать статус обновления карт'),
                ('content.read', 'Показать актуальный контент-план или выбранный пост'),
                ('content.item.edit', 'Изменить тему поста, подготовить черновик и учесть сведения о компании'),
                ('finance.read', 'Показать финансовые данные')]:
                if not operator_subscription_block(subscription_access, capability):
                    options.append(text)
            from services import finance_daily, work_journal
            if finance_daily.enabled(business_id) and not operator_subscription_block(subscription_access, 'finance.daily.write'):
                options.append('Внести дневной итог, расход или возврат после подтверждения')
            if work_journal.enabled(business_id):
                options.append('Сохранить рабочую заметку, показать доступные рекомендации допродаж')
            result['chat_response'] = 'В выбранном бизнесе можно:\n' + '\n'.join('• ' + text for text in options)
            result['chat_response'] += '\n\nДоступ к данным и изменениям зависит от вашей роли. Финансы, изменение правил и защищённые действия требуют подтверждения. Публикации и обновления внешних карт зависят от подключённой интеграции; неподдерживаемую запись передам на ручной шаг.'
        return standardize_operator_result(result, "operator.help"), {}
    if classify_unanswered_reviews_status_intent(clean_message) and not tool_loop_active:
        return standardize_operator_result(
            get_unanswered_reviews_status(cursor, business_id=business_id, limit=limit),
            "reviews.read",
        ), {}
    if classify_bulk_review_reply_intent(clean_message):
        return standardize_operator_result(
            generate_review_reply_drafts_for_unanswered_reviews(cursor, business_id=business_id, user_id=user_id, limit=limit, channel=channel),
            "reviews.reply.draft",
        ), {}
    if classify_fresh_reviews_intent(clean_message):
        return standardize_operator_result(
            run_refresh(cursor, business_id=business_id, user_id=user_id, explicit_url=explicit_url, channel=channel),
            "maps.refresh",
        ), {}
    if classify_services_apply_intent(clean_message):
        payload = action_payload if isinstance(action_payload, dict) else {}
        return (
            _approval_preview(
                "services.apply",
                clean_message,
                {
                    "job_id": payload.get("job_id"),
                    "item_ids": payload.get("item_ids") or [],
                    "limit": limit,
                    "channel": channel,
                },
            ),
            {},
        )
    if classify_services_optimize_intent(clean_message):
        return standardize_operator_result(
            optimize_services_from_operator(cursor, business_id=business_id, user_id=user_id, limit=limit, channel=channel),
            "services.optimize",
        ), {}
    if classify_social_post_generate_intent(clean_message):
        return standardize_operator_result(
            generate_social_post_draft_from_operator(cursor, business_id=business_id, user_id=user_id, message=clean_message, channel=channel),
            "social_post.generate",
        ), {}
    if classify_news_generate_intent(clean_message):
        return standardize_operator_result(
            generate_news_draft_from_operator(cursor, business_id=business_id, user_id=user_id, message=clean_message, channel=channel),
            "news.generate",
        ), {}
    manual_review_intent = classify_operator_chat_intent(clean_message)
    manual_review_result = run_manual_review(
        cursor,
        business_id=business_id,
        user_id=user_id,
        message=clean_message,
        channel=channel,
    ) if manual_review_intent != 'unsupported' else {'status': 'unsupported'}
    if manual_review_intent != "unsupported" or manual_review_result.get("status") != "unsupported":
        return standardize_operator_result(
            manual_review_result,
            "reviews.manual.add",
        ), {}
    manual_capability = _manual_capability(clean_message)
    if manual_capability and not tool_loop_active:
        return _manual_result(manual_capability), {}

    if tool_loop_active:
        from services import finance_daily
        business_timezone = "Europe/Moscow"
        if callable(getattr(cursor, "execute", None)):
            try:
                business_timezone = finance_daily.settings(cursor, business_id).get("timezone") or business_timezone
            except Exception:
                pass
        work_saved=[]
        work_message_id=next((r.get('id') for r in reversed(conversation_history or []) if r.get('role')=='user'),None)
        tools = _operator_tool_catalog(
            cursor,
            business_id=business_id,
            user_id=user_id,
            message=clean_message,
            channel=channel,
            limit=limit,
            refresh_handler=run_refresh,
            action_orchestrator=action_orchestrator,
            actor_context=actor_context, selected_search_task=selected_search_task,
            work_request_key=str((action_payload or {}).get("request_id") or work_message_id or uuid.uuid4()),work_message_id=work_message_id,work_saved=work_saved,
        )
        tools = [tool for tool in tools if not operator_subscription_block(subscription_access, tool.get('capability') or tool['name'])]
        if tool_planner is None:
            tool_result = run_paid_operator_tool_loop(
                cursor,
                business_id=business_id,
                user_id=user_id,
                message=clean_message,
                conversation_id=conversation_id,
                conversation_history=conversation_history,
                actor_context=actor_context,
                pending_approvals=pending_approvals,
                business_timezone=business_timezone,
                response_locale=response_locale,
                tools=tools,
            )
        else:
            tool_result = run_operator_tool_loop(
                business_id=business_id,
                user_id=user_id,
                message=clean_message,
                conversation_id=conversation_id,
                conversation_history=conversation_history,
                actor_context=actor_context,
                pending_approvals=pending_approvals,
                business_timezone=business_timezone,
                response_locale=response_locale,
                tools=tools,
                planner=tool_planner,
            )
        capability = str(tool_result.get("capability") or "operator.help")
        if work_saved:
            if tool_result.get('status')=='completed' and any(not r.get('booking_id') and not r['is_voided'] and r['facts_json'].get('outcome') not in {None,'note'} for r in work_saved):tool_result['status']='clarification_required'
            tool_result['journal_entries']=work_saved
            tool_result['result_ref']={'entity_id':work_saved[-1]['id'],'href':'/dashboard/work-journal?business_id='+business_id+'&entry='+work_saved[-1]['id'],'label':'Открыть запись'}
            tool_result['chat_response']='\n'.join('Записал: '+str(r['facts_json'].get('quote') or '') for r in work_saved)+'\n'+str(tool_result.get('chat_response') or '')
            tool_result.setdefault('ui_actions',[]).extend({'action':'open_journal','label':label,'href':'/dashboard/work-journal?entry='+work_saved[-1]['id']+'&mode='+mode+'&business_id='+business_id} for label,mode in [('Исправить запись','edit'),('Отменить запись','void')])
            pending_work={'capability':'work.journal','source_message':clean_message,'saved_entries':work_saved,'stage':'clarification'} if tool_result.get('status')=='clarification_required' else {}
            return standardize_operator_result(tool_result,capability),pending_work
        next_context = ({'capability': 'partnerships.continue_outreach', 'stage': 'preview',
                         'config': tool_result['config']}
                        if capability == 'partnerships.prepare_message' and tool_result.get('search_started') is False
                        and isinstance(tool_result.get('config'), dict) else {})
        if capability == 'partnerships.prepare_search_drafts' and tool_result.get('preview_ready'):
            next_context = {'capability': capability, 'stage': 'preview',
                'task_id': tool_result['task_id'], 'scope': tool_result['scope'],
                'offer': tool_result['offer'], 'revision': tool_result['revision'],
                'count': tool_result['eligible_count']}
        return standardize_operator_result(tool_result, capability), next_context

    if should_use_ai_intent_router(clean_message):
        ai_router = run_ai_router(
            cursor,
            business_id=business_id,
            user_id=user_id,
            message=clean_message,
            channel=channel,
        )
        if ai_router.get("status") != "completed":
            return standardize_operator_result(ai_router, "operator.help"), {}
        ai_intent = str(ai_router.get("normalized_intent") or "unknown")
        handlers: dict[str, tuple[str, Callable[[], dict[str, Any]]]] = {
            "card_refresh": ("maps.refresh", lambda: run_refresh(cursor, business_id=business_id, user_id=user_id, explicit_url=explicit_url, channel=channel)),
            "review_replies_generate": ("reviews.reply.draft", lambda: generate_review_reply_drafts_for_unanswered_reviews(cursor, business_id=business_id, user_id=user_id, limit=limit, channel=channel)),
            "services_optimize": ("services.optimize", lambda: optimize_services_from_operator(cursor, business_id=business_id, user_id=user_id, limit=limit, channel=channel)),
            "social_post_generate": ("social_post.generate", lambda: generate_social_post_draft_from_operator(cursor, business_id=business_id, user_id=user_id, message=clean_message, channel=channel)),
            "news_generate": ("news.generate", lambda: generate_news_draft_from_operator(cursor, business_id=business_id, user_id=user_id, message=clean_message, channel=channel)),
            "operator_help": ("operator.help", build_operator_help_response),
        }
        selected = handlers.get(ai_intent)
        if selected:
            capability, handler = selected
            blocked = operator_subscription_block(subscription_access, capability)
            if blocked:
                return blocked, {}
            return standardize_operator_result(_attach_ai_router(handler(), ai_router), capability), {}
        if ai_intent == "manual_review_add_and_reply":
            blocked = operator_subscription_block(subscription_access, 'reviews.manual.add')
            if blocked:
                return blocked, {}
            lowered = clean_message.lower()
            if "отзыв:" not in lowered and not ("добав" in lowered and "отзыв" in lowered and ":" in lowered):
                blocked = {
                    "status": "blocked",
                    "intent": "manual_review_add_and_reply",
                    "chat_response": "Пришлите явный текст отзыва после двоеточия, чтобы я не добавил неверные данные.",
                    "blocked_reasons": ["manual_review_text_not_explicit"],
                    "external_writes_performed": False,
                    "credit_charged": False,
                }
                return standardize_operator_result(_attach_ai_router(blocked, ai_router), "reviews.manual.add"), {}
            routed = run_manual_review(
                cursor,
                business_id=business_id,
                user_id=user_id,
                message="добавь отзыв и сгенерируй ответ: " + clean_message,
                channel=channel,
            )
            return standardize_operator_result(_attach_ai_router(routed, ai_router), "reviews.manual.add"), {}

    unsupported = {
        "status": "unsupported",
        "intent": "unknown",
        "chat_response": unsupported_operator_message(response_locale),
        "blocked_reasons": ["unsupported_operator_chat_intent"],
        "external_writes_performed": False,
        "paid_actions_performed": False,
        "credit_charged": False,
        "manual_publication_only": True,
    }
    return standardize_operator_result(unsupported, "operator.help"), {}


def confirm_pending_operator_action(
    cursor: Any,
    *,
    action_id: str,
    business_id: str,
    user_id: str,
    action_orchestrator: ActionOrchestrator | None = None,
    subscription_access: dict | None = None,
    actor_context: dict | None = None,
) -> tuple[dict[str, Any], bool]:
    action = get_operator_action(cursor, action_id=action_id, business_id=business_id, user_id=user_id)
    if not action:
        return {"status": "blocked", "chat_response": "Действие не найдено.", "blocked_reasons": ["action_not_found"]}, False
    if str(action.get("status") or "") == "completed":
        stored = action.get("result_json")
        if isinstance(stored, str):
            stored = json.loads(stored)
        return stored if isinstance(stored, dict) else {}, True
    if action.get("status") in {"rejected", "cancelled", "expired"}:
        return {"status": "blocked", "chat_response": "Подтверждение больше недоступно. Подготовьте действие заново.", "blocked_reasons": ["action_not_pending"]}, False
    from datetime import datetime, timezone
    expires = action.get("expires_at")
    if isinstance(expires, str):
        expires = datetime.fromisoformat(expires.replace("Z", "+00:00"))
    if expires and expires.tzinfo is None:
        expires = expires.replace(tzinfo=timezone.utc)
    if expires and expires <= datetime.now(timezone.utc):
        return {"status": "blocked", "chat_response": "Срок подтверждения истёк. Подготовьте действие заново.", "blocked_reasons": ["approval_expired"]}, False
    capability = str(action.get("capability") or "")
    if capability == 'business.knowledge':
        from services import business_knowledge
        from services.business_permissions import load_actor
        envelope=action.get('envelope_json') or {}
        if isinstance(envelope,str):envelope=json.loads(envelope)
        user=load_actor(cursor,user_id)
        user.update({key:actor_context[key] for key in ('session_kind','scope_business_id') if actor_context and key in actor_context})
        cursor.execute('SAVEPOINT knowledge_confirmation')
        try:
            changed=business_knowledge.mutate(cursor,envelope['scope_type'],envelope['scope_id'],user,envelope['change'])
            result={'status':'completed','chat_response':'Сведения о бизнесе сохранены.','knowledge_change':changed,'external_writes_performed':False}
            finish_operator_action(cursor,action_id=action_id,result=result)
            cursor.execute('RELEASE SAVEPOINT knowledge_confirmation')
            return result,False
        except (ValueError,PermissionError,LookupError):
            import sys
            reason=str(sys.exception())
            cursor.execute('ROLLBACK TO SAVEPOINT knowledge_confirmation')
            cursor.execute('RELEASE SAVEPOINT knowledge_confirmation')
            return {'status':'blocked','chat_response':reason,'external_writes_performed':False},False
    if (actor_context or {}).get('role') == 'business_user' or ((actor_context or {}).get('user_id') or (actor_context or {}).get('id')):
        from services.business_permissions import load_actor, require_permission
        try:
            require_permission(cursor,business_id,load_actor(cursor,user_id),'operations.write')
        except PermissionError:
            return {'status':'blocked','chat_response':'Нет права подтверждать это изменение.','blocked_reasons':['permission_denied']}, False
    blocked = operator_subscription_block(subscription_access, capability)
    if blocked:
        return blocked, False
    envelope = action.get("envelope_json")
    if isinstance(envelope, str):
        envelope = json.loads(envelope)
    envelope = envelope if isinstance(envelope, dict) else {}
    if capability == 'work.day_brief':
        from services.operator_day_brief import apply
        try:
            result = standardize_operator_result(apply(cursor, business=business_id, user=user_id, envelope=envelope), capability)
        except (ValueError, PermissionError):
            import sys
            return {'status': 'blocked', 'capability': capability, 'chat_response': str(sys.exception()), 'external_writes_performed': False}, False
        if result.get('status') == 'completed':
            finish_operator_action(cursor, action_id=action_id, result=result)
        return result, False
    if capability == 'partnerships.selected_draft':
        from services import operator_partner_work
        result = standardize_operator_result(operator_partner_work.apply(cursor, user_id=user_id, business_id=business_id, envelope=envelope), capability)
        # Confirming queue insertion completes this approval, not the letter.
        if result.get('status') in {'completed', 'queued', 'clarification_required'}:
            finish_operator_action(cursor, action_id=action_id, result=result)
        return result, False
    if capability == 'communications.control_email':
        from services.operator_control_email import execute
        result = standardize_operator_result(execute(cursor, business_id=business_id, user_id=user_id,
            envelope=envelope, action_id=action_id), capability)
        if result.get('status') == 'completed':
            finish_operator_action(cursor, action_id=action_id, result=result)
        return result, False
    if capability == 'content.handoff':
        from services.operator_content_handoffs import execute
        result=standardize_operator_result(execute(cursor,business_id=business_id,user_id=user_id,envelope=envelope,actor_context=actor_context),capability)
        if result.get('status')=='completed':finish_operator_action(cursor,action_id=action_id,result=result)
        return result,False
    if capability == 'outreach.ai_rules':
        from services.outreach_ai_authorization import confirm
        try:
            grant=confirm(cursor,rules=envelope.get('rules'),rules_hash=envelope.get('rules_hash'),actor_id=user_id,
                actor_context=actor_context,action_id=action_id,enabled=envelope.get('enabled'))
            result={'status':'completed','authorization_id':str(grant['id']),
                'chat_response':'Правила AI-писем сохранены.' if envelope['enabled'] else 'Разрешение AI-писем отозвано.',
                'external_writes_performed':False}
            finish_operator_action(cursor,action_id=action_id,result=result)
            return result,False
        except (ValueError,TypeError,PermissionError) as exc:
            return {'status':'blocked','blocked_reasons':[str(exc)]},False
    if capability == 'agents.run':
        from services.operator_agent_runs import execute
        result = standardize_operator_result(execute(cursor, business_id=business_id, user_id=user_id, envelope=envelope,
            idempotency_key='operator:' + action_id, actor_context=actor_context), capability)
        if result.get('status') == 'completed':
            finish_operator_action(cursor, action_id=action_id, result=result)
        return result, False
    if capability == 'agents.lifecycle':
        from services.operator_agent_management import execute_lifecycle
        result = standardize_operator_result(execute_lifecycle(cursor, business_id=business_id, user_id=user_id,
            envelope=envelope, actor_context=actor_context), capability)
        if result.get('status') == 'completed':
            finish_operator_action(cursor, action_id=action_id, result=result)
        return result, False
    if capability == 'agents.create':
        from services.agent_blueprint_creation import create_draft
        result = standardize_operator_result(create_draft(cursor, business_id=business_id, user_id=user_id,
            actor_context={**(actor_context or {}), "operator_confirmation": True}, payload=envelope.get("payload") if isinstance(envelope.get("payload"), dict) else {},
            idempotency_key=str(envelope.get("idempotency_key") or "")), capability)
        if result.get('status') == 'completed':
            finish_operator_action(cursor, action_id=action_id, result=result)
        return result, False
    if capability in {'partnerships.continue_outreach', 'partnerships.send_review'}:
        from services.outreach_continuation import confirm_task_start
        if envelope.get('source_work_journal'):
            from services import work_journal_partnerships
            cursor.execute('SAVEPOINT journal_search_confirmation')
            try:
                work_journal_partnerships.validate_confirmation(cursor,business_id,user_id,envelope)
                result=standardize_operator_result(confirm_task_start(cursor,business_id=business_id,user_id=user_id,envelope=envelope,actor_context=actor_context),capability)
                if result.get('status')=='completed':
                    result['journal_action_id']=work_journal_partnerships.link_search(cursor,business_id,user_id,envelope,result,action_id)
                else:cursor.execute('ROLLBACK TO SAVEPOINT journal_search_confirmation')
                cursor.execute('RELEASE SAVEPOINT journal_search_confirmation')
            except (ValueError,PermissionError):
                import sys
                message=str(sys.exception())
                cursor.execute('ROLLBACK TO SAVEPOINT journal_search_confirmation')
                cursor.execute('RELEASE SAVEPOINT journal_search_confirmation')
                return {'status':'blocked','capability':capability,'chat_response':message,'external_writes_performed':False},False
        else:
            result = standardize_operator_result(confirm_task_start(cursor, business_id=business_id, user_id=user_id, envelope=envelope, actor_context=actor_context), capability)
        if result.get('status') == 'completed':
            finish_operator_action(cursor, action_id=action_id, result=result)
        return result, False
    if capability == 'work.schedule':
        from services import operator_workday
        result = standardize_operator_result(operator_workday.apply(cursor,business_id,user_id,envelope,action_id),capability)
        if result.get('status') == 'completed':
            finish_operator_action(cursor,action_id=action_id,result=result)
        return result, False
    if capability == 'work.owner_action':
        from services.operator_owner_actions import apply
        result = standardize_operator_result(apply(cursor,business_id,user_id,envelope,action_id,actor_context),capability)
        if result.get('status') == 'completed':
            finish_operator_action(cursor,action_id=action_id,result=result)
        return result, False
    if capability == 'services.existing_price':
        from services.operator_service_creation import apply_existing_price
        result = standardize_operator_result(apply_existing_price(cursor,business_id,user_id,envelope),capability)
        if result.get('status') == 'completed':
            finish_operator_action(cursor,action_id=action_id,result=result)
        return result, False
    if capability == 'services.google.add':
        from services.operator_service_creation import apply_google
        result = standardize_operator_result(apply_google(cursor,business_id,user_id,envelope),capability)
        if result.get('status') == 'completed':
            finish_operator_action(cursor,action_id=action_id,result=result)
        return result, False
    if capability == 'content.rules.network':
        from services.content_rules import apply_network
        result=standardize_operator_result(apply_network(cursor,business_id,user_id,envelope),capability)
        if result.get('status')=='completed':finish_operator_action(cursor,action_id=action_id,result=result)
        return result,False
    if capability == 'content.plan.refocus':
        from services.operator_editorial import apply_focus
        result = standardize_operator_result(apply_focus(cursor,business_id,user_id,envelope),capability)
        if result.get('status') == 'completed':
            finish_operator_action(cursor,action_id=action_id,result=result)
        return result, False
    orchestrator_action_id = str(envelope.get("orchestrator_action_id") or "").strip()
    if orchestrator_action_id:
        execution = (action_orchestrator or OPERATOR_ACTION_ORCHESTRATOR).resolve_human_decision(
            orchestrator_action_id,
            "approved",
            _operator_action_actor(user_id, business_id, cursor),
            decision_reason="Confirmed in LocalOS Operator chat",
        )
        if not execution.get("success"):
            is_finance_action = capability in {"finance.prepare_transaction", "finance.sales_import"}
            return {
                "status": "blocked",
                "capability": capability,
                "chat_response": (
                    "Не удалось записать операции. Откройте раздел «Финансы» и продолжите импорт там."
                    if is_finance_action
                    else "Не удалось подтвердить действие в защищённом контуре LocalOS."
                ),
                "error_code": str(execution.get("error_code") or "orchestrator_confirmation_failed"),
                "blocked_reasons": ["orchestrator_confirmation_failed"],
                "result_ref": _result_ref(capability) if is_finance_action else None,
                "external_writes_performed": False,
            }, False
        backend_result = execution.get("result") if isinstance(execution.get("result"), dict) else {}
        if capability in {"finance.daily.write","work.policy","settings.input","settings.profile","team.manage"} and backend_result.get("status") in {"blocked","error","failed"}:
            return standardize_operator_result(backend_result,capability), False
        backend_chat_response = str(backend_result.get("chat_response") or "").strip()
        if backend_chat_response:
            confirmation_message = backend_chat_response
        elif backend_result.get("manual_apply_required") or backend_result.get("apply_state") == "not_applied":
            confirmation_message = (
                "Подтверждение принято. LocalOS подготовил проверенный запрос, но запись ещё не применена. "
                "Для этой capability пока нужен отдельный apply-handler."
            )
        elif backend_result.get("delivery_state") == "not_dispatched":
            confirmation_message = (
                "Запрос на отправку подтверждён и сохранён в LocalOS. "
                "Внешняя отправка не выполнялась."
            )
        else:
            confirmation_message = "Действие подтверждено и обработано защищённым контуром LocalOS."
        result = standardize_operator_result(
            {
                **backend_result,
                "status": "completed",
                "chat_response": confirmation_message,
                "orchestrator_action_id": orchestrator_action_id,
                "orchestrator_status": execution.get("status"),
                "external_writes_performed": bool(
                    backend_result.get("provider_write_performed")
                    or backend_result.get("external_dispatch_performed")
                ),
            },
            capability,
        )
        finish_operator_action(cursor, action_id=action_id, result=result)
        if capability == 'settings.input':
            from services.operator_chat_service import process_chat
            from services.operator_audio import authorize_actor
            actor, access = authorize_actor(cursor, user_id, business_id)
            from services.operator_conversations import set_operator_pending_context
            set_operator_pending_context(cursor, envelope['resume_conversation_id'], {})
            if not envelope.get('resume_message'):
                return result, False
            from services.business_input_settings import resolve
            current_zone = resolve(cursor, business_id).get('timezone')
            source_time = envelope.get('resume_received_at')
            relative_date = re.search(r'сегодня|вчера|завтра|недел|месяц|следующ', envelope['resume_message'], re.I)
            if relative_date and source_time and current_zone and datetime.fromisoformat(source_time).astimezone(ZoneInfo(current_zone)).date() != datetime.now(ZoneInfo(current_zone)).date():
                result['status'] = 'clarification_required'
                result['chat_response'] = 'Настройки сохранены. Пока мы их уточняли, сменился день. Укажите дату и повторите исходную команду: «' + envelope['resume_message'] + '».'
                cursor.execute('UPDATE operatoractions SET result_json=%s::jsonb WHERE id=%s', (json.dumps(result, ensure_ascii=False, default=str), action_id))
                return result, False
            resumed = process_chat(cursor, business_id=business_id, user_id=user_id,
                input_origin='settings_resume',
                channel=envelope['resume_channel'], message=envelope['resume_message'], router=route_operator_message,
                payload={'conversation_id': envelope['resume_conversation_id'], 'request_id': 'settings-resume:' + action_id},
                actor_context=actor, subscription_access=access)
            resumed['chat_response'] = 'Валюта и часовой пояс сохранены.\n\n' + (resumed.get('chat_response') or '')
            cursor.execute('UPDATE operatoractions SET result_json=%s::jsonb WHERE id=%s', (json.dumps(resumed, ensure_ascii=False, default=str), action_id))
            return resumed, False
        return result, False
    if capability == "services.price.update":
        service_id = str(envelope.get("service_id") or "").strip()
        service_name = str(envelope.get("service_name") or "").strip()
        try:
            new_price = Decimal(str(envelope.get("new_price")))
            previous_price = Decimal(str(envelope.get("previous_price") or 0))
        except (InvalidOperation, TypeError, ValueError):
            return {
                "status": "blocked",
                "capability": capability,
                "chat_response": "Не удалось проверить цену из preview. Подготовьте изменение заново.",
                "blocked_reasons": ["invalid_service_price_preview"],
            }, False
        if not service_id or new_price < 0:
            return {
                "status": "blocked",
                "capability": capability,
                "chat_response": "Preview изменения цены неполон. Подготовьте его заново.",
                "blocked_reasons": ["invalid_service_price_preview"],
            }, False
        cursor.execute(
            """
            UPDATE userservices
            SET price = %s, updated_at = CURRENT_TIMESTAMP
            WHERE id = %s AND business_id = %s
              AND COALESCE(is_active, TRUE) = TRUE
              AND COALESCE(price, 0) = %s
            RETURNING id, name, price
            """,
            (new_price, service_id, business_id, previous_price),
        )
        updated = cursor.fetchone()
        if not updated:
            return {
                "status": "blocked",
                "capability": capability,
                "chat_response": "Цена или состояние услуги изменились после preview. Ничего не применено; подготовьте изменение заново.",
                "blocked_reasons": ["stale_service_price_preview"],
                "external_writes_performed": False,
            }, False
        updated_row = dict(updated) if isinstance(updated, dict) else {
            "id": service_id,
            "name": service_name,
            "price": new_price,
        }
        result = standardize_operator_result(
            {
                "status": "completed",
                "intent": capability,
                "chat_response": f"Изменил цену услуги «{updated_row.get('name') or service_name}» на {new_price} ₽.",
                "service": updated_row,
                "external_writes_performed": False,
                "result_ref": _result_ref(capability, service_id),
            },
            capability,
        )
        finish_operator_action(cursor, action_id=action_id, result=result)
        return result, False
    if capability not in {"services.apply", "services.apply_updates"}:
        return {
            "status": "blocked",
            "capability": capability,
            "chat_response": "Для действия нет безопасного confirm handler.",
            "blocked_reasons": ["confirm_handler_unavailable"],
        }, False
    result = apply_service_optimization_suggestions(
        cursor,
        business_id=business_id,
        user_id=user_id,
        job_id=envelope.get("job_id"),
        item_ids=envelope.get("item_ids") or None,
        limit=envelope.get("limit") or 5,
        channel=str(envelope.get("channel") or "web"),
        explicit_confirmation=True,
    )
    result = standardize_operator_result(result, capability)
    finish_operator_action(cursor, action_id=action_id, result=result)
    return result, False


def reject_pending_operator_action(
    cursor: Any,
    *,
    action_id: str,
    business_id: str,
    user_id: str,
    action_orchestrator: ActionOrchestrator | None = None,
) -> tuple[dict[str, Any], bool]:
    action = get_operator_action(cursor, action_id=action_id, business_id=business_id, user_id=user_id)
    if not action:
        return {"status": "blocked", "chat_response": "Действие не найдено.", "blocked_reasons": ["action_not_found"]}, False
    if str(action.get("status") or "") == "rejected":
        stored = action.get("result_json")
        if isinstance(stored, str):
            stored = json.loads(stored)
        return stored if isinstance(stored, dict) else {}, True
    if str(action.get("status") or "") == "completed":
        return {
            "status": "blocked",
            "chat_response": "Действие уже выполнено, его нельзя отклонить задним числом.",
            "blocked_reasons": ["action_already_completed"],
        }, False
    capability = str(action.get("capability") or "operator.help")
    envelope = action.get("envelope_json")
    if isinstance(envelope, str):
        envelope = json.loads(envelope)
    envelope = envelope if isinstance(envelope, dict) else {}
    orchestrator_action_id = str(envelope.get("orchestrator_action_id") or "").strip()
    if orchestrator_action_id:
        execution = (action_orchestrator or OPERATOR_ACTION_ORCHESTRATOR).resolve_human_decision(
            orchestrator_action_id,
            "rejected",
            _operator_action_actor(user_id, business_id, cursor),
            decision_reason="Rejected in LocalOS Operator chat",
        )
        if not execution.get("success"):
            return {
                "status": "blocked",
                "capability": capability,
                "chat_response": "Не удалось отклонить действие в защищённом контуре LocalOS.",
                "blocked_reasons": ["orchestrator_rejection_failed"],
            }, False
    result = standardize_operator_result(
        {
            "status": "rejected",
            "chat_response": "Действие отклонено. Изменения и внешние отправки не выполнялись.",
            "orchestrator_action_id": orchestrator_action_id or None,
            "external_writes_performed": False,
        },
        capability,
    )
    reject_operator_action(cursor, action_id=action_id, result=result)
    return result, False
