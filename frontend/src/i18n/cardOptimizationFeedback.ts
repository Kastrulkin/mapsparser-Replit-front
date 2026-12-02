import type { Language } from './LanguageContext.logic';

export const cardOptimizationFeedback: Record<Language, readonly [done: string, none: string, errors: string, limited: string]> = {
  ru: ['Оптимизировано услуг: {n}', 'Ни одна услуга не оптимизирована.', 'Ошибки: {n}', 'Ограничение GigaChat (429): {n}'],
  en: ['Services optimized: {n}', 'No services were optimized.', 'Errors: {n}', 'GigaChat rate limits (429): {n}'],
  es: ['Servicios optimizados: {n}', 'No se optimizó ningún servicio.', 'Errores: {n}', 'Límites de GigaChat (429): {n}'],
  fr: ['Services optimisés : {n}', 'Aucun service n’a été optimisé.', 'Erreurs : {n}', 'Limites de GigaChat (429) : {n}'],
  de: ['Optimierte Leistungen: {n}', 'Es wurde keine Leistung optimiert.', 'Fehler: {n}', 'Anfragelimit von GigaChat (429): {n}'],
  el: ['Βελτιστοποιημένες υπηρεσίες: {n}', 'Δεν βελτιστοποιήθηκε καμία υπηρεσία.', 'Σφάλματα: {n}', 'Όριο αιτημάτων GigaChat (429): {n}'],
  tr: ['İyileştirilen hizmet sayısı: {n}', 'Hiçbir hizmet iyileştirilemedi.', 'Hata sayısı: {n}', 'GigaChat istek sınırı (429): {n}'],
  ar: ['الخدمات التي تم تحسينها: {n}', 'لم يتم تحسين أي خدمة.', 'الأخطاء: {n}', 'تجاوز حد طلبات GigaChat ‏(429): {n}'],
  th: ['บริการที่ปรับปรุงแล้ว: {n} รายการ', 'ไม่มีบริการที่ปรับปรุงสำเร็จ', 'ข้อผิดพลาด: {n} ครั้ง', 'เกินขีดจำกัดคำขอ GigaChat (429): {n} ครั้ง'],
  hy: ['Բարելավված ծառայություններ՝ {n}', 'Ոչ մի ծառայություն չի բարելավվել։', 'Սխալներ՝ {n}', 'GigaChat-ի հարցումների սահմանաչափ (429)՝ {n}'],
  ha: ['Hidimomin da aka inganta: {n}', 'Ba a inganta wata hidima ba.', 'Kurakurai: {n}', 'Iyakar buƙatun GigaChat (429): {n}'],
  kk: ['Оңтайландырылған қызметтер: {n}', 'Ешбір қызмет оңтайландырылмады.', 'Қателер: {n}', 'GigaChat сұрау шегі (429): {n}'],
};
