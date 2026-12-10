import type { Language } from '@/i18n/LanguageContext.logic';

type NetworkKpiCopy = readonly [
  coverage: string, active: string, needsReview: string, offline: string,
  allOperating: string, reviewCount: string, rating: string, negative: string,
  previous: string, negativeTarget: string,
];

export const networkKpiCopy: Record<Language, NetworkKpiCopy> = {
  ru: ['Покрытие сети', 'Активные', 'Нужна проверка', 'Неактивные', 'Все точки работают штатно', 'Точек требуют внимания: {count}', 'Средний рейтинг', 'Негативные отзывы', 'к прошлому периоду', 'Цель: <5%'],
  en: ['Network coverage', 'Active', 'Needs review', 'Offline', 'All locations are operating normally', 'Locations that need attention: {count}', 'Average rating', 'Negative reviews', 'vs. previous period', 'Target: <5%'],
  es: ['Cobertura de la red', 'Activos', 'Requieren revisión', 'Inactivos', 'Todos los locales funcionan con normalidad', 'Locales que requieren atención: {count}', 'Valoración media', 'Reseñas negativas', 'frente al periodo anterior', 'Objetivo: <5 %'],
  fr: ['Couverture du réseau', 'Actifs', 'À vérifier', 'Inactifs', 'Tous les établissements fonctionnent normalement', 'Établissements à vérifier : {count}', 'Note moyenne', 'Avis négatifs', 'par rapport à la période précédente', 'Objectif : < 5 %'],
  de: ['Netzabdeckung', 'Aktiv', 'Prüfung nötig', 'Offline', 'Alle Standorte arbeiten normal', 'Standorte mit Handlungsbedarf: {count}', 'Durchschnittliche Bewertung', 'Negative Bewertungen', 'gegenüber dem Vorzeitraum', 'Ziel: unter 5 %'],
  el: ['Κάλυψη δικτύου', 'Ενεργά', 'Χρειάζονται έλεγχο', 'Ανενεργά', 'Όλα τα σημεία λειτουργούν κανονικά', 'Σημεία που χρειάζονται προσοχή: {count}', 'Μέση βαθμολογία', 'Αρνητικές κριτικές', 'σε σχέση με την προηγούμενη περίοδο', 'Στόχος: κάτω από 5%'],
  tr: ['Ağ kapsamı', 'Etkin', 'Kontrol edilmeli', 'Çevrimdışı', 'Tüm şubeler normal çalışıyor', 'İlgilenilmesi gereken şube sayısı: {count}', 'Ortalama puan', 'Olumsuz yorumlar', 'önceki döneme göre', 'Hedef: %5’in altı'],
  ar: ['تغطية الشبكة', 'نشطة', 'تحتاج إلى مراجعة', 'غير نشطة', 'جميع الفروع تعمل بشكل طبيعي', 'عدد الفروع التي تحتاج إلى متابعة: {count}', 'متوسط التقييم', 'المراجعات السلبية', 'مقارنة بالفترة السابقة', 'الهدف: أقل من ٥٪'],
  th: ['สถานะสาขาในเครือ', 'เปิดใช้งาน', 'ต้องตรวจสอบ', 'ไม่เปิดใช้งาน', 'ทุกสาขาดำเนินงานตามปกติ', 'สาขาที่ต้องตรวจสอบ: {count}', 'คะแนนเฉลี่ย', 'รีวิวเชิงลบ', 'เทียบกับช่วงก่อนหน้า', 'เป้าหมาย: ต่ำกว่า 5%'],
  hy: ['Ցանցի ծածկույթ', 'Ակտիվ', 'Ստուգման կարիք ունեն', 'Ոչ ակտիվ', 'Բոլոր մասնաճյուղերն աշխատում են բնականոն', 'Ուշադրության կարիք ունեցող մասնաճյուղեր՝ {count}', 'Միջին գնահատական', 'Բացասական կարծիքներ', 'նախորդ ժամանակահատվածի համեմատ', 'Նպատակ՝ 5%-ից պակաս'],
  ha: ['Yanayin rassan kasuwanci', 'Suna aiki', 'A duba', 'Ba sa aiki', 'Dukkan rassan suna aiki yadda ya kamata', 'Rassan da ke buƙatar kulawa: {count}', 'Matsakaicin ƙima', 'Sharhi marasa kyau', 'idan aka kwatanta da lokacin da ya gabata', 'Manufa: ƙasa da 5%'],
  kk: ['Желінің қамтуы', 'Белсенді', 'Тексеру қажет', 'Белсенді емес', 'Барлық нүкте қалыпты жұмыс істеп тұр', 'Назар аударуды қажет ететін нүктелер: {count}', 'Орташа рейтинг', 'Теріс пікірлер', 'алдыңғы кезеңмен салыстырғанда', 'Мақсат: 5%-дан төмен'],
};

type RetentionCopy = readonly [title: string, requiresCrm: string, connectCrm: string, returning: string, benchmark: string];

