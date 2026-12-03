from __future__ import annotations

import re
from typing import Any


TEMPLATE_VERSION = "2026-05-29.v1"


def _safe_text(value: Any) -> str:
    return str(value or "").strip()


def _normalize(value: Any) -> str:
    text = _safe_text(value).lower().replace("ё", "е")
    text = re.sub(r"[^0-9a-zа-я\s]+", " ", text)
    return re.sub(r"\s+", " ", text).strip()


def _business_blob(business: dict[str, Any]) -> str:
    return _normalize(
        " ".join(
            _safe_text(business.get(key))
            for key in ("name", "business_type", "industry", "categories", "description", "site", "address", "city")
        )
    )


CONTENT_PLAN_TEMPLATES: dict[str, dict[str, Any]] = {
    "kids_hair_salon": {
        "label": "Детская парикмахерская",
        "industry_key": "kids_hair",
        "markers": (
            "детский салон парикмахерская",
            "детская парикмахерская",
            "веселая расческа",
            "весёлая расчёска",
            "детская стрижка",
            "стрижка детей",
        ),
        "topics": (
            {
                "content_type": "first_haircut",
                "theme": "Первая стрижка без слёз",
                "goal": "Убрать страх родителей и показать первую стрижку как спокойное семейное событие.",
                "seo_keyword": "первая стрижка ребенка",
                "cta_hint": "Покажите спокойствие ребёнка и мягкий следующий шаг для родителей.",
            },
            {
                "content_type": "before_after",
                "theme": "До / После: улыбка и уверенность",
                "goal": "Показать результат через настроение ребёнка, улыбку, гордость и красивые фотографии.",
                "seo_keyword": "детская стрижка",
                "cta_hint": "Не говорите, что раньше было плохо; покажите, что изменилось в настроении.",
            },
            {
                "content_type": "school_preparation",
                "theme": "Подготовка к школе: новый этап",
                "goal": "Связать стрижку с 1 сентября, выпускным, фотосессией или другим важным днём ребёнка.",
                "seo_keyword": "детская стрижка перед школой",
                "cta_hint": "Напомните подготовиться заранее без давления и слова «успейте».",
            },
            {
                "content_type": "child_story",
                "theme": "История маленького гостя",
                "goal": "Показать, как ребёнок привыкает, перестаёт бояться и сам хочет вернуться.",
                "seo_keyword": "детская парикмахерская",
                "cta_hint": "Не выдумывайте детали; расскажите один подтверждённый момент.",
            },
            {
                "content_type": "parent_advice",
                "theme": "Совет родителям перед визитом",
                "goal": "Помочь родителям подготовить ребёнка к первой или очередной стрижке.",
                "seo_keyword": "как подготовить ребенка к стрижке",
                "cta_hint": "Дайте один простой совет: что сказать, что взять с собой или когда лучше прийти.",
            },
            {
                "content_type": "play_atmosphere",
                "theme": "Игровая атмосфера обычного дня",
                "goal": "Показать, что ребёнок здесь не терпит процедуру, а спокойно играет и отдыхает.",
                "seo_keyword": "детская парикмахерская без слез",
                "cta_hint": "Пишите через игры, мультики, машинки, шарики и живые эмоции.",
            },
            {
                "content_type": "family_tradition",
                "theme": "Семейная традиция перед важными днями",
                "goal": "Показать стрижку как часть жизни семьи: перед школой, отпуском, праздником или фотосессией.",
                "seo_keyword": "детская стрижка запись",
                "cta_hint": "Не продавайте услугу; покажите привычный семейный ритуал.",
            },
            {
                "content_type": "today",
                "theme": "Сегодня в детской парикмахерской",
                "goal": "Показать живой день: первый визит, подготовку к выпускным, будущих первоклассников или фото дня.",
                "seo_keyword": "детская парикмахерская рядом",
                "cta_hint": "Одна живая сцена важнее списка услуг.",
            },
        ),
    },
    "beauty_salon": {
        "label": "Салон красоты",
        "industry_key": "beauty",
        "markers": (
            "салон красоты",
            "парикмахерская",
            "маникюр",
            "педикюр",
            "брови",
            "окрашивание",
            "стрижка",
            "beauty salon",
            "nail studio",
        ),
        "topics": (
            {
                "content_type": "before_after",
                "theme": "До / После: преображение клиента",
                "goal": "Показать результат услуги через ощущения клиента и понятное изменение после визита.",
                "seo_keyword": "салон красоты",
                "cta_hint": "Используйте только реальные фото, результат или задачу клиента; не выдумывайте эффект.",
            },
            {
                "content_type": "case",
                "theme": "Кейс клиента: задача и результат",
                "goal": "Повысить доверие через историю клиента: с чем пришёл, почему это важно и что изменилось.",
                "seo_keyword": "салон красоты рядом",
                "cta_hint": "Не добавляйте неподтверждённые эмоции, цифры и обещания.",
            },
            {
                "content_type": "master_work",
                "theme": "Работа мастера: почему выбран такой образ",
                "goal": "Показать экспертизу мастера через выбор цвета, формы, длины, ухода или материала.",
                "seo_keyword": "мастер салона красоты",
                "cta_hint": "Объясните решение простым языком без резюме мастера.",
            },
            {
                "content_type": "advice",
                "theme": "Один практический совет по уходу",
                "goal": "Стать полезным и дать клиенту один понятный совет без прямой продажи.",
                "seo_keyword": "уход после процедуры",
                "cta_hint": "Выберите один совет: цвет, летний уход, домашний уход или подготовка к визиту.",
            },
            {
                "content_type": "client_mistake",
                "theme": "Одна ошибка в уходе",
                "goal": "Показать экспертность через спокойное объяснение распространённой ошибки клиента.",
                "seo_keyword": "уход за волосами",
                "cta_hint": "Не пугайте и не обвиняйте; дайте понятное решение.",
            },
            {
                "content_type": "atmosphere",
                "theme": "Атмосфера одного вечера в салоне",
                "goal": "Показать, что люди выбирают не только мастера, но и место: кофе, свет, разговоры, спокойствие.",
                "seo_keyword": "салон красоты",
                "cta_hint": "Не перечисляйте услуги; передайте ощущение визита.",
            },
            {
                "content_type": "service_intro",
                "theme": "Знакомство с услугой",
                "goal": "Объяснить, для кого услуга, какую проблему решает и что изменится после.",
                "seo_keyword": "услуги салона красоты",
                "cta_hint": "Не пишите прайс-лист; держите фокус на задаче клиента.",
            },
            {
                "content_type": "today",
                "theme": "Сегодня в салоне",
                "goal": "Показать живой день: новый оттенок, подготовку к выпускным, сезонный уход или новый материал.",
                "seo_keyword": "салон красоты рядом",
                "cta_hint": "Пишите как живой момент, не как рекламное объявление.",
            },
        ),
    },
    "culture_event_center": {
        "label": "Культурный центр / пространство событий",
        "industry_key": "culture",
        "markers": ("культурный центр", "художественная галерея", "каток", "афиша", "лекция", "концерт"),
        "topics": (
            {
                "content_type": "event",
                "theme": "Ближайшее событие в афише",
                "goal": "Дать понятный анонс события: что будет, кому подойдет, дата, время и как попасть.",
                "seo_keyword": "афиша",
                "cta_hint": "Используйте только подтвержденные дату, время, формат и название события.",
            },
            {
                "content_type": "space",
                "theme": "Атмосфера одного вечера",
                "goal": "Показать, зачем люди приходят на культурные события: через свет, музыку, разговоры и ощущение вечера.",
                "seo_keyword": "культурный центр",
                "cta_hint": "Не перечисляйте афишу и не описывайте площадку; передайте одно ощущение.",
            },
            {
                "content_type": "behind_scenes",
                "theme": "За кулисами подготовки события",
                "goal": "Показать живой процесс: люди, репетиция, свет, звук, детали перед событием.",
                "seo_keyword": "мероприятия",
                "cta_hint": "Пишите только о подготовке без выдуманных участников и деталей.",
            },
            {
                "content_type": "author_story",
                "theme": "История участника события",
                "goal": "Заинтересовать личностью артиста, лектора, музыканта или гостя без пересказа биографии.",
                "seo_keyword": "афиша",
                "cta_hint": "Покажите одну деталь, которая делает человека интересным.",
            },
            {
                "content_type": "community",
                "theme": "Итоги прошедшего события",
                "goal": "Поддержать живую карточку через короткий рассказ о прошедшем мероприятии и следующем поводе прийти.",
                "seo_keyword": "мероприятия",
                "cta_hint": "Опирайтесь на факты: название, формат, фото, дату или будущий анонс.",
            },
            {
                "content_type": "faq",
                "theme": "Один вопрос перед визитом",
                "goal": "Снять одно сомнение посетителя: дети, вход, парковка, билеты или время начала.",
                "seo_keyword": "афиша",
                "cta_hint": "Ответьте только на один вопрос и не объединяйте FAQ в список.",
            },
            {
                "content_type": "quote",
                "theme": "Одна сильная мысль события",
                "goal": "Построить публикацию вокруг цитаты лектора, артиста или гостя, если такая мысль есть в фактах.",
                "seo_keyword": "мероприятия",
                "cta_hint": "Не объясняйте цитату полностью; оставьте пространство для интереса.",
            },
        ),
    },
    "airport_transfer": {
        "label": "Транспортная компания / трансферы",
        "industry_key": "local_business",
        "markers": ("riderra", "трансфер", "transfer", "airport", "аэропорт", "такси в аэропорт"),
        "topics": (
            {
                "content_type": "service",
                "theme": "Трансфер Vilnius / Kaunas: поездка в аэропорт и обратно",
                "goal": (
                    "Рассказать об услуге как о конкретной поездке: трансфер в Vilnius или Kaunas, маршрут "
                    "до Vilnius Airport или Kaunas Airport, поездка из аэропорта в город и онлайн-бронирование на riderra.com."
                ),
                "seo_keyword": "Vilnius airport transfer",
                "cta_hint": "Сохраните маршрут, аэропорт, формат поездки и riderra.com; не добавляйте цены, тарифы или гарантии времени.",
            },
            {
                "content_type": "service",
                "theme": "Phuket: private transfer to and from the airport",
                "goal": (
                    "Рассказать об услуге как о поездке: private transfer in Phuket, маршрут до Phuket International Airport "
                    "или из аэропорта до места назначения, онлайн-бронирование на riderra.com."
                ),
                "seo_keyword": "Phuket airport transfer",
                "cta_hint": "Сохраните Phuket, Phuket International Airport, private transfer и riderra.com; не добавляйте цены или неподтвержденный класс авто.",
            },
            {
                "content_type": "service",
                "theme": "Zanzibar: private transfer to and from the airport",
                "goal": (
                    "Рассказать об услуге как о поездке: private transfer in Zanzibar, маршрут до Zanzibar Airport "
                    "или из аэропорта до отеля/адреса, онлайн-бронирование на riderra.com."
                ),
                "seo_keyword": "Zanzibar airport transfer",
                "cta_hint": "Сохраните Zanzibar, Zanzibar Airport, private transfer и riderra.com; не добавляйте цены или условия, которых нет в данных.",
            },
            {
                "content_type": "service",
                "theme": "Трансфер в аэропорт без лишней суеты",
                "goal": "Показать сценарий поездки: встреча, багаж, время подачи и понятный способ заказа.",
                "seo_keyword": "трансфер в аэропорт",
                "cta_hint": "Не обещайте время в пути без данных; дайте чек-лист, что указать при заказе.",
            },
            {
                "content_type": "seo",
                "theme": "Как заказать трансфер заранее",
                "goal": "Закрыть спрос клиента, который сравнивает такси, трансфер и встречу в аэропорту.",
                "seo_keyword": "заказать трансфер",
                "cta_hint": "Объясните, какие данные нужны: рейс, адрес, время, пассажиры и багаж.",
            },
            {
                "content_type": "trust",
                "theme": "Встреча пассажира и поездка с багажом",
                "goal": "Снять тревогу перед поездкой: где встречают, как связаться и что делать при задержке рейса.",
                "seo_keyword": "встреча в аэропорту",
                "cta_hint": "Используйте только реальные условия сервиса.",
            },
        ),
    },
    "fast_food_kebab": {
        "label": "Фастфуд / кафе кебаб",
        "industry_key": "food",
        "markers": ("кафе кебаб", "кебаб", "шаурма", "шаверма", "быстрое питание"),
        "topics": (
            {
                "content_type": "product",
                "theme": "Что взять на быстрый обед",
                "goal": "Помочь гостю быстро выбрать блюдо и зайти без долгого сравнения.",
                "seo_keyword": "кебаб рядом",
                "cta_hint": "Назовите конкретные блюда только если они есть в меню или карточке.",
            },
            {
                "content_type": "local",
                "theme": "Кебаб рядом с работой, учебой или по пути",
                "goal": "Связать точку с быстрым маршрутом и понятным поводом зайти.",
                "seo_keyword": "быстрое питание рядом",
                "cta_hint": "Укажите локальный ориентир только если он известен из адреса или карточки.",
            },
            {
                "content_type": "trust",
                "theme": "Свежесть, скорость и понятный выбор",
                "goal": "Усилить доверие к фастфуду через чистоту, скорость, состав и понятный формат заказа.",
                "seo_keyword": "кафе кебаб",
                "cta_hint": "Не выдумывайте скидки, доставку, вес порций или состав.",
            },
        ),
    },
    "gas_station": {
        "label": "АЗС",
        "industry_key": "gas_station",
        "markers": ("азс", "заправка", "топливо", "сургутнефтегаз", "киришиавтосервис", "лукойл"),
        "topics": (
            {
                "content_type": "service",
                "theme": "АЗС по пути: топливо и быстрый заезд",
                "goal": "Показать практическую пользу станции для водителя на маршруте.",
                "seo_keyword": "азс рядом",
                "cta_hint": "Не добавляйте виды топлива, магазин или кафе, если этого нет в данных.",
            },
            {
                "content_type": "trust",
                "theme": "Чистота, скорость и удобство на станции",
                "goal": "Усилить доверие к точке через сервисные факты: чистота, касса, навигация, заезд.",
                "seo_keyword": "заправка рядом",
                "cta_hint": "Опирайтесь на фото, отзывы или проверенные атрибуты карточки.",
            },
            {
                "content_type": "local",
                "theme": "Когда удобно заехать на эту АЗС",
                "goal": "Связать карточку с локальным маршрутом и регулярным спросом водителей.",
                "seo_keyword": "топливо рядом",
                "cta_hint": "Пишите про удобство маршрута без неподтвержденных обещаний.",
            },
        ),
    },
}


