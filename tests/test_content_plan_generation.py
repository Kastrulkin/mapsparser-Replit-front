import json
from datetime import date, datetime

import pytest

import src.services.content_plan_service as content_plan_service
from src.core.content_plan_generator import build_content_plan_skeleton
from src.core.content_plan_templates import detect_content_plan_template_key
from src.services.content_plan_service import (
    _build_learning_breakdown_summary,
    _build_learning_feedback_from_breakdowns,
    _build_learning_metrics_summary,
    _build_learning_quality_insights,
    _build_network_quality_summary,
    _build_planning_readiness,
    _classify_text_edit,
    _content_plan_business_facts,
    _content_plan_draft_needs_fallback,
    _fetch_audit_signals,
    _fetch_seo_keywords,
    _fetch_seo_keywords_isolated,
    _filter_foreign_brand_seo_keywords,
    _fallback_draft_text,
    _merge_seo_keyword_lists,
    _network_location_targets_from_context,
    _normalize_publication_objective,
    _publication_objective_prompt_block,
    _json_ready,
    _relevant_service_names_for_item,
    _resolve_scope_target_meta,
    _sanitize_generated_news_text,
    _scope_context_business_ids,
    _select_context_seo_keywords,
    _scope_target_business_id,
)


class _FakeDraftCursor:
    def __init__(self):
        self.description = []
        self.row = None
        self.executed = []
        self.plan_status = "generated"

    def execute(self, query, params=None):
        self.executed.append((query, params))
        compact_query = " ".join(str(query).split()).lower()
        if "to_regclass('contentplans')" in compact_query:
            self.description = [("has_plans",), ("has_items",), ("has_item_metadata",)]
            self.row = (True, True, True)
        elif compact_query.startswith("select i.id, i.plan_id"):
            self.description = [
                ("id",),
                ("plan_id",),
                ("business_id",),
                ("theme",),
                ("goal",),
                ("content_type",),
                ("source_kind",),
                ("source_ref",),
                ("seo_keyword",),
                ("seo_views",),
                ("service_id",),
                ("transaction_id",),
                ("location_scope",),
                ("usernews_id",),
                ("draft_text",),
                ("status",),
                ("metadata_json",),
                ("root_business_id",),
                ("plan_status",),
            ]
            self.row = (
                "item-1",
                "plan-1",
                "business-1",
                "Напоминание: 4 июля — Комик против ИИ",
                "Вернуть внимание к ближайшему событию и привести к записи через карточку или сайт.",
                "reminder",
                "event",
                "Комик против ИИ",
                "",
                0,
                "",
                "",
                "",
                "",
                "",
                "planned",
                {},
                "business-1",
                self.plan_status,
            )
        elif compact_query.startswith("select name, city, business_type"):
            self.description = [
                ("name",),
                ("city",),
                ("business_type",),
                ("industry",),
                ("categories",),
                ("address",),
                ("description",),
                ("site",),
                ("website",),
            ]
            self.row = (
                "Каток",
                "Краснодар",
                "Культурный центр",
                "",
                "культурный центр, события, стендап",
                "ул. Жлобы, 139",
                "События, концерты и стендап.",
                "https://katok.io/",
                "",
            )
        else:
            self.description = []
            self.row = None

    def fetchone(self):
        return self.row


class _FakeDraftConnection:
    def __init__(self):
        self.cursor_instance = _FakeDraftCursor()
        self.committed = False
        self.rolled_back = False

    def cursor(self):
        return self.cursor_instance

    def commit(self):
        self.committed = True

    def rollback(self):
        self.rolled_back = True


class _FakeDraftDatabase:
    def __init__(self):
        self.conn = _FakeDraftConnection()
        self.closed = False

    def close(self):
        self.closed = True


class _ReadyContentPlanSchemaCursor:
    def __init__(self):
        self.description = []
        self.executed = []
        self.row = None

    def execute(self, query, params=None):
        self.executed.append(str(query))
        self.description = [("has_plans",), ("has_items",), ("has_item_metadata",)]
        self.row = (True, True, True)

    def fetchone(self):
        return self.row


def test_ensure_content_plan_tables_skips_ddl_when_schema_is_ready():
    cursor = _ReadyContentPlanSchemaCursor()

    content_plan_service.ensure_content_plan_tables(cursor)

    assert len(cursor.executed) == 1
    executed_sql = " ".join(cursor.executed[0].split()).lower()
    assert "information_schema.columns" in executed_sql
    assert all("create table" not in query.lower() for query in cursor.executed)
    assert all("alter table" not in query.lower() for query in cursor.executed)


def test_content_plan_skeleton_respects_allowed_period_and_sources():
    context = {
        "business": {"name": "LocalOS Cafe", "city": "Санкт-Петербург"},
        "services": [{"id": "svc-1", "name": "Кофе навынос"}],
        "seo_keywords": [{"keyword": "кофе рядом", "views": 1200}],
        "sales_signals": [{"title": "Капучино", "transaction_id": "tx-1"}],
        "audit_signals": [{"title": "Мало свежих новостей", "problem": "нет активности"}],
    }

    plan = build_content_plan_skeleton(
        context,
        period_days=60,
        density="standard",
        content_mix={
            "services": True,
            "seo": True,
            "sales": True,
            "audit": True,
            "seasonal": False,
        },
    )

    assert plan["period_days"] == 60
    assert plan["title"] == "Контент-план на 60 дней"
    assert len(plan["items"]) >= 4
    assert any(item["content_type"] == "service" for item in plan["items"])
    assert any(item["content_type"] == "seo" for item in plan["items"])
    assert any(item["content_type"] == "sales" for item in plan["items"])
    assert all(item["source_kind"] != "audit_signal" for item in plan["items"])


@pytest.mark.parametrize(
    ("density", "expected_items"),
    [
        ("light", 9),
        ("standard", 13),
        ("active", 30),
    ],
)
def test_content_plan_density_matches_frequency_shown_to_user(density, expected_items):
    plan = build_content_plan_skeleton(
        {
            "business": {"name": "Тестовый бизнес", "city": "Санкт-Петербург"},
            "services": [],
            "seo_keywords": [],
            "sales_signals": [],
            "audit_signals": [],
        },
        period_days=30,
        density=density,
        content_mix={"seasonal": True},
        period_start=date(2026, 8, 1),
    )

    assert len(plan["items"]) == expected_items


def test_content_plan_skeleton_uses_grounded_goals_for_each_signal_type():
    context = {
        "business": {"name": "LocalOS Cafe", "city": "Кудрово"},
        "services": [{"id": "svc-1", "name": "Латте"}],
        "seo_keywords": [{"keyword": "кофе рядом", "views": 1200}],
        "sales_signals": [{"title": "Капучино", "transaction_id": "tx-1"}],
        "audit_signals": [{"title": "Мало свежих новостей", "problem": "нет активности"}],
    }

    plan = build_content_plan_skeleton(
        context,
        period_days=30,
        density="light",
        content_mix={
            "services": True,
            "seo": True,
            "sales": True,
            "audit": True,
            "seasonal": True,
        },
    )

    items_by_type = {item["content_type"]: item for item in plan["items"]}

    assert "«Латте»" in items_by_type["service"]["goal"]
    assert "«кофе рядом»" in items_by_type["seo"]["goal"]
    assert "«Капучино»" in items_by_type["sales"]["goal"]
    assert "audit" not in items_by_type


def test_content_plan_audit_service_gap_becomes_client_service_intro():
    context = {
        "business": {"name": "Рога и копыта", "city": "Санкт-Петербург"},
        "services": [],
        "seo_keywords": [],
        "sales_signals": [],
        "audit_signals": [
            {
                "id": "services",
                "title": "Общее описание услуг",
                "problem": "Не хватает конкретики по услугам и процедурам",
                "priority": "medium",
                "section": "content",
            }
        ],
    }

    plan = build_content_plan_skeleton(
        context,
        period_days=30,
        density="light",
        content_mix={
            "services": False,
            "seo": False,
            "sales": False,
            "audit": True,
            "seasonal": False,
        },
    )

    item = plan["items"][0]
    assert item["source_kind"] == "fallback"
    assert "карточк" not in item["theme"]
    assert "Общее описание услуг" not in item["theme"]


def test_content_plan_skeleton_prioritizes_stronger_seo_signal():
    context = {
        "business": {"name": "LocalOS Cafe", "city": "Кудрово"},
        "services": [],
        "seo_keywords": [
            {"keyword": "кофе рядом", "views": 6000},
            {"keyword": "десерты рядом", "views": 120},
        ],
        "sales_signals": [],
        "audit_signals": [],
    }

    plan = build_content_plan_skeleton(
        context,
        period_days=30,
        density="light",
        content_mix={
            "services": False,
            "seo": True,
            "sales": False,
            "audit": False,
            "seasonal": False,
        },
    )

    assert plan["items"][0]["source_ref"] == "кофе рядом"
    assert plan["items"][0]["strength_score"] > plan["items"][1]["strength_score"]


