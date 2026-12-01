import type { Language } from "./LanguageContext.logic";

type Entry = readonly [title: string, text: string];
type Examples = readonly [Entry, Entry, Entry, Entry];

export const publicMapsExamples: Record<Exclude<Language, "ru" | "en">, Examples> = {
  es: [
    ["Presentación de la ficha", "Estudio de masajes · Categoría «Masajes» · Horario, foto de la entrada y datos para reservar."],
    ["Descripción del servicio para buscadores", "Masaje de espalda en el estudio. Al reservar, te indicaremos la duración, el precio y los horarios disponibles."],
    ["Publicación en la ficha", "¿Quieres un masaje de espalda esta semana? Escríbenos desde la ficha y te ayudamos a encontrar un horario."],
    ["Respuesta a una reseña", "¡Gracias por tu reseña! Nos alegra que hayas disfrutado de la visita. ¡Hasta la próxima!"],
  ],
  fr: [
    ["Présentation de la fiche", "Studio de massage · Catégorie « Massage » · Horaires, photo de l’entrée et coordonnées pour réserver."],
    ["Description du service pour la recherche", "Massage du dos en studio. Lors de la réservation, l’accueil vous renseigne sur la durée, le tarif et les créneaux disponibles."],
    ["Publication sur la fiche", "Envie d’un massage du dos cette semaine ? Écrivez-nous depuis la fiche et nous trouverons un créneau qui vous convient."],
    ["Réponse à un avis", "Merci pour votre avis ! Nous sommes ravis que votre visite vous ait plu. À bientôt !"],
  ],
  de: [
    ["Darstellung des Eintrags", "Massagestudio · Kategorie „Massage“ · Öffnungszeiten, Foto vom Eingang und Kontakt für Buchungen."],
    ["Leistungsbeschreibung für die Suche", "Rückenmassage im Studio. Bei der Buchung erfahren Sie, wie lange die Behandlung dauert, was sie kostet und welche Termine frei sind."],
    ["Beitrag im Karteneintrag", "Lust auf eine Rückenmassage diese Woche? Schreiben Sie uns über den Eintrag. Wir finden einen passenden Termin."],
    ["Antwort auf eine Bewertung", "Danke für Ihre Bewertung! Schön, dass es Ihnen bei uns gefallen hat. Bis zum nächsten Mal!"],
  ],
  kk: [
    ["Картадағы парақшаны рәсімдеу", "Массаж студиясы · «Массаж» санаты · Жұмыс уақыты, кіреберістің фотосы және жазылуға арналған байланыс деректері."],
    ["Іздеуге арналған қызмет сипаттамасы", "Студияда арқаға массаж жасаймыз. Жазылған кезде әкімші сеанс ұзақтығын, бағасын және бос уақыттарды айтады."],
    ["Парақшадағы жарияланым", "Осы аптада арқа массажына жазылғыңыз келе ме? Картадағы парақшамыз арқылы жазыңыз. Ыңғайлы уақыт табамыз."],
    ["Пікірге жауап", "Пікіріңізге рақмет! Қызметіміз ұнағанына қуаныштымыз. Тағы да күтеміз!"],
  ],
  tr: [
    ["Harita profilinin düzeni", "Masaj stüdyosu · Masaj kategorisi · Çalışma saatleri, giriş fotoğrafı ve randevu için iletişim bilgileri."],
    ["Aramaya uygun hizmet açıklaması", "Stüdyoda sırt masajı. Randevu alırken ekibimiz seans süresini, ücreti ve uygun saatleri söyler."],
    ["Profilde paylaşım", "Bu hafta sırt masajı yaptırmak ister misiniz? Profil üzerinden yazın, size uygun bir saat bulalım."],
    ["Yoruma yanıt", "Yorumunuz için teşekkürler! Ziyaretinizden memnun kalmanıza sevindik. Yine bekleriz!"],
  ],
  el: [
    ["Παρουσίαση της καταχώρισης", "Στούντιο μασάζ · Κατηγορία «Μασάζ» · Ωράριο, φωτογραφία εισόδου και στοιχεία επικοινωνίας για κρατήσεις."],
    ["Περιγραφή υπηρεσίας για την αναζήτηση", "Μασάζ πλάτης στο στούντιο. Όταν κλείσετε ραντεβού, η υποδοχή θα σας ενημερώσει για τη διάρκεια, την τιμή και τις διαθέσιμες ώρες."],
    ["Δημοσίευση στην καταχώριση", "Θέλετε μασάζ πλάτης αυτή την εβδομάδα; Στείλτε μας μήνυμα από την καταχώριση για να βρούμε ώρα που σας βολεύει."],
    ["Απάντηση σε κριτική", "Ευχαριστούμε για την κριτική! Χαιρόμαστε που σας άρεσε η επίσκεψη. Θα χαρούμε να σας ξαναδούμε."],
  ],
  ar: [
    ["عرض صفحة النشاط", "استوديو تدليك · فئة «التدليك» · ساعات العمل وصورة المدخل وبيانات التواصل للحجز."],
    ["وصف الخدمة لنتائج البحث", "جلسة تدليك للظهر في الاستوديو. عند الحجز، يخبرك موظف الاستقبال بمدة الجلسة وسعرها والمواعيد المتاحة."],
    ["منشور على صفحة النشاط", "هل ترغب في جلسة تدليك للظهر هذا الأسبوع؟ راسلنا عبر صفحة النشاط وسنساعدك في اختيار موعد مناسب."],
    ["رد على تقييم", "شكرًا على تقييمك! سعدنا بأن الزيارة أعجبتك. ننتظر زيارتك القادمة."],
  ],
  ha: [
    ["Yadda shafin kasuwanci yake", "Wurin tausa · Rukunin «Tausa» · Lokutan aiki, hoton ƙofar shiga da bayanan tuntuɓa don yin ajiya."],
    ["Bayanin hidima don bincike", "Tausar baya a ɗakin tausa. Idan ka nemi lokaci, ma’aikacinmu zai gaya maka tsawon zaman, farashi da lokutan da ake da su."],
    ["Saƙo a shafin kasuwanci", "Kana son a yi maka tausar baya a wannan makon? Aiko mana da saƙo ta shafin, mu taimaka maka ka sami lokacin da ya dace."],
    ["Amsa ga ra’ayin kwastoma", "Mun gode da ra’ayinka! Mun ji daɗi cewa ka ji daɗin ziyarar. Muna sa ran sake ganin ka."],
  ],
  hy: [
    ["Քարտեզում էջի ձևավորում", "Մերսման ստուդիա · «Մերսում» կատեգորիա · Աշխատանքային ժամեր, մուտքի լուսանկար և ամրագրման կոնտակտներ։"],
    ["Ծառայության նկարագրություն որոնման համար", "Մեջքի մերսում ստուդիայում։ Ամրագրելիս ադմինիստրատորը կասի սեանսի տևողությունը, գինը և ազատ ժամերը։"],
    ["Հրապարակում բիզնեսի էջում", "Ցանկանո՞ւմ եք այս շաբաթ մեջքի մերսման գալ։ Գրեք մեզ քարտեզի էջից, և կօգնենք հարմար ժամ գտնել։"],
    ["Կարծիքի պատասխան", "Շնորհակալություն կարծիքի համար։ Ուրախ ենք, որ այցը ձեզ դուր եկավ։ Կսպասենք նորից։"],
  ],
  th: [
    ["ข้อมูลบนหน้าธุรกิจ", "ร้านนวด · หมวดหมู่ «นวด» · เวลาเปิดปิด รูปทางเข้า และช่องทางจอง"],
    ["คำอธิบายบริการสำหรับการค้นหา", "บริการนวดหลังที่ร้าน ตอนจองพนักงานจะแจ้งระยะเวลานวด ราคา และเวลาที่ยังว่าง"],
    ["โพสต์บนหน้าธุรกิจ", "อยากนวดหลังสัปดาห์นี้ไหม? ส่งข้อความมาทางหน้าร้านบนแผนที่ เราช่วยหาเวลาที่สะดวกให้ได้"],
    ["ตอบรีวิว", "ขอบคุณสำหรับรีวิวนะคะ ดีใจที่คุณชอบบริการ แล้วแวะมาอีกนะคะ"],
  ],
};
