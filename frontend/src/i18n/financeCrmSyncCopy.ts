import type { Language } from './LanguageContext.logic';

export const financeCrmSyncCopy: Record<Language, readonly [
  status: string, connection: string, sync: string, lastRun: string, none: string,
  never: string, connected: string, available: string, previewReady: string, previewFailed: string,
  completed: string, partial: string, failed: string, preview: string, confirm: string, hint: string,
]> = {
  ru: ['Статус', 'Подключение', 'Синхронизация', 'Последний запуск', 'Нет', 'Ещё не запускалась', 'Подключено', 'Доступно', 'Данные проверены', 'Проверка не удалась', 'Завершено', 'Завершено с ошибками', 'Сбой', 'Проверить данные', 'Подтвердить импорт', 'Проверьте данные перед импортом. Результат проверки доступен ограниченное время.'],
  en: ['Status', 'Connection', 'Sync', 'Last run', 'None', 'Never run', 'Connected', 'Available', 'Data checked', 'Check failed', 'Completed', 'Completed with errors', 'Failed', 'Check data', 'Confirm import', 'Check the data before importing. The preview expires after a short time.'],
  es: ['Estado', 'Conexión', 'Sincronización', 'Última ejecución', 'Sin datos', 'Aún no se ha ejecutado', 'Conectado', 'Disponible', 'Datos comprobados', 'Error en la comprobación', 'Completado', 'Completado con errores', 'Error', 'Comprobar datos', 'Confirmar importación', 'Revisa los datos antes de importar. La vista previa caduca al cabo de un tiempo.'],
  fr: ['État', 'Connexion', 'Synchronisation', 'Dernière exécution', 'Aucun', 'Jamais lancée', 'Connecté', 'Disponible', 'Données vérifiées', 'Échec de la vérification', 'Terminé', 'Terminé avec des erreurs', 'Échec', 'Vérifier les données', 'Confirmer l’import', 'Vérifiez les données avant l’import. L’aperçu expire après un court délai.'],
  de: ['Status', 'Verbindung', 'Synchronisierung', 'Letzter Lauf', 'Keine Angabe', 'Noch nicht gestartet', 'Verbunden', 'Verfügbar', 'Daten geprüft', 'Prüfung fehlgeschlagen', 'Abgeschlossen', 'Mit Fehlern abgeschlossen', 'Fehlgeschlagen', 'Daten prüfen', 'Import bestätigen', 'Prüfen Sie die Daten vor dem Import. Die Vorschau läuft nach kurzer Zeit ab.'],
  el: ['Κατάσταση', 'Σύνδεση', 'Συγχρονισμός', 'Τελευταία εκτέλεση', 'Δεν υπάρχει', 'Δεν έχει εκτελεστεί', 'Συνδέθηκε', 'Διαθέσιμο', 'Τα δεδομένα ελέγχθηκαν', 'Ο έλεγχος απέτυχε', 'Ολοκληρώθηκε', 'Ολοκληρώθηκε με σφάλματα', 'Απέτυχε', 'Έλεγχος δεδομένων', 'Επιβεβαίωση εισαγωγής', 'Ελέγξτε τα δεδομένα πριν από την εισαγωγή. Η προεπισκόπηση λήγει μετά από λίγο.'],
  tr: ['Durum', 'Bağlantı', 'Eşitleme', 'Son çalıştırma', 'Yok', 'Henüz başlatılmadı', 'Bağlandı', 'Kullanılabilir', 'Veriler kontrol edildi', 'Kontrol başarısız', 'Tamamlandı', 'Hatalarla tamamlandı', 'Başarısız', 'Verileri kontrol et', 'İçe aktarmayı onayla', 'İçe aktarmadan önce verileri kontrol edin. Önizleme kısa süre sonra sona erer.'],
  ar: ['الحالة', 'الربط', 'المزامنة', 'آخر تشغيل', 'لا يوجد', 'لم تُشغّل بعد', 'تم الربط', 'متاح', 'تم التحقّق من البيانات', 'تعذّر التحقّق', 'اكتملت', 'اكتملت مع أخطاء', 'تعذّرت', 'التحقّق من البيانات', 'تأكيد الاستيراد', 'راجع البيانات قبل الاستيراد. تنتهي صلاحية المعاينة بعد مدة قصيرة.'],
  th: ['สถานะ', 'การเชื่อมต่อ', 'การซิงค์', 'ทำงานล่าสุด', 'ไม่มี', 'ยังไม่เคยเริ่ม', 'เชื่อมต่อแล้ว', 'พร้อมใช้งาน', 'ตรวจสอบข้อมูลแล้ว', 'ตรวจสอบไม่สำเร็จ', 'เสร็จแล้ว', 'เสร็จแล้วแต่มีข้อผิดพลาด', 'ไม่สำเร็จ', 'ตรวจสอบข้อมูล', 'ยืนยันการนำเข้า', 'ตรวจสอบข้อมูลก่อนนำเข้า ตัวอย่างจะหมดอายุหลังจากผ่านไประยะหนึ่ง'],
  hy: ['Կարգավիճակ', 'Կապակցում', 'Համաժամացում', 'Վերջին գործարկումը', 'Չկա', 'Դեռ չի գործարկվել', 'Միացված է', 'Հասանելի է', 'Տվյալները ստուգված են', 'Ստուգումը ձախողվել է', 'Ավարտված է', 'Ավարտվել է սխալներով', 'Ձախողվել է', 'Ստուգել տվյալները', 'Հաստատել ներմուծումը', 'Ստուգեք տվյալները ներմուծումից առաջ։ Նախադիտումն ունի սահմանափակ վավերականության ժամկետ։'],
  ha: ['Matsayi', 'Haɗi', 'Daidaita bayanai', 'Lokacin aiki na ƙarshe', 'Babu', 'Ba a fara ba tukuna', 'An haɗa', 'Akwai', 'An duba bayanai', 'Duba bayanai bai yi nasara ba', 'An gama', 'An gama da kurakurai', 'Bai yi nasara ba', 'Duba bayanai', 'Tabbatar da shigo da bayanai', 'Duba bayanan kafin shigo da su. Samfotin yana ƙarewa bayan ɗan lokaci.'],
  kk: ['Күйі', 'Қосылым', 'Синхрондау', 'Соңғы іске қосылуы', 'Жоқ', 'Әлі іске қосылмаған', 'Қосылды', 'Қолжетімді', 'Деректер тексерілді', 'Тексеру сәтсіз аяқталды', 'Аяқталды', 'Қателермен аяқталды', 'Сәтсіз аяқталды', 'Деректерді тексеру', 'Импорттауды растау', 'Импорттау алдында деректерді тексеріңіз. Алдын ала қарау нәтижесі шектеулі уақыт сақталады.'],
};