def test_content_plan_skeleton_falls_back_to_30_for_invalid_period():
    plan = build_content_plan_skeleton(
        {"business": {"name": "Fallback Biz"}},
        period_days=45,
        density="light",
        content_mix={},
    )

    assert plan["period_days"] == 30
    assert len(plan["items"]) >= 4
    assert all(item["theme"] for item in plan["items"])


def test_content_plan_templates_detect_requested_business_types():
    assert detect_content_plan_template_key(
        {
            "name": "Весёлая расчёска",
            "categories": '["Детский салон-парикмахерская", "парикмахерская"]',
        }
    ) == "kids_hair_salon"
    assert detect_content_plan_template_key(
        {"name": "Точка красоты", "business_type": "Салон красоты", "categories": '["маникюр", "окрашивание"]'}
    ) == "beauty_salon"
    assert detect_content_plan_template_key(
        {"name": "Каток", "categories": '["Культурный центр", "художественная галерея"]'}
    ) == "culture_event_center"
    assert detect_content_plan_template_key({"name": "Riderra (Tallinn)", "categories": ""}) == "airport_transfer"
    assert detect_content_plan_template_key({"name": "Кафе Кебаб", "categories": '["быстрое питание"]'}) == "fast_food_kebab"
    assert detect_content_plan_template_key({"name": "Киришиавтосервис (Сургутнефтегаз)"}) == "gas_station"
    assert detect_content_plan_template_key({"name": "Лукойл", "categories": ""}) == "gas_station"


def test_publication_objective_maps_event_posts_to_business_tasks():
    assert _normalize_publication_objective(
        {
            "content_type": "event",
            "theme": "Анонс события: 4 июля, 19:00 — Комик против ИИ",
            "goal": "Привести людей на конкретное событие",
        }
    ) == "announcement"
    assert _normalize_publication_objective(
        {
            "content_type": "event",
            "theme": "Напоминание: 4 июля — Комик против ИИ",
            "goal": "Напомнить о событии",
        }
    ) == "reminder"
    assert _normalize_publication_objective(
        {
            "content_type": "event",
            "theme": "Афиша июля",
            "goal": "Показать ближайшие события одной публикацией",
        }
    ) == "agenda"
    assert _normalize_publication_objective(
        {
            "content_type": "behind_scenes",
            "theme": "За кулисами подготовки концерта",
            "goal": "Показать репетицию, свет, звук и живой процесс",
        }
    ) == "behind_scenes"
    assert _normalize_publication_objective(
        {
            "content_type": "author_story",
            "theme": "История автора: лектор нового цикла",
            "goal": "Заинтересовать личностью участника события",
        }
    ) == "author_story"
    assert _normalize_publication_objective(
        {
            "content_type": "space",
            "theme": "Атмосфера одного вечера",
            "goal": "Передать ощущения без афиши",
        }
    ) == "atmosphere"
    assert _normalize_publication_objective(
        {
            "content_type": "quote",
            "theme": "Цитата лектора",
            "goal": "Построить пост вокруг одной сильной мысли",
        }
    ) == "quote"
    assert _normalize_publication_objective(
        {
            "content_type": "community",
            "theme": "Итоги прошедшего события",
            "goal": "Рассказать, что происходило после мероприятия",
        }
    ) == "photo_report"
    assert _normalize_publication_objective(
        {
            "content_type": "before_after",
            "theme": "До / После: преображение клиента",
            "goal": "Продать результат",
        }
    ) == "before_after"
    assert _normalize_publication_objective(
        {
            "content_type": "review",
            "theme": "Новый отзыв клиента",
            "goal": "Социальное доказательство",
        }
    ) == "review_social_proof"
    assert _normalize_publication_objective(
        {
            "content_type": "master_work",
            "theme": "Работа мастера: почему выбран медный цвет",
            "goal": "Показать экспертизу мастера",
        }
    ) == "master_work"
    assert _normalize_publication_objective(
        {
            "content_type": "myth",
            "theme": "Миф или правда: частое мытьё портит волосы?",
            "goal": "Обучить",
        }
    ) == "myth"
    assert _normalize_publication_objective(
        {
            "content_type": "first_haircut",
            "theme": "Первая стрижка без слёз",
            "goal": "Убрать страх родителей",
        }
    ) == "first_haircut"
    assert _normalize_publication_objective(
        {
            "content_type": "seasonal",
            "theme": "1 сентября: подготовка к школе",
            "goal": "Связать стрижку с важным днём ребёнка",
        }
    ) == "school_preparation"
    assert _normalize_publication_objective(
        {
            "content_type": "faq",
            "theme": "Что делать, если ребёнок боится?",
            "goal": "Снять страх родителей",
        }
    ) == "fear_reassurance"


def test_culture_publication_prompt_uses_objective_specific_rules():
    block = _publication_objective_prompt_block(
        "culture",
        {
            "content_type": "event",
            "theme": "Анонс события: 4 июля, 19:00 — Комик против ИИ",
            "goal": "Дать понятный анонс события",
        },
    )

    assert "Тип публикации: Анонс" in block
    assert "Пиши только про одно событие" in block
    assert "Не описывай культурный центр" in block
    assert "Одна публикация = одна идея" in block
    assert "Сначала определи контекст" in block
    assert "Не используй фразы" in block
    assert "Мы приглашаем" in block
    assert "Уточнить можно" in block
    assert "не пропустите" in block
    assert "Главная задача — заинтересовать" in block


def test_culture_publication_prompt_handles_life_context_types():
    block = _publication_objective_prompt_block(
        "culture",
        {
            "content_type": "behind_scenes",
            "theme": "За кулисами подготовки события",
            "goal": "Показать репетицию и настройку света",
        },
    )

    assert "Тип публикации: Behind the scenes" in block
    assert "Покажи подготовку" in block
    assert "ощущение живого процесса" in block


def test_beauty_publication_prompt_uses_marketing_funnel_rules():
    block = _publication_objective_prompt_block(
        "beauty",
        {
            "content_type": "before_after",
            "theme": "До / После: преображение клиента",
            "goal": "Показать результат услуги",
        },
    )

    assert "Тип публикации: До / После" in block
    assert "маркетинговую цель публикации" in block
    assert "привлечение, доверие, запись, возврат, удержание или сарафан" in block
    assert "Пиши про преображение клиента" in block
    assert "Не используй фразы" in block
    assert "Успейте записаться" in block


def test_beauty_publication_prompt_handles_service_and_social_proof_contexts():
    service_block = _publication_objective_prompt_block(
        "beauty",
        {
            "content_type": "service_intro",
            "theme": "Знакомство с услугой",
            "goal": "Для кого услуга и какую проблему решает",
        },
    )
    review_block = _publication_objective_prompt_block(
        "beauty",
        {
            "content_type": "review",
            "theme": "Новый отзыв клиента",
            "goal": "Показать социальное доказательство",
        },
    )

    assert "Тип публикации: Знакомство с услугой" in service_block
    assert "для кого услуга" in service_block
    assert "Тип публикации: Отзыв" in review_block
    assert "не копируй его дословно" in review_block


def test_kids_hair_publication_prompt_uses_family_life_context():
    block = _publication_objective_prompt_block(
        "kids_hair",
        {
            "content_type": "first_haircut",
            "theme": "Первая стрижка без слёз",
            "goal": "Убрать страх родителей",
        },
    )

    assert "Тип публикации: Первая стрижка" in block
    assert "Покупатель — родитель, получатель услуги — ребёнок" in block
    assert "Никогда не продавай стрижку как процедуру" in block
    assert "семейное событие" in block
    assert "Не используй фразы" in block
    assert "Успейте" in block


def test_kids_hair_publication_prompt_handles_school_and_fear_contexts():
    school_block = _publication_objective_prompt_block(
        "kids_hair",
        {
            "content_type": "seasonal",
            "theme": "1 сентября: подготовка к школе",
            "goal": "Напомнить о важном дне",
        },
    )
    fear_block = _publication_objective_prompt_block(
        "kids_hair",
        {
            "content_type": "faq",
            "theme": "Что делать, если ребёнок боится?",
            "goal": "Снять страх родителей",
        },
    )

    assert "Тип публикации: Подготовка к школе" in school_block
    assert "важным днём" in school_block
    assert "Не дави" in school_block
    assert "Тип публикации: Развенчание страхов" in fear_block
    assert "можно сделать паузу" in fear_block
    assert "не обесценивай страх" in fear_block


