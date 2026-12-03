"""Language for new upsell drafts and their rule-based fallback."""

_FALLBACK_COPY = {
    # Language name, reason, receptionist script, specialist script, cross-sell note,
    # compatibility review, draft review, and three rollout priorities.
    "ru": ("Russian", "Дополнительная услуга из вашего прайса, которая подходит к основной.", "Добавим к записи услугу «{service}»?", "На следующий визит могу предложить «{service}».", "Проверьте, подходит ли сочетание клиенту и есть ли время в расписании.", "Перед совмещением процедур проверьте медицинские и косметологические ограничения.", "Предложения остаются черновиками до подтверждения владельцем или ведущим мастером.", "Утвердите 10–20 приоритетных связок.", "Обсудите предложения с администраторами и мастерами.", "Раз в неделю сравнивайте число предложений и покупок."),
    "en": ("English", "A relevant add-on from your existing price list.", "Would you like to add {service} to your appointment?", "For your next visit, I can suggest {service}.", "Check whether the pairing suits the client and fits the schedule.", "Check medical and cosmetic restrictions before combining treatments.", "These drafts require approval from the owner or lead specialist before use.", "Approve 10–20 priority pairings.", "Review the offers with receptionists and specialists.", "Compare offers and purchases each week."),
    "de": ("German", "Eine passende Zusatzleistung aus Ihrer Preisliste.", "Möchten Sie {service} zu Ihrem Termin hinzufügen?", "Für Ihren nächsten Termin kann ich Ihnen {service} empfehlen.", "Prüfen Sie, ob die Kombination zum Kunden und in den Kalender passt.", "Prüfen Sie vor der Kombination medizinische und kosmetische Einschränkungen.", "Die Entwürfe müssen vor der Verwendung vom Inhaber oder der leitenden Fachkraft freigegeben werden.", "Geben Sie 10–20 wichtige Kombinationen frei.", "Besprechen Sie die Angebote mit Empfang und Fachkräften.", "Vergleichen Sie wöchentlich Angebote und Käufe."),
    "fr": ("French", "Une prestation complémentaire adaptée, issue de votre tarif.", "Souhaitez-vous ajouter cette prestation à votre rendez-vous : {service} ?", "Pour votre prochaine visite, je peux vous proposer cette prestation : {service}.", "Vérifiez que l’association convient au client et peut s’insérer dans le planning.", "Vérifiez les restrictions médicales et esthétiques avant d’associer des prestations.", "Les propositions doivent être validées par le responsable ou le spécialiste référent avant utilisation.", "Validez 10 à 20 associations prioritaires.", "Discutez des propositions avec l’accueil et les spécialistes.", "Comparez chaque semaine les propositions et les achats."),
    "es": ("Spanish", "Un complemento adecuado de tu lista de precios.", "¿Te gustaría añadir {service} a tu cita?", "Para tu próxima visita, puedo recomendarte {service}.", "Comprueba si la combinación le conviene al cliente y encaja en la agenda.", "Revisa las restricciones médicas y estéticas antes de combinar tratamientos.", "El titular del negocio o el profesional responsable debe aprobar los borradores antes de usarlos.", "Aprueba entre 10 y 20 combinaciones prioritarias.", "Comenta las propuestas con recepción y los profesionales.", "Compara cada semana las ofertas y las compras."),
    "el": ("Greek", "Μια σχετική πρόσθετη υπηρεσία από τον τιμοκατάλογό σας.", "Θα θέλατε να προσθέσουμε στο ραντεβού σας την υπηρεσία «{service}»;", "Για την επόμενη επίσκεψη μπορώ να σας προτείνω την υπηρεσία «{service}».", "Ελέγξτε αν ο συνδυασμός ταιριάζει στον πελάτη και στο πρόγραμμα.", "Ελέγξτε τυχόν περιορισμούς πριν συνδυάσετε υπηρεσίες.", "Ελέγξτε και εγκρίνετε τις προτάσεις πριν τις χρησιμοποιήσετε.", "Εγκρίνετε 10–20 συνδυασμούς προτεραιότητας.", "Συζητήστε τις προτάσεις με την υποδοχή και τους επαγγελματίες.", "Συγκρίνετε τις προσφορές και τις αγορές κάθε εβδομάδα."),
    "tr": ("Turkish", "Mevcut fiyat listenizden ana hizmete uygun bir ek hizmet.", "Randevunuza {service} hizmetini eklemek ister misiniz?", "Bir sonraki ziyaretiniz için {service} hizmetini önerebilirim.", "Eşleşmenin müşteriye ve takvime uygun olup olmadığını kontrol edin.", "Hizmetleri birleştirmeden önce kısıtlamaları kontrol edin.", "Önerileri kullanmadan önce inceleyip onaylayın.", "Öncelikli 10–20 eşleşmeyi onaylayın.", "Teklifleri resepsiyon ve uzmanlarla görüşün.", "Her hafta teklif ve satın alma sayılarını karşılaştırın."),
    "ar": ("Arabic", "خدمة إضافية مناسبة من قائمة أسعارك الحالية.", "هل تود إضافة خدمة «{service}» إلى موعدك؟", "يمكنني اقتراح خدمة «{service}» في زيارتك القادمة.", "تحقّق من ملاءمة الاقتران للعميل ومن توفر الوقت في الجدول.", "تحقّق من القيود قبل الجمع بين الخدمات.", "راجع الاقتراحات واعتمدها قبل استخدامها.", "اعتمد من 10 إلى 20 اقترانًا ذا أولوية.", "ناقش العروض مع موظفي الاستقبال والمختصين.", "قارن عدد العروض والمشتريات كل أسبوع."),
    "th": ("Thai", "บริการเสริมที่เข้ากันจากรายการราคาปัจจุบันของคุณ", "สนใจเพิ่มบริการ {service} ในการนัดครั้งนี้ไหมคะ", "สำหรับครั้งหน้า ขอแนะนำบริการ {service} ค่ะ", "ตรวจสอบว่าคู่บริการเหมาะกับลูกค้าและมีเวลาในตารางนัดหมาย", "ตรวจสอบข้อจำกัดก่อนจัดบริการร่วมกัน", "ตรวจสอบและอนุมัติคำแนะนำก่อนนำไปใช้", "อนุมัติคู่บริการสำคัญ 10–20 คู่", "หารือเรื่องข้อเสนอกับพนักงานต้อนรับและผู้ให้บริการ", "เปรียบเทียบจำนวนที่เสนอและจำนวนที่ซื้อทุกสัปดาห์"),
    "hy": ("Armenian", "Հիմնական ծառայությանը համապատասխան լրացուցիչ ծառայություն ձեր գնացուցակից։", "Ցանկանո՞ւմ եք այցին ավելացնել «{service}» ծառայությունը։", "Հաջորդ այցի համար կարող եմ առաջարկել «{service}» ծառայությունը։", "Ստուգեք, թե արդյոք համադրությունը հարմար է հաճախորդին և տեղավորվում է ժամանակացույցում։", "Ծառայությունները համատեղելուց առաջ ստուգեք սահմանափակումները։", "Առաջարկներն օգտագործելուց առաջ ստուգեք և հաստատեք դրանք։", "Հաստատեք 10–20 առաջնահերթ զույգ։", "Առաջարկները քննարկեք ադմինիստրատորների և մասնագետների հետ։", "Ամեն շաբաթ համեմատեք առաջարկների ու գնումների քանակը։"),
    "ha": ("Hausa", "Ƙarin aiki daga jerin farashinka wanda ya dace da babban aikin.", "Kana son a ƙara aikin {service} a alƙawarinka?", "A ziyararka ta gaba, zan iya ba da shawarar aikin {service}.", "Duba ko haɗin ya dace da abokin ciniki da lokacin da ke cikin jadawali.", "Duba ƙa’idojin da suka shafi ayyuka kafin ka haɗa su.", "Duba shawarwarin ka amince da su kafin amfani.", "Amince da haɗin ayyuka 10 zuwa 20 masu muhimmanci.", "Tattauna tayin da masu karɓar baƙi da ƙwararrun ma’aikata.", "Kwatanta yawan tayin da sayayya a kowane mako."),
    "kk": ("Kazakh", "Негізгі қызметке сай келетін баға тізіміңіздегі қосымша қызмет.", "Жазбаңызға «{service}» қызметін қосайық па?", "Келесі келгеніңізде «{service}» қызметін ұсына аламын.", "Қызметтер жұбы клиентке сай келетінін және кестеге сыятынын тексеріңіз.", "Қызметтерді бірге ұсынбас бұрын шектеулерді тексеріңіз.", "Ұсыныстарды қолданар алдында тексеріп, бекітіңіз.", "Басымдық берілген 10–20 жұпты бекітіңіз.", "Ұсыныстарды әкімшілермен және мамандармен талқылаңыз.", "Апта сайын ұсыныстар мен сатып алулар санын салыстырыңыз."),
}


def resolve_average_ticket_language(value):
    if isinstance(value, str):
        code = value.strip().lower().replace("_", "-").split("-", 1)[0]
        if code in _FALLBACK_COPY:
            return code
    return "ru"


def average_ticket_fallback_copy(language):
    return _FALLBACK_COPY[resolve_average_ticket_language(language)][1:]


def average_ticket_language_rule(language):
    name = _FALLBACK_COPY[resolve_average_ticket_language(language)][0]
    return (
        f"Write all generated, human-readable text in {name}, including reasons, scripts, "
        "package names and descriptions, risks, and priorities. Preserve source service names "
        "and categories, prices, currencies, IDs, JSON keys, and enum values exactly. "
        "Write natural client-facing scripts appropriate for the requested language."
    )
