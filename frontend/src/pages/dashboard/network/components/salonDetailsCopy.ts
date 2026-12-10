import type { Language } from '@/i18n/LanguageContext.logic';

type SalonDetailsCopy = readonly [
  details: string, openLocalos: string, openMap: string, needsReply: string,
  recent: string, positive: string, negative: string, neutral: string, empty: string,
];

export const salonDetailsCopy: Record<Language, SalonDetailsCopy> = {
  ru: ['Сведения о филиале', 'Открыть в LocalOS', 'Открыть на карте', 'Без ответа', 'Последние отзывы', 'Положительный', 'Отрицательный', 'Нейтральный', 'Свежих отзывов пока нет'],
  en: ['Location details', 'Open in LocalOS', 'Open on map', 'Needs a reply', 'Recent reviews', 'Positive', 'Negative', 'Neutral', 'No recent reviews'],
  es: ['Datos del local', 'Abrir en LocalOS', 'Abrir en el mapa', 'Sin respuesta', 'Reseñas recientes', 'Positiva', 'Negativa', 'Neutra', 'No hay reseñas recientes'],
  fr: ['Détails de l’établissement', 'Ouvrir dans LocalOS', 'Voir sur la carte', 'Sans réponse', 'Avis récents', 'Positif', 'Négatif', 'Neutre', 'Aucun avis récent'],
  de: ['Standortdetails', 'In LocalOS öffnen', 'Auf der Karte öffnen', 'Unbeantwortet', 'Aktuelle Bewertungen', 'Positiv', 'Negativ', 'Neutral', 'Keine aktuellen Bewertungen'],
  el: ['Στοιχεία καταστήματος', 'Άνοιγμα στο LocalOS', 'Άνοιγμα στον χάρτη', 'Χωρίς απάντηση', 'Πρόσφατες κριτικές', 'Θετική', 'Αρνητική', 'Ουδέτερη', 'Δεν υπάρχουν πρόσφατες κριτικές'],
  tr: ['Şube ayrıntıları', 'LocalOS’ta aç', 'Haritada aç', 'Yanıt bekliyor', 'Son yorumlar', 'Olumlu', 'Olumsuz', 'Nötr', 'Henüz yeni yorum yok'],
  ar: ['تفاصيل الفرع', 'افتح في LocalOS', 'افتح على الخريطة', 'بلا رد', 'أحدث المراجعات', 'إيجابية', 'سلبية', 'محايدة', 'لا توجد مراجعات حديثة'],
  th: ['รายละเอียดสาขา', 'เปิดใน LocalOS', 'เปิดบนแผนที่', 'ยังไม่ตอบ', 'รีวิวล่าสุด', 'เชิงบวก', 'เชิงลบ', 'เป็นกลาง', 'ยังไม่มีรีวิวล่าสุด'],
  hy: ['Մասնաճյուղի տվյալները', 'Բացել LocalOS-ում', 'Բացել քարտեզում', 'Առանց պատասխանի', 'Վերջին կարծիքները', 'Դրական', 'Բացասական', 'Չեզոք', 'Վերջին շրջանում կարծիքներ չկան'],
  ha: ['Bayanan reshe', 'Buɗe a LocalOS', 'Buɗe a taswira', 'Ba a amsa ba', 'Sharhin baya-bayan nan', 'Mai kyau', 'Mara kyau', 'Tsaka-tsaki', 'Babu sabon sharhi'],
  kk: ['Филиал туралы мәлімет', 'LocalOS-та ашу', 'Картадан ашу', 'Жауапсыз', 'Соңғы пікірлер', 'Оң', 'Теріс', 'Бейтарап', 'Жаңа пікірлер әзірге жоқ'],
};