def detect_content_plan_template_key(business: dict[str, Any]) -> str:
    blob = _business_blob(business)
    if not blob:
        return ""
    for key, template in CONTENT_PLAN_TEMPLATES.items():
        for marker in template.get("markers") or ():
            normalized_marker = _normalize(marker)
            if normalized_marker and normalized_marker in blob:
                return key
    return ""


def get_content_plan_template_profile(business: dict[str, Any]) -> dict[str, Any]:
    key = detect_content_plan_template_key(business)
    if not key:
        return {}
    template = CONTENT_PLAN_TEMPLATES.get(key) or {}
    return {
        "template_key": key,
        "label": str(template.get("label") or "").strip(),
        "industry_key": str(template.get("industry_key") or "local_business").strip(),
        "version": TEMPLATE_VERSION,
        "topics": [dict(item) for item in template.get("topics") or ()],
    }


BEAUTY_TEMPLATE_TOPIC_TYPES = (
    "before_after", "case", "master_work", "advice", "client_mistake", "atmosphere", "service_intro", "today",
)

BEAUTY_TEMPLATE_TOPIC_TITLES = {
    "en": ("Before and after a salon visit", "Client story: request and result", "Why the stylist chose this look", "One practical aftercare tip", "A common aftercare mistake", "An evening at the salon", "A closer look at a service", "Today at the salon"),
    "es": ("Antes y después de la visita al salón", "Historia de un cliente: lo que pidió y el resultado", "Por qué el profesional eligió este estilo", "Un consejo práctico de cuidado", "Un error frecuente en el cuidado", "Una tarde en el salón", "Descubre un servicio", "Hoy en el salón"),
    "fr": ("Avant et après une visite au salon", "Histoire d’un client : sa demande et le résultat", "Pourquoi ce look a été choisi", "Un conseil pratique pour l’entretien", "Une erreur fréquente dans les soins", "Une soirée au salon", "Zoom sur une prestation", "Aujourd’hui au salon"),
    "de": ("Vor und nach dem Salonbesuch", "Kundengeschichte: Wunsch und Ergebnis", "Warum dieser Look gewählt wurde", "Ein praktischer Pflegetipp", "Ein häufiger Pflegefehler", "Ein Abend im Salon", "Eine Leistung näher vorgestellt", "Heute im Salon"),
    "el": ("Πριν και μετά την επίσκεψη στο κομμωτήριο", "Ιστορία πελάτη: τι ζήτησε και ποιο ήταν το αποτέλεσμα", "Γιατί επιλέχθηκε αυτό το στιλ", "Μια πρακτική συμβουλή φροντίδας", "Ένα συχνό λάθος στη φροντίδα", "Ένα βράδυ στο σαλόνι ομορφιάς", "Γνωρίστε μια υπηρεσία", "Σήμερα στο σαλόνι ομορφιάς"),
    "tr": ("Salon ziyaretinden önce ve sonra", "Müşteri hikâyesi: istek ve sonuç", "Uzman bu görünümü neden seçti?", "Uygulanabilir bir bakım önerisi", "Yaygın bir bakım hatası", "Salonda bir akşam", "Bir hizmeti yakından tanıyın", "Bugün salonda"),
    "ar": ("قبل زيارة الصالون وبعدها", "قصة عميل: الطلب والنتيجة", "لماذا اختار المختص هذه الإطلالة؟", "نصيحة عملية للعناية بعد الزيارة", "خطأ شائع في العناية", "أمسية في الصالون", "تعرّف على إحدى خدماتنا", "اليوم في الصالون"),
    "th": ("ก่อนและหลังเข้าร้าน", "เรื่องของลูกค้า: สิ่งที่ต้องการและผลลัพธ์", "ทำไมช่างถึงเลือกสไตล์นี้", "เคล็ดลับดูแลตัวเองหลังใช้บริการ", "ข้อผิดพลาดที่พบบ่อยในการดูแล", "หนึ่งช่วงเย็นที่ร้าน", "ทำความรู้จักบริการหนึ่งอย่าง", "วันนี้ที่ร้าน"),
    "hy": ("Սրահ այցելելուց առաջ և հետո", "Հաճախորդի պատմությունը՝ խնդրանքն ու արդյունքը", "Ինչո՞ւ վարպետն ընտրեց այս կերպարը", "Գործնական խորհուրդ հետագա խնամքի համար", "Խնամքի տարածված սխալ", "Մի երեկո սրահում", "Ծանոթացում ծառայությանը", "Այսօր սրահում"),
    "ha": ("Kafin da bayan ziyartar salon", "Labarin abokin ciniki: buƙata da sakamako", "Dalilin da ya sa aka zaɓi wannan salo", "Shawara ɗaya ta kulawa bayan ziyara", "Kuskuren kulawa da ake yawan yi", "Wata maraice a salon", "Ku san wata hidima a salon", "Yau a salon"),
    "kk": ("Салонға барғанға дейін және кейін", "Клиент оқиғасы: өтініші мен нәтижесі", "Шебер бұл образды неге таңдады?", "Күтімге арналған бір пайдалы кеңес", "Күтімдегі жиі кездесетін қате", "Салондағы бір кеш", "Қызметпен танысу", "Бүгін салонда"),
}