def test_content_plan_skeleton_uses_kids_hair_salon_template():
    plan = build_content_plan_skeleton(
        {
            "business": {
                "name": "Весёлая расчёска",
                "city": "Санкт-Петербург",
                "business_type": "Салон красоты",
                "categories": '["Детский салон-парикмахерская"]',
            },
            "services": [],
            "seo_keywords": [],
            "sales_signals": [],
            "audit_signals": [],
        },
        period_days=30,
        density="light",
        content_mix={"templates": True, "seasonal": False},
    )

    assert plan["meta"]["template_key"] == "kids_hair_salon"
    assert plan["meta"]["industry_key"] == "kids_hair"
    assert any(item["source_kind"] == "industry_template" for item in plan["items"])
    assert any(item["content_type"] == "first_haircut" for item in plan["items"])
    assert any("семейное событие" in item["goal"].lower() for item in plan["items"])


def test_content_plan_skeleton_uses_event_center_template_for_katok():
    plan = build_content_plan_skeleton(
        {
            "business": {
                "name": "Каток",
                "city": "Краснодар",
                "categories": '["Культурный центр", "художественная галерея"]',
            },
            "services": [],
            "seo_keywords": [],
            "sales_signals": [],
            "audit_signals": [],
        },
        period_days=30,
        density="light",
        content_mix={"templates": True, "seasonal": False},
    )

    assert plan["meta"]["template_key"] == "culture_event_center"
    assert any("афиша" in item["goal"].lower() or "событ" in item["goal"].lower() for item in plan["items"])


def test_content_plan_skeleton_uses_future_katok_events_and_skips_past_event_services():
    plan = build_content_plan_skeleton(
        {
            "business": {
                "name": "Каток",
                "city": "Краснодар",
                "categories": '["Культурный центр", "художественная галерея"]',
            },
            "services": [
                {
                    "id": "past-1",
                    "name": "16 июня, 19:00 — Век вранья",
                    "category": "Афиша / мероприятия",
                    "price": "от 1 000 ₽",
                    "source": "katok_events_site",
                },
                {
                    "id": "past-2",
                    "name": "4 июля, 19:00 — Комик против ИИ",
                    "category": "Афиша / мероприятия",
                    "price": "от 1 500 ₽",
                    "source": "katok_events_site",
                },
                {
                    "id": "future-1",
                    "name": "24 июля, 19:00 — Моцарт против Горшка",
                    "category": "Афиша / мероприятия",
                    "price": "от 1 000 ₽",
                    "source": "katok_events_site",
                },
                {
                    "id": "future-2",
                    "name": "1 августа, 19:00 — Музыкальное казино",
                    "category": "Афиша / мероприятия",
                    "price": "от 1 500 ₽",
                    "source": "katok_events_site",
                },
            ],
            "seo_keywords": [],
            "sales_signals": [],
            "audit_signals": [],
        },
        period_days=30,
        density="active",
        content_mix={"services": True, "templates": False, "seo": False, "audit": False, "sales": False, "seasonal": False},
        period_start=date(2026, 7, 10),
    )

    event_items = [item for item in plan["items"] if item["source_kind"] == "event_service"]
    event_refs = [item["source_ref"] for item in event_items]

    assert not any("16 июня, 19:00 — Век вранья" in item for item in event_refs)
    assert not any("4 июля, 19:00 — Комик против ИИ" in item for item in event_refs)
    assert any("24 июля, 19:00 — Моцарт против Горшка" in item for item in event_refs)
    assert any("1 августа, 19:00 — Музыкальное казино" in item for item in event_refs)
    assert all(item["content_type"] == "event" for item in event_items)
    assert any(item["scheduled_for"] == "2026-07-21" for item in event_items)
    assert any(item["scheduled_for"] == "2026-07-29" for item in event_items)


def test_content_plan_katok_site_description_prevents_school_fallback(monkeypatch):
    monkeypatch.setattr(
        content_plan_service,
        "_fetch_site_description",
        lambda _: "Культурный центр в Краснодаре. Концерты, лекции, стендап, мастер-классы — события, которые нельзя пропустить.",
    )
    item = {
        "theme": "Ближайшее событие в афише",
        "goal": "Дать понятный анонс события: что будет, кому подойдет, дата, время и как попасть.",
        "seo_keyword": "афиша",
    }
    business_row = {
        "name": "Каток",
        "city": "Краснодар",
        "business_type": "",
        "industry": "",
        "categories": "",
        "address": "ул. Жлобы, 139",
        "description": "",
        "site": "https://katok.io/",
    }
    facts = _content_plan_business_facts(business_row, item)
    facts["services"] = "- 16 июня, 19:00 — Век вранья\n- 21 июня, 19:00 — Музыкальное казино"

    draft = _fallback_draft_text("Каток", item, facts, "ru")

    assert facts["is_cultural_space"] is True
    assert not draft.lower().startswith("каток — культурный центр")
    assert "ближайшее событие" in draft.lower()
    assert "уточнить можно" not in draft.lower()
    assert "культурный центр" not in draft.lower()
    assert "Дата, время и запись — в карточке." in draft
    assert "школ" not in draft.lower()
    assert _content_plan_draft_needs_fallback("Каток — школа и пространство для детей и подростков.", facts) is True


def test_content_plan_draft_filter_rejects_service_gap_meta_copy():
    text = (
        "Хотите узнать, какие именно груминг-процедуры предлагает салон, но не находите подробностей? "
        "Совет простой: уточните интересующие вас детали непосредственно в салоне. "
        "Звоните или приходите лично, чтобы получить полную информацию!"
    )

    assert _content_plan_draft_needs_fallback(text, {"categories": "груминг, зоосалон"}) is True


def test_generated_brand_name_repairs_one_character_mixed_alphabet_typo():
    text = "Трансфер уже ждёт? Рiderra поможет согласовать ожидание."

    repaired = content_plan_service._repair_generated_brand_name(text, "Riderra (Tallinn)")

    assert repaired == "Трансфер уже ждёт? Riderra поможет согласовать ожидание."
    assert content_plan_service._repair_generated_brand_name("Встреча в аэропорту", "Riderra (Tallinn)") == "Встреча в аэропорту"


def test_generate_draft_does_not_save_fallback_as_ready_text(monkeypatch):
    fake_db = _FakeDraftDatabase()

    monkeypatch.setattr(content_plan_service, "DatabaseManager", lambda: fake_db)
    monkeypatch.setattr(content_plan_service, "get_business_owner_id", lambda _cursor, _business_id: "user-1")
    monkeypatch.setattr(content_plan_service, "_load_content_plan_service_facts", lambda *_args, **_kwargs: "")
    monkeypatch.setattr(content_plan_service, "load_active_industry_patterns", lambda *_args, **_kwargs: [])
    monkeypatch.setattr(content_plan_service, "_resolve_scope_target_meta", lambda *_args, **_kwargs: {})
    monkeypatch.setattr(content_plan_service, "_record_content_plan_event", lambda **_kwargs: None)
    monkeypatch.setattr(content_plan_service, "analyze_text_with_gigachat", lambda *_args, **_kwargs: "")
    monkeypatch.setattr(
        content_plan_service,
        "get_content_plan",
        lambda _user_id, _plan_id: {
            "id": "plan-1",
            "items": [
                {
                    "id": "item-1",
                    "draft_text": "",
                    "status": "planned",
                    "metadata_json": {"generation_source": "fallback"},
                }
            ],
        },
    )

    result = content_plan_service.generate_draft_for_plan_item("user-1", "item-1", "ru")

    assert result["generation"]["success"] is False
    assert result["generation"]["source"] == "fallback"
    assert result["generation"]["reason"] == "empty_ai_response"
    content_item_updates = [
        (query, params)
        for query, params in fake_db.conn.cursor_instance.executed
        if "UPDATE contentplanitems" in str(query)
    ]
    assert content_item_updates
    update_query, update_params = content_item_updates[-1]
    assert "draft_text = %s" not in update_query
    metadata = json.loads(update_params[0])
    assert metadata["generation_source"] == "fallback"
    assert metadata["generation_error_reason"] == "empty_ai_response"
    assert "Дата, время и запись" in metadata["fallback_preview"]
    assert fake_db.conn.committed is True


def test_generate_draft_needs_context_points_to_details_editor(monkeypatch):
    fake_db = _FakeDraftDatabase()
    monkeypatch.setattr(content_plan_service, "_load_editorial_pattern_library", lambda *_args, **_kwargs: [])

    monkeypatch.setattr(content_plan_service, "DatabaseManager", lambda: fake_db)
    monkeypatch.setattr(content_plan_service, "get_business_owner_id", lambda _cursor, _business_id: "user-1")
    monkeypatch.setattr(content_plan_service, "_load_content_plan_service_facts", lambda *_args, **_kwargs: "")
    monkeypatch.setattr(content_plan_service, "load_active_industry_patterns", lambda *_args, **_kwargs: [])
    monkeypatch.setattr(content_plan_service, "_resolve_scope_target_meta", lambda *_args, **_kwargs: {})
    monkeypatch.setattr(content_plan_service, "_record_content_plan_event", lambda **_kwargs: None)
    monkeypatch.setattr(content_plan_service, "_content_generation_v2_enabled", lambda: True)
    monkeypatch.setattr(content_plan_service, "load_content_voice_context", lambda *_args, **_kwargs: {})
    monkeypatch.setattr(
        content_plan_service,
        "get_content_plan",
        lambda _user_id, _plan_id: {"id": "plan-1", "items": []},
    )

    result = content_plan_service.generate_draft_for_plan_item("user-1", "item-1", "ru")

    assert result["generation"]["status"] == "needs_context"
    assert result["generation"]["action"] == {
        "type": "complete_brief",
        "label": "Добавить детали",
        "target": "publication-details",
    }
    assert result["generation"]["missing_fields"]
    assert fake_db.conn.committed is True


