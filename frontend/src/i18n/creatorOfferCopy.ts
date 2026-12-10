import type { Language } from './LanguageContext.logic';

const statusKeys = [
  'available', 'interested', 'needs_details', 'selected', 'not_selected', 'expired',
  'invited', 'negotiating', 'agreed', 'awaiting_content', 'published', 'measuring',
  'completed', 'declined',
];

type OfferCopy = readonly [
  listHint: string, locationHint: string, newOffer: string, interested: string,
  detailsRequested: string, selected: string, closed: string, expired: string,
  awaitingReply: string, negotiating: string, agreed: string, active: string,
  published: string, measuring: string, completed: string, declined: string,
];

export const creatorOfferCopy: Record<Language, OfferCopy> = {
  ru: ['Откройте предложение, чтобы увидеть все условия и ответить.', 'Место указано в условиях', 'Новое', 'Вы откликнулись', 'Детали запрошены', 'Вас выбрал LocalOS', 'Набор закрыт', 'Срок истёк', 'Ждёт ответа', 'Переговоры', 'Согласовано', 'В работе', 'Опубликовано', 'Собираем результаты', 'Завершено', 'Отклонено'],
  en: ['Open an offer to see the terms and respond.', 'See terms for location', 'New', 'You expressed interest', 'Details requested', 'LocalOS selected you', 'Applications closed', 'Expired', 'Awaiting reply', 'In discussion', 'Agreed', 'In progress', 'Published', 'Tracking results', 'Completed', 'Declined'],
  es: ['Abre una propuesta para ver las condiciones y responder.', 'Consulta la ubicación en las condiciones', 'Nueva', 'Mostraste interés', 'Detalles solicitados', 'LocalOS te ha seleccionado', 'Convocatoria cerrada', 'Caducada', 'Pendiente de respuesta', 'En negociación', 'Acordada', 'En curso', 'Publicada', 'Midiendo resultados', 'Finalizada', 'Rechazada'],
  fr: ['Ouvrez une proposition pour consulter les conditions et répondre.', 'Lieu indiqué dans les conditions', 'Nouvelle', 'Vous avez manifesté votre intérêt', 'Précisions demandées', 'LocalOS vous a sélectionné', 'Candidatures closes', 'Expirée', 'En attente de réponse', 'En discussion', 'Accord conclu', 'En cours', 'Publiée', 'Suivi des résultats', 'Terminée', 'Refusée'],
  de: ['Öffnen Sie ein Angebot, um die Bedingungen zu lesen und zu antworten.', 'Ort steht in den Bedingungen', 'Neu', 'Interesse bekundet', 'Details angefragt', 'LocalOS hat Sie ausgewählt', 'Bewerbung geschlossen', 'Abgelaufen', 'Antwort steht aus', 'In Verhandlung', 'Vereinbart', 'In Arbeit', 'Veröffentlicht', 'Ergebnisse werden erfasst', 'Abgeschlossen', 'Abgelehnt'],
  el: ['Ανοίξτε μια πρόταση για να δείτε τους όρους και να απαντήσετε.', 'Ο τόπος αναφέρεται στους όρους', 'Νέα', 'Δείξατε ενδιαφέρον', 'Ζητήθηκαν λεπτομέρειες', 'Σας επέλεξε το LocalOS', 'Οι αιτήσεις έκλεισαν', 'Έληξε', 'Αναμονή απάντησης', 'Σε συζήτηση', 'Συμφωνήθηκε', 'Σε εξέλιξη', 'Δημοσιεύτηκε', 'Μέτρηση αποτελεσμάτων', 'Ολοκληρώθηκε', 'Απορρίφθηκε'],
  tr: ['Koşulları görmek ve yanıt vermek için bir teklifi açın.', 'Konum için koşullara bakın', 'Yeni', 'İlginizi belirttiniz', 'Ayrıntılar istendi', 'LocalOS sizi seçti', 'Başvurular kapandı', 'Süresi doldu', 'Yanıt bekliyor', 'Görüşülüyor', 'Anlaşıldı', 'Devam ediyor', 'Yayımlandı', 'Sonuçlar ölçülüyor', 'Tamamlandı', 'Reddedildi'],
  ar: ['افتح العرض للاطّلاع على الشروط والردّ عليه.', 'راجع الشروط لمعرفة الموقع', 'جديد', 'أبديت اهتمامك', 'طُلبت تفاصيل', 'اختارك LocalOS', 'أُغلق باب التقديم', 'انتهت الصلاحية', 'بانتظار الرد', 'قيد النقاش', 'تم الاتفاق', 'قيد التنفيذ', 'تم النشر', 'جارٍ قياس النتائج', 'مكتمل', 'مرفوض'],
  th: ['เปิดข้อเสนอเพื่อดูเงื่อนไขและตอบกลับ', 'ดูสถานที่ในเงื่อนไข', 'ใหม่', 'คุณแสดงความสนใจแล้ว', 'ขอรายละเอียดแล้ว', 'LocalOS เลือกคุณแล้ว', 'ปิดรับสมัครแล้ว', 'หมดอายุ', 'รอการตอบกลับ', 'กำลังเจรจา', 'ตกลงแล้ว', 'กำลังดำเนินการ', 'เผยแพร่แล้ว', 'กำลังวัดผล', 'เสร็จแล้ว', 'ปฏิเสธแล้ว'],
  hy: ['Բացեք առաջարկը՝ պայմաններին ծանոթանալու և պատասխանելու համար։', 'Վայրը նշված է պայմաններում', 'Նոր', 'Դուք հետաքրքրություն եք հայտնել', 'Մանրամասներ եք խնդրել', 'LocalOS-ն ընտրել է ձեզ', 'Հայտերի ընդունումն ավարտվել է', 'Ժամկետն ավարտվել է', 'Սպասում է պատասխանի', 'Բանակցություններ', 'Համաձայնեցված է', 'Ընթացքի մեջ է', 'Հրապարակված է', 'Արդյունքները չափվում են', 'Ավարտված է', 'Մերժված է'],
  ha: ['Buɗe tayin domin duba sharuɗɗa kuma ka ba da amsa.', 'Duba sharuɗɗan don sanin wurin', 'Sabo', 'Ka nuna sha’awa', 'An nemi ƙarin bayani', 'LocalOS ya zaɓe ka', 'An rufe karɓar buƙatu', 'Lokaci ya ƙare', 'Ana jiran amsa', 'Ana tattaunawa', 'An cimma yarjejeniya', 'Ana aiki', 'An wallafa', 'Ana auna sakamako', 'An kammala', 'An ƙi'],
  kk: ['Шарттарын көріп, жауап беру үшін ұсынысты ашыңыз.', 'Мекенжайы шарттарда көрсетілген', 'Жаңа', 'Сіз қызығушылық білдірдіңіз', 'Толық ақпарат сұралды', 'LocalOS сізді таңдады', 'Өтінім қабылдау аяқталды', 'Мерзімі өтті', 'Жауап күтілуде', 'Келіссөз жүріп жатыр', 'Келісілді', 'Орындалып жатыр', 'Жарияланды', 'Нәтижелер өлшеніп жатыр', 'Аяқталды', 'Қабылданбады'],
};