export const financeCrmConnectionMessages: Record<Language, readonly [missing: string, connected: string]> = {
  ru: ['Заполните поля для {provider}: {fields}.', 'CRM {provider} подключена. Теперь можно проверить данные.'],
  en: ['Fill in these fields for {provider}: {fields}.', '{provider} is connected. You can now check the data.'],
  es: ['Completa estos campos de {provider}: {fields}.', '{provider} está conectado. Ya puedes comprobar los datos.'],
  fr: ['Renseignez ces champs pour {provider} : {fields}.', '{provider} est connecté. Vous pouvez maintenant vérifier les données.'],
  de: ['Füllen Sie diese Felder für {provider} aus: {fields}.', '{provider} ist verbunden. Sie können jetzt die Daten prüfen.'],
  el: ['Συμπληρώστε τα πεδία για το {provider}: {fields}.', 'Το {provider} συνδέθηκε. Μπορείτε τώρα να ελέγξετε τα δεδομένα.'],
  tr: ['{provider} için şu alanları doldurun: {fields}.', '{provider} bağlandı. Artık verileri kontrol edebilirsiniz.'],
  ar: ['أكمل الحقول التالية لنظام {provider}: {fields}.', 'تم ربط {provider}. يمكنك الآن مراجعة البيانات.'],
  th: ['กรอกข้อมูลสำหรับ {provider} ในช่องต่อไปนี้: {fields}', 'เชื่อมต่อ {provider} แล้ว คุณตรวจสอบข้อมูลได้เลย'],
  hy: ['Լրացրեք {provider}-ի հետևյալ դաշտերը՝ {fields}։', '{provider}-ը միացված է։ Այժմ կարող եք ստուգել տվյալները։'],
  ha: ['Cika waɗannan filaye na {provider}: {fields}.', 'An haɗa {provider}. Yanzu za ka iya duba bayanan.'],
  kk: ['{provider} үшін мына өрістерді толтырыңыз: {fields}.', '{provider} қосылды. Енді деректерді тексере аласыз.'],
};