def test_generate_draft_v2_uses_json_generation_contract(monkeypatch):
    fake_db = _FakeDraftDatabase()
    monkeypatch.setattr(content_plan_service, "_load_editorial_pattern_library", lambda *_args, **_kwargs: [])
    captured = {}
    complete_brief = {
        "event": "4 июля — Комик против ИИ",
        "confirmed_details": ["Событие пройдёт в культурном центре"],
        "audience": "Гости культурного центра",
        "main_idea": "Напомнить о событии",
        "expected_action": "Открыть карточку события",
        "sources": [
            {"id": "event", "label": "Инфоповод", "fact": "4 июля — Комик против ИИ"},
            {"id": "source_ref", "label": "Источник темы", "fact": "Комик против ИИ"},
        ],
        "complete": True,
        "missing_fields": [],
        "questions": [],
    }

    def fake_generate(_prompt, **kwargs):
        captured.update(kwargs)
        return json.dumps(
            {
                "candidates": [
                    {
                        "id": f"variant-{index}",
                        "angle": "Спокойное напоминание",
                        "text": (
                            "4 июля в культурном центре пройдёт встреча «Комик против ИИ». "
                            "Это повод увидеть живой диалог юмора и технологий.\n\n"
                            "Подробности и запись доступны в карточке события."
                        ),
                        "used_fact_ids": ["event", "source_ref"],
                        "unsupported_facts": [],
                    }
                    for index in range(1, 2)
                ]
            },
            ensure_ascii=False,
        )

    monkeypatch.setattr(content_plan_service, "DatabaseManager", lambda: fake_db)
    monkeypatch.setattr(content_plan_service, "get_business_owner_id", lambda _cursor, _business_id: "user-1")
    monkeypatch.setattr(content_plan_service, "_load_content_plan_service_facts", lambda *_args, **_kwargs: "")
    monkeypatch.setattr(content_plan_service, "load_active_industry_patterns", lambda *_args, **_kwargs: [])
    monkeypatch.setattr(content_plan_service, "_resolve_scope_target_meta", lambda *_args, **_kwargs: {})
    monkeypatch.setattr(content_plan_service, "_record_content_plan_event", lambda **_kwargs: None)
    monkeypatch.setattr(content_plan_service, "_content_generation_v2_enabled", lambda: True)
    monkeypatch.setattr(content_plan_service, "_build_content_brief_v1", lambda *_args, **_kwargs: complete_brief)
    monkeypatch.setattr(content_plan_service, "load_content_voice_context", lambda *_args, **_kwargs: {})
    monkeypatch.setattr(content_plan_service, "analyze_text_with_gigachat", fake_generate)
    monkeypatch.setattr(
        content_plan_service,
        "get_content_plan",
        lambda _user_id, _plan_id: {"id": "plan-1", "items": []},
    )

    content_plan_service.generate_draft_for_plan_item("user-1", "item-1", "ru")

    assert captured["task_type"] == "content_plan_generation_v2"


def test_generate_draft_v2_repairs_long_single_paragraph_before_quality_gate(monkeypatch):
    fake_db = _FakeDraftDatabase()
    monkeypatch.setattr(content_plan_service, "_load_editorial_pattern_library", lambda *_args, **_kwargs: [])
    complete_brief = {
        "event": "Научная лаборатория для детей: микромир под микроскопом",
        "confirmed_details": ["Дети знакомятся с микромиром под микроскопом"],
        "audience": "Родители детей",
        "main_idea": "Рассказать о научной лаборатории",
        "expected_action": "Открыть карточку и узнать подробности",
        "sources": [
            {
                "id": "event",
                "label": "Инфоповод",
                "fact": "Научная лаборатория для детей: микромир под микроскопом",
            }
        ],
        "complete": True,
        "missing_fields": [],
        "questions": [],
    }
    long_single_paragraph = (
        "На занятии дети знакомятся с микромиром под микроскопом и учатся внимательно рассматривать детали. "
        "Они сравнивают увиденное, задают вопросы и обсуждают наблюдения вместе с преподавателем. "
        "Так сложная научная тема становится понятным исследованием, к которому хочется возвращаться. "
        "Подробности доступны в карточке школы."
    )

    def fake_generate(_prompt, **_kwargs):
        return json.dumps(
            {
                "candidates": [
                    {
                        "id": f"variant-{index}",
                        "angle": "Спокойное объяснение",
                        "text": long_single_paragraph,
                        "used_fact_ids": ["event"],
                        "unsupported_facts": [],
                    }
                    for index in range(1, 2)
                ]
            },
            ensure_ascii=False,
        )

    monkeypatch.setattr(content_plan_service, "DatabaseManager", lambda: fake_db)
    monkeypatch.setattr(content_plan_service, "get_business_owner_id", lambda _cursor, _business_id: "user-1")
    monkeypatch.setattr(content_plan_service, "_load_content_plan_service_facts", lambda *_args, **_kwargs: "")
    monkeypatch.setattr(content_plan_service, "load_active_industry_patterns", lambda *_args, **_kwargs: [])
    monkeypatch.setattr(content_plan_service, "_resolve_scope_target_meta", lambda *_args, **_kwargs: {})
    monkeypatch.setattr(content_plan_service, "_record_content_plan_event", lambda **_kwargs: None)
    monkeypatch.setattr(content_plan_service, "_content_generation_v2_enabled", lambda: True)
    monkeypatch.setattr(content_plan_service, "_build_content_brief_v1", lambda *_args, **_kwargs: complete_brief)
    monkeypatch.setattr(content_plan_service, "load_content_voice_context", lambda *_args, **_kwargs: {})
    monkeypatch.setattr(content_plan_service, "analyze_text_with_gigachat", fake_generate)
    monkeypatch.setattr(content_plan_service, "_looks_like_ice_rink_hallucination", lambda *_args, **_kwargs: False)
    monkeypatch.setattr(content_plan_service, "_content_plan_draft_needs_fallback", lambda *_args, **_kwargs: False)
    monkeypatch.setattr(
        content_plan_service,
        "get_content_plan",
        lambda _user_id, _plan_id: {"id": "plan-1", "items": []},
    )

    result = content_plan_service.generate_draft_for_plan_item("user-1", "item-1", "ru")

    assert result["generation"]["success"] is True
    content_item_updates = [
        (query, params)
        for query, params in fake_db.conn.cursor_instance.executed
        if "UPDATE contentplanitems" in str(query) and "draft_text = %s" in str(query)
    ]
    assert content_item_updates
    saved_text = content_item_updates[-1][1][0]
    assert "\n\n" in saved_text


def test_generate_draft_rejects_archived_plan(monkeypatch):
    fake_db = _FakeDraftDatabase()
    fake_db.conn.cursor_instance.plan_status = "archived"
    monkeypatch.setattr(content_plan_service, "DatabaseManager", lambda: fake_db)

    with pytest.raises(PermissionError, match="план в архиве"):
        content_plan_service.generate_draft_for_plan_item("user-1", "item-1", "ru")

    assert fake_db.conn.rolled_back is True


def test_beauty_fallback_draft_stays_on_marketing_objective():
    item = {
        "content_type": "before_after",
        "theme": "До / После: преображение клиента",
        "goal": "Показать результат услуги через ощущения клиента.",
        "seo_keyword": "салон красоты",
    }
    facts = {
        "business_type": "Салон красоты",
        "categories": "салон красоты, маникюр, окрашивание",
        "services": "- Окрашивание\n- Стрижка\n- Маникюр",
    }

    draft = _fallback_draft_text("Точка красоты", item, facts, "ru")

    assert "ощущение клиента" in draft
    assert "реальные фото" in draft
    assert "маникюру, педикюру, бровям" not in draft.lower()
    assert not draft.lower().startswith("в салоне")


def test_kids_hair_fallback_draft_stays_on_parent_and_child_context():
    item = {
        "content_type": "first_haircut",
        "theme": "Первая стрижка без слёз",
        "goal": "Убрать страх родителей.",
        "seo_keyword": "первая стрижка ребенка",
    }
    facts = {
        "business_type": "Салон красоты",
        "categories": "детская парикмахерская, детская стрижка",
        "services": "- Детская стрижка\n- Первая стрижка",
    }

    draft = _fallback_draft_text("Весёлая расчёска", item, facts, "ru")

    assert "спокойное семейное событие" in draft
    assert "ребёнок" in draft
    assert "родители" in draft
    assert "маникюру, педикюру, бровям" not in draft.lower()
    assert not draft.lower().startswith("в салоне")