const collaborationStatusKeys = ['draft', 'replied', 'visit_scheduled', 'no_reply', 'rescheduled', 'overdue', 'disputed', 'stopped'];
const collaborationStatusCopy: Record<Language, readonly [
  draft: string, replied: string, visitScheduled: string, noReply: string,
  rescheduled: string, overdue: string, disputed: string, stopped: string,
]> = {
  ru: ["Готовится", "Ответ получен", "Визит назначен", "Ответа нет", "Перенесено", "Срок прошёл", "Есть разногласия", "Остановлено"],
  en: ["Draft", "Reply received", "Visit scheduled", "No reply", "Rescheduled", "Overdue", "In dispute", "Stopped"],
  es: ["Borrador", "Respuesta recibida", "Visita programada", "Sin respuesta", "Reprogramada", "Fuera de plazo", "En disputa", "Detenida"],
  fr: ["Brouillon", "Réponse reçue", "Visite programmée", "Sans réponse", "Reportée", "En retard", "En litige", "Arrêtée"],
  de: ["Entwurf", "Antwort erhalten", "Besuch geplant", "Keine Antwort", "Termin verschoben", "Überfällig", "Unstimmigkeiten", "Gestoppt"],
  el: ["Πρόχειρο", "Λήφθηκε απάντηση", "Προγραμματίστηκε επίσκεψη", "Χωρίς απάντηση", "Άλλαξε ημερομηνία", "Εκπρόθεσμη", "Σε διαφωνία", "Διακόπηκε"],
  tr: ["Taslak", "Yanıt alındı", "Ziyaret planlandı", "Yanıt yok", "Yeniden planlandı", "Süresi geçti", "Anlaşmazlık var", "Durduruldu"],
  ar: ["مسودة", "تم استلام الرد", "تم تحديد موعد الزيارة", "لا رد", "أُعيدت الجدولة", "تجاوز الموعد", "قيد النزاع", "متوقف"],
  th: ["ฉบับร่าง", "ได้รับคำตอบแล้ว", "นัดหมายแล้ว", "ยังไม่มีคำตอบ", "เลื่อนนัดแล้ว", "เลยกำหนด", "มีข้อโต้แย้ง", "หยุดแล้ว"],
  hy: ["Սևագիր", "Պատասխան է ստացվել", "Այցը նշանակված է", "Պատասխան չկա", "Ժամկետը փոխվել է", "Ժամկետն անցել է", "Կա տարաձայնություն", "Դադարեցված է"],
  ha: ["Daftari", "An karɓi amsa", "An tsara ziyarar", "Babu amsa", "An sauya lokaci", "Lokaci ya wuce", "Ana saɓani", "An dakatar"],
  kk: ["Дайындалып жатыр", "Жауап келді", "Баруға уақыт белгіленді", "Жауап жоқ", "Кейінге ауыстырылды", "Мерзімі өтті", "Келіспеушілік бар", "Тоқтатылды"],
};