CULTURE_TEMPLATE_TOPIC_TYPES = ("event", "space", "behind_scenes", "author_story", "community", "faq", "quote")

CULTURE_TEMPLATE_TOPIC_TITLES = {
    "en": ("What’s on next", "An evening at the venue", "Behind the scenes before the event", "Meet someone taking part", "Highlights from the last event", "A question before your visit", "One idea to take away from the event"),
    "es": ("El próximo evento de la agenda", "Una velada en el centro", "Entre bastidores antes del evento", "La historia de un participante", "Lo más destacado del último evento", "Una pregunta antes de la visita", "Una idea para recordar del evento"),
    "fr": ("Le prochain rendez-vous à l’affiche", "Une soirée au centre", "Dans les coulisses avant l’événement", "Portrait d’un participant", "Retour sur le dernier événement", "Une question avant votre visite", "Une idée à retenir de l’événement"),
    "de": ("Die nächste Veranstaltung im Programm", "Ein Abend vor Ort", "Hinter den Kulissen vor der Veranstaltung", "Die Geschichte eines Mitwirkenden", "Rückblick auf die letzte Veranstaltung", "Eine Frage vor dem Besuch", "Ein Gedanke, der von der Veranstaltung bleibt"),
    "el": ("Η επόμενη εκδήλωση στο πρόγραμμα", "Ένα βράδυ στον χώρο", "Στα παρασκήνια πριν από την εκδήλωση", "Η ιστορία ενός συμμετέχοντα", "Στιγμιότυπα από την τελευταία εκδήλωση", "Μια ερώτηση πριν από την επίσκεψη", "Μια ιδέα που κρατήσαμε από την εκδήλωση"),
    "tr": ("Programdaki bir sonraki etkinlik", "Mekânda bir akşam", "Etkinlik hazırlığının perde arkası", "Etkinliğe katılan birinin hikâyesi", "Son etkinlikten öne çıkanlar", "Ziyaret öncesi bir soru", "Etkinlikten akılda kalan bir fikir"),
    "ar": ("الفعالية المقبلة في البرنامج", "أمسية في المكان", "كواليس التحضير للفعالية", "قصة أحد المشاركين", "أبرز لحظات الفعالية السابقة", "سؤال قبل الزيارة", "فكرة تستحق التذكر من الفعالية"),
    "th": ("กิจกรรมถัดไปในปฏิทิน", "บรรยากาศหนึ่งค่ำคืนที่นี่", "เบื้องหลังการเตรียมงาน", "เรื่องราวของผู้ร่วมงานคนหนึ่ง", "ไฮไลต์จากงานครั้งล่าสุด", "หนึ่งคำถามก่อนมาเยือน", "หนึ่งแนวคิดที่ได้จากงาน"),
    "hy": ("Ծրագրի հաջորդ միջոցառումը", "Մի երեկո այս հարթակում", "Միջոցառման նախապատրաստման կուլիսներում", "Մասնակիցներից մեկի պատմությունը", "Նախորդ միջոցառման հիշարժան պահերը", "Մի հարց այցելությունից առաջ", "Միջոցառումից հիշվող մի միտք"),
    "ha": ("Taro na gaba a jadawali", "Wata maraice a wurin taron", "Yadda ake shirin taron a bayan fage", "Labarin ɗaya daga cikin mahalarta", "Fitattun lokutan taron da ya gabata", "Tambaya ɗaya kafin ziyara", "Wani tunani da ya fito daga taron"),
    "kk": ("Афишадағы келесі іс-шара", "Осы жерде өткен бір кеш", "Іс-шараға дайындықтың арғы жағы", "Қатысушылардың бірінің оқиғасы", "Өткен іс-шараның есте қалған сәттері", "Келмес бұрын туатын бір сұрақ", "Іс-шарадан есте қалған бір ой"),
}