def test_content_plan_skeleton_uses_transfer_fast_food_and_gas_station_templates():
    cases = [
        (
            {"name": "Riderra (Tallinn)", "categories": ""},
            "airport_transfer",
            "airport",
        ),
        (
            {"name": "Кафе Кебаб", "business_type": "Кафе", "categories": '["быстрое питание"]'},
            "fast_food_kebab",
            "кебаб",
        ),
        (
            {"name": "Киришиавтосервис (Сургутнефтегаз)", "business_type": "network"},
            "gas_station",
            "азс",
        ),
    ]

    for business, template_key, expected_word in cases:
        plan = build_content_plan_skeleton(
            {
                "business": business,
                "services": [],
                "seo_keywords": [],
                "sales_signals": [],
                "audit_signals": [],
            },
            period_days=30,
            density="light",
            content_mix={"templates": True, "seasonal": False},
        )

        assert plan["meta"]["template_key"] == template_key
        assert any(expected_word in item["goal"].lower() or expected_word in item["theme"].lower() for item in plan["items"])


def test_content_plan_skeleton_includes_riderra_route_service_posts():
    plan = build_content_plan_skeleton(
        {
            "business": {"name": "Riderra (Tallinn)", "categories": ""},
            "services": [],
            "seo_keywords": [],
            "sales_signals": [],
            "audit_signals": [],
        },
        period_days=30,
        density="active",
        content_mix={"templates": True, "seasonal": False},
    )

    themes = " ".join(item["theme"] for item in plan["items"])
    goals = " ".join(item["goal"] for item in plan["items"])
    assert "Vilnius" in themes
    assert "Phuket" in themes
    assert "Zanzibar" in themes
    assert "поездке" in goals
    assert "маршрут" in goals
    assert "riderra.com" in goals


def test_scope_target_business_id_uses_parent_for_network_parent():
    assert _scope_target_business_id(None, "child-1", "network_parent", "parent-1") == "parent-1"
    assert _scope_target_business_id(None, "child-1", "network_location", "location-1") == "location-1"
    assert _scope_target_business_id(None, "child-1", "single_business", "parent-1") == "child-1"


def test_scope_context_business_ids_expands_network_parent():
    class FakeCursor:
        def __init__(self):
            self.params = None

        def execute(self, query, params=None):
            self.params = params

        def fetchall(self):
            return [
                ("parent-1",),
                ("loc-1",),
                ("loc-2",),
            ]

    cursor = FakeCursor()

    result = _scope_context_business_ids(
        cursor,
        {"id": "child-1", "network_id": "parent-1"},
        "network_parent",
        "parent-1",
    )

    assert cursor.params == ("parent-1", "parent-1")
    assert result == ["parent-1", "loc-1", "loc-2"]


def test_merge_seo_keyword_lists_deduplicates_primary_and_fallback():
    result = _merge_seo_keyword_lists(
        [{"keyword": "АЗС рядом", "views": 100, "category": "fuel"}],
        [
            {"keyword": "азс рядом", "views": 80, "category": "fuel"},
            {"keyword": "заправка дизель", "views": 70, "category": "fuel"},
        ],
    )

    assert result == [
        {"keyword": "АЗС рядом", "views": 100, "category": "fuel"},
        {"keyword": "заправка дизель", "views": 70, "category": "fuel"},
    ]


def test_select_context_seo_keywords_prefers_sufficient_custom_set():
    result = _select_context_seo_keywords(
        [{"keyword": "салон красоты рядом", "views": 10000, "category": "other"}],
        [
            {"keyword": "лукойл", "views": 12000, "category": "fuel"},
            {"keyword": "лукойл азс", "views": 11000, "category": "fuel"},
            {"keyword": "азс рядом", "views": 9800, "category": "fuel"},
            {"keyword": "заправка рядом", "views": 9400, "category": "fuel"},
            {"keyword": "бензин 95", "views": 7200, "category": "fuel"},
        ],
    )

    assert [item["keyword"] for item in result] == [
        "лукойл",
        "лукойл азс",
        "азс рядом",
        "заправка рядом",
        "бензин 95",
    ]


def test_filter_foreign_brand_seo_keywords_removes_competitor_brands():
    result = _filter_foreign_brand_seo_keywords(
        [
            {"keyword": "точка красоты", "views": 100726, "category": "other"},
            {"keyword": "детская стрижка", "views": 1200, "category": "beauty"},
        ],
        "Весёлая расчёска",
    )

    assert [item["keyword"] for item in result] == ["детская стрижка"]


def test_filter_foreign_brand_seo_keywords_keeps_own_brand():
    result = _filter_foreign_brand_seo_keywords(
        [{"keyword": "точка красоты", "views": 100726, "category": "other"}],
        "Точка красоты",
    )

    assert [item["keyword"] for item in result] == ["точка красоты"]


def test_sanitize_generated_news_text_extracts_json_and_removes_markup():
    raw = '{"news":"🎉 **Что выбрать сейчас:**\\n\\nОсень – время перемен! #салон"}'

    result = _sanitize_generated_news_text(raw)

    assert result == "Что выбрать сейчас:\n\nОсень – время перемен!"
    assert "{" not in result
    assert "}" not in result
    assert "**" not in result
    assert "#" not in result


def test_sanitize_generated_news_text_preserves_short_paragraphs():
    raw = "Сначала один конкретный факт.\n\nЗатем польза для клиента.\n\nПодробности — в карточке."

    assert _sanitize_generated_news_text(raw) == raw


def test_sanitize_generated_news_text_extracts_fenced_payload():
    raw = '```json\n{"news":"Новая тема без технических символов"}\n```'

    assert _sanitize_generated_news_text(raw) == "Новая тема без технических символов"


def test_sanitize_generated_news_text_extracts_broken_json_with_business_quotes():
    raw = (
        '{"news": "Рада приветствовать вас в сети груминга домашних животных '
        '"Рога и копыта"! Мы предлагаем уходовые процедуры для ваших любимцев. '
        'Приходите лично познакомиться с атмосферой нашего салона." }'
    )

    result = _sanitize_generated_news_text(raw)

    assert '{"news"' not in result
    assert "}" not in result
    assert '"Рога и копыта"' in result
    assert "Приходите лично" in result
    assert 'любимцев." Приходите' not in result
    assert result.count('"') == 2


def test_relevant_service_names_for_item_prefers_topic_matches():
    services = "\n".join(
        [
            "- Гимназия 1–4 класс (английский и естественные науки)",
            "- Курс программирования в Minecraft для детей",
            "- Английский для дошкольников",
            "- Курс визуального дизайна и брендинга",
        ]
    )

    result = _relevant_service_names_for_item(
        services,
        {
            "theme": "Гимназия 1–4 класс: английский и естественные науки в понятной системе",
            "goal": "Раскрыть направление для младших школьников",
        },
    )

    assert result[0] == "Гимназия 1–4 класс"
    assert "Курс программирования в Minecraft для детей" not in result[:2]


def test_school_fallback_draft_stays_on_plan_item_topic():
    text = _fallback_draft_text(
        "Intellectum Space and School",
        {
            "theme": "Гимназия 1–4 класс: английский и естественные науки в понятной системе",
            "goal": "Раскрыть направление для младших школьников и усилить доверие к программе",
        },
        {
            "city": "Батуми",
            "business_type": "school",
            "services": "\n".join(
                [
                    "- Гимназия 1–4 класс (английский и естественные науки)",
                    "- Курс программирования в Minecraft для детей",
                    "- Подготовка детей к школе",
                    "- Английский для дошкольников",
                    "- Курс визуального дизайна и брендинга",
                ]
            ),
        },
    )

    assert "Гимназия 1–4 класс" in text
    assert "младших школьников" in text
    assert "Курс программирования в Minecraft" not in text
    assert "Курс визуального дизайна" not in text


def test_school_fallback_general_intro_does_not_pick_random_single_course():
    text = _fallback_draft_text(
        "Intellectum Space and School",
        {
            "theme": "Что такое Intellectum Space and School и чем школа полезна детям в Батуми",
            "goal": "Общий пост о школе, подходе к обучению и направлениях для детей и подростков",
        },
        {
            "city": "Батуми",
            "business_type": "school",
            "services": "\n".join(
                [
                    "- Английский для дошкольников",
                    "- Гимназия 1–4 класс (английский и естественные науки)",
                    "- Курс программирования в Minecraft для детей",
                    "- Робототехника для детей",
                ]
            ),
        },
    )

    assert "школа и пространство для детей и подростков" in text
    assert "В фокусе публикации" not in text
    assert "Общий пост" not in text
    assert "Английский для дошкольников. Общий пост" not in text