export function creatorOfferStatusLabel(language: Language, status: string) {
  const [, , ...labels] = creatorOfferCopy[language];
  return labels[statusKeys.indexOf(status)]
    ?? collaborationStatusCopy[language][collaborationStatusKeys.indexOf(status)]
    ?? status;
}

export const creatorOfferActions: Record<Language, readonly [
  back: string, terms: string, interest: string, decline: string, blockCategory: string,
  conversation: string, messageHint: string, send: string, requestDetails: string,
]> = {
  ru: ['К списку', 'Условия', 'Хочу участвовать', 'Не подходит', 'Не предлагать такое', 'Диалог с LocalOS', 'Что вы хотите уточнить?', 'Отправить', 'Запросить детали'],
  en: ['Back to offers', 'Terms', 'I’m interested', 'Not for me', 'Hide offers like this', 'Conversation with LocalOS', 'What would you like to ask?', 'Send', 'Request details'],
  es: ['Volver a las propuestas', 'Condiciones', 'Me interesa', 'No me interesa', 'Ocultar propuestas similares', 'Conversación con LocalOS', '¿Qué quieres preguntar?', 'Enviar', 'Pedir más detalles'],
  fr: ['Retour aux propositions', 'Conditions', 'Ça m’intéresse', 'Cela ne me convient pas', 'Masquer les propositions similaires', 'Conversation avec LocalOS', 'Que souhaitez-vous demander ?', 'Envoyer', 'Demander des précisions'],
  de: ['Zurück zu den Angeboten', 'Bedingungen', 'Ich bin interessiert', 'Passt nicht', 'Ähnliche Angebote ausblenden', 'Unterhaltung mit LocalOS', 'Was möchten Sie fragen?', 'Senden', 'Details anfragen'],
  el: ['Πίσω στις προτάσεις', 'Όροι', 'Με ενδιαφέρει', 'Δεν μου ταιριάζει', 'Απόκρυψη παρόμοιων προτάσεων', 'Συνομιλία με το LocalOS', 'Τι θα θέλατε να ρωτήσετε;', 'Αποστολή', 'Ζητήστε λεπτομέρειες'],
  tr: ['Tekliflere dön', 'Koşullar', 'İlgileniyorum', 'Bana uygun değil', 'Benzer teklifleri gizle', 'LocalOS ile sohbet', 'Ne sormak istersiniz?', 'Gönder', 'Ayrıntı iste'],
  ar: ['العودة إلى العروض', 'الشروط', 'أرغب في المشاركة', 'العرض لا يناسبني', 'إخفاء العروض المشابهة', 'المحادثة مع LocalOS', 'ما الذي تود الاستفسار عنه؟', 'إرسال', 'طلب التفاصيل'],
  th: ['กลับไปรายการข้อเสนอ', 'เงื่อนไข', 'สนใจเข้าร่วม', 'ข้อเสนอนี้ไม่เหมาะกับฉัน', 'ซ่อนข้อเสนอแบบนี้', 'แชทกับ LocalOS', 'คุณอยากสอบถามเรื่องอะไร?', 'ส่ง', 'ขอรายละเอียดเพิ่มเติม'],
  hy: ['Վերադառնալ առաջարկներին', 'Պայմաններ', 'Հետաքրքրված եմ', 'Ինձ չի համապատասխանում', 'Թաքցնել նման առաջարկները', 'Զրույց LocalOS-ի հետ', 'Ի՞նչ կցանկանաք հարցնել։', 'Ուղարկել', 'Մանրամասներ խնդրել'],
  ha: ['Komawa jerin tayin', 'Sharuɗɗa', 'Ina sha’awar shiga', 'Bai dace da ni ba', 'Ɓoye irin waɗannan tayin', 'Tattaunawa da LocalOS', 'Me kake son tambaya?', 'Aika', 'Nemi ƙarin bayani'],
  kk: ['Ұсыныстарға қайту', 'Шарттар', 'Қатысқым келеді', 'Маған сай келмейді', 'Ұқсас ұсыныстарды жасыру', 'LocalOS-пен хат алмасу', 'Нені білгіңіз келеді?', 'Жіберу', 'Толық ақпарат сұрау'],
};