QUICK_SERVICE_TEMPLATE_TOPIC_TITLES = {
    "en": ("What to order for a quick lunch", "A kebab near work, school or on the way", "Fresh food, fast service and an easy choice"),
    "es": ("Qué pedir para un almuerzo rápido", "Un kebab cerca del trabajo, de clase o de camino", "Comida fresca, servicio rápido y un menú fácil de elegir"),
    "fr": ("Que prendre pour déjeuner sur le pouce ?", "Un kebab près du travail, de l’école ou sur le trajet", "Des plats frais, un service rapide et un choix simple"),
    "de": ("Was passt für ein schnelles Mittagessen?", "Ein Döner nahe der Arbeit, der Schule oder auf dem Weg", "Frisches Essen, schneller Service und eine einfache Auswahl"),
    "el": ("Τι να παραγγείλετε για ένα γρήγορο μεσημεριανό", "Κεμπάπ κοντά στη δουλειά, στη σχολή ή στη διαδρομή σας", "Φρέσκο φαγητό, γρήγορη εξυπηρέτηση και εύκολη επιλογή"),
    "tr": ("Hızlı bir öğle yemeğinde ne sipariş edilir?", "İşe, okula veya yolunuza yakın bir kebapçı", "Taze yemek, hızlı servis ve kolay seçim"),
    "ar": ("ماذا تطلب لوجبة غداء سريعة؟", "كباب قرب العمل أو الدراسة أو على الطريق", "طعام طازج وخدمة سريعة وخيارات واضحة"),
    "th": ("สั่งอะไรดีสำหรับมื้อกลางวันแบบเร่งด่วน", "เคบับใกล้ที่ทำงาน ที่เรียน หรือระหว่างทาง", "อาหารสด บริการไว เลือกเมนูง่าย"),
    "hy": ("Ի՞նչ պատվիրել արագ ճաշի համար", "Քեբաբ աշխատավայրի, ուսումնական հաստատության մոտ կամ ճանապարհին", "Թարմ սնունդ, արագ սպասարկում և հեշտ ընտրություն"),
    "ha": ("Me za ku oda don abincin rana cikin sauri?", "Kebab kusa da aiki, makaranta ko a kan hanya", "Sabon abinci, hidima mai sauri da zaɓi mai sauƙi"),
    "kk": ("Тез түскі асқа не алуға болады?", "Жұмысқа, оқуға жақын немесе жолай кебаб алу", "Балғын тағам, жылдам қызмет және оңай таңдау"),
}