def test_school_business_facts_do_not_mark_intellectum_as_cultural_space(monkeypatch):
    monkeypatch.setattr(content_plan_service, "_fetch_site_description", lambda _url: "")

    facts = _content_plan_business_facts(
        (
            "Intellectum Space and School",
            "Батуми",
            "school",
            "education",
            "школа, курсы, дети",
            "",
            "Образовательное пространство для детей и подростков",
            "",
            "",
        ),
        {
            "theme": "Гимназия 1–4 класс: английский и естественные науки",
            "goal": "Раскрыть направление для младших школьников",
        },
    )

    assert facts["is_school_space"] is True
    assert facts["is_cultural_space"] is False
    assert _content_plan_draft_needs_fallback(
        "Гимназия 1–4 класс помогает младшим школьникам учиться в понятной системе.",
        {**facts, "services": "- Гимназия 1–4 класс (английский и естественные науки)"},
    ) is False


def test_fetch_seo_keywords_isolated_returns_empty_list_when_optional_loader_fails(monkeypatch):
    class FakeCursor:
        pass

    class FakeConn:
        def __init__(self):
            self.rolled_back = False

        def cursor(self):
            return FakeCursor()

        def rollback(self):
            self.rolled_back = True

        def commit(self):
            return None

        def close(self):
            return None

    created_connections: list[FakeConn] = []

    class FakeDatabaseManager:
        def __init__(self):
            self.conn = FakeConn()
            created_connections.append(self.conn)

        def close(self):
            self.conn.close()

    def fake_fetch_seo_keywords(cursor, user_id, business_id):
        raise RuntimeError("wordstat exploded")

    monkeypatch.setattr(content_plan_service, "DatabaseManager", FakeDatabaseManager)
    monkeypatch.setattr(content_plan_service, "_fetch_seo_keywords", fake_fetch_seo_keywords)

    assert _fetch_seo_keywords_isolated("user-1", "business-1") == []
    assert created_connections and created_connections[0].rolled_back is True


def test_fetch_seo_keywords_disables_global_fallback_for_empty_business_context(monkeypatch):
    observed: dict[str, object] = {}

    def fake_collect_ranked_keywords(cursor, business_id, user_id, **kwargs):
        observed["business_id"] = business_id
        observed["user_id"] = user_id
        observed["fallback_global_when_empty_terms"] = kwargs.get("fallback_global_when_empty_terms")
        return {
            "items": [
                {"keyword": "маникюр", "views": 100, "category": "nails"},
            ]
        }

    monkeypatch.setattr(content_plan_service, "collect_ranked_keywords", fake_collect_ranked_keywords)

    result = _fetch_seo_keywords(cursor=None, user_id="user-42", business_id="business-42")

    assert observed["business_id"] == "business-42"
    assert observed["user_id"] == "user-42"
    assert observed["fallback_global_when_empty_terms"] is False
    assert result == [{"keyword": "маникюр", "views": 100, "category": "nails"}]


def test_json_ready_serializes_nested_dates_and_datetimes():
    payload = {
        "created_at": datetime(2026, 4, 30, 15, 20, 0),
        "scheduled_for": date(2026, 5, 1),
        "items": [
            {"when": datetime(2026, 5, 2, 9, 0, 0)},
            date(2026, 5, 3),
        ],
    }

    normalized = _json_ready(payload)

    assert normalized == {
        "created_at": "2026-04-30T15:20:00",
        "scheduled_for": "2026-05-01",
        "items": [
            {"when": "2026-05-02T09:00:00"},
            "2026-05-03",
        ],
    }


def test_build_planning_readiness_marks_missing_grounding_inputs():
    readiness = _build_planning_readiness(
        map_links_count=0,
        services_count=0,
        seo_keywords_count=0,
        sales_signals_count=0,
        audit_signals_count=3,
    )

    assert readiness["has_map_links"] is False
    assert readiness["has_services"] is False
    assert readiness["has_seo_keywords"] is False
    assert readiness["has_audit_signals"] is True
    assert readiness["is_grounded_for_search"] is False
    assert readiness["missing_inputs"] == ["map_links", "services", "seo_keywords"]


def test_resolve_scope_target_meta_uses_business_name_and_location():
    business_rows = {
        "parent-1": {
            "id": "parent-1",
            "name": "Сеть Север",
            "city": "Санкт-Петербург",
            "address": "Невский проспект, 10",
        }
    }

    def fake_fetch_business_row(cursor, business_id):
        return business_rows.get(business_id, {})

    original = content_plan_service._fetch_business_row
    content_plan_service._fetch_business_row = fake_fetch_business_row
    try:
        meta = _resolve_scope_target_meta(None, "biz-1", "network_parent", "parent-1")
    finally:
        content_plan_service._fetch_business_row = original

    assert meta == {
        "scope_target_label": "Сеть Север",
        "scope_target_city": "Санкт-Петербург",
        "scope_target_address": "Невский проспект, 10",
    }


def test_network_location_targets_are_extracted_from_scope_options():
    context = {
        "scope": {
            "scope_options": [
                {"scope_type": "network_parent", "scope_target_id": "parent-1", "label": "Сеть Север"},
                {"scope_type": "network_location", "scope_target_id": "loc-1", "label": "Точка 1", "city": "СПб"},
                {"scope_type": "network_location", "scope_target_id": "loc-2", "label": "Точка 2", "address": "Лиговский, 5"},
            ]
        }
    }

    targets = _network_location_targets_from_context(context)

    assert targets == [
        {"business_id": "loc-1", "label": "Точка 1", "city": "СПб", "address": ""},
        {"business_id": "loc-2", "label": "Точка 2", "city": "", "address": "Лиговский, 5"},
    ]


def test_fetch_audit_signals_includes_search_intents_from_audit():
    original = content_plan_service.build_card_audit_snapshot
    content_plan_service.build_card_audit_snapshot = lambda business_id: {
        "issue_blocks": [
            {"id": "reviews_unanswered", "title": "Есть отзывы без ответа", "problem": "Без ответа: 4", "priority": "high", "section": "reviews"},
        ],
        "reasoning": {
            "search_intents_to_target": [
                "кофе рядом",
                "завтрак рядом",
            ]
        },
    }
    try:
        signals = _fetch_audit_signals("business-1")
    finally:
        content_plan_service.build_card_audit_snapshot = original

    assert any(item["section"] == "reviews" for item in signals)
    assert any(item["section"] == "search" and "кофе рядом" in item["title"] for item in signals)


def test_build_learning_metrics_summary_aggregates_content_plan_signals():
    metrics = _build_learning_metrics_summary(
        [
            {
                "capability": "content_plan.generate",
                "generated_total": 5,
                "accepted_total": 0,
                "accepted_edited_total": 0,
                "skipped_total": 0,
                "rescheduled_total": 0,
                "minor_edit_total": 0,
                "major_rewrite_total": 0,
            },
            {
                "capability": "content_plan.publish",
                "generated_total": 0,
                "accepted_total": 4,
                "accepted_edited_total": 1,
                "skipped_total": 0,
                "rescheduled_total": 0,
                "minor_edit_total": 0,
                "major_rewrite_total": 0,
            },
            {
                "capability": "content_plan.item",
                "generated_total": 0,
                "accepted_total": 0,
                "accepted_edited_total": 0,
                "skipped_total": 3,
                "rescheduled_total": 2,
                "minor_edit_total": 1,
                "major_rewrite_total": 1,
            },
        ]
    )

    assert metrics["summary"] == {
        "generated_total": 5,
        "accepted_total": 4,
        "accepted_edited_total": 1,
        "skipped_total": 3,
        "rescheduled_total": 2,
        "minor_edit_total": 1,
        "major_rewrite_total": 1,
        "edited_before_accept_pct": 25.0,
    }
    publish_metrics = next(item for item in metrics["items"] if item["capability"] == "content_plan.publish")
    assert publish_metrics["edited_before_accept_pct"] == 25.0


def test_build_learning_breakdown_summary_calculates_edit_share():
    breakdown = _build_learning_breakdown_summary(
        [
            {
                "source_kind": "seo",
                "accepted_total": 6,
                "accepted_edited_total": 3,
            },
            {
                "source_kind": "audit",
                "accepted_total": 2,
                "accepted_edited_total": 0,
            },
        ],
        "source_kind",
    )

    assert breakdown == [
        {
            "key": "seo",
            "accepted_total": 6,
            "accepted_edited_total": 3,
            "skipped_total": 0,
            "rescheduled_total": 0,
            "major_rewrite_total": 0,
            "draft_generated_total": 0,
            "edited_before_accept_pct": 50.0,
        },
        {
            "key": "audit",
            "accepted_total": 2,
            "accepted_edited_total": 0,
            "skipped_total": 0,
            "rescheduled_total": 0,
            "major_rewrite_total": 0,
            "draft_generated_total": 0,
            "edited_before_accept_pct": 0.0,
        },
    ]


