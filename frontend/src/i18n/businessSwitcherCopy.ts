import type { Language } from './LanguageContext.logic';

type BusinessSwitcherCopy = readonly [
  unnamed: string, choose: string, search: string, placeholder: string,
  noMatch: string, noBusinesses: string, list: string,
];

export const businessSwitcherCopy: Record<Language, BusinessSwitcherCopy> = {
  ru: ['Без названия', 'Выберите бизнес', 'Поиск бизнеса', 'Название или адрес', 'Ничего не найдено', 'Нет доступных бизнесов', 'Бизнесы'],
  en: ['Unnamed business', 'Select a business', 'Search businesses', 'Name or address', 'No matches', 'No businesses available', 'Businesses'],
  es: ['Negocio sin nombre', 'Elige un negocio', 'Buscar negocios', 'Nombre o dirección', 'No hay coincidencias', 'No hay negocios disponibles', 'Negocios'],
  fr: ['Établissement sans nom', 'Choisissez un établissement', 'Rechercher des établissements', 'Nom ou adresse', 'Aucun résultat', 'Aucun établissement disponible', 'Établissements'],
  de: ['Unternehmen ohne Namen', 'Unternehmen auswählen', 'Unternehmen suchen', 'Name oder Adresse', 'Keine Treffer', 'Keine Unternehmen verfügbar', 'Unternehmen'],
  el: ['Επιχείρηση χωρίς όνομα', 'Επιλέξτε επιχείρηση', 'Αναζήτηση επιχειρήσεων', 'Όνομα ή διεύθυνση', 'Δεν βρέθηκαν αποτελέσματα', 'Δεν υπάρχουν διαθέσιμες επιχειρήσεις', 'Επιχειρήσεις'],
  tr: ['Adsız işletme', 'İşletme seçin', 'İşletme ara', 'Ad veya adres', 'Sonuç bulunamadı', 'Kullanılabilir işletme yok', 'İşletmeler'],
  ar: ['نشاط تجاري بلا اسم', 'اختر نشاطًا تجاريًا', 'ابحث عن نشاط تجاري', 'الاسم أو العنوان', 'لا توجد نتائج', 'لا توجد أنشطة تجارية متاحة', 'الأنشطة التجارية'],
  th: ['ธุรกิจที่ยังไม่มีชื่อ', 'เลือกธุรกิจ', 'ค้นหาธุรกิจ', 'ชื่อหรือที่อยู่', 'ไม่พบผลลัพธ์', 'ไม่มีธุรกิจให้เลือก', 'ธุรกิจ'],
  hy: ['Անանուն բիզնես', 'Ընտրեք բիզնեսը', 'Որոնել բիզնեսներ', 'Անուն կամ հասցե', 'Արդյունք չի գտնվել', 'Հասանելի բիզնեսներ չկան', 'Բիզնեսներ'],
  ha: ['Kasuwanci marar suna', 'Zaɓi kasuwanci', 'Nemo kasuwanci', 'Suna ko adireshi', 'Ba a sami sakamako ba', 'Babu kasuwancin da za a zaɓa', 'Kasuwanci'],
  kk: ['Атауы жоқ бизнес', 'Бизнесті таңдаңыз', 'Бизнес іздеу', 'Атауы немесе мекенжайы', 'Ештеңе табылмады', 'Қолжетімді бизнес жоқ', 'Бизнестер'],
};
