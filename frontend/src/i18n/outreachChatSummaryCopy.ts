import type { Language } from './LanguageContext.logic';

type SummaryCopy = readonly [
  loading: string, task: string, change: string, details: string,
  found: string, eligible: string, emails: string, charged: string,
  pending: string, credits: string, search: string, contacts: string, checking: string,
];

export const outreachChatSummaryCopy: Record<Language, SummaryCopy> = {
  ru: ['Обновляем результат поиска…', 'Текущая задача', 'Сменить', 'Подробнее', 'Найдено', 'Подходят', 'Письма', 'Списано', 'уточняется', 'кр.', 'Поиск', 'Контакты и сведения', 'Проверка соответствия'],
  en: ['Updating search results…', 'Current task', 'Change', 'Details', 'Found', 'Match criteria', 'Emails', 'Charged', 'pending', 'credits', 'Searching', 'Gathering contact and business information', 'Checking against criteria'],
  es: ['Actualizando los resultados…', 'Tarea actual', 'Cambiar', 'Detalles', 'Encontrados', 'Cumplen los criterios', 'Correos', 'Cobrados', 'pendiente', 'créditos', 'Buscando', 'Recopilando datos y contactos', 'Comprobando los criterios'],
  fr: ['Mise à jour des résultats…', 'Tâche en cours', 'Changer', 'Détails', 'Trouvés', 'Correspondent aux critères', 'E-mails', 'Débités', 'en attente', 'crédits', 'Recherche en cours', 'Collecte des coordonnées et des informations', 'Vérification des critères'],
  de: ['Suchergebnisse werden aktualisiert…', 'Aktuelle Aufgabe', 'Wechseln', 'Details', 'Gefunden', 'Erfüllen die Kriterien', 'E-Mails', 'Abgebucht', 'ausstehend', 'Credits', 'Suche läuft', 'Kontakt- und Unternehmensdaten werden erfasst', 'Kriterien werden geprüft'],
  kk: ['Іздеу нәтижелері жаңартылып жатыр…', 'Ағымдағы тапсырма', 'Ауыстыру', 'Толығырақ', 'Табылды', 'Талапқа сай', 'Хаттар', 'Жұмсалды', 'анықталып жатыр', 'кредит', 'Іздеп жатырмыз', 'Деректер мен байланыстарды жинап жатырмыз', 'Талаптарға сәйкестігін тексеріп жатырмыз'],
  tr: ['Arama sonuçları güncelleniyor…', 'Geçerli görev', 'Değiştir', 'Ayrıntılar', 'Bulunan', 'Ölçütlere uyan', 'E-postalar', 'Kesilen', 'beklemede', 'kredi', 'Aranıyor', 'İşletme ve iletişim bilgileri toplanıyor', 'Ölçütlere uygunluk kontrol ediliyor'],
  el: ['Ενημέρωση αποτελεσμάτων αναζήτησης…', 'Τρέχουσα εργασία', 'Αλλαγή', 'Λεπτομέρειες', 'Βρέθηκαν', 'Πληρούν τα κριτήρια', 'Email', 'Χρεώθηκαν', 'σε εκκρεμότητα', 'μονάδες', 'Αναζήτηση', 'Συλλογή στοιχείων και επαφών', 'Έλεγχος κριτηρίων'],
  ar: ['جارٍ تحديث نتائج البحث…', 'المهمة الحالية', 'تغيير', 'التفاصيل', 'النتائج', 'مطابقة للمعايير', 'الرسائل', 'المخصوم', 'قيد الاحتساب', 'رصيد', 'جارٍ البحث', 'جارٍ جمع بيانات الأنشطة والاتصال', 'جارٍ التحقق من المعايير'],
  ha: ['Ana sabunta sakamakon bincike…', 'Aikin yanzu', 'Canza', 'Cikakkun bayanai', 'An samo', 'Sun cika sharuɗɗa', 'Imel', 'An cire', 'ana jira', 'kiredit', 'Ana bincike', 'Ana tattara bayanan kamfanoni da na tuntuɓa', 'Ana duba ko sun cika sharuɗɗa'],
  hy: ['Որոնման արդյունքները թարմացվում են…', 'Ընթացիկ առաջադրանք', 'Փոխել', 'Մանրամասներ', 'Գտնվել է', 'Համապատասխանում են չափանիշներին', 'Նամակներ', 'Գանձվել է', 'ճշտվում է', 'կրեդիտ', 'Որոնում', 'Տվյալների և կոնտակտների հավաքում', 'Համապատասխանության ստուգում'],
  th: ['กำลังอัปเดตผลการค้นหา…', 'งานปัจจุบัน', 'เปลี่ยน', 'รายละเอียด', 'พบ', 'ตรงตามเกณฑ์', 'อีเมล', 'หักแล้ว', 'รอคำนวณ', 'เครดิต', 'กำลังค้นหา', 'กำลังรวบรวมข้อมูลธุรกิจและช่องทางติดต่อ', 'กำลังตรวจสอบตามเกณฑ์'],
};
