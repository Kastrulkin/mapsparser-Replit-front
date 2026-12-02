import { localizedNumberFormat } from "@/i18n/localizedNumberFormat";
import type { Language } from '@/i18n/LanguageContext.logic';

export type LocationAlert = { type?: string; message?: string; count?: number; rating?: number };

const alertCopy: Record<Language, readonly [string, string, string]> = {
  ru: ['В карточке нет новостей', 'Отзывов без ответа: {value}', 'Рейтинг ниже 4,5: {value}'],
  en: ['No updates on the listing', 'Unanswered reviews: {value}', 'Rating below 4.5: {value}'],
  es: ['La ficha no tiene novedades', 'Reseñas sin responder: {value}', 'Valoración inferior a 4,5: {value}'],
  fr: ['Aucune actualité sur la fiche', 'Avis sans réponse : {value}', 'Note inférieure à 4,5 : {value}'],
  de: ['Keine Beiträge im Eintrag', 'Unbeantwortete Bewertungen: {value}', 'Bewertung unter 4,5: {value}'],
  el: ['Δεν υπάρχουν ενημερώσεις στην καταχώριση', 'Αναπάντητες κριτικές: {value}', 'Βαθμολογία κάτω από 4,5: {value}'],
  tr: ['İşletme profilinde güncelleme yok', 'Yanıtlanmamış yorumlar: {value}', 'Puan 4,5’in altında: {value}'],
  ar: ['لا توجد تحديثات في صفحة النشاط', 'مراجعات بلا رد: {value}', 'التقييم أقل من ٤٫٥: {value}'],
  th: ['ยังไม่มีโพสต์อัปเดตในหน้าธุรกิจ', 'รีวิวที่ยังไม่ตอบ: {value}', 'คะแนนต่ำกว่า 4.5: {value}'],
  hy: ['Բիզնեսի էջում նորություններ չկան', 'Չպատասխանած կարծիքներ՝ {value}', 'Գնահատականը 4,5-ից ցածր է՝ {value}'],
  ha: ['Babu sabbin bayanai a shafin kasuwancin', 'Sharhin da ba a amsa ba: {value}', 'Ƙima ƙasa da 4.5: {value}'],
  kk: ['Бизнес парақшасында жаңалық жоқ', 'Жауапсыз пікірлер: {value}', 'Рейтинг 4,5-тен төмен: {value}'],
};

export function locationAlertLabel(alert: LocationAlert, language: Language): string {
  const [stale, unanswered, lowRating] = alertCopy[language];
  const format = localizedNumberFormat(language, { maximumFractionDigits: 2 });
  if (alert.type === 'stale_news') return stale;
  if (alert.type === 'unanswered_reviews' && typeof alert.count === 'number' && Number.isFinite(alert.count)) {
    return unanswered.replace('{value}', format.format(alert.count));
  }
  if (alert.type === 'low_rating' && typeof alert.rating === 'number' && Number.isFinite(alert.rating)) {
    return lowRating.replace('{value}', format.format(alert.rating));
  }
  return alert.message?.trim() ?? '';
}