FUEL_STATION_TEMPLATE_TOPIC_TITLES = {
    "en": ("A quick fuel stop on your route", "What makes a fuel stop clean, quick and easy", "When to stop at this fuel station"),
    "es": ("Una parada rápida para repostar de camino", "Limpieza, rapidez y comodidad al repostar", "Cuándo conviene parar en esta gasolinera"),
    "fr": ("Un arrêt rapide pour faire le plein sur la route", "Propreté, rapidité et simplicité à la station", "Quand s’arrêter à cette station-service ?"),
    "de": ("Ein kurzer Tankstopp auf Ihrer Route", "Sauber, schnell und unkompliziert tanken", "Wann sich ein Stopp an dieser Tankstelle anbietet"),
    "el": ("Μια γρήγορη στάση για καύσιμα στη διαδρομή σας", "Καθαριότητα, ταχύτητα και ευκολία στο πρατήριο", "Πότε βολεύει να σταματήσετε σε αυτό το πρατήριο"),
    "tr": ("Yol üzerinde hızlı bir yakıt molası", "İstasyonda temizlik, hız ve kolaylık", "Bu istasyona ne zaman uğramak uygun?"),
    "ar": ("توقّف سريع للتزوّد بالوقود على طريقك", "النظافة والسرعة والسهولة في المحطة", "متى يناسبك التوقّف في هذه المحطة؟"),
    "th": ("แวะเติมน้ำมันระหว่างทางแบบรวดเร็ว", "ความสะอาด ความรวดเร็ว และความสะดวกที่ปั๊ม", "แวะปั๊มนี้ช่วงไหนสะดวก"),
    "hy": ("Արագ կանգառ երթուղու վրա՝ վառելիք լցնելու համար", "Մաքրություն, արագություն և հարմարավետություն լցակայանում", "Ե՞րբ է հարմար կանգ առնել այս լցակայանում"),
    "ha": ("Tsayawa a kan hanya don shan mai cikin sauri", "Tsafta, sauri da sauƙin amfani a gidan mai", "Yaushe ya dace a tsaya a wannan gidan mai?"),
    "kk": ("Жолай жанармай құюға жылдам аялдау", "Бекеттегі тазалық, жылдамдық және қолайлылық", "Бұл бекетке қашан кірген ыңғайлы?"),
}


