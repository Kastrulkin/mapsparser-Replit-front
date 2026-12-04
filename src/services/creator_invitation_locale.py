"""Localized templates for creator invitations prepared for human review."""

_TEMPLATES = {
    # greeting, collaboration opener, terms, question, LocalOS intro, request, follow-up
    "en": ("Hello!", "We’re interested in working with {creator}. We represent {business}.",
           "We can agree on the format, budget, dates and usage rights together.",
           "Would you be open to working with a local business?",
           "At LocalOS, we help local businesses find creators to work with.",
           "Could you share your formats, rates, audience locations, recent reach and the best way to contact you?",
           "If we find a good match, we’ll come back with a brief and discuss the terms with you."),
    "es": ("¡Hola!", "Nos interesa colaborar con {creator}. Representamos a {business}.",
           "Podemos acordar el formato, el presupuesto, las fechas y los derechos de uso.",
           "¿Te interesaría colaborar con un negocio local?",
           "En LocalOS ayudamos a negocios locales a encontrar creadores con quienes colaborar.",
           "¿Puedes compartir tus formatos, tarifas, ubicación de tu público, alcance reciente y una vía de contacto?",
           "Si encontramos un negocio adecuado, te enviaremos una propuesta concreta para hablar de las condiciones."),
    "fr": ("Bonjour !", "Nous aimerions collaborer avec {creator}. Nous représentons {business}.",
           "Nous pouvons convenir ensemble du format, du budget, des dates et des droits d’utilisation.",
           "Une collaboration avec un commerce local vous intéresserait-elle ?",
           "Chez LocalOS, nous aidons les commerces locaux à trouver des créateurs avec qui collaborer.",
           "Pourriez-vous nous indiquer vos formats, tarifs, la localisation de votre public, votre portée récente et le meilleur moyen de vous joindre ?",
           "Si un commerce correspond à votre profil, nous reviendrons avec une proposition pour en discuter."),
    "de": ("Hallo!", "Wir würden gerne mit {creator} zusammenarbeiten. Wir vertreten {business}.",
           "Format, Budget, Termine und Nutzungsrechte können wir gemeinsam vereinbaren.",
           "Hätten Sie Interesse an einer Zusammenarbeit mit einem lokalen Unternehmen?",
           "Wir von LocalOS helfen lokalen Unternehmen, passende Creator für Kooperationen zu finden.",
           "Könnten Sie uns Ihre Formate, Preise, Publikumsregionen, aktuelle Reichweite und einen Kontakt nennen?",
           "Wenn wir ein passendes Unternehmen finden, melden wir uns mit einem konkreten Vorschlag."),
    "el": ("Γεια σας!", "Θα θέλαμε να συνεργαστούμε με το {creator}. Εκπροσωπούμε την επιχείρηση {business}.",
           "Μπορούμε να συμφωνήσουμε τη μορφή, τον προϋπολογισμό, τις ημερομηνίες και τα δικαιώματα χρήσης.",
           "Θα σας ενδιέφερε μια συνεργασία με τοπική επιχείρηση;",
           "Στο LocalOS βοηθάμε τοπικές επιχειρήσεις να βρουν δημιουργούς για συνεργασία.",
           "Μπορείτε να μας πείτε τις μορφές περιεχομένου, τις τιμές, τις περιοχές του κοινού σας, την πρόσφατη απήχηση και πώς να επικοινωνήσουμε μαζί σας;",
           "Αν βρούμε κατάλληλη επιχείρηση, θα επανέλθουμε με συγκεκριμένη πρόταση για να συζητήσουμε τους όρους."),
    "tr": ("Merhaba!", "{creator} ile iş birliği yapmak istiyoruz. {business} adına yazıyoruz.",
           "Formatı, bütçeyi, tarihleri ve kullanım haklarını birlikte kararlaştırabiliriz.",
           "Yerel bir işletmeyle çalışmak ister misiniz?",
           "LocalOS olarak yerel işletmelerin birlikte çalışabilecekleri içerik üreticileri bulmalarına yardımcı oluyoruz.",
           "Formatlarınızı, ücretlerinizi, kitlenizin bulunduğu bölgeleri, son erişim verilerinizi ve iletişim kanalınızı paylaşabilir misiniz?",
           "Uygun bir işletme bulursak somut bir teklifle dönüp koşulları görüşürüz."),
    "ar": ("مرحبًا!", "نرغب في التعاون مع {creator}. نتواصل نيابةً عن {business}.",
           "يمكننا الاتفاق معًا على شكل المحتوى والميزانية والمواعيد وحقوق الاستخدام.",
           "هل يهمّكم التعاون مع نشاط تجاري محلي؟",
           "نساعد في LocalOS الأنشطة التجارية المحلية على العثور على صنّاع محتوى للتعاون معهم.",
           "هل يمكنكم مشاركة أنواع المحتوى والأسعار ومناطق الجمهور ومدى الوصول مؤخرًا وأفضل طريقة للتواصل؟",
           "إذا وجدنا نشاطًا مناسبًا، سنعود إليكم بمقترح محدّد لمناقشة الشروط."),
    "th": ("สวัสดีค่ะ/ครับ", "เราเป็นตัวแทนของ {business} และสนใจร่วมงานกับ {creator}",
           "เราคุยกันได้เรื่องรูปแบบงาน งบประมาณ วันเผยแพร่ และสิทธิ์ในการใช้เนื้อหา",
           "สนใจร่วมงานกับธุรกิจในพื้นที่ไหมคะ/ครับ",
           "LocalOS ช่วยธุรกิจในพื้นที่หาครีเอเตอร์เพื่อร่วมงานกัน",
           "ขอทราบรูปแบบงาน ราคา พื้นที่ของผู้ติดตาม ยอดเข้าถึงล่าสุด และช่องทางที่สะดวกให้ติดต่อได้ไหมคะ/ครับ",
           "ถ้าเจอธุรกิจที่เหมาะกับคุณ เราจะส่งรายละเอียดงานมาให้คุยเงื่อนไขกันค่ะ/ครับ"),
    "hy": ("Բարև ձեզ։", "Մենք ներկայացնում ենք {business} բիզնեսը և ցանկանում ենք համագործակցել {creator} էջի հետ։",
           "Կարող ենք միասին համաձայնեցնել ձևաչափը, բյուջեն, ժամկետներն ու օգտագործման իրավունքները։",
           "Կհետաքրքրի՞ ձեզ համագործակցությունը տեղական բիզնեսի հետ։",
           "LocalOS-ում օգնում ենք տեղական բիզնեսներին գտնել հեղինակների համագործակցության համար։",
           "Կասե՞ք, թե ինչ ձևաչափեր ու գներ ունեք, որտեղ է ձեր լսարանը, ինչ ընդգրկում են ունեցել վերջին հրապարակումները և ինչպես կապվենք ձեզ հետ։",
           "Եթե համապատասխան բիզնես գտնենք, կուղարկենք կոնկրետ առաջարկ և կքննարկենք պայմանները։"),
    "ha": ("Sannu!", "Muna wakiltar {business} kuma muna son yin haɗin gwiwa da {creator}.",
           "Za mu iya tattauna nau’in abin da za a wallafa, kasafi, ranaku da haƙƙin amfani.",
           "Za ka so ka yi haɗin gwiwa da kasuwancin yankinka?",
           "A LocalOS muna taimaka wa kasuwancin gida su sami masu ƙirƙirar abun ciki don haɗin gwiwa.",
           "Za ka iya gaya mana nau’in wallafe-wallafanka, farashi, inda mabiyanka suke, yawan mutanen da ka kai garesu kwanan nan da hanyar tuntuɓarka?",
           "Idan mun sami kasuwancin da ya dace, za mu dawo da takamaiman shawara don tattauna sharuɗɗa."),
    "kk": ("Сәлеметсіз бе!", "Біз {business} атынан жазып отырмыз, {creator} авторымен бірлесіп жұмыс істегіміз келеді.",
           "Форматты, бюджетті, жариялау күндерін және пайдалану құқықтарын бірге келісе аламыз.",
           "Жергілікті кәсіппен бірлесіп жұмыс істеуге қызығасыз ба?",
           "LocalOS-та жергілікті кәсіптерге бірлесіп жұмыс істейтін авторларды табуға көмектесеміз.",
           "Ұсынатын форматтарыңызды, бағаларыңызды, аудиторияңыздың аймағын, соңғы қамту көрсеткіштерін және сізбен байланысу жолын айта аласыз ба?",
           "Сәйкес кәсіп тапсақ, нақты ұсыныспен оралып, шарттарын талқылаймыз."),
}


def localized_creator_invitation(
    language: str, *, creator: str, business: str, localos_sender: bool,
    formats: str, offer: str, goal: str, evidence: str,
) -> list[str] | None:
    locale = language.strip().lower().replace("_", "-").split("-")[0]
    template = _TEMPLATES.get(locale)
    if template is None:
        return None

    greeting, introduction, terms, question, localos_intro, request, follow_up = template
    if localos_sender:
        parts = [greeting, localos_intro, creator, evidence, request, follow_up]
    else:
        parts = [greeting, introduction.format(creator=creator, business=business),
                 evidence, goal, formats, offer, terms, question]
    return [part for part in parts if part]