export const networkRetentionCopy: Record<Language, RetentionCopy> = {
  ru: ['Потенциал возврата клиентов', 'Для расчёта нужна CRM', 'Подключить CRM', 'возвращаются', 'Ориентир'],
  en: ['Customer retention potential', 'Connect a CRM to see this metric', 'Connect CRM', 'returning customers', 'Benchmark'],
  es: ['Potencial de retorno de clientes', 'Conecta un CRM para ver este indicador', 'Conectar CRM', 'clientes que regresan', 'Referencia'],
  fr: ['Potentiel de retour des clients', 'Connectez un CRM pour voir cet indicateur', 'Connecter un CRM', 'clients qui reviennent', 'Repère'],
  de: ['Potenzial für Wiederbesuche', 'Verbinden Sie ein CRM, um diese Kennzahl zu sehen', 'CRM verbinden', 'wiederkehrende Kunden', 'Richtwert'],
  el: ['Πιθανότητα επιστροφής πελατών', 'Συνδέστε ένα CRM για να δείτε τον δείκτη', 'Σύνδεση CRM', 'πελάτες που επιστρέφουν', 'Τιμή αναφοράς'],
  tr: ['Müşterilerin geri dönme potansiyeli', 'Bu metriği görmek için CRM bağlayın', 'CRM bağla', 'geri dönen müşteriler', 'Referans değer'],
  ar: ['إمكانية عودة العملاء', 'اربط نظام إدارة العملاء لعرض هذا المؤشر', 'ربط نظام إدارة العملاء', 'العملاء العائدون', 'القيمة المرجعية'],
  th: ['โอกาสที่ลูกค้าจะกลับมาใช้บริการ', 'เชื่อมระบบ CRM เพื่อดูตัวชี้วัดนี้', 'เชื่อม CRM', 'ลูกค้าที่กลับมาใช้บริการ', 'เกณฑ์อ้างอิง'],
  hy: ['Հաճախորդների վերադարձի ներուժը', 'Այս ցուցանիշը տեսնելու համար միացրեք CRM-ը', 'Միացնել CRM-ը', 'վերադարձող հաճախորդներ', 'Ուղենիշ'],
  ha: ['Yiwuwar dawowar abokan ciniki', 'Haɗa CRM don ganin wannan ma’auni', 'Haɗa CRM', 'abokan ciniki masu dawowa', 'Ma’aunin kwatance'],
  kk: ['Клиенттердің қайта келу әлеуеті', 'Бұл көрсеткішті көру үшін CRM қосыңыз', 'CRM қосу', 'қайта келген клиенттер', 'Бағдар'],
};

type RatingDistributionCopy = readonly [title: string, median: string, explanation: string];

export const ratingDistributionCopy: Record<Language, RatingDistributionCopy> = {
  ru: ['Распределение рейтингов', 'P50 (медиана)', 'P50 — середина распределения. P90 и P99 показывают верхнюю часть диапазона рейтингов.'],
  en: ['Rating distribution', 'P50 (median)', 'P50 is the midpoint. P90 and P99 show the upper end of the rating range.'],
  es: ['Distribución de valoraciones', 'P50 (mediana)', 'P50 es el punto medio. P90 y P99 muestran la parte alta del rango de valoraciones.'],
  fr: ['Répartition des notes', 'P50 (médiane)', 'P50 est la valeur centrale. P90 et P99 se situent dans le haut de la distribution.'],
  de: ['Verteilung der Bewertungen', 'P50 (Median)', 'P50 ist der mittlere Wert. P90 und P99 zeigen den oberen Bewertungsbereich.'],
  el: ['Κατανομή βαθμολογιών', 'P50 (διάμεσος)', 'Το P50 είναι η διάμεσος. Τα P90 και P99 βρίσκονται στο πάνω μέρος της κατανομής.'],
  tr: ['Puan dağılımı', 'P50 (medyan)', 'P50 ortanca değerdir. P90 ve P99, puan dağılımının üst bölümünü gösterir.'],
  ar: ['توزيع التقييمات', 'P50 (الوسيط)', 'يمثل P50 وسيط التقييمات. ويشير P90 وP99 إلى الجزء الأعلى من التوزيع.'],
  th: ['การกระจายของคะแนน', 'P50 (มัธยฐาน)', 'P50 คือค่ากลางของคะแนน ส่วน P90 และ P99 อยู่ในช่วงคะแนนสูง'],
  hy: ['Գնահատականների բաշխումը', 'P50 (մեդիան)', 'P50-ը միջնարժեքն է։ P90-ը և P99-ը ցույց են տալիս գնահատականների վերին հատվածը։'],
  ha: ['Rarrabuwar ƙimomi', 'P50 (ƙimar tsakiya)', 'P50 ita ce ƙimar tsakiya. P90 da P99 suna nuna ɓangaren da ƙimomi suka fi girma.'],
  kk: ['Рейтингтердің таралуы', 'P50 (медиана)', 'P50 — таралудың ортасы. P90 пен P99 рейтингтердің жоғарғы бөлігін көрсетеді.'],
};