export const creatorOfferTerms: Record<Language, readonly [
  service: string, reward: string, condition: string, target: string, attribution: string,
  location: string, formats: string, publications: string, window: string,
  promoCode: string, bookingQuestion: string, trackedLink: string, manual: string, verifiedPosts: string,
]> = {
  ru: ['Что продвигаем', 'Вознаграждение', 'За что', 'Целевое количество', 'Как считаем', 'География', 'Форматы', 'Количество публикаций', 'Период в днях', 'промокод', 'вопрос при записи', 'отслеживаемая ссылка', 'ручное подтверждение', 'проверенные публикации'],
  en: ['What you’ll promote', 'Reward', 'What earns the reward', 'Target count', 'How we track results', 'Location', 'Formats', 'Number of posts', 'Window in days', 'promo code', 'ask at booking', 'tracking link', 'manual confirmation', 'verified posts'],
  es: ['Qué promocionarás', 'Recompensa', 'Requisito para recibirla', 'Cantidad objetivo', 'Cómo medimos los resultados', 'Ubicación', 'Formatos', 'Número de publicaciones', 'Plazo en días', 'código promocional', 'pregunta al reservar', 'enlace de seguimiento', 'confirmación manual', 'publicaciones verificadas'],
  fr: ['Ce que vous allez promouvoir', 'Récompense', 'Condition pour la recevoir', 'Objectif chiffré', 'Comment nous suivons les résultats', 'Lieu', 'Formats', 'Nombre de publications', 'Période en jours', 'code promo', 'question à la réservation', 'lien de suivi', 'validation manuelle', 'publications vérifiées'],
  de: ['Was Sie bewerben', 'Vergütung', 'Voraussetzung für die Vergütung', 'Zielzahl', 'So erfassen wir Ergebnisse', 'Ort', 'Formate', 'Anzahl der Beiträge', 'Zeitraum in Tagen', 'Gutscheincode', 'Nachfrage bei der Buchung', 'Tracking-Link', 'manuelle Bestätigung', 'geprüfte Beiträge'],
  el: ['Τι θα προωθήσετε', 'Αμοιβή', 'Προϋπόθεση για την αμοιβή', 'Στόχος', 'Πώς μετράμε τα αποτελέσματα', 'Τοποθεσία', 'Μορφές περιεχομένου', 'Αριθμός δημοσιεύσεων', 'Διάστημα σε ημέρες', 'κωδικός προσφοράς', 'ερώτηση κατά την κράτηση', 'σύνδεσμος παρακολούθησης', 'χειροκίνητη επιβεβαίωση', 'επαληθευμένες δημοσιεύσεις'],
  tr: ['Neyi tanıtacaksınız?', 'Ödül', 'Ödül koşulu', 'Hedef sayı', 'Sonuçları nasıl ölçüyoruz?', 'Konum', 'Biçimler', 'Paylaşım sayısı', 'Gün cinsinden süre', 'promosyon kodu', 'rezervasyonda soru', 'takip bağlantısı', 'manuel onay', 'doğrulanmış paylaşımlar'],
  ar: ['ما ستروّج له', 'المكافأة', 'شرط الحصول عليها', 'العدد المستهدف', 'طريقة تتبّع النتائج', 'الموقع', 'صيغ المحتوى', 'عدد المنشورات', 'المدة بالأيام', 'رمز ترويجي', 'سؤال عند الحجز', 'رابط تتبّع', 'تأكيد يدوي', 'منشورات تم التحقق منها'],
  th: ['สิ่งที่จะโปรโมต', 'ค่าตอบแทน', 'เงื่อนไขการรับค่าตอบแทน', 'จำนวนเป้าหมาย', 'วิธีติดตามผล', 'สถานที่', 'รูปแบบเนื้อหา', 'จำนวนโพสต์', 'ระยะเวลาเป็นวัน', 'โค้ดโปรโมชัน', 'สอบถามตอนจอง', 'ลิงก์ติดตามผล', 'ยืนยันด้วยตนเอง', 'โพสต์ที่ตรวจสอบแล้ว'],
  hy: ['Ինչ եք գովազդելու', 'Վարձատրություն', 'Վարձատրության պայմանը', 'Թիրախային քանակ', 'Ինչպես ենք չափում արդյունքը', 'Վայր', 'Ձևաչափեր', 'Հրապարակումների քանակը', 'Ժամկետը՝ օրերով', 'պրոմոկոդ', 'հարց ամրագրման պահին', 'հետևման հղում', 'ձեռքով հաստատում', 'ստուգված հրապարակումներ'],
  ha: ['Abin da za ka tallata', 'Lada', 'Sharadin samun lada', 'Adadin da ake son cimmawa', 'Yadda muke auna sakamako', 'Wuri', 'Nau’in abun ciki', 'Adadin wallafe-wallafe', 'Tsawon lokaci a kwanaki', 'lambar talla', 'tambaya lokacin yin rajista', 'mahaɗin bin diddigi', 'tabbatarwa da hannu', 'wallafe-wallafen da aka tabbatar'],
  kk: ['Нені жарнамалайсыз', 'Сыйақы', 'Сыйақы алу шарты', 'Мақсатты сан', 'Нәтижені қалай есептейміз', 'Өтетін жері', 'Пішімдер', 'Жарияланым саны', 'Күнмен есептелетін мерзім', 'промокод', 'жазылу кезіндегі сұрақ', 'бақылау сілтемесі', 'қолмен растау', 'тексерілген жарияланымдар'],
};


