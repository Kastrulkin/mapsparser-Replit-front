"""Editorial checks on the actual two-week plan composer, without providers."""
import pytest

from services import first_listing_news, listing_plan_drafts


def articles(products):
    branch = dict(branch="Оливер", address="ул. Савушкина, 127, Санкт-Петербург")
    choices = first_listing_news.catalog(products)
    result = {}
    for index, name in enumerate(choices):
        theme, _ = listing_plan_drafts.service_topic(name, choices)
        result[name] = listing_plan_drafts.compose(branch, choices, theme, index)
    return result


def test_oliver_four_different_questions_with_only_local_facts():
    products = [
        dict(name="Контуринг", description="Контуринг. Окрашивание прядей у лица."),
        dict(name="Массаж ног", description="Массаж ног. Продолжительность — 40 минут."),
        dict(name="Тонирование"), dict(name="Мелирование"),
    ]
    posts = articles(products)
    assert posts == articles(list(reversed(products)))
    assert len({listing_plan_drafts._article_body(post) for post in posts.values()}) == 4
    assert "пробор" in posts["Контуринг"] and "хвост" in posts["Контуринг"]
    assert "40 минут" in posts["Массаж ног"] and "стопам" in posts["Массаж ног"] and "голеней" in posts["Массаж ног"]
    assert not any(word in posts["Массаж ног"].lower() for word in ("фото", "телефон", "волос", "желаемого результата"))
    assert "желтизну" in posts["Тонирование"] and "кончик" in posts["Тонирование"]
    assert "После мелирования" in posts["Тонирование"]
    assert "мелирован" not in articles([dict(name="Тонирование волос")])["Тонирование волос"]
    assert "расстояние" in posts["Мелирование"] and "пряд" in posts["Мелирование"]
    for name, post in posts.items():
        assert post.endswith("«Оливер» · ул. Савушкина, 127, Санкт-Петербург")
        assert ("40 минут" in post) == (name == "Массаж ног")
        assert "Как перенести визит" not in post
        assert "Окрашивание прядей у лица." not in post


@pytest.mark.parametrize("name", ["Тонирование стёкол", "Контуринг лица", "Тонирование бровей"])
def test_hair_context_does_not_override_a_different_service(name):
    text = articles([dict(name=name), dict(name="Мелирование")])[name]
    assert "пробор" not in text and "краски" not in text and "волос" not in text


def test_different_catalogs_and_ambiguous_durations():
    for description in ("2 ч Массаж ног. Продолжительность — 40 минут.", "Массаж ног. Цена от 500 ₽.",
                        "Массаж ног. Продолжительность — 40 минут. Телефон +7 (999) 123-45-67"):
        text = articles([dict(name="Массаж ног", description=description)])["Массаж ног"]
        assert not any(word in text for word in ("минут", "500", "999", "₽", "2 ч"))
    other = articles([dict(name="Массаж ног", description="Массаж ног. Длительность — 25 минут.")])
    assert "25 минут" in other["Массаж ног"] and "40 минут" not in other["Массаж ног"]
