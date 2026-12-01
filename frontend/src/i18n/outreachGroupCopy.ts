import type { Language } from './LanguageContext.logic';

type GroupCopy = readonly [
  businesses: string, emails: string, sending: string, replies: string,
  candidates: string, confirmed: string, suitable: string, decision: string,
  drafts: string, sent: string, stages: string, companySteps: string, progressDetails: string,
];

export const outreachGroupCopy: Record<Language, GroupCopy> = {
  ru: ['Компании', 'Письма', 'Отправка', 'Ответы', 'Найдено кандидатов', 'Подтверждены · цель', 'Подходят · цель', 'Нужно решение', 'Письма готовы', 'Отправлено', 'Этапы аутрича', 'Поиск, контакты и проверка', 'Подробности работы'],
  en: ['Businesses', 'Emails', 'Sending', 'Replies', 'Candidates found', 'Confirmed / target', 'Match criteria / target', 'Decision needed', 'Drafts ready', 'Sent', 'Outreach stages', 'Search, contacts and review', 'Progress details'],
  es: ['Negocios', 'Correos', 'Envío', 'Respuestas', 'Candidatos encontrados', 'Confirmados / objetivo', 'Cumplen los criterios / objetivo', 'Requieren una decisión', 'Borradores listos', 'Enviados', 'Etapas del contacto', 'Búsqueda, contactos y revisión', 'Detalles del progreso'],
  fr: ['Entreprises', 'E-mails', 'Envoi', 'Réponses', 'Candidats trouvés', 'Confirmés / objectif', 'Correspondent aux critères / objectif', 'Décision requise', 'Brouillons prêts', 'Envoyés', 'Étapes de la prise de contact', 'Recherche, coordonnées et vérification', 'Suivi détaillé'],
  de: ['Unternehmen', 'E-Mails', 'Versand', 'Antworten', 'Kandidaten gefunden', 'Bestätigt / Ziel', 'Erfüllen die Kriterien / Ziel', 'Entscheidung nötig', 'Entwürfe fertig', 'Gesendet', 'Schritte der Kontaktaufnahme', 'Suche, Kontakte und Prüfung', 'Fortschrittsdetails'],
  kk: ['Компаниялар', 'Хаттар', 'Жіберу', 'Жауаптар', 'Табылған үміткерлер', 'Расталғаны / мақсат', 'Талапқа сай / мақсат', 'Шешім қажет', 'Хат жобалары дайын', 'Жіберілді', 'Байланыс орнату кезеңдері', 'Іздеу, байланыс деректері және тексеру', 'Жұмыс барысы'],
  tr: ['İşletmeler', 'E-postalar', 'Gönderim', 'Yanıtlar', 'Bulunan adaylar', 'Doğrulanan / hedef', 'Ölçütlere uyan / hedef', 'Karar gerekiyor', 'Taslaklar hazır', 'Gönderildi', 'İletişim aşamaları', 'Arama, iletişim bilgileri ve kontrol', 'İlerleme ayrıntıları'],
  el: ['Επιχειρήσεις', 'Email', 'Αποστολή', 'Απαντήσεις', 'Βρέθηκαν υποψήφιοι', 'Επιβεβαιωμένοι / στόχος', 'Πληρούν τα κριτήρια / στόχος', 'Χρειάζεται απόφαση', 'Προσχέδια έτοιμα', 'Στάλθηκαν', 'Στάδια επικοινωνίας', 'Αναζήτηση, επαφές και έλεγχος', 'Λεπτομέρειες προόδου'],
  ar: ['الأنشطة التجارية', 'الرسائل', 'الإرسال', 'الردود', 'المرشحون الذين عُثر عليهم', 'المؤكدون / الهدف', 'المطابقون للمعايير / الهدف', 'يلزم اتخاذ قرار', 'المسودات جاهزة', 'تم الإرسال', 'مراحل التواصل', 'البحث وبيانات الاتصال والتحقق', 'تفاصيل التقدم'],
  ha: ['Kamfanoni', 'Imel', 'Aikawa', 'Amsoshi', 'An samo ’yan takara', 'An tabbatar / manufa', 'Sun cika sharuɗɗa / manufa', 'Ana buƙatar shawara', 'Daftarin imel ya shirya', 'An aika', 'Matakan tuntuɓa', 'Bincike, bayanan tuntuɓa da tantancewa', 'Yadda aikin ke tafiya'],
  hy: ['Ընկերություններ', 'Նամակներ', 'Ուղարկում', 'Պատասխաններ', 'Գտնված թեկնածուներ', 'Հաստատված / նպատակ', 'Համապատասխան / նպատակ', 'Որոշում է պետք', 'Սևագրերը պատրաստ են', 'Ուղարկվել են', 'Կապ հաստատելու փուլերը', 'Որոնում, կոնտակտներ և ստուգում', 'Աշխատանքի ընթացքը'],
  th: ['ธุรกิจ', 'อีเมล', 'การส่ง', 'คำตอบ', 'ธุรกิจที่พบ', 'ยืนยันแล้ว / เป้าหมาย', 'ตรงตามเกณฑ์ / เป้าหมาย', 'ต้องตัดสินใจ', 'แบบร่างพร้อมแล้ว', 'ส่งแล้ว', 'ขั้นตอนการติดต่อ', 'การค้นหา ช่องทางติดต่อ และการตรวจสอบ', 'รายละเอียดความคืบหน้า'],
};