export const creatorPublicationCopy: Record<Language, readonly [
  title: string, intro: string, verified: string, submitted: string, pending: string,
  open: string, promo: string, tracking: string, platform: string, other: string,
  format: string, post: string, story: string, video: string, review: string,
  link: string, send: string, stats: string, period: string, choose: string,
  reach: string, views: string, reactions: string, save: string, sent: string,
  saved: string, sendFailed: string, saveFailed: string,
]> = {
  ru: ["Публикация и результаты", "После публикации передайте прямую ссылку. LocalOS проверит материал и позже запросит статистику.", "Проверено LocalOS", "На проверке", "Ожидается", "Открыть публикацию", "Промокод", "Ссылка для публикации", "Площадка", "Другая", "Формат", "Пост", "Сторис", "Видео", "Обзор", "Ссылка на публикацию", "Передать ссылку LocalOS", "Передать статистику", "Период статистики", "Выберите период", "Охват", "Просмотры", "Реакции", "Сохранить статистику", "Ссылка передана LocalOS на проверку.", "Статистика сохранена.", "Не удалось передать ссылку. Попробуйте ещё раз.", "Не удалось сохранить статистику. Попробуйте ещё раз."],
  en: ["Publication and results", "Once your post is live, send the direct link. LocalOS will review it and ask for stats later.", "Verified by LocalOS", "Under review", "Pending", "Open publication", "Promo code", "Link to include in the post", "Platform", "Other", "Format", "Post", "Story", "Video", "Review", "Publication link", "Send link to LocalOS", "Submit stats", "Reporting period", "Choose a period", "Reach", "Views", "Reactions", "Save stats", "Link sent to LocalOS for review.", "Stats saved.", "Couldn’t send the link. Try again.", "Couldn’t save stats. Try again."],
  es: ["Publicación y resultados", "Cuando publiques el contenido, envía el enlace directo. LocalOS lo revisará y te pedirá las estadísticas más adelante.", "Verificado por LocalOS", "En revisión", "Pendiente", "Abrir publicación", "Código promocional", "Enlace para incluir en la publicación", "Plataforma", "Otra", "Formato", "Publicación", "Historia", "Vídeo", "Reseña", "Enlace a la publicación", "Enviar enlace a LocalOS", "Enviar estadísticas", "Periodo de medición", "Elige un periodo", "Alcance", "Visualizaciones", "Reacciones", "Guardar estadísticas", "Enlace enviado a LocalOS para su revisión.", "Estadísticas guardadas.", "No se pudo enviar el enlace. Vuelve a intentarlo.", "No se pudieron guardar las estadísticas. Vuelve a intentarlo."],
  fr: ["Publication et résultats", "Une fois le contenu publié, envoyez le lien direct. LocalOS le vérifiera et vous demandera les statistiques plus tard.", "Vérifié par LocalOS", "En cours de vérification", "En attente", "Ouvrir la publication", "Code promo", "Lien à inclure dans la publication", "Plateforme", "Autre", "Format", "Publication", "Story", "Vidéo", "Avis", "Lien de la publication", "Envoyer le lien à LocalOS", "Transmettre les statistiques", "Période de mesure", "Choisissez une période", "Portée", "Vues", "Réactions", "Enregistrer les statistiques", "Lien envoyé à LocalOS pour vérification.", "Statistiques enregistrées.", "Impossible d’envoyer le lien. Réessayez.", "Impossible d’enregistrer les statistiques. Réessayez."],
  de: ["Veröffentlichung und Ergebnisse", "Senden Sie nach der Veröffentlichung den direkten Link. LocalOS prüft den Beitrag und fragt später nach den Kennzahlen.", "Von LocalOS geprüft", "Wird geprüft", "Ausstehend", "Veröffentlichung öffnen", "Gutscheincode", "Link für den Beitrag", "Plattform", "Andere", "Format", "Beitrag", "Story", "Video", "Rezension", "Link zur Veröffentlichung", "Link an LocalOS senden", "Kennzahlen übermitteln", "Zeitraum", "Zeitraum auswählen", "Reichweite", "Aufrufe", "Reaktionen", "Kennzahlen speichern", "Link zur Prüfung an LocalOS gesendet.", "Kennzahlen gespeichert.", "Der Link konnte nicht gesendet werden. Versuchen Sie es erneut.", "Die Kennzahlen konnten nicht gespeichert werden. Versuchen Sie es erneut."],
  el: ["Δημοσίευση και αποτελέσματα", "Μόλις δημοσιεύσετε το υλικό, στείλτε τον απευθείας σύνδεσμο. Το LocalOS θα το ελέγξει και θα ζητήσει αργότερα τα στατιστικά.", "Ελέγχθηκε από το LocalOS", "Υπό έλεγχο", "Σε αναμονή", "Άνοιγμα δημοσίευσης", "Κωδικός προσφοράς", "Σύνδεσμος για τη δημοσίευση", "Πλατφόρμα", "Άλλη", "Μορφή", "Ανάρτηση", "Story", "Βίντεο", "Κριτική", "Σύνδεσμος δημοσίευσης", "Αποστολή συνδέσμου στο LocalOS", "Υποβολή στατιστικών", "Περίοδος μέτρησης", "Επιλέξτε περίοδο", "Απήχηση", "Προβολές", "Αντιδράσεις", "Αποθήκευση στατιστικών", "Ο σύνδεσμος στάλθηκε στο LocalOS για έλεγχο.", "Τα στατιστικά αποθηκεύτηκαν.", "Δεν ήταν δυνατή η αποστολή. Δοκιμάστε ξανά.", "Δεν ήταν δυνατή η αποθήκευση των στατιστικών. Δοκιμάστε ξανά."],
  tr: ["Paylaşım ve sonuçlar", "İçeriği yayımladıktan sonra doğrudan bağlantıyı gönderin. LocalOS içeriği inceleyip daha sonra istatistikleri isteyecek.", "LocalOS doğruladı", "İnceleniyor", "Bekleniyor", "Paylaşımı aç", "Promosyon kodu", "Paylaşıma eklenecek bağlantı", "Platform", "Diğer", "Biçim", "Gönderi", "Hikâye", "Video", "İnceleme", "Paylaşım bağlantısı", "Bağlantıyı LocalOS’a gönder", "İstatistikleri gönder", "Ölçüm dönemi", "Dönem seçin", "Erişim", "Görüntüleme", "Tepkiler", "İstatistikleri kaydet", "Bağlantı inceleme için LocalOS’a gönderildi.", "İstatistikler kaydedildi.", "Bağlantı gönderilemedi. Tekrar deneyin.", "İstatistikler kaydedilemedi. Tekrar deneyin."],
  ar: ["النشر والنتائج", "بعد نشر المحتوى، أرسل الرابط المباشر. سيراجع LocalOS المحتوى ويطلب الإحصاءات لاحقًا.", "تحقّق منه LocalOS", "قيد المراجعة", "قيد الانتظار", "فتح المنشور", "رمز ترويجي", "رابط لإضافته إلى المنشور", "المنصة", "أخرى", "الصيغة", "منشور", "قصة", "فيديو", "مراجعة", "رابط المنشور", "إرسال الرابط إلى LocalOS", "إرسال الإحصاءات", "فترة القياس", "اختر الفترة", "الوصول", "المشاهدات", "التفاعلات", "حفظ الإحصاءات", "أُرسل الرابط إلى LocalOS للمراجعة.", "تم حفظ الإحصاءات.", "تعذّر إرسال الرابط. حاول مجددًا.", "تعذّر حفظ الإحصاءات. حاول مجددًا."],
  th: ["โพสต์และผลลัพธ์", "เมื่อเผยแพร่แล้ว ให้ส่งลิงก์โดยตรง LocalOS จะตรวจสอบโพสต์และขอสถิติในภายหลัง", "LocalOS ตรวจสอบแล้ว", "กำลังตรวจสอบ", "รอดำเนินการ", "เปิดโพสต์", "โค้ดโปรโมชัน", "ลิงก์สำหรับใส่ในโพสต์", "แพลตฟอร์ม", "อื่น ๆ", "รูปแบบ", "โพสต์", "สตอรี่", "วิดีโอ", "รีวิว", "ลิงก์โพสต์", "ส่งลิงก์ให้ LocalOS", "ส่งสถิติ", "ช่วงเวลาวัดผล", "เลือกช่วงเวลา", "การเข้าถึง", "ยอดดู", "การแสดงความรู้สึก", "บันทึกสถิติ", "ส่งลิงก์ให้ LocalOS ตรวจสอบแล้ว", "บันทึกสถิติแล้ว", "ส่งลิงก์ไม่ได้ โปรดลองอีกครั้ง", "บันทึกสถิติไม่ได้ โปรดลองอีกครั้ง"],
  hy: ["Հրապարակում և արդյունքներ", "Հրապարակելուց հետո ուղարկեք ուղիղ հղումը։ LocalOS-ը կստուգի նյութը և ավելի ուշ կխնդրի վիճակագրությունը։", "Ստուգվել է LocalOS-ի կողմից", "Ստուգվում է", "Սպասվում է", "Բացել հրապարակումը", "Պրոմոկոդ", "Հրապարակման մեջ տեղադրվող հղում", "Հարթակ", "Այլ", "Ձևաչափ", "Գրառում", "Սթորի", "Տեսանյութ", "Կարծիք", "Հրապարակման հղում", "Հղումն ուղարկել LocalOS-ին", "Ուղարկել վիճակագրությունը", "Չափման ժամանակահատված", "Ընտրեք ժամանակահատվածը", "Հասանելիություն", "Դիտումներ", "Արձագանքներ", "Պահպանել վիճակագրությունը", "Հղումն ուղարկվել է LocalOS-ին ստուգման համար։", "Վիճակագրությունը պահպանվել է։", "Չհաջողվեց ուղարկել հղումը։ Կրկին փորձեք։", "Չհաջողվեց պահպանել վիճակագրությունը։ Կրկին փորձեք։"],
  ha: ["Wallafa da sakamako", "Bayan ka wallafa abun ciki, aika mahaɗinsa kai tsaye. LocalOS zai duba shi kuma daga baya ya nemi ƙididdiga.", "LocalOS ya tabbatar", "Ana dubawa", "Ana jira", "Buɗe wallafar", "Lambar talla", "Mahaɗin da za a saka a wallafar", "Dandali", "Wani", "Nau’i", "Rubutu", "Labari", "Bidiyo", "Sharhi", "Mahaɗin wallafar", "Aika mahaɗin zuwa LocalOS", "Aika ƙididdiga", "Lokacin aunawa", "Zaɓi lokaci", "Adadin mutanen da aka kai ga", "Yawan kallo", "Martani", "Ajiye ƙididdiga", "An aika mahaɗin zuwa LocalOS domin dubawa.", "An ajiye ƙididdiga.", "An kasa aika mahaɗin. Sake gwadawa.", "An kasa ajiye ƙididdiga. Sake gwadawa."],
  kk: ["Жарияланым және нәтижелер", "Жариялаған соң тікелей сілтемені жіберіңіз. LocalOS материалды тексеріп, кейін статистика сұрайды.", "LocalOS тексерді", "Тексеріліп жатыр", "Күтілуде", "Жарияланымды ашу", "Промокод", "Жарияланымға қосылатын сілтеме", "Платформа", "Басқа", "Пішім", "Жазба", "Сторис", "Бейне", "Шолу", "Жарияланым сілтемесі", "Сілтемені LocalOS-қа жіберу", "Статистика жіберу", "Өлшеу кезеңі", "Кезеңді таңдаңыз", "Қамту", "Қаралымдар", "Реакциялар", "Статистиканы сақтау", "Сілтеме LocalOS-қа тексеруге жіберілді.", "Статистика сақталды.", "Сілтемені жіберу мүмкін болмады. Қайталап көріңіз.", "Статистиканы сақтау мүмкін болмады. Қайталап көріңіз."],
};
