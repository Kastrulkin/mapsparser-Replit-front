import type { Language } from '@/i18n/LanguageContext.logic';

type SalonTableCopy = readonly [
  title: string, search: string, empty: string, location: string, status: string,
  rating: string, reviews: string, attention: string, noRating: string, good: string,
];

export const salonTableCopy: Record<Language, SalonTableCopy> = {
  ru: ['Список точек', 'Поиск по точкам…', 'Нет данных по точкам', 'Точка', 'Статус', 'Рейтинг', 'Отзывы', 'Что требует внимания', 'Нет оценки', 'Всё в порядке'],
  en: ['Locations', 'Search locations…', 'No location data', 'Location', 'Status', 'Rating', 'Reviews', 'Needs attention', 'No rating', 'All clear'],
  es: ['Locales', 'Buscar locales…', 'No hay datos de locales', 'Local', 'Estado', 'Valoración', 'Reseñas', 'Requiere atención', 'Sin valoración', 'Todo en orden'],
  fr: ['Établissements', 'Rechercher un établissement…', 'Aucune donnée sur les établissements', 'Établissement', 'État', 'Note', 'Avis', 'À surveiller', 'Aucune note', 'Tout est en ordre'],
  de: ['Standorte', 'Standorte suchen…', 'Keine Standortdaten', 'Standort', 'Status', 'Bewertung', 'Rezensionen', 'Handlungsbedarf', 'Keine Bewertung', 'Alles in Ordnung'],
  el: ['Καταστήματα', 'Αναζήτηση καταστημάτων…', 'Δεν υπάρχουν δεδομένα για τα καταστήματα', 'Κατάστημα', 'Κατάσταση', 'Βαθμολογία', 'Κριτικές', 'Χρειάζεται προσοχή', 'Χωρίς βαθμολογία', 'Όλα εντάξει'],
  tr: ['Şubeler', 'Şube ara…', 'Şube verisi yok', 'Şube', 'Durum', 'Puan', 'Yorumlar', 'İlgilenilmesi gerekenler', 'Puan yok', 'Her şey yolunda'],
  ar: ['الفروع', 'ابحث عن فرع…', 'لا توجد بيانات عن الفروع', 'الفرع', 'الحالة', 'التقييم', 'المراجعات', 'يحتاج إلى متابعة', 'لا يوجد تقييم', 'كل شيء على ما يرام'],
  th: ['สาขา', 'ค้นหาสาขา…', 'ไม่มีข้อมูลสาขา', 'สาขา', 'สถานะ', 'คะแนน', 'รีวิว', 'สิ่งที่ควรตรวจสอบ', 'ยังไม่มีคะแนน', 'ไม่มีปัญหา'],
  hy: ['Մասնաճյուղեր', 'Որոնել մասնաճյուղ…', 'Մասնաճյուղերի տվյալներ չկան', 'Մասնաճյուղ', 'Կարգավիճակ', 'Գնահատական', 'Կարծիքներ', 'Ինչը ուշադրություն է պահանջում', 'Գնահատական չկա', 'Ամեն ինչ կարգին է'],
  ha: ['Rassan kasuwanci', 'Nemo reshe…', 'Babu bayanan rassa', 'Reshe', 'Matsayi', 'Ƙima', 'Sharhi', 'Abin da ke buƙatar kulawa', 'Babu ƙima', 'Komai yana lafiya'],
  kk: ['Филиалдар', 'Филиалды іздеу…', 'Филиалдар туралы дерек жоқ', 'Филиал', 'Күйі', 'Рейтинг', 'Пікірлер', 'Назар аудару қажет', 'Баға жоқ', 'Бәрі дұрыс'],
};
