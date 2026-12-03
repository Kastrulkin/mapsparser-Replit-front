"""Localized operator messages for deterministic routing outcomes."""

_UNSUPPORTED = {
    "ru": "Не понял задачу. Уточните, что нужно изменить или создать. Я не буду выполнять действие по догадке.",
    "en": "I couldn’t tell what you wanted me to do. Please specify what I should change or create.",
    "de": "Ich konnte die Aufgabe nicht eindeutig verstehen. Bitte sagen Sie, was ich ändern oder erstellen soll.",
    "fr": "Je n’ai pas compris la demande. Précisez ce que je dois modifier ou créer.",
    "es": "No he entendido la tarea. Menciona qué quieres que cambie o cree.",
    "el": "Δεν κατάλαβα την εργασία. Διευκρινίστε τι θέλετε να αλλάξω ή να δημιουργήσω.",
    "tr": "Ne yapmamı istediğinizi anlayamadım. Neyi değiştireceğimi veya oluşturacağımı belirtin.",
    "ar": "لم أفهم المطلوب. وضّح ما تريد مني تعديله أو إنشاؤه.",
    "th": "ยังไม่เข้าใจงานที่ต้องการ โปรดระบุว่าคุณต้องการให้แก้ไขหรือสร้างอะไร",
    "hy": "Չհասկացա առաջադրանքը։ Հստակեցրեք, թե ինչ պետք է փոխեմ կամ ստեղծեմ։",
    "ha": "Ban fahimci aikin ba. Ka faɗi abin da kake so in canza ko in ƙirƙira.",
    "kk": "Тапсырманы түсінбедім. Нені өзгерту немесе жасау керек екенін нақтылаңыз.",
}


_LANGUAGE_NAMES = dict(zip(
    ("ru", "en", "de", "fr", "es", "el", "tr", "ar", "th", "hy", "ha", "kk"),
    ("Russian", "English", "German", "French", "Spanish", "Greek", "Turkish", "Arabic",
     "Thai", "Armenian", "Hausa", "Kazakh"),
))


def operator_response_locale(value: object) -> str | None:
    if not isinstance(value, str):
        return None
    code = value.strip().lower().replace("_", "-").split("-", 1)[0]
    return code if code in _LANGUAGE_NAMES else None


def operator_response_language(value: object) -> str | None:
    return _LANGUAGE_NAMES.get(operator_response_locale(value))


def unsupported_operator_message(language: object = None) -> str:
    return _UNSUPPORTED.get(operator_response_locale(language), _UNSUPPORTED["ru"])