def test_build_learning_breakdown_summary_keeps_optional_label():
    breakdown = _build_learning_breakdown_summary(
        [
            {
                "location_scope": "loc-1",
                "location_label": "Точка 1",
                "accepted_total": 4,
                "accepted_edited_total": 2,
            },
        ],
        "location_scope",
        "location_label",
    )

    assert breakdown == [
        {
            "key": "loc-1",
            "label": "Точка 1",
            "accepted_total": 4,
            "accepted_edited_total": 2,
            "skipped_total": 0,
            "rescheduled_total": 0,
            "major_rewrite_total": 0,
            "draft_generated_total": 0,
            "edited_before_accept_pct": 50.0,
        }
    ]


def test_learning_feedback_adjusts_generator_ranking_softly():
    feedback = _build_learning_feedback_from_breakdowns(
        [
            {
                "key": "seo_keyword",
                "accepted_total": 4,
                "accepted_edited_total": 4,
                "edited_before_accept_pct": 100.0,
            },
            {
                "key": "service",
                "accepted_total": 4,
                "accepted_edited_total": 0,
                "edited_before_accept_pct": 0.0,
            },
        ],
        [
            {
                "key": "seo",
                "accepted_total": 4,
                "accepted_edited_total": 4,
                "edited_before_accept_pct": 100.0,
            },
            {
                "key": "service",
                "accepted_total": 4,
                "accepted_edited_total": 0,
                "edited_before_accept_pct": 0.0,
            },
        ],
    )
    context = {
        "business": {"name": "LocalOS Cafe", "city": "Кудрово"},
        "services": [{"id": "svc-1", "name": "Латте", "description": "Кофе с молоком"}],
        "seo_keywords": [{"keyword": "кофе рядом", "views": 6000}],
        "sales_signals": [],
        "audit_signals": [],
        "learning_feedback": feedback,
    }

    plan = build_content_plan_skeleton(
        context,
        period_days=30,
        density="light",
        content_mix={
            "services": True,
            "seo": True,
            "sales": False,
            "audit": False,
            "seasonal": False,
        },
    )

    seo_item = next(item for item in plan["items"] if item["content_type"] == "seo")
    service_item = next(item for item in plan["items"] if item["content_type"] == "service")
    assert seo_item["learning_adjustment"] < 0
    assert service_item["learning_adjustment"] > 0
    assert plan["meta"]["learning_feedback_applied"] is True


def test_learning_feedback_penalizes_skipped_source_even_without_accepts():
    feedback = _build_learning_feedback_from_breakdowns(
        [
            {
                "key": "audit_signal",
                "accepted_total": 0,
                "accepted_edited_total": 0,
                "skipped_total": 2,
                "major_rewrite_total": 1,
                "draft_generated_total": 3,
                "edited_before_accept_pct": 0.0,
            }
        ],
        [],
    )

    assert feedback["source_kind"]["audit_signal"]["score_adjustment"] < 0
    assert feedback["source_kind"]["audit_signal"]["skipped_total"] == 2


def test_learning_feedback_includes_network_location_quality():
    feedback = _build_learning_feedback_from_breakdowns(
        [],
        [],
        [
            {
                "key": "loc-risk",
                "label": "Риск-точка",
                "risk_score": 88,
                "reasons": ["major_rewrites"],
                "accepted_total": 2,
                "skipped_total": 1,
                "major_rewrite_total": 2,
                "draft_generated_total": 5,
            }
        ],
    )

    assert feedback["location"]["loc-risk"]["score_adjustment"] < 0
    assert feedback["location"]["loc-risk"]["reasons"] == ["major_rewrites"]


def test_content_plan_generator_uses_location_quality_hint():
    context = {
        "business": {"id": "loc-risk", "name": "LocalOS Clinic", "city": "Кудрово"},
        "scope": {"scope_target_id": "loc-risk"},
        "services": [],
        "seo_keywords": [{"keyword": "стоматология рядом", "views": 6000}],
        "sales_signals": [],
        "audit_signals": [],
        "learning_feedback": {
            "source_kind": {},
            "content_type": {},
            "location": {
                "loc-risk": {
                    "risk_score": 82,
                    "reasons": ["major_rewrites"],
                    "score_adjustment": -12,
                },
            },
        },
    }

    plan = build_content_plan_skeleton(
        context,
        period_days=30,
        density="light",
        content_mix={
            "services": False,
            "seo": True,
            "sales": False,
            "audit": False,
            "seasonal": False,
        },
    )

    item = plan["items"][0]
    assert item["learning_adjustment"] < 0
    assert "Для этой точки" in item["goal"]
    assert any(reason["label"] == "location_quality_feedback" for reason in item["ranking_reasons"])


def test_learning_quality_insights_explain_weak_network_location():
    insights = _build_learning_quality_insights(
        [],
        [],
        [
            {
                "key": "loc-risk",
                "label": "Риск-точка",
                "risk_score": 70,
                "reasons": ["drafts_not_published"],
            }
        ],
    )

    assert insights[0]["kind"] == "network_location_gap"
    assert "Риск-точка" in insights[0]["text_ru"]
    assert "не доходят до публикации" in insights[0]["text_ru"]


def test_content_plan_generator_prioritizes_undercovered_seo_topics():
    context = {
        "business": {"name": "LocalOS Clinic", "city": "Кудрово"},
        "services": [],
        "seo_keywords": [
            {"keyword": "педиатр рядом", "views": 1200},
            {"keyword": "стоматология рядом", "views": 1200},
        ],
        "recent_news": [
            {"text": "Сегодня рассказываем, как выбрать стоматология рядом с домом."},
        ],
        "sales_signals": [],
        "audit_signals": [],
    }

    plan = build_content_plan_skeleton(
        context,
        period_days=30,
        density="light",
        content_mix={
            "services": False,
            "seo": True,
            "sales": False,
            "audit": False,
            "seasonal": False,
        },
    )

    assert plan["items"][0]["source_ref"] == "педиатр рядом"
    assert plan["items"][0]["ranking_reasons"]
    assert plan["meta"]["quality_ranking_applied"] is True


def test_content_plan_generator_skips_foreign_brand_keywords_and_keeps_views():
    context = {
        "business": {"name": "Весёлая расчёска", "city": "Санкт-Петербург"},
        "services": [],
        "seo_keywords": [
            {"keyword": "точка красоты", "views": 100726},
            {"keyword": "детская стрижка", "views": 1200},
        ],
        "sales_signals": [],
        "audit_signals": [],
    }

    plan = build_content_plan_skeleton(
        context,
        period_days=30,
        density="light",
        content_mix={
            "services": False,
            "seo": True,
            "sales": False,
            "audit": False,
            "seasonal": False,
        },
    )

    assert plan["items"][0]["seo_keyword"] == "детская стрижка"
    assert plan["items"][0]["seo_views"] == 1200


def test_school_content_plan_rejects_beauty_demand_and_test_sales_signal():
    context = {
        "business": {
            "name": "Intellectum Space and School",
            "city": "Батуми",
            "business_type": "school",
            "categories": '["дополнительное образование"]',
        },
        "services": [
            {"id": "svc-robotics", "name": "Робототехника для детей", "category": "Обучение"},
        ],
        "seo_keywords": [
            {"keyword": "основы ухода за кожей", "views": 2390, "category": "other"},
            {"keyword": "стиль афро", "views": 1095, "category": "other"},
        ],
        "sales_signals": [
            {"title": "smoke", "transaction_id": "tx-smoke"},
        ],
        "audit_signals": [],
    }

    plan = build_content_plan_skeleton(
        context,
        period_days=30,
        density="standard",
        content_mix={
            "templates": False,
            "services": True,
            "seo": True,
            "sales": True,
            "audit": False,
            "seasonal": True,
        },
    )

    generated_text = " ".join(str(item.get("theme") or "").lower() for item in plan["items"])
    assert "ухода за кожей" not in generated_text
    assert "стиль афро" not in generated_text
    assert "smoke" not in generated_text
    assert "робототехника для детей" in generated_text


def test_content_plan_generator_prioritizes_weak_audit_search_zone():
    context = {
        "business": {"name": "LocalOS Beauty", "city": "Кудрово"},
        "services": [],
        "seo_keywords": [],
        "sales_signals": [],
        "audit_signals": [
            {
                "id": "description",
                "title": "Общее описание услуг",
                "problem": "Не хватает конкретики",
                "priority": "medium",
                "section": "content",
            },
            {
                "id": "search_intent:маникюр рядом",
                "title": "Недопокрытый поисковый сценарий: маникюр рядом",
                "problem": "Нет отдельного ответа под спрос",
                "priority": "medium",
                "section": "search",
            },
        ],
    }

    plan = build_content_plan_skeleton(
        context,
        period_days=30,
        density="light",
        content_mix={
            "services": False,
            "seo": False,
            "sales": False,
            "audit": True,
            "seasonal": False,
        },
    )

    assert all(item["source_kind"] != "audit_signal" for item in plan["items"])
    assert "Недопокрытый поисковый сценарий" not in plan["items"][0]["theme"]
    assert "Закрыть слабую зону" not in plan["items"][0]["theme"]
    assert "Закрыть слабое место" not in plan["items"][0]["goal"]
    assert "карточк" not in plan["items"][0]["theme"]
    assert not any(reason["label"] == "weak_zone_priority" for reason in plan["items"][0]["ranking_reasons"])


