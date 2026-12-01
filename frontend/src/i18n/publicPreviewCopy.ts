import type { Language } from "./LanguageContext.logic";

type Preview = {
  maps: readonly [string, string, string, string, string, string, string, string, string, string, string];
  bloggers: readonly [string, string, string, string, string, string, string, string, string, string, string];
  partners: readonly [string, string, string, string, string, string, string, string, string];
};

export const publicPreviewCopy: Record<Exclude<Language, "ru" | "en">, Preview> = {
  es: {
    maps: ["Mapas, reseñas y publicaciones", "Mapas", "Tu negocio", "Cinco estrellas en la ilustración", "Servicios, fotos y contacto", "Reseñas", "Respuesta a un cliente", "¡Gracias por tu reseña! Nos alegra que hayas disfrutado de la visita. ¡Hasta pronto!", "Publicaciones", "Noticias del negocio", "Publica nuevos servicios, ofertas de temporada y promociones en tu ficha."],
    bloggers: ["Selección de creadores y preparación de la campaña", "Un creador graba una cafetería del barrio con el móvil", "Un reportaje sobre tu negocio", "El creador te visita y prepara fotos y vídeos para sus seguidores", "A quién buscamos", "Habla de tu barrio y de tu sector", "Comprobamos dónde está su público con sus estadísticas", "Qué acordamos", "Formato y contenido", "Precio, fechas y condiciones", "Tu negocio → creador local → vecinos"],
    partners: ["Negocios cercanos y ofertas para sus clientes", "Cafetería", "Estudio", "En el mismo barrio", "Recomendaos mutuamente", "Para clientes de la cafetería", "Una ventaja en las clases del estudio", "Para clientes del estudio", "Una oferta de café después de entrenar"],
  },
  fr: {
    maps: ["Cartes, avis et publications", "Cartes", "Votre établissement", "Cinq étoiles sur l’illustration", "Services, photos et coordonnées", "Avis", "Réponse à un client", "Merci pour votre avis ! Nous sommes ravis que votre visite vous ait plu. À bientôt !", "Publications", "Actualités de l’établissement", "Nouveaux services, offres saisonnières et promotions sur votre fiche."],
    bloggers: ["Choix du créateur et préparation de la publication", "Un créateur filme un café du quartier avec son téléphone", "Un reportage sur votre établissement", "Une visite, des photos et des vidéos pour les abonnés", "Qui recherchons-nous ?", "Des créateurs qui parlent de votre quartier et de votre activité", "Nous vérifions où se trouve leur public grâce aux statistiques", "Ce que nous définissons ensemble", "Format et contenu", "Prix, calendrier et conditions", "Votre établissement → créateur local → habitants du quartier"],
    partners: ["Commerces voisins et offres pour leurs clients", "Café", "Studio", "Dans le même quartier", "Recommandez-vous mutuellement", "Pour les clients du café", "Un avantage sur les cours du studio", "Pour les clients du studio", "Une offre café après l’entraînement"],
  },
  de: {
    maps: ["Karten, Bewertungen und Beiträge", "Karten", "Ihr Betrieb", "Fünf Sterne in der Abbildung", "Leistungen, Fotos und Kontaktdaten", "Bewertungen", "Antwort an einen Kunden", "Danke für Ihre Bewertung! Schön, dass es Ihnen bei uns gefallen hat. Bis bald!", "Beiträge", "Neues aus dem Betrieb", "Neue Leistungen, saisonale Angebote und Aktionen direkt im Eintrag."],
    bloggers: ["Creator-Auswahl und Vorbereitung des Beitrags", "Ein Creator filmt ein Café mit dem Handy", "Ein Beitrag über Ihren Betrieb", "Ein Besuch mit Fotos und Videos für die Follower", "Wen wir suchen", "Creator, die über Ihre Gegend und Ihr Thema berichten", "Wir prüfen anhand der Statistiken, wo die Follower leben", "Was wir abstimmen", "Format und Inhalt der Werbung", "Preis, Termin und Konditionen", "Ihr Betrieb → lokale Creator → Menschen aus der Gegend"],
    partners: ["Benachbarte Betriebe und Angebote für ihre Kunden", "Café", "Studio", "Im selben Viertel", "Empfehlen Sie sich gegenseitig", "Für Café-Gäste", "Ein Vorteil bei Studiokursen", "Für Studiokunden", "Ein Kaffeeangebot nach dem Training"],
  },
  kk: {
    maps: ["Карталар, пікірлер және жарияланымдар", "Карталар", "Сіздің бизнесіңіз", "Суреттегі бес жұлдыз", "Қызметтер, фотолар және байланыс деректері", "Пікірлер", "Клиентке жауап", "Пікіріңізге рақмет! Қызметіміз ұнағанына қуаныштымыз. Тағы да күтеміз!", "Жарияланымдар", "Компания жаңалықтары", "Жаңа қызметтерді, маусымдық ұсыныстар мен акцияларды парақшада жариялаңыз."],
    bloggers: ["Блогерді таңдау және жарнаманы дайындау", "Блогер жергілікті кофехананы телефонға түсіріп жатыр", "Бизнесіңіз туралы шолу", "Блогер қонаққа келіп, жазылушыларына фото мен видео түсіреді", "Кімді іздейміз?", "Ауданыңыз бен қызметіңіз туралы жазатын блогерді", "Оқырмандарының қайда тұратынын статистикадан тексереміз", "Нені келісеміз?", "Жарнаманың түрі мен мазмұны", "Бағасы, мерзімі және жариялау шарттары", "Бизнесіңіз → жергілікті блогер → аудан тұрғындары"],
    partners: ["Көрші компаниялар мен клиенттерге арналған ұсыныстар", "Кофехана", "Студия", "Бір ауданда", "Бір-біріңізді ұсыныңыз", "Кофехана қонақтарына", "Студиядағы сабаққа бонус", "Студия клиенттеріне", "Жаттығудан кейін кофеге арнайы ұсыныс"],
  },
  tr: {
    maps: ["Haritalar, yorumlar ve paylaşımlar", "Haritalar", "İşletmeniz", "Görselde beş yıldız", "Hizmetler, fotoğraflar ve iletişim bilgileri", "Yorumlar", "Müşteriye yanıt", "Yorumunuz için teşekkürler! Ziyaretinizden memnun kalmanıza sevindik. Yine bekleriz!", "Paylaşımlar", "İşletmeden haberler", "Yeni hizmetler, sezonluk fırsatlar ve kampanyalar profilinizde."],
    bloggers: ["İçerik üreticisi seçimi ve reklam hazırlığı", "Bir içerik üreticisi yerel bir kafeyi telefonla çekiyor", "İşletmenizi tanıtan bir paylaşım", "Ziyaret, takipçiler için fotoğraf ve video", "Kimi arıyoruz?", "Bölgeniz ve sektörünüz hakkında paylaşım yapan üreticileri", "Takipçilerin konumunu istatistiklerden kontrol ederiz", "Neleri kararlaştırıyoruz?", "Reklamın biçimi ve içeriği", "Ücret, tarih ve yayın koşulları", "İşletmeniz → yerel içerik üreticisi → mahalle sakinleri"],
    partners: ["Komşu işletmeler ve müşterilerine özel teklifler", "Kafe", "Stüdyo", "Aynı mahallede", "Birbirinizi tavsiye edin", "Kafenin müşterilerine", "Stüdyo derslerinde avantaj", "Stüdyonun müşterilerine", "Antrenman sonrası kahve teklifi"],
  },
  el: {
    maps: ["Χάρτες, κριτικές και δημοσιεύσεις", "Χάρτες", "Η επιχείρησή σας", "Πέντε αστέρια στην εικόνα", "Υπηρεσίες, φωτογραφίες και στοιχεία επικοινωνίας", "Κριτικές", "Απάντηση σε πελάτη", "Ευχαριστούμε για την κριτική! Χαιρόμαστε που σας άρεσε η επίσκεψη. Τα λέμε σύντομα!", "Δημοσιεύσεις", "Νέα της επιχείρησης", "Νέες υπηρεσίες, εποχικές προσφορές και προωθητικές ενέργειες στην καταχώρισή σας."],
    bloggers: ["Επιλογή δημιουργού και προετοιμασία προβολής", "Ένας δημιουργός βιντεοσκοπεί ένα τοπικό καφέ με το κινητό του", "Ένα αφιέρωμα στην επιχείρησή σας", "Επίσκεψη του δημιουργού, φωτογραφίες και βίντεο για τους ακολούθους", "Ποιον ψάχνουμε", "Δημιουργούς που καλύπτουν την περιοχή και τον κλάδο σας", "Ελέγχουμε από τα στατιστικά πού βρίσκεται το κοινό τους", "Τι συμφωνούμε", "Μορφή και περιεχόμενο", "Τιμή, χρόνος και όροι δημοσίευσης", "Η επιχείρησή σας → τοπικός δημιουργός → κάτοικοι της περιοχής"],
    partners: ["Γειτονικές επιχειρήσεις και προσφορές για τους πελάτες τους", "Καφέ", "Στούντιο", "Στην ίδια γειτονιά", "Συστήστε ο ένας τον άλλο", "Για τους πελάτες του καφέ", "Προνόμιο στα μαθήματα του στούντιο", "Για τους πελάτες του στούντιο", "Προσφορά για καφέ μετά την προπόνηση"],
  },
  ar: {
    maps: ["الخرائط والتقييمات والمنشورات", "الخرائط", "نشاطك", "خمس نجوم في الرسم", "الخدمات والصور وبيانات الاتصال", "التقييمات", "ردّ على عميل", "شكرًا على تقييمك! سعدنا بأن الزيارة أعجبتك. نراك قريبًا!", "المنشورات", "أخبار النشاط", "أضف الخدمات الجديدة والعروض الموسمية إلى صفحة نشاطك."],
    bloggers: ["اختيار صانع المحتوى وتجهيز الإعلان", "صانع محتوى يصوّر مقهى محليًا بهاتفه", "تغطية لنشاطك", "زيارة من صانع المحتوى وصور ومقاطع لمتابعيه", "عمّن نبحث؟", "صنّاع محتوى يتناولون منطقتك ومجالك", "نتحقق من مواقع المتابعين من خلال الإحصاءات", "ما الذي نتفق عليه؟", "شكل الإعلان ومحتواه", "السعر والموعد وشروط النشر", "نشاطك ← صانع محتوى محلي ← سكان المنطقة"],
    partners: ["أنشطة متجاورة وعروض لعملائها", "مقهى", "استوديو", "في الحي نفسه", "أوصوا ببعضكم لبعض", "لزوّار المقهى", "ميزة على حصص الاستوديو", "لعملاء الاستوديو", "عرض قهوة بعد التمرين"],
  },
  ha: {
    maps: ["Taswira, ra’ayoyi da rubuce-rubuce", "Taswira", "Kasuwancinka", "Taurari biyar a hoton", "Hidimomi, hotuna da bayanan tuntuɓa", "Ra’ayoyin kwastomomi", "Amsa ga kwastoma", "Mun gode da ra’ayinka! Mun ji daɗin cewa ziyarar ta yi maka daɗi. Sai mun sake ganinka!", "Wallafe-wallafe", "Labaran kasuwanci", "Sabbin hidimomi da tayin lokaci suna bayyana a shafin kasuwancinka."],
    bloggers: ["Zaɓen mai ƙirƙirar abun ciki da shirya talla", "Mai ƙirƙirar abun ciki yana ɗaukar bidiyon gidan kofi da waya", "Labarin kasuwancinka", "Ziyara, hotuna da bidiyo ga mabiya", "Wa muke nema?", "Masu wallafawa game da yankinka da irin hidimarka", "Muna duba alkaluma don gano inda mabiyansu suke", "Me za mu amince a kai?", "Nau’in talla da abin da za a wallafa", "Farashi, lokaci da sharuɗɗan wallafawa", "Kasuwancinka → mai wallafawa na yankin → mazauna yankin"],
    partners: ["Kasuwancin maƙwabta da tayi ga kwastomominsu", "Gidan kofi", "Wurin motsa jiki", "A unguwa ɗaya", "Ku tallata juna", "Ga baƙin gidan kofi", "Wata gata a kuɗin horo", "Ga masu zuwa motsa jiki", "Tayin kofi bayan horo"],
  },
  hy: {
    maps: ["Քարտեզներ, կարծիքներ և հրապարակումներ", "Քարտեզներ", "Ձեր բիզնեսը", "Հինգ աստղ պատկերում", "Ծառայություններ, լուսանկարներ և կոնտակտներ", "Կարծիքներ", "Պատասխան հաճախորդին", "Շնորհակալություն կարծիքի համար։ Ուրախ ենք, որ այցը ձեզ դուր եկավ։ Կսպասենք նորից։", "Հրապարակումներ", "Ընկերության նորություններ", "Նոր ծառայություններն ու սեզոնային առաջարկները հրապարակեք ձեր բիզնեսի էջում։"],
    bloggers: ["Բլոգերի ընտրություն և գովազդի նախապատրաստում", "Բլոգերը հեռախոսով նկարահանում է տեղական սրճարանը", "Ակնարկ ձեր բիզնեսի մասին", "Բլոգերի այց, լուսանկարներ և տեսանյութեր հետևորդների համար", "Ո՞ւմ ենք փնտրում", "Ձեր թաղամասի և ոլորտի մասին գրող բլոգերների", "Վիճակագրությամբ ստուգում ենք, թե որտեղ են հետևորդները", "Ի՞նչ ենք համաձայնեցնում", "Գովազդի ձևաչափն ու բովանդակությունը", "Գինը, ժամկետներն ու հրապարակման պայմանները", "Ձեր բիզնեսը → տեղական բլոգեր → թաղամասի բնակիչներ"],
    partners: ["Հարևան բիզնեսներ և առաջարկներ նրանց հաճախորդներին", "Սրճարան", "Ստուդիա", "Նույն թաղամասում", "Խորհուրդ տվեք միմյանց", "Սրճարանի այցելուներին", "Արտոնություն ստուդիայի դասերի համար", "Ստուդիայի հաճախորդներին", "Սուրճի հատուկ առաջարկ մարզումից հետո"],
  },
  th: {
    maps: ["แผนที่ รีวิว และโพสต์", "แผนที่", "ธุรกิจของคุณ", "ห้าดาวในภาพประกอบ", "บริการ รูปภาพ และช่องทางติดต่อ", "รีวิว", "คำตอบถึงลูกค้า", "ขอบคุณสำหรับรีวิวนะคะ ดีใจที่คุณชอบบริการ แล้วแวะมาอีกนะคะ", "โพสต์", "ข่าวของร้าน", "ประกาศบริการใหม่ ข้อเสนอตามฤดูกาล และโปรโมชันบนหน้าธุรกิจ"],
    bloggers: ["คัดครีเอเตอร์และเตรียมโพสต์", "ครีเอเตอร์ใช้มือถือถ่ายวิดีโอในคาเฟ่ย่านนี้", "รีวิวธุรกิจของคุณ", "ครีเอเตอร์มาเยี่ยมร้านและถ่ายรูปกับวิดีโอให้ผู้ติดตามดู", "เราหาใคร", "คนที่ทำเนื้อหาเกี่ยวกับย่านและธุรกิจประเภทเดียวกับคุณ", "เราดูจากสถิติว่าผู้ติดตามอยู่ที่ไหน", "เรื่องที่ต้องตกลงกัน", "รูปแบบและเนื้อหาโฆษณา", "ราคา วันลงโพสต์ และเงื่อนไข", "ธุรกิจของคุณ → ครีเอเตอร์ในพื้นที่ → คนในย่าน"],
    partners: ["ร้านใกล้กันและข้อเสนอให้ลูกค้าของทั้งสองร้าน", "คาเฟ่", "สตูดิโอ", "อยู่ในย่านเดียวกัน", "ช่วยแนะนำลูกค้าให้กัน", "สำหรับลูกค้าคาเฟ่", "สิทธิพิเศษสำหรับคลาสที่สตูดิโอ", "สำหรับลูกค้าสตูดิโอ", "โปรกาแฟหลังออกกำลังกาย"],
  },
};
