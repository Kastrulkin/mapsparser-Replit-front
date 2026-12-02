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

export const cardRegenerationFeedback: Record<Language, readonly [
  fixed: string, remaining: string, manual: string, stopped: string, retry: string, unknown: string,
]> = {
  ru: ["Повторно оптимизировано", "Осталось проверить", "Ручная проверка", "Остановлено из-за лимита GigaChat.", "Можно повторить после {time}.", "Неизвестно"],
  en: ["Optimized again", "Still to review", "Needs manual review", "Stopped at the GigaChat rate limit.", "Try again after {time}.", "Unknown"],
  es: ["Optimizados de nuevo", "Pendientes de revisión", "Requieren revisión manual", "Se detuvo al alcanzar el límite de GigaChat.", "Vuelve a intentarlo después de las {time}.", "Desconocido"],
  fr: ["Optimisés à nouveau", "Restent à vérifier", "Vérification manuelle nécessaire", "Arrêt à la limite de requêtes GigaChat.", "Réessayez après {time}.", "Inconnu"],
  de: ["Erneut optimiert", "Noch zu prüfen", "Manuelle Prüfung nötig", "Beim GigaChat-Anfragelimit gestoppt.", "Versuchen Sie es nach {time} erneut.", "Unbekannt"],
  el: ["Βελτιστοποιήθηκαν ξανά", "Απομένουν για έλεγχο", "Χρειάζονται χειροκίνητο έλεγχο", "Η διαδικασία σταμάτησε στο όριο του GigaChat.", "Δοκιμάστε ξανά μετά τις {time}.", "Άγνωστο"],
  tr: ["Yeniden iyileştirilen", "İnceleme bekleyen", "Elle incelenmesi gereken", "GigaChat istek sınırına ulaşıldı.", "Saat {time} sonrasında tekrar deneyin.", "Bilinmiyor"],
  ar: ["تم تحسينها مجددًا", "المتبقية للمراجعة", "تحتاج إلى مراجعة يدوية", "توقفت العملية عند بلوغ حد طلبات GigaChat.", "حاول مجددًا بعد {time}.", "غير معروف"],
  th: ["ปรับปรุงซ้ำแล้ว", "เหลือให้ตรวจสอบ", "ต้องตรวจสอบด้วยตนเอง", "หยุดเพราะถึงขีดจำกัดคำขอ GigaChat", "ลองอีกครั้งหลัง {time}", "ไม่ทราบ"],
  hy: ["Կրկին բարելավվել է", "Մնացել է ստուգել", "Ձեռքով ստուգման կարիք ունի", "Գործընթացը կանգ առավ GigaChat-ի հարցումների սահմանաչափին հասնելուց հետո։", "Կրկին փորձեք {time}-ից հետո։", "Անհայտ"],
  ha: ["An sake ingantawa", "Ya rage a duba", "Sai an duba da hannu", "An tsaya saboda an kai iyakar buƙatun GigaChat.", "Sake gwadawa bayan {time}.", "Ba a sani ba"],
  kk: ["Қайта оңтайландырылды", "Тексеруге қалды", "Қолмен тексеру қажет", "GigaChat сұрау шегіне жеткендіктен тоқтады.", "{time} уақытынан кейін қайта көріңіз.", "Белгісіз"],
};