KIDS_TEMPLATE_TOPIC_TYPES = (
    "first_haircut", "before_after", "school_preparation", "child_story",
    "parent_advice", "play_atmosphere", "family_tradition", "today",
)

KIDS_TEMPLATE_TOPIC_TITLES = {
    "en": ("A child’s first haircut", "Before and after: a new haircut", "Getting a haircut before school starts", "A young visitor’s story", "A tip for parents before the visit", "Playtime on an ordinary day", "A family tradition before a special day", "Today at the children’s salon"),
    "es": ("El primer corte de pelo de un niño", "Antes y después: un nuevo corte", "Un corte antes de empezar el colegio", "La historia de un pequeño visitante", "Un consejo para familias antes de la visita", "Un rato de juego en un día cualquiera", "Una tradición familiar antes de un día especial", "Hoy en la peluquería infantil"),
    "fr": ("La première coupe d’un enfant", "Avant et après : une nouvelle coupe", "Une coupe pour la rentrée", "L’histoire d’un jeune visiteur", "Un conseil aux parents avant la visite", "Un moment de jeu au quotidien", "Une tradition familiale avant un jour spécial", "Aujourd’hui au salon pour enfants"),
    "de": ("Der erste Haarschnitt eines Kindes", "Vorher und nachher: ein neuer Haarschnitt", "Ein Haarschnitt vor dem Schulstart", "Die Geschichte eines jungen Gastes", "Ein Tipp für Eltern vor dem Besuch", "Spielzeit an einem ganz normalen Tag", "Eine Familientradition vor einem besonderen Tag", "Heute im Kinderfriseursalon"),
    "el": ("Το πρώτο κούρεμα ενός παιδιού", "Πριν και μετά: ένα νέο κούρεμα", "Κούρεμα πριν ανοίξουν τα σχολεία", "Η ιστορία ενός μικρού επισκέπτη", "Μια συμβουλή για γονείς πριν από την επίσκεψη", "Παιχνίδι σε μια συνηθισμένη μέρα", "Μια οικογενειακή παράδοση πριν από μια ξεχωριστή μέρα", "Σήμερα στο παιδικό κομμωτήριο"),
    "tr": ("Bir çocuğun ilk saç kesimi", "Öncesi ve sonrası: yeni bir saç kesimi", "Okul açılmadan önce saç kesimi", "Küçük bir misafirin hikâyesi", "Ziyaret öncesi ebeveynlere bir öneri", "Sıradan bir günde oyun zamanı", "Özel bir gün öncesinde aile geleneği", "Bugün çocuk kuaföründe"),
    "ar": ("أول قصة شعر للطفل", "قبل وبعد: قصة شعر جديدة", "قصة شعر قبل بدء المدرسة", "قصة زائر صغير", "نصيحة للوالدين قبل الزيارة", "وقت للعب في يوم عادي", "عادة عائلية قبل يوم مميز", "اليوم في صالون الأطفال"),
    "th": ("ตัดผมครั้งแรกของเด็ก", "ก่อนและหลังเปลี่ยนทรงผม", "ตัดผมก่อนเปิดเทอม", "เรื่องราวของลูกค้าตัวน้อย", "คำแนะนำสำหรับผู้ปกครองก่อนพาเด็กมาที่ร้าน", "เวลาเล่นในวันธรรมดา", "ธรรมเนียมของครอบครัวก่อนวันสำคัญ", "วันนี้ที่ร้านตัดผมเด็ก"),
    "hy": ("Երեխայի առաջին սանրվածքը", "Առաջ և հետո՝ նոր սանրվածք", "Սանրվածք դպրոց գնալուց առաջ", "Փոքրիկ այցելուի պատմությունը", "Մի խորհուրդ ծնողներին այցից առաջ", "Խաղի ժամ սովորական օրը", "Ընտանեկան ավանդույթ հատուկ օրվանից առաջ", "Այսօր մանկական վարսավիրանոցում"),
    "ha": ("Askin farko na yaro", "Kafin da bayan sabon aski", "Aski kafin a koma makaranta", "Labarin ƙaramin baƙo", "Shawara ga iyaye kafin ziyara", "Lokacin wasa a rana ta yau da kullum", "Al’adar iyali kafin rana ta musamman", "Yau a salon aski na yara"),
    "kk": ("Баланың алғашқы шаш қиюы", "Дейін және кейін: жаңа шаш үлгісі", "Мектеп басталар алдындағы шаш қию", "Кішкентай қонақтың оқиғасы", "Келмес бұрын ата-анаға бір кеңес", "Кәдімгі күндегі ойын уақыты", "Ерекше күн алдындағы отбасылық дәстүр", "Бүгін балалар шаштаразында"),
}

