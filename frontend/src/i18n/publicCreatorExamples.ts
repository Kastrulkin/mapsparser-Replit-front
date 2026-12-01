import type { Language } from "./LanguageContext.logic";

type Entry = readonly [title: string, text: string];
type CreatorExamples = readonly [Entry, Entry, Entry, note: string, message: string];

export const publicCreatorExamples: Record<Exclude<Language, "ru" | "en">, CreatorExamples> = {
  es: [
    ["Guía del barrio", "Recomienda sitios a los que se llega a pie. En una reseña puede enseñar cómo es la visita y cómo llegar."],
    ["Creador que habla de ejercicio", "Publica sobre entrenamiento y recuperación. En una primera visita puede explicar a quién le vendría bien el servicio después de entrenar."],
    ["Comunidad del barrio", "Comparte noticias y ofertas para vecinos. Podemos preparar una oferta para que sus seguidores prueben el servicio."],
    "Antes de publicar, comprobamos dónde vive el público de cada creador seleccionado.",
    "¡Hola! En tu guía aparecen varios sitios cerca de nuestro estudio. Nos gustaría invitarte a un masaje de espalda para que puedas enseñar cómo es la visita y cómo llegar. ¿Nos envías tus condiciones de publicación y las estadísticas de tu audiencia por ciudad?",
  ],
  fr: [
    ["Guide du quartier", "Présente des lieux accessibles à pied. Un retour d’expérience peut montrer comment se passe la visite et comment venir."],
    ["Créateur qui parle de sport", "Publie sur l’entraînement et la récupération. Une première visite peut montrer à qui ce service peut convenir après une séance."],
    ["Communauté de quartier", "Partage les nouvelles et les offres du quartier. Nous pouvons préparer une offre de première visite pour ses abonnés."],
    "Avant toute publication, nous vérifions où se trouve le public des créateurs retenus.",
    "Bonjour ! Votre guide présente plusieurs adresses près de notre studio. Nous aimerions vous inviter à un massage du dos. Vous pourriez montrer à vos lecteurs comment se passe une visite et comment venir. Pourriez-vous nous envoyer vos conditions de publication et vos statistiques d’audience par ville ?",
  ],
  de: [
    ["Stadtteil-Guide", "Stellt Orte vor, die zu Fuß erreichbar sind. Ein Erfahrungsbericht kann zeigen, wie ein Besuch abläuft und wie man hinkommt."],
    ["Creator mit Schwerpunkt Training", "Schreibt über Bewegung und Regeneration. Bei einem ersten Besuch kann er zeigen, für wen die Leistung nach dem Sport sinnvoll ist."],
    ["Nachbarschafts-Community", "Teilt Neuigkeiten und Angebote für Anwohner. Für die Follower können wir ein Angebot für den ersten Besuch vorbereiten."],
    "Vor der Veröffentlichung prüfen wir, wo das Publikum der ausgewählten Creator lebt.",
    "Hallo! In Ihrem Guide empfehlen Sie einige Orte in der Nähe unseres Studios. Wir möchten Sie zu einer Rückenmassage einladen. So können Sie Ihren Lesern zeigen, wie der Besuch abläuft und wie man uns findet. Können Sie uns Ihre Konditionen und die Zielgruppendaten nach Städten schicken?",
  ],
  kk: [
    ["Аудан туралы жолсілтеме авторы", "Жаяу баруға болатын жерлер туралы жазады. Шолуда қызметтің қалай өтетінін және студияға қалай жетуге болатынын көрсете алады."],
    ["Жаттығу туралы блогер", "Жаттығу және одан кейін қалпына келу туралы жазады. Алғашқы визитте бұл қызметтің жаттығудан кейін кімге пайдалы болуы мүмкін екенін түсіндіре алады."],
    ["Аудан тұрғындарының қауымдастығы", "Жергілікті жаңалықтар мен ұсыныстарды бөліседі. Жазылушыларына алғашқы визитке арнайы ұсыныс дайындауға болады."],
    "Жарнама шықпай тұрып іріктелген блогерлердің оқырмандары қайда тұратынын тексереміз.",
    "Сәлеметсіз бе! Жолсілтемеңізде студиямызға жақын бірнеше жерді ұсыныпсыз. Сізді арқа массажына шақырғымыз келеді. Оқырмандарыңызға массаждың қалай өтетінін және бізге қалай жетуге болатынын көрсете аласыз. Жарнама шарттарын және аудиторияңыздың қалалар бойынша статистикасын жібере аласыз ба?",
  ],
  tr: [
    ["Mahalle rehberi", "Yürüyerek gidilebilecek yerleri tanıtır. Bir deneyim paylaşımında ziyaretin nasıl geçtiğini ve stüdyoya nasıl ulaşılacağını gösterebilir."],
    ["Spor üzerine içerik üreten biri", "Antrenman ve toparlanma hakkında yazıyor. İlk ziyarette, antrenmandan sonra hizmetin kimlere uygun olabileceğini anlatabilir."],
    ["Mahalle topluluğu", "Mahalle sakinleri için haber ve fırsatlar paylaşır. Takipçileri için ilk ziyarete özel bir teklif hazırlayabiliriz."],
    "Yayımdan önce seçtiğimiz içerik üreticilerinin takipçilerinin nerede yaşadığını kontrol ederiz.",
    "Merhaba! Rehberinizde stüdyomuza yakın pek çok yer var. Sizi sırt masajına davet etmek isteriz. Okurlarınıza seansın nasıl geçtiğini ve bize nasıl ulaşabileceklerini gösterebilirsiniz. Yayın koşullarınızı ve takipçi istatistiklerinizi şehirlere göre paylaşabilir misiniz?",
  ],
  el: [
    ["Οδηγός της γειτονιάς", "Παρουσιάζει μέρη που προσεγγίζονται με τα πόδια. Μια κριτική μπορεί να δείξει πώς είναι η επίσκεψη και πώς θα φτάσουν εκεί οι αναγνώστες."],
    ["Δημιουργός με θέμα την άσκηση", "Γράφει για προπόνηση και αποκατάσταση. Με μια πρώτη επίσκεψη μπορεί να δείξει σε ποιους ταιριάζει η υπηρεσία μετά την άσκηση."],
    ["Κοινότητα της γειτονιάς", "Μοιράζεται νέα και προσφορές για τους κατοίκους. Μπορούμε να ετοιμάσουμε προσφορά πρώτης επίσκεψης για τους ακολούθους."],
    "Πριν από τη δημοσίευση ελέγχουμε πού βρίσκεται το κοινό των δημιουργών που επιλέξαμε.",
    "Γεια σας! Ο οδηγός σας παρουσιάζει πολλά μέρη κοντά στο στούντιό μας. Θα θέλαμε να σας καλέσουμε για ένα μασάζ πλάτης, ώστε να δείξετε στους αναγνώστες πώς είναι η επίσκεψη και πώς θα μας βρουν. Μπορείτε να μας στείλετε τους όρους δημοσίευσης και τα στοιχεία του κοινού σας ανά πόλη;",
  ],
  ar: [
    ["دليل الحي", "يعرّف الناس بأماكن يمكن الوصول إليها سيرًا. وقد تبيّن المراجعة للقراء كيف تجري الزيارة وكيف يصلون إلى الاستوديو."],
    ["صانع محتوى عن الرياضة", "يكتب عن التمرين والتعافي. يمكنه أن يوضح بعد زيارته الأولى لمن قد تلائم هذه الخدمة بعد التمرين."],
    ["مجتمع الحي", "يشارك الأخبار والعروض مع سكان المنطقة. يمكننا إعداد عرض للزيارة الأولى لمتابعيه."],
    "نتحقق من مواقع جمهور صنّاع المحتوى المختارين قبل النشر.",
    "مرحبًا! يضم دليلك أماكن كثيرة بالقرب من استوديو التدليك لدينا. نود دعوتك لتجربة تدليك الظهر، لتعرّف القرّاء بما يحدث أثناء الزيارة وكيف يصلون إلينا. هل يمكنك إرسال شروط النشر وإحصاءات جمهورك بحسب المدينة؟",
  ],
  ha: [
    ["Jagoran unguwa", "Yana nuna wuraren da za a iya zuwa da ƙafa. Rahoton ziyarar zai iya bayyana yadda ake samun hidimar da yadda ake isa wurin."],
    ["Mai wallafawa game da motsa jiki", "Yana rubutu game da horo da murmurewa. Ziyarar farko na iya nuna wa mabiyansa waɗanda hidimar za ta amfana bayan horo."],
    ["Ƙungiyar mazauna unguwa", "Tana raba labarai da tayi ga mazauna yankin. Za mu iya shirya tayin ziyarar farko ga mabiyanta."],
    "Kafin wallafa talla, muna duba inda mabiyan waɗanda muka zaɓa suke.",
    "Sannu! Jagoranku ya ambaci wurare da yawa kusa da ɗakin tausarmu. Muna son gayyatarku don tausar baya, domin ku nuna wa masu karatu yadda ziyarar take da yadda za su same mu. Za ku iya aiko mana da sharuɗɗan wallafawa da alkaluman mabiyanku bisa birni?",
  ],
  hy: [
    ["Թաղամասի ուղեցույցի հեղինակ", "Պատմում է ոտքով հասանելի վայրերի մասին։ Կարծիքում կարող է ցույց տալ, թե ինչպես է անցնում այցը և ինչպես հասնել ստուդիա։"],
    ["Մարզումների մասին գրող բլոգեր", "Գրում է մարզումների և վերականգնման մասին։ Առաջին այցից հետո կարող է պատմել՝ ում կհամապատասխանի ծառայությունը մարզումից հետո։"],
    ["Թաղամասի համայնք", "Կիսվում է նորություններով և առաջարկներով թաղամասի բնակիչների համար։ Հետևորդներին կարող ենք հատուկ առաջարկ անել առաջին այցի համար։"],
    "Հրապարակումից առաջ ստուգում ենք, թե որտեղ են ապրում ընտրված բլոգերների հետևորդները։",
    "Բարև ձեզ։ Ձեր ուղեցույցում մեր ստուդիայի մոտ շատ վայրեր եք ներկայացրել։ Ցանկանում ենք հրավիրել ձեզ մեջքի մերսման, որպեսզի ընթերցողներին ցույց տաք՝ ինչպես է անցնում այցը և ինչպես գտնել մեզ։ Կուղարկե՞ք հրապարակման պայմաններն ու լսարանի վիճակագրությունն ըստ քաղաքների։",
  ],
  th: [
    ["คนทำไกด์แนะนำย่าน", "แนะนำสถานที่ที่เดินไปได้ รีวิวอาจพาผู้อ่านดูว่ามาใช้บริการอย่างไรและเดินทางมาทางไหน"],
    ["ครีเอเตอร์สายออกกำลังกาย", "ทำเนื้อหาเรื่องการฝึกและการฟื้นตัว การลองใช้บริการครั้งแรกอาจช่วยอธิบายว่าเหมาะกับใครหลังออกกำลังกาย"],
    ["ชุมชนในละแวกเดียวกัน", "แชร์ข่าวและโปรโมชันให้คนในพื้นที่ เราอาจทำข้อเสนอสำหรับผู้ติดตามที่มาใช้บริการครั้งแรก"],
    "ก่อนลงโฆษณา เราตรวจว่าผู้ติดตามของครีเอเตอร์ที่เลือกอยู่พื้นที่ไหน",
    "สวัสดีค่ะ ในไกด์ของคุณมีหลายร้านใกล้สตูดิโอของเรา อยากชวนคุณมาลองนวดหลัง จะได้เล่าให้ผู้อ่านฟังว่ามาใช้บริการอย่างไรและเดินทางมาทางไหน รบกวนส่งเงื่อนไขการลงโพสต์และสถิติผู้ติดตามแยกตามเมืองให้หน่อยได้ไหมคะ",
  ],
};
