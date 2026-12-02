import type { Language } from './LanguageContext.logic';
import { localizedNumberFormat } from './localizedNumberFormat';

export type TodayLocationAttention = {
  unanswered_reviews?: number;
  missing_map_data?: boolean;
  map_age_days?: number;
  rating?: number;
};

const copy: Record<Language, readonly [reviews: string, missing: string, age: string, rating: string]> = {
  ru: ['Отзывов без ответа: {n}', 'Нет данных карты', 'Дней с обновления: {n}', 'Рейтинг: {n}'],
  en: ['Unanswered reviews: {n}', 'Map data is missing', 'Days since update: {n}', 'Rating: {n}'],
  es: ['Reseñas sin responder: {n}', 'No hay datos del mapa', 'Días desde la actualización: {n}', 'Valoración: {n}'],
  fr: ['Avis sans réponse : {n}', 'Données cartographiques manquantes', 'Jours depuis la mise à jour : {n}', 'Note : {n}'],
  de: ['Unbeantwortete Bewertungen: {n}', 'Kartendaten fehlen', 'Tage seit der Aktualisierung: {n}', 'Bewertung: {n}'],
  el: ['Κριτικές χωρίς απάντηση: {n}', 'Λείπουν δεδομένα χάρτη', 'Ημέρες από την ενημέρωση: {n}', 'Βαθμολογία: {n}'],
  tr: ['Yanıtlanmamış yorum sayısı: {n}', 'Harita verisi yok', 'Güncellemenin üzerinden geçen gün: {n}', 'Puan: {n}'],
  ar: ['تقييمات بلا رد: {n}', 'بيانات الخرائط غير متاحة', 'الأيام منذ آخر تحديث: {n}', 'التقييم: {n}'],
  th: ['รีวิวที่ยังไม่ได้ตอบ: {n}', 'ไม่มีข้อมูลแผนที่', 'จำนวนวันนับจากอัปเดตล่าสุด: {n}', 'คะแนน: {n}'],
  hy: ['Անպատասխան կարծիքներ՝ {n}', 'Քարտեզի տվյալները բացակայում են', 'Թարմացումից անցած օրերը՝ {n}', 'Գնահատական՝ {n}'],
  ha: ['Ra’ayoyin da ba a amsa ba: {n}', 'Babu bayanan taswira', 'Kwanaki tun sabuntawa: {n}', 'Ƙima: {n}'],
  kk: ['Жауапсыз пікірлер: {n}', 'Карта деректері жоқ', 'Жаңартылғаннан бері өткен күн: {n}', 'Рейтинг: {n}'],
};

export function describeTodayLocation(language: Language, facts?: TodayLocationAttention) {
  if (!facts) return '';
  const [reviews, missing, age, rating] = copy[language];
  const number = localizedNumberFormat(language);
  const fill = (template: string, value?: number) => value === undefined ? '' : template.replace('{n}', number.format(value));
  return [
    fill(reviews, facts.unanswered_reviews),
    facts.missing_map_data ? missing : fill(age, facts.map_age_days),
    fill(rating, facts.rating),
  ].filter(Boolean).join(' · ');
}
