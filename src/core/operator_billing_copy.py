"""User-facing messages from the Operator planning credit checks."""

from core.operator_response_copy import operator_response_locale


_COPY = {
    "ru": ("Не хватает кредитов для разбора свободной команды. Пополните счёт или сформулируйте одну из доступных команд точнее.", "Планировщик LocalOS сейчас недоступен.", "Пополнить счёт", "Не удалось зарезервировать кредиты для планирования.", "Не удалось завершить планирование. Кредиты за планирование не списаны."),
    "en": ("There aren’t enough credits to interpret this request. Add credits or try a more specific command.", "LocalOS planning is temporarily unavailable.", "Add credits", "Couldn’t reserve credits for planning.", "Couldn’t finish planning. No planning credits were charged."),
    "de": ("Für die Verarbeitung dieser Anfrage fehlen Credits. Laden Sie Credits auf oder formulieren Sie den Auftrag genauer.", "Die Planung in LocalOS ist vorübergehend nicht verfügbar.", "Credits aufladen", "Credits für die Planung konnten nicht reserviert werden.", "Die Planung konnte nicht abgeschlossen werden. Für die Planung wurden keine Credits abgebucht."),
    "fr": ("Vous n’avez pas assez de crédits pour traiter cette demande. Ajoutez des crédits ou formulez une commande plus précise.", "La planification dans LocalOS est temporairement indisponible.", "Ajouter des crédits", "Impossible de réserver des crédits pour la planification.", "Impossible de terminer la planification. Aucun crédit de planification n’a été débité."),
    "es": ("No tienes suficientes créditos para interpretar esta solicitud. Añade créditos o prueba con una instrucción más concreta.", "La planificación de LocalOS no está disponible en este momento.", "Añadir créditos", "No se pudieron reservar créditos para la planificación.", "No se pudo completar la planificación. No se han cobrado créditos por planificar."),
    "el": ("Δεν υπάρχουν αρκετές πιστώσεις για την επεξεργασία του αιτήματος. Προσθέστε πιστώσεις ή δώστε πιο συγκεκριμένη εντολή.", "Ο σχεδιασμός του LocalOS δεν είναι προσωρινά διαθέσιμος.", "Προσθήκη πιστώσεων", "Δεν ήταν δυνατή η δέσμευση πιστώσεων για τον σχεδιασμό.", "Ο σχεδιασμός δεν ολοκληρώθηκε. Δεν χρεώθηκαν πιστώσεις για τον σχεδιασμό."),
    "tr": ("Bu isteği yorumlamak için yeterli kredi yok. Kredi ekleyin veya daha açık bir komut deneyin.", "LocalOS planlama özelliği şu anda kullanılamıyor.", "Kredi ekle", "Planlama için kredi ayrılamadı.", "Planlama tamamlanamadı. Planlama için kredi düşülmedi."),
    "ar": ("لا توجد أرصدة كافية لفهم الطلب. أضف رصيدًا أو جرّب طلبًا أكثر تحديدًا.", "التخطيط في LocalOS غير متاح مؤقتًا.", "إضافة رصيد", "تعذّر حجز رصيد للتخطيط.", "تعذّر إكمال التخطيط. لم يُخصم أي رصيد للتخطيط."),
    "th": ("เครดิตไม่พอสำหรับประมวลผลคำขอนี้ เติมเครดิตหรือลองระบุคำสั่งให้ชัดขึ้น", "ระบบวางแผนของ LocalOS ใช้งานไม่ได้ชั่วคราว", "เติมเครดิต", "กันเครดิตสำหรับการวางแผนไม่สำเร็จ", "วางแผนไม่สำเร็จ ระบบไม่ได้หักเครดิตค่าวางแผน"),
    "hy": ("Այս հարցումը մշակելու համար կրեդիտները չեն բավարարում։ Ավելացրեք կրեդիտներ կամ տվեք ավելի հստակ հրահանգ։", "LocalOS-ի պլանավորումը ժամանակավորապես հասանելի չէ։", "Ավելացնել կրեդիտներ", "Չհաջողվեց կրեդիտներ պահուստավորել պլանավորման համար։", "Չհաջողվեց ավարտել պլանավորումը։ Պլանավորման համար կրեդիտներ չեն գանձվել։"),
    "ha": ("Kiredit bai isa a fahimci wannan buƙata ba. Ƙara kiredit ko ka ba da takamaiman umarni.", "Tsara aiki a LocalOS ba ya samuwa a yanzu.", "Ƙara kiredit", "An kasa ware kiredit don tsara aiki.", "An kasa kammala tsara aikin. Ba a cire kiredit ɗin tsara aikin ba."),
    "kk": ("Бұл сұрауды өңдеуге кредит жетпейді. Кредит қосыңыз немесе тапсырманы нақтылап жазыңыз.", "LocalOS-та жоспарлау уақытша қолжетімсіз.", "Кредит қосу", "Жоспарлауға кредитті резервке қою мүмкін болмады.", "Жоспарлау аяқталмады. Жоспарлау үшін кредит алынған жоқ."),
}


def operator_billing_copy(locale: str | None) -> tuple[str, str, str, str, str]:
    return _COPY[operator_response_locale(locale) or "ru"]