AIRPORT_TRANSFER_TOPIC_TITLES = {
    "en": ("Airport transfer: {place}", "An easy ride to the airport", "How to book an airport transfer in advance", "Meeting your driver and travelling with luggage"),
    "es": ("Traslado al aeropuerto: {place}", "Un viaje sencillo al aeropuerto", "Cómo reservar un traslado al aeropuerto con antelación", "Encuentro con el conductor y viaje con equipaje"),
    "fr": ("Transfert aéroport : {place}", "Un trajet simple vers l’aéroport", "Comment réserver un transfert aéroport à l’avance", "Retrouver votre chauffeur et voyager avec des bagages"),
    "de": ("Flughafentransfer: {place}", "Eine unkomplizierte Fahrt zum Flughafen", "So buchen Sie einen Flughafentransfer im Voraus", "Den Fahrer treffen und mit Gepäck reisen"),
    "el": ("Μεταφορά από και προς το αεροδρόμιο: {place}", "Εύκολη διαδρομή προς το αεροδρόμιο", "Πώς να κλείσετε μεταφορά από πριν", "Συνάντηση με τον οδηγό και μεταφορά αποσκευών"),
    "tr": ("Havalimanı transferi: {place}", "Havalimanına kolay ulaşım", "Havalimanı transferi önceden nasıl ayırtılır?", "Sürücüyle buluşma ve bagajla yolculuk"),
    "ar": ("النقل من المطار وإليه: {place}", "رحلة سهلة إلى المطار", "كيف تحجز خدمة النقل إلى المطار مسبقًا؟", "لقاء السائق والسفر مع الأمتعة"),
    "th": ("รถรับส่งสนามบิน: {place}", "เดินทางไปสนามบินอย่างสะดวก", "วิธีจองรถรับส่งสนามบินล่วงหน้า", "จุดนัดพบคนขับและการเดินทางพร้อมสัมภาระ"),
    "hy": ("Օդանավակայանի տրանսֆեր՝ {place}", "Հարմար ուղևորություն դեպի օդանավակայան", "Ինչպե՞ս նախապես ամրագրել օդանավակայանի տրանսֆերը", "Հանդիպում վարորդի հետ և ուղևորություն ուղեբեռով"),
    "ha": ("Jigilar filin jirgin sama: {place}", "Tafiya cikin sauƙi zuwa filin jirgin sama", "Yadda ake tanadin jigilar filin jirgin sama tun da wuri", "Haɗuwa da direba da tafiya da kaya"),
    "kk": ("Әуежай трансфері: {place}", "Әуежайға ыңғайлы бару", "Әуежай трансферін алдын ала қалай брондауға болады?", "Жүргізушімен кездесу және жүкпен сапарлау"),
}


