import type { Language } from './LanguageContext.logic';

type SearchDetailsCopy = readonly [
  title: string, criteria: string, target: string, candidates: string,
  searches: string, history: string, refreshError: string, retry: string,
];

export const outreachSearchDetailsCopy: Record<Language, SearchDetailsCopy> = {
  ru: ['Подробности поиска', 'Условия поиска', 'Цель', 'Лимит кандидатов', 'Лимит поисковых запросов', 'Компании и история поиска', 'Не удалось обновить состояние. Показаны последние сохранённые данные.', 'Повторить'],
  en: ['Search details', 'Search criteria', 'Target', 'Candidate limit', 'Search query limit', 'Businesses and search history', 'Couldn’t refresh the status. Showing the last saved data.', 'Try again'],
  es: ['Detalles de la búsqueda', 'Criterios de búsqueda', 'Objetivo', 'Límite de candidatos', 'Límite de consultas', 'Negocios e historial de búsqueda', 'No se pudo actualizar el estado. Se muestran los últimos datos guardados.', 'Reintentar'],
  fr: ['Détails de la recherche', 'Critères de recherche', 'Objectif', 'Nombre maximal de candidats', 'Nombre maximal de requêtes', 'Entreprises et historique de recherche', 'Impossible d’actualiser le statut. Les dernières données enregistrées sont affichées.', 'Réessayer'],
  de: ['Suchdetails', 'Suchkriterien', 'Ziel', 'Maximale Anzahl an Kandidaten', 'Maximale Anzahl an Suchanfragen', 'Unternehmen und Suchverlauf', 'Der Status konnte nicht aktualisiert werden. Die zuletzt gespeicherten Daten werden angezeigt.', 'Erneut versuchen'],
  kk: ['Іздеу мәліметтері', 'Іздеу шарттары', 'Мақсат', 'Үміткерлер санының шегі', 'Іздеу сұрауларының шегі', 'Компаниялар мен іздеу тарихы', 'Күйді жаңарту мүмкін болмады. Соңғы сақталған деректер көрсетіліп тұр.', 'Қайталау'],
  tr: ['Arama ayrıntıları', 'Arama ölçütleri', 'Hedef', 'Aday sınırı', 'Arama sorgusu sınırı', 'İşletmeler ve arama geçmişi', 'Durum güncellenemedi. Son kaydedilen veriler gösteriliyor.', 'Tekrar dene'],
  el: ['Λεπτομέρειες αναζήτησης', 'Κριτήρια αναζήτησης', 'Στόχος', 'Όριο υποψηφίων', 'Όριο ερωτημάτων αναζήτησης', 'Επιχειρήσεις και ιστορικό αναζήτησης', 'Δεν ήταν δυνατή η ενημέρωση της κατάστασης. Εμφανίζονται τα τελευταία αποθηκευμένα δεδομένα.', 'Δοκιμάστε ξανά'],
  ar: ['تفاصيل البحث', 'معايير البحث', 'الهدف', 'الحد الأقصى للمرشحين', 'الحد الأقصى لاستعلامات البحث', 'الأنشطة التجارية وسجل البحث', 'تعذّر تحديث الحالة. تُعرض آخر البيانات المحفوظة.', 'إعادة المحاولة'],
  ha: ['Cikakkun bayanan bincike', 'Sharuɗɗan bincike', 'Manufa', 'Iyakacin ’yan takara', 'Iyakacin tambayoyin bincike', 'Kamfanoni da tarihin bincike', 'An kasa sabunta matsayin aikin. Ana nuna bayanan da aka adana na ƙarshe.', 'Sake gwadawa'],
  hy: ['Որոնման մանրամասներ', 'Որոնման չափանիշներ', 'Նպատակ', 'Թեկնածուների առավելագույն թիվը', 'Որոնման հարցումների առավելագույն թիվը', 'Ընկերություններ և որոնման պատմություն', 'Չհաջողվեց թարմացնել կարգավիճակը։ Ցուցադրվում են վերջին պահպանված տվյալները։', 'Կրկին փորձել'],
  th: ['รายละเอียดการค้นหา', 'เกณฑ์การค้นหา', 'เป้าหมาย', 'จำนวนธุรกิจที่พิจารณาได้สูงสุด', 'จำนวนคำค้นสูงสุด', 'รายชื่อธุรกิจและประวัติการค้นหา', 'อัปเดตสถานะไม่ได้ ขณะนี้แสดงข้อมูลที่บันทึกไว้ล่าสุด', 'ลองอีกครั้ง'],
};
