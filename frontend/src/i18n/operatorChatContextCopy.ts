import type { Language } from "./LanguageContext.logic";

export const operatorChatContextCopy: Record<Language, readonly [
  partner: string, partnerHint: string, backToPartner: string, setupHint: string,
  backToChat: string, retry: string, showSearchResults: string,
]> = {
  ru: ["Выбранный партнёр", "Проверьте запрос перед отправкой в чат. Оператор подготовит черновик письма.", "Вернуться к партнёру", "Откройте ссылку на кабинет, который хотите настроить.", "Рабочий чат", "Повторить", "Показать текущий результат поиска"],
  en: ["Selected partner", "Review your request before sending it to the chat. The Operator will prepare an email draft.", "Back to partner", "Open the link to the business you want to set up.", "Back to work chat", "Retry", "Show current search results"],
  de: ["Ausgewählter Partner", "Prüfe deine Anfrage, bevor du sie im Chat abschickst. Der Operator erstellt einen E-Mail-Entwurf.", "Zurück zum Partner", "Öffne den Link zu dem Betrieb, den du einrichten möchtest.", "Zurück zum Arbeitschat", "Erneut versuchen", "Aktuelle Suchergebnisse anzeigen"],
  fr: ["Partenaire sélectionné", "Relisez votre demande avant de l’envoyer dans le chat. L’assistant préparera un brouillon d’e-mail.", "Revenir au partenaire", "Ouvrez le lien de l’établissement que vous souhaitez configurer.", "Retour au chat", "Réessayer", "Afficher les résultats actuels"],
  es: ["Socio seleccionado", "Revisa la solicitud antes de enviarla al chat. El asistente preparará un borrador de correo.", "Volver al socio", "Abre el enlace del negocio que quieres configurar.", "Volver al chat de trabajo", "Reintentar", "Ver los resultados actuales"],
  el: ["Επιλεγμένος συνεργάτης", "Ελέγξτε το αίτημα πριν το στείλετε στη συνομιλία. Ο βοηθός θα ετοιμάσει ένα προσχέδιο email.", "Επιστροφή στον συνεργάτη", "Ανοίξτε τον σύνδεσμο της επιχείρησης που θέλετε να ρυθμίσετε.", "Επιστροφή στη συνομιλία", "Δοκιμάστε ξανά", "Προβολή τρεχόντων αποτελεσμάτων"],
  tr: ["Seçilen iş ortağı", "Talebinizi sohbete göndermeden önce kontrol edin. Operatör bir e-posta taslağı hazırlayacak.", "İş ortağına dön", "Kurulumunu yapmak istediğiniz işletmenin bağlantısını açın.", "İş sohbetine dön", "Tekrar dene", "Güncel arama sonuçlarını göster"],
  ar: ["الشريك المحدد", "راجع طلبك قبل إرساله في المحادثة. سيجهّز المساعد مسودة رسالة بريد إلكتروني.", "العودة إلى الشريك", "افتح رابط النشاط التجاري الذي تريد إعداده.", "العودة إلى محادثة العمل", "إعادة المحاولة", "عرض نتائج البحث الحالية"],
  th: ["พาร์ตเนอร์ที่เลือก", "ตรวจคำขอก่อนส่งในแชต ผู้ช่วยจะร่างอีเมลให้", "กลับไปที่พาร์ตเนอร์", "เปิดลิงก์ของธุรกิจที่คุณต้องการตั้งค่า", "กลับไปที่แชตงาน", "ลองอีกครั้ง", "ดูผลการค้นหาปัจจุบัน"],
  hy: ["Ընտրված գործընկեր", "Ստուգեք հարցումը նախքան զրույցում ուղարկելը։ Օգնականը նամակի սևագիր կպատրաստի։", "Վերադառնալ գործընկերոջ էջ", "Բացեք այն բիզնեսի հղումը, որը ցանկանում եք կարգավորել։", "Վերադառնալ աշխատանքային զրույց", "Կրկին փորձել", "Դիտել որոնման ընթացիկ արդյունքները"],
  ha: ["Abokin hulɗa da aka zaɓa", "Duba buƙatarka kafin ka aika ta a hira. Mataimakin zai shirya daftarin imel.", "Koma ga abokin hulɗa", "Buɗe hanyar haɗin kasuwancin da kake son saitawa.", "Koma hirar aiki", "Sake gwadawa", "Nuna sakamakon bincike na yanzu"],
  kk: ["Таңдалған серіктес", "Сұрауды чатқа жібермес бұрын тексеріңіз. Көмекші хаттың нобайын дайындайды.", "Серіктеске оралу", "Баптағыңыз келетін бизнестің сілтемесін ашыңыз.", "Жұмыс чатына оралу", "Қайта көру", "Ағымдағы іздеу нәтижелерін көрсету"],
};

