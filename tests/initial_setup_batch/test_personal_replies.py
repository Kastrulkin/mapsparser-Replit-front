import pytest

from services.initial_review_replies import ReplyBatch, concern
from services.initial_setup_materials import reply


def draft(text, rating=5):
    return reply({"text": text, "rating": rating, "author_name": "Чужое Имя"})


@pytest.mark.parametrize(
    "text,topic,detail",
    [
        ("Всё понравилось, но приехали и закрыто, хотя по графику должны работать", "hours", "расписание"),
        ("Пять звёзд мастеру. Вы переехали?", "location", "адрес"),
        ("Хорошо подстригли, но сына испугали ножницы, мастер опоздал", "comfort", "ножницы"),
        ("Сыну сделали стрижку. Увидели порез на ухе, со сдачей тоже проблема", "safety", "сдачу"),
        ("Подстригли отлично, но нам пришлось ждать", "wait", "задержку"),
        ("Любим мастера, но не получилось записаться", "booking", "время"),
        ("Было грязно после предыдущей группы", "cleanliness", "убрать"),
        ("Отличная стрижка, но не принимают карты", "payment", "оплат"),
        ("Сын с первого раза полюбил здесь стричься", "first", "первого"),
        ("С сыном стрижёмся не в первый раз", "return", "возвращаетесь"),
        ("Мастер хорошо подстриг, без порезов и без задержек", "haircut", "стрижк"),
        ("Не больно, дочка в восторге от прокола ушек", "piercing", "прокол"),
        ("Чисто и уютно. Выбираем любимый мультик", "cartoons", "мультфильм"),
        ("Были на обеде. Вкусная еда!", "food", "кухн"),
        ("Доставка точно в срок", "delivery", "заказ"),
        ("Объяснили подробно и доступно", "explanation", "объяснен"),
        ("Хороший маникюр", "service", "маникюр"),
    ],
)
def test_semantics(text, topic, detail):
    actual, body = draft(text)
    assert actual == topic
    assert detail in body.casefold()
    assert "Чужое" not in body


def test_negation_does_not_erase_another_incident():
    text = "Раньше всё было без порезов. 12.05.2025 увидели порез на ухе. Врач 89990000000"
    assert concern({"text": text, "rating": 5})
    topic, body = draft(text)
    assert topic == "safety" and "ухе" in body
    assert all(word not in body for word in ("8999", "дату", "2025", "Врач"))


def test_closed_question_does_not_claim_address_or_hours():
    _, body = draft("Прочитал, что закрылись или переехали. Это правда?")
    assert "открыты" not in body and "закрылись" not in body
    assert "контактам" in body


def test_short_reviews_do_not_invent_details_or_repeat_prior_drafts():
    first = draft("Всё прекрасно")[1]
    batch = ReplyBatch([first])
    texts = [first] + [batch.reply({"text": value, "rating": 5})[1] for value in ("Ок", "Супер", "Класс")]
    assert len(set(texts)) == 4
    for value in texts:
        assert not any(word in value.casefold() for word in ("ребён", "мастер", "стрижк", "дочк"))


def test_changes_to_evidence_change_the_reply_without_using_ids():
    batch = ReplyBatch()
    original = {"id": "same", "rating": 5, "text": "Ребёнку понравился аквариум. Стрижка отличная"}
    _, first = batch.reply(original)
    _, second = batch.reply(dict(original, text="Ребёнку понравился любимый мультик. Стрижка отличная"))
    assert "аквариум" in first and "мульт" not in first
    assert "мульт" in second and "аквариум" not in second
    assert "первая" not in second


def test_batch_avoids_repeated_openers_and_phrases_despite_punctuation():
    batch = ReplyBatch(["Очень рады, что вам всё понравилось!"])
    assert batch.choose("Очень рады что вы зашли.", "Добрый день!") == "Добрый день!"
    assert batch.choose("Спасибо! Рады, что вам всё понравилось.", "Благодарим!") == "Благодарим!"
    topic, body = ReplyBatch(["Рады, что вы отметили удобство для детей."]).reply(
        {"text": "Здорово, что дети могут выбрать мультик", "rating": 5}
    )
    assert topic == "cartoons" and "мульт" in body
