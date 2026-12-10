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

export const cardRegenerationProgress: Record<Language, readonly [
  business: string, searching: string, empty: string, confirm: string, started: string, processed: string,
]> = {
  ru: ['Выберите компанию, чтобы повторить оптимизацию.', 'Ищем до 10 услуг, которые можно улучшить…', 'Нет услуг для повторной оптимизации.', 'Найдено услуг для улучшения: {total}. Обработать до {limit}?', 'Оптимизация запущена.', 'Обработано {done} из {total}'],
  en: ['Select a business to run optimization again.', 'Looking for up to 10 services to improve…', 'No services need another round of optimization.', 'Services that could be improved: {total}. Process up to {limit}?', 'Optimization started.', 'Processed {done} of {total}'],
  es: ['Selecciona un negocio para volver a optimizar.', 'Buscando hasta 10 servicios que se puedan mejorar…', 'Ningún servicio necesita otra optimización.', 'Servicios que se pueden mejorar: {total}. ¿Procesar hasta {limit}?', 'Optimización iniciada.', 'Procesados {done} de {total}'],
  fr: ['Sélectionnez un établissement pour relancer l’optimisation.', 'Recherche de 10 services à améliorer au maximum…', 'Aucun service à optimiser de nouveau.', 'Services à améliorer : {total}. En traiter jusqu’à {limit} ?', 'Optimisation lancée.', '{done} sur {total} traités'],
  de: ['Wählen Sie ein Unternehmen aus, um die Optimierung erneut zu starten.', 'Wir suchen bis zu 10 Leistungen, die sich verbessern lassen…', 'Keine Leistungen müssen erneut optimiert werden.', 'Leistungen mit Verbesserungspotenzial: {total}. Bis zu {limit} bearbeiten?', 'Optimierung gestartet.', '{done} von {total} bearbeitet'],
  el: ['Επιλέξτε επιχείρηση για νέα βελτιστοποίηση.', 'Αναζήτηση έως 10 υπηρεσιών για βελτίωση…', 'Καμία υπηρεσία δεν χρειάζεται νέα βελτιστοποίηση.', 'Υπηρεσίες προς βελτίωση: {total}. Να γίνει επεξεργασία έως {limit};', 'Η βελτιστοποίηση ξεκίνησε.', 'Ολοκληρώθηκαν {done} από {total}'],
  tr: ['Yeniden iyileştirmek için bir işletme seçin.', 'İyileştirilebilecek en fazla 10 hizmet aranıyor…', 'Yeniden iyileştirme gerektiren hizmet yok.', 'İyileştirilebilecek hizmet sayısı: {total}. En fazla {limit} hizmet işlensin mi?', 'İyileştirme başladı.', '{total} hizmetin {done} tanesi işlendi'],
  ar: ['اختر نشاطًا تجاريًا لإعادة التحسين.', 'نبحث عن خدمات قابلة للتحسين، بحد أقصى 10 خدمات…', 'لا توجد خدمات تحتاج إلى إعادة التحسين.', 'الخدمات القابلة للتحسين: {total}. هل تريد معالجة ما يصل إلى {limit}؟', 'بدأ التحسين.', 'تمت معالجة {done} من {total}'],
  th: ['เลือกธุรกิจก่อนเริ่มปรับปรุงอีกครั้ง', 'กำลังค้นหาบริการที่ควรปรับปรุงสูงสุด 10 รายการ…', 'ไม่มีบริการที่ต้องปรับปรุงอีกครั้ง', 'พบบริการที่ควรปรับปรุง {total} รายการ ดำเนินการสูงสุด {limit} รายการหรือไม่', 'เริ่มปรับปรุงแล้ว', 'ดำเนินการแล้ว {done} จาก {total} รายการ'],
  hy: ['Կրկին բարելավելու համար ընտրեք բիզնեսը։', 'Փնտրում ենք բարելավման ենթակա մինչև 10 ծառայություն…', 'Կրկին բարելավման ենթակա ծառայություններ չկան։', 'Բարելավման ենթակա ծառայություններ՝ {total}։ Մշակե՞լ մինչև {limit} ծառայություն։', 'Բարելավումը սկսվել է։', 'Մշակվել է {done}՝ {total}-ից'],
  ha: ['Zaɓi kasuwanci don sake inganta hidimomi.', 'Ana neman hidimomi har 10 da za a inganta…', 'Babu hidimar da take buƙatar sake ingantawa.', 'Hidimomin da za a iya ingantawa: {total}. A sarrafa har {limit}?', 'An fara ingantawa.', 'An sarrafa {done} cikin {total}'],
  kk: ['Қайта оңтайландыру үшін компанияны таңдаңыз.', 'Жақсартуға болатын 10 қызметке дейін іздеп жатырмыз…', 'Қайта оңтайландыруды қажет ететін қызметтер жоқ.', 'Жақсартуға болатын қызметтер саны: {total}. {limit} қызметке дейін өңдейміз бе?', 'Оңтайландыру басталды.', '{total} қызметтің {done} өңделді'],
};

export const cardOptimizationDraftReady: Record<Language, string> = {
  ru: 'SEO-вариант готов. Откройте копию услуги в LocalOS, чтобы проверить и принять правки.',
  en: 'Your SEO suggestion is ready. Open the copy of the service in LocalOS to review and accept the changes.',
  es: 'La propuesta SEO está lista. Abre la copia del servicio en LocalOS para revisar y aceptar los cambios.',
  fr: 'La suggestion SEO est prête. Ouvrez la copie du service dans LocalOS pour vérifier et accepter les modifications.',
  de: 'Der SEO-Vorschlag ist fertig. Öffnen Sie die Kopie der Leistung in LocalOS, um die Änderungen zu prüfen und zu übernehmen.',
  el: 'Η πρόταση SEO είναι έτοιμη. Ανοίξτε το αντίγραφο της υπηρεσίας στο LocalOS για να ελέγξετε και να αποδεχτείτε τις αλλαγές.',
  tr: 'SEO önerisi hazır. Değişiklikleri incelemek ve kabul etmek için hizmetin LocalOS kopyasını açın.',
  ar: 'اقتراح تحسين الظهور في البحث جاهز. افتح نسخة الخدمة في LocalOS لمراجعة التعديلات وقبولها.',
  th: 'คำแนะนำ SEO พร้อมแล้ว เปิดสำเนาบริการใน LocalOS เพื่อตรวจสอบและยอมรับการแก้ไข',
  hy: 'SEO առաջարկը պատրաստ է։ Բացեք ծառայության պատճենը LocalOS-ում՝ փոփոխությունները ստուգելու և ընդունելու համար։',
  ha: 'Shawarar SEO ta shirya. Buɗe kwafin hidimar a LocalOS don duba gyare-gyaren kuma ka amince da su.',
  kk: 'SEO ұсынысы дайын. Өзгерістерді тексеріп, қабылдау үшін LocalOS-та қызметтің көшірмесін ашыңыз.',
};