def test_classify_text_edit_distinguishes_minor_and_major_changes():
    original = "Запишитесь на латте и свежие десерты в карточке."
    minor = "Запишитесь на латте и свежие десерты в нашей карточке."
    major = "Сегодня рассказываем о новых завтраках, сезонном меню и вечерних предложениях."

    assert _classify_text_edit(original, minor) == "minor_edit"
    assert _classify_text_edit(original, major) == "major_rewrite"
    assert _classify_text_edit(original, original) == "unchanged"


def test_build_network_quality_summary_surfaces_risky_locations():
    summary = _build_network_quality_summary(
        [
            {
                "location_scope": "loc-risk",
                "location_label": "Риск-точка",
                "accepted_total": 2,
                "accepted_edited_total": 2,
                "skipped_total": 1,
                "rescheduled_total": 0,
                "major_rewrite_total": 1,
                "draft_generated_total": 5,
            },
            {
                "location_scope": "loc-stable",
                "location_label": "Стабильная точка",
                "accepted_total": 5,
                "accepted_edited_total": 0,
                "skipped_total": 0,
                "rescheduled_total": 0,
                "major_rewrite_total": 0,
                "draft_generated_total": 5,
            },
        ]
    )

    assert summary[0]["key"] == "loc-risk"
    assert summary[0]["risk_score"] > summary[1]["risk_score"]
    assert "major_rewrites" in summary[0]["reasons"]


@pytest.mark.parametrize("language", "en es fr de el tr ar th hy ha kk".split())
def test_service_themes_use_plan_language_and_keep_the_original_service_name(language):
    context = {
        "business": {"name": "Example Studio"},
        "services": [{"id": "service-1", "name": "Studio Cut"}],
    }
    settings = {
        "period_days": 14,
        "density": "light",
        "period_start": date(2026, 12, 1),
        "content_mix": {"services": True, "templates": False, "seasonal": False},
    }
    original = build_content_plan_skeleton(context, **settings)
    localized = build_content_plan_skeleton(context, language=language, **settings)
    localized_services = [item for item in localized["items"] if item["source_kind"] == "service"]
    assert localized_services
    assert [item["scheduled_for"] for item in localized["items"]] == [
        item["scheduled_for"] for item in original["items"]
    ]
    for item in localized_services:
        assert item["theme"].endswith(": Studio Cut")
        assert not item["theme"].startswith("Подсветить услугу")
        assert item["source_ref"] == "Studio Cut"


@pytest.mark.parametrize("language", "en es fr de el tr ar th hy ha kk".split())
@pytest.mark.parametrize("seasonal", [False, True])
def test_seasonal_and_fallback_topics_are_localized_without_changing_sources(language, seasonal):
    context = {"business": {"name": "Studio Nova"}}
    settings = {
        "period_days": 14,
        "density": "light",
        "period_start": date(2026, 12, 1),
        "content_mix": {"templates": False, "seasonal": seasonal},
    }
    russian = build_content_plan_skeleton(context, **settings)
    localized = build_content_plan_skeleton(context, language=language, **settings)
    for source, translated in zip(russian["items"], localized["items"]):
        assert translated["source_kind"] == ("seasonal" if seasonal else "fallback")
        assert translated["source_ref"] == source["source_ref"]
        assert translated["scheduled_for"] == source["scheduled_for"]
        assert translated["theme"] != source["theme"]
        assert "Studio Nova" in translated["theme"]


@pytest.mark.parametrize("language", "en es fr de el tr ar th hy ha kk".split())
def test_beauty_plan_topics_keep_the_original_template_identity(language):
    context = {"business": {"name": "Studio Nova", "description": "beauty salon"}}
    settings = {
        "period_days": 14,
        "density": "active",
        "period_start": date(2026, 12, 1),
        "content_mix": {"seasonal": False},
    }
    original = build_content_plan_skeleton(context, **settings)
    localized = build_content_plan_skeleton(context, language=language, **settings)
    assert original["items"]
    for source, translated in zip(original["items"], localized["items"]):
        assert translated["template_key"] == source["template_key"] == "beauty_salon"
        assert translated["scheduled_for"] == source["scheduled_for"]
        assert translated["theme"] != source["theme"]


@pytest.mark.parametrize("language", "en es fr de el tr ar th hy ha kk".split())
def test_cultural_venue_topics_translate_and_keep_the_original_schedule(language):
    context = {"business": {"name": "Nova", "description": "культурный центр"}}
    settings = {
        "period_days": 14,
        "density": "active",
        "period_start": date(2026, 12, 1),
        "content_mix": {"seasonal": False},
    }
    original = build_content_plan_skeleton(context, **settings)
    localized = build_content_plan_skeleton(context, language=language, **settings)
    assert original["items"]
    for source, translated in zip(original["items"], localized["items"]):
        assert translated["template_key"] == source["template_key"] == "culture_event_center"
        assert translated["scheduled_for"] == source["scheduled_for"]
        assert translated["theme"] != source["theme"]


@pytest.mark.parametrize("language", "en es fr de el tr ar th hy ha kk".split())
@pytest.mark.parametrize("description, key", [("кафе кебаб", "fast_food_kebab"), ("заправка", "gas_station")])
def test_local_service_plan_topics_are_localized(language, description, key):
    context = {"business": {"name": "Nova", "description": description}}
    settings = {
        "period_days": 14,
        "density": "active",
        "period_start": date(2026, 12, 1),
        "content_mix": {"seasonal": False},
    }
    original = build_content_plan_skeleton(context, **settings)
    localized = build_content_plan_skeleton(context, language=language, **settings)
    assert original["items"]
    for source, translated in zip(original["items"], localized["items"]):
        assert translated["template_key"] == source["template_key"] == key
        assert translated["scheduled_for"] == source["scheduled_for"]
        assert translated["theme"] != source["theme"]


@pytest.mark.parametrize("language", "en es fr de el tr ar th hy ha kk".split())
def test_remaining_industry_templates_cover_distinct_topics_and_preserve_geography(language):
    from src.core.content_plan_templates import localized_template_theme

    kids_topics = [
        localized_template_theme({"template_key": "kids_hair_salon", "content_type": kind, "theme": "Исходная тема"}, language)
        for kind in ("first_haircut", "before_after", "school_preparation", "child_story", "parent_advice", "play_atmosphere", "family_tradition", "today")
    ]
    assert len(set(kids_topics)) == 8
    assert "Исходная тема" not in kids_topics
    for place in ("Vilnius / Kaunas", "Phuket", "Zanzibar"):
        item = {"template_key": "airport_transfer", "content_type": "service", "theme": f"Трансфер {place}"}
        title = localized_template_theme(item, language)
        assert place in title
        assert title != item["theme"]


@pytest.mark.parametrize("language", ["ru", "es"])
def test_continuation_rejects_topics_from_a_previously_localized_plan(language):
    context = {
        "business": {"name": "Nova", "description": "beauty salon"},
        "services": [{"id": "cut", "name": "Studio Cut"}],
    }
    settings = {
        "period_days": 14,
        "density": "light",
        "period_start": date(2026, 12, 1),
        "content_mix": {"seasonal": True},
    }
    english = build_content_plan_skeleton(context, language="en", **settings)
    used = [item["theme"] for item in english["items"]]
    result = build_content_plan_skeleton({**context, "excluded_plan_themes": used}, language=language, **settings)
    assert result["items"]
    assert {
        (item["source_kind"], item["source_ref"], item["content_type"]) for item in english["items"]
    }.isdisjoint(
        (item["source_kind"], item["source_ref"], item["content_type"]) for item in result["items"]
    )


@pytest.mark.parametrize(
    ("requested", "draft", "plan", "expected"),
    [("el", "es", "kk", "el"), (None, "es", "kk", "es"), (None, None, "kk", "kk"), (None, None, None, "ru")],
)
def test_draft_language_uses_saved_locale_when_none_is_requested(requested, draft, plan, expected):
    item = {"metadata_json": {"language": draft}, "plan_language": plan}
    assert content_plan_service._draft_language(item, requested) == expected


def test_missing_draft_angle_is_left_for_the_localized_ui_to_label():
    result = content_plan_service._parse_content_candidates(
        json.dumps({"candidates": [{"text": "Book an appointment when it suits you."}]})
    )
    assert result[0]["angle"] == ""