LOCALIZED_TEMPLATE_TOPICS = {
    "kids_hair_salon": (KIDS_TEMPLATE_TOPIC_TYPES, KIDS_TEMPLATE_TOPIC_TITLES),
    "beauty_salon": (BEAUTY_TEMPLATE_TOPIC_TYPES, BEAUTY_TEMPLATE_TOPIC_TITLES),
    "culture_event_center": (CULTURE_TEMPLATE_TOPIC_TYPES, CULTURE_TEMPLATE_TOPIC_TITLES),
    "fast_food_kebab": (("product", "local", "trust"), QUICK_SERVICE_TEMPLATE_TOPIC_TITLES),
    "gas_station": (("service", "trust", "local"), FUEL_STATION_TEMPLATE_TOPIC_TITLES),
}


def localized_template_theme(item: dict[str, Any], language: str) -> str:
    if item["template_key"] == "airport_transfer":
        transfer_titles = AIRPORT_TRANSFER_TOPIC_TITLES.get(language)
        if transfer_titles:
            if item["content_type"] == "service":
                for place in ("Vilnius / Kaunas", "Phuket", "Zanzibar"):
                    if place in item["theme"]:
                        return transfer_titles[0].format(place=place)
                return transfer_titles[1]
            if item["content_type"] == "seo":
                return transfer_titles[2]
            if item["content_type"] == "trust":
                return transfer_titles[3]
    template_topics = LOCALIZED_TEMPLATE_TOPICS.get(item["template_key"])
    if template_topics:
        topic_types, titles_by_language = template_topics
        for topic_type, title in zip(topic_types, titles_by_language.get(language, ())):
            if item["content_type"] == topic_type:
                return title
    return item["theme"]


def build_template_candidates(context: dict[str, Any], recent_blob: str = "") -> list[dict[str, Any]]:
    business = context.get("business") if isinstance(context.get("business"), dict) else {}
    profile = get_content_plan_template_profile(business)
    if not profile:
        return []
    candidates: list[dict[str, Any]] = []
    for index, topic in enumerate(profile.get("topics") or []):
        theme = _safe_text(topic.get("theme"))
        if not theme:
            continue
        coverage_bonus = -6 if _normalize(theme) and _normalize(theme) in _normalize(recent_blob) else 14
        candidates.append(
            {
                "content_type": _safe_text(topic.get("content_type")) or "industry",
                "theme": theme,
                "goal": _safe_text(topic.get("goal")),
                "source_kind": "industry_template",
                "source_ref": profile["template_key"],
                "seo_keyword": _safe_text(topic.get("seo_keyword")),
                "cta_hint": _safe_text(topic.get("cta_hint")),
                "strength_score": 72 - index * 4 + coverage_bonus,
                "template_key": profile["template_key"],
                "template_label": profile["label"],
                "template_version": profile["version"],
                "ranking_reasons": [
                    {"label": "industry_content_template", "score": 72 - index * 4},
                    {"label": "undercovered_template_topic", "score": coverage_bonus},
                ],
            }
        )
    return candidates