export const operatorResultSummaryCopy: Record<Language, readonly [
  credits: string, manual: string, suggestions: string, services: string,
  updated: string, applied: string, replyDrafts: string,
]> = {
  ru: ["Списано кредитов", "Публикация вручную", "Предложения по услугам", "Услуги из списка", "Услуги обновлены", "Применено изменений", "Черновики ответов"],
  en: ["Credits charged", "Manual publication", "Suggested service edits", "Services from your list", "Services updated", "Changes applied", "Reply drafts"],
  de: ["Abgebuchte Credits", "Manuelle Veröffentlichung", "Vorgeschlagene Änderungen an Dienstleistungen", "Dienstleistungen aus deiner Liste", "Dienstleistungen aktualisiert", "Übernommene Änderungen", "Antwortentwürfe"],
  fr: ["Crédits débités", "Publication manuelle", "Modifications proposées pour les prestations", "Prestations de votre liste", "Prestations mises à jour", "Modifications appliquées", "Brouillons de réponse"],
  es: ["Créditos cobrados", "Publicación manual", "Cambios sugeridos en los servicios", "Servicios de tu lista", "Servicios actualizados", "Cambios aplicados", "Borradores de respuesta"],
  el: ["Πιστώσεις που χρεώθηκαν", "Χειροκίνητη δημοσίευση", "Προτεινόμενες αλλαγές στις υπηρεσίες", "Υπηρεσίες από τη λίστα σας", "Οι υπηρεσίες ενημερώθηκαν", "Αλλαγές που εφαρμόστηκαν", "Προσχέδια απαντήσεων"],
  tr: ["Kullanılan kredi", "Elle yayınlama", "Hizmetler için önerilen değişiklikler", "Listenizdeki hizmetler", "Hizmetler güncellendi", "Uygulanan değişiklikler", "Yanıt taslakları"],
  ar: ["الأرصدة المخصومة", "النشر اليدوي", "تعديلات مقترحة على الخدمات", "خدمات من قائمتك", "تم تحديث الخدمات", "التعديلات المطبّقة", "مسودات الردود"],
  th: ["เครดิตที่หัก", "เผยแพร่ด้วยตนเอง", "ข้อเสนอแก้ไขรายการบริการ", "บริการจากรายการของคุณ", "อัปเดตรายการบริการแล้ว", "จำนวนรายการที่แก้ไข", "ร่างคำตอบ"],
  hy: ["Գանձված կրեդիտներ", "Ձեռքով հրապարակում", "Ծառայությունների առաջարկվող փոփոխություններ", "Ծառայություններ ձեր ցանկից", "Ծառայությունները թարմացվել են", "Կիրառված փոփոխություններ", "Պատասխանների սևագրեր"],
  ha: ["Kiredit da aka cire", "Wallafawa da hannu", "Canje-canjen da aka ba da shawara ga ayyuka", "Ayyuka daga jerinku", "An sabunta ayyuka", "Canje-canjen da aka aiwatar", "Daftarin amsoshi"],
  kk: ["Ұсталған кредиттер", "Қолмен жариялау", "Қызметтерге ұсынылған өзгерістер", "Тізіміңіздегі қызметтер", "Қызметтер жаңартылды", "Қолданылған өзгерістер", "Жауап нобайлары"],
};
