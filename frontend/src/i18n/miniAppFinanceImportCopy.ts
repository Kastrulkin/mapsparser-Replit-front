import type { Language } from './LanguageContext.logic';

export const miniAppFinanceImportCopy: Record<Language, readonly [
  chatTitle: string, chatIntro: string, dateHint: string, fileTitle: string,
  fileIntro: string, templateType: string, template: string, chooseFile: string,
]> = {
  ru: ['Текст, голос или фото', 'Напишите или надиктуйте итоги в чате либо приложите фото отчёта. Проверьте даты, валюту и суммы перед сохранением. Неизвестные значения можно пропустить.', 'Для недели укажите даты начала и конца, для месяца — название месяца и год.', 'Импорт финансовых данных', 'Загрузите файл CSV, TSV или Excel. Проверьте строки и ошибки перед импортом.', 'Тип шаблона', 'Скачать шаблон', 'Выбрать файл'],
  en: ['Text, voice, or photo', 'Type or dictate the totals in chat, or attach a photo of the report. Check the dates, currency, and amounts before saving. Leave unknown values blank.', 'For a week, give the start and end dates. For a month, give the month and year.', 'Import financial data', 'Upload a CSV, TSV, or Excel file. Review the rows and any errors before importing.', 'Template type', 'Download template', 'Choose file'],
  es: ['Texto, voz o foto', 'Escribe o dicta los totales en el chat, o adjunta una foto del informe. Revisa las fechas, la moneda y los importes antes de guardar. Puedes omitir los datos que desconozcas.', 'Para una semana, indica las fechas de inicio y fin. Para un mes, indica el mes y el año.', 'Importar datos financieros', 'Sube un archivo CSV, TSV o Excel. Revisa las filas y los errores antes de importar.', 'Tipo de plantilla', 'Descargar plantilla', 'Elegir archivo'],
  fr: ['Texte, voix ou photo', 'Écrivez ou dictez les chiffres dans le chat, ou joignez une photo du rapport. Vérifiez les dates, la devise et les montants avant d’enregistrer. Laissez de côté les valeurs inconnues.', 'Pour une semaine, indiquez les dates de début et de fin. Pour un mois, précisez le mois et l’année.', 'Importer des données financières', 'Importez un fichier CSV, TSV ou Excel. Vérifiez les lignes et les éventuelles erreurs avant de lancer l’import.', 'Type de modèle', 'Télécharger le modèle', 'Choisir un fichier'],
  de: ['Text, Sprache oder Foto', 'Geben Sie die Summen im Chat ein, diktieren Sie sie oder hängen Sie ein Foto des Berichts an. Prüfen Sie Datum, Währung und Beträge vor dem Speichern. Unbekannte Werte können Sie auslassen.', 'Geben Sie für eine Woche Start- und Enddatum an. Für einen Monat genügen Monat und Jahr.', 'Finanzdaten importieren', 'Laden Sie eine CSV-, TSV- oder Excel-Datei hoch. Prüfen Sie Zeilen und mögliche Fehler vor dem Import.', 'Vorlagentyp', 'Vorlage herunterladen', 'Datei auswählen'],
  el: ['Κείμενο, φωνή ή φωτογραφία', 'Γράψτε ή υπαγορεύστε τα σύνολα στη συνομιλία ή επισυνάψτε φωτογραφία της αναφοράς. Ελέγξτε ημερομηνίες, νόμισμα και ποσά πριν από την αποθήκευση. Παραλείψτε όσα δεν γνωρίζετε.', 'Για εβδομάδα, δώστε τις ημερομηνίες έναρξης και λήξης. Για μήνα, γράψτε μήνα και έτος.', 'Εισαγωγή οικονομικών δεδομένων', 'Ανεβάστε αρχείο CSV, TSV ή Excel. Ελέγξτε τις γραμμές και τυχόν σφάλματα πριν από την εισαγωγή.', 'Τύπος προτύπου', 'Λήψη προτύπου', 'Επιλογή αρχείου'],
  tr: ['Metin, ses veya fotoğraf', 'Toplamları sohbete yazın, sesli söyleyin veya raporun fotoğrafını ekleyin. Kaydetmeden önce tarihleri, para birimini ve tutarları kontrol edin. Bilmediğiniz değerleri boş bırakın.', 'Hafta için başlangıç ve bitiş tarihlerini, ay için ay ve yılı belirtin.', 'Finansal verileri içe aktar', 'CSV, TSV veya Excel dosyası yükleyin. İçe aktarmadan önce satırları ve varsa hataları kontrol edin.', 'Şablon türü', 'Şablonu indir', 'Dosya seç'],
  ar: ['نص أو صوت أو صورة', 'اكتب الإجماليات في المحادثة أو أملِها صوتيًا أو أرفق صورة التقرير. راجع التواريخ والعملة والمبالغ قبل الحفظ. يمكنك ترك القيم المجهولة فارغة.', 'للأسبوع، حدّد تاريخي البداية والنهاية. وللشهر، اذكر الشهر والسنة.', 'استيراد البيانات المالية', 'ارفع ملف CSV أو TSV أو Excel. راجع الصفوف وأي أخطاء قبل الاستيراد.', 'نوع القالب', 'تنزيل القالب', 'اختيار ملف'],
  th: ['ข้อความ เสียง หรือรูปภาพ', 'พิมพ์หรือบอกยอดด้วยเสียงในแชท หรือแนบรูปถ่ายรายงาน ตรวจสอบวันที่ สกุลเงิน และยอดก่อนบันทึก ข้ามตัวเลขที่ไม่ทราบได้', 'สำหรับรายสัปดาห์ ให้ระบุวันเริ่มและวันสิ้นสุด สำหรับรายเดือน ให้ระบุเดือนและปี', 'นำเข้าข้อมูลการเงิน', 'อัปโหลดไฟล์ CSV, TSV หรือ Excel ตรวจสอบแต่ละแถวและข้อผิดพลาดก่อนนำเข้า', 'ประเภทเทมเพลต', 'ดาวน์โหลดเทมเพลต', 'เลือกไฟล์'],
  hy: ['Տեքստ, ձայն կամ լուսանկար', 'Ամփոփ տվյալները գրեք կամ թելադրեք զրույցում, կամ կցեք հաշվետվության լուսանկարը։ Պահպանելուց առաջ ստուգեք ամսաթվերը, արժույթն ու գումարները։ Անհայտ արժեքները կարող եք բաց թողնել։', 'Շաբաթվա համար նշեք սկզբի ու ավարտի ամսաթվերը։ Ամսվա համար նշեք ամիսը և տարին։', 'Ներմուծել ֆինանսական տվյալները', 'Վերբեռնեք CSV, TSV կամ Excel ֆայլ։ Ներմուծելուց առաջ ստուգեք տողերն ու հնարավոր սխալները։', 'Կաղապարի տեսակը', 'Ներբեռնել կաղապարը', 'Ընտրել ֆայլ'],
  ha: ['Rubutu, murya ko hoto', 'Rubuta ko faɗi jimillar a hira, ko haɗa hoton rahoton. Duba ranaku, nau’in kuɗi da adadin kuɗi kafin adanawa. Ka bar alkaluman da ba ka sani ba.', 'Idan na mako ne, saka ranar farawa da ranar ƙarewa. Idan na wata ne, saka wata da shekara.', 'Shigo da bayanan kuɗi', 'Loda fayil ɗin CSV, TSV ko Excel. Duba layuka da kurakurai kafin shigo da bayanan.', 'Nau’in samfuri', 'Sauke samfuri', 'Zaɓi fayil'],
  kk: ['Мәтін, дауыс немесе фото', 'Қорытындыларды чатқа жазыңыз, дауыспен айтыңыз немесе есептің фотосын тіркеңіз. Сақтамас бұрын күндерді, валютаны және сомаларды тексеріңіз. Белгісіз мәндерді бос қалдыруға болады.', 'Апта үшін басталу және аяқталу күндерін, ай үшін ай мен жылды көрсетіңіз.', 'Қаржы деректерін импорттау', 'CSV, TSV немесе Excel файлын жүктеңіз. Импорттау алдында жолдар мен қателерді тексеріңіз.', 'Үлгі түрі', 'Үлгіні жүктеп алу', 'Файл таңдау'],
};

export const financeImportPreviewCopy: Record<Language, readonly [
  inspect: string, inspecting: string, title: string, total: string, valid: string,
  errors: string, mapping: string, importing: string, recheck: string, confirm: string,
]> = {
  ru: ['Проверить перед импортом', 'Проверяем строки…', 'Проверка файла', 'Всего', 'Готово к импорту', 'Ошибки', 'Сопоставление колонок', 'Импортируем…', 'Снова проверить файл', 'Подтвердить импорт ({count})'],
  en: ['Check before importing', 'Checking rows…', 'File check', 'Total', 'Ready to import', 'Errors', 'Column mapping', 'Importing…', 'Check the file again', 'Confirm import ({count})'],
  es: ['Comprobar antes de importar', 'Comprobando filas…', 'Comprobación del archivo', 'Total', 'Listas para importar', 'Errores', 'Asignación de columnas', 'Importando…', 'Volver a comprobar el archivo', 'Confirmar importación ({count})'],
  fr: ['Vérifier avant l’import', 'Vérification des lignes…', 'Vérification du fichier', 'Total', 'Prêtes à importer', 'Erreurs', 'Correspondance des colonnes', 'Import en cours…', 'Vérifier à nouveau le fichier', 'Confirmer l’import ({count})'],
  de: ['Vor dem Import prüfen', 'Zeilen werden geprüft…', 'Dateiprüfung', 'Insgesamt', 'Bereit zum Import', 'Fehler', 'Spaltenzuordnung', 'Import läuft…', 'Datei erneut prüfen', 'Import bestätigen ({count})'],
  el: ['Έλεγχος πριν από την εισαγωγή', 'Έλεγχος γραμμών…', 'Έλεγχος αρχείου', 'Σύνολο', 'Έτοιμες για εισαγωγή', 'Σφάλματα', 'Αντιστοίχιση στηλών', 'Εισαγωγή…', 'Επανέλεγχος αρχείου', 'Επιβεβαίωση εισαγωγής ({count})'],
  tr: ['İçe aktarmadan önce kontrol et', 'Satırlar kontrol ediliyor…', 'Dosya kontrolü', 'Toplam', 'İçe aktarmaya hazır', 'Hatalar', 'Sütun eşleştirme', 'İçe aktarılıyor…', 'Dosyayı yeniden kontrol et', 'İçe aktarmayı onayla ({count})'],
  ar: ['تحقّق قبل الاستيراد', 'جارٍ التحقّق من الصفوف…', 'التحقّق من الملف', 'الإجمالي', 'جاهزة للاستيراد', 'الأخطاء', 'مطابقة الأعمدة', 'جارٍ الاستيراد…', 'تحقّق من الملف مجددًا', 'تأكيد الاستيراد ({count})'],
  th: ['ตรวจสอบก่อนนำเข้า', 'กำลังตรวจสอบแต่ละแถว…', 'ผลตรวจสอบไฟล์', 'ทั้งหมด', 'พร้อมนำเข้า', 'ข้อผิดพลาด', 'จับคู่คอลัมน์', 'กำลังนำเข้า…', 'ตรวจสอบไฟล์อีกครั้ง', 'ยืนยันการนำเข้า ({count})'],
  hy: ['Ստուգել ներմուծելուց առաջ', 'Ստուգում ենք տողերը…', 'Ֆայլի ստուգում', 'Ընդամենը', 'Պատրաստ է ներմուծման', 'Սխալներ', 'Սյունակների համապատասխանեցում', 'Ներմուծում ենք…', 'Կրկին ստուգել ֆայլը', 'Հաստատել ներմուծումը ({count})'],
  ha: ['Duba kafin shigo da bayanai', 'Ana duba layuka…', 'Binciken fayil', 'Jimilla', 'A shirye don shigo da su', 'Kurakurai', 'Daidaita ginshiƙai', 'Ana shigo da bayanai…', 'Sake duba fayil ɗin', 'Tabbatar da shigo da bayanai ({count})'],
  kk: ['Импорттау алдында тексеру', 'Жолдар тексеріліп жатыр…', 'Файлды тексеру', 'Барлығы', 'Импорттауға дайын', 'Қателер', 'Бағандарды сәйкестендіру', 'Импортталып жатыр…', 'Файлды қайта тексеру', 'Импорттауды растау ({count})'],
};

export const financeImportResultCopy: Record<Language, readonly [
  historyError: string, previewError: string, importError: string, recheckHint: string, totals: string,
]> = {
  ru: ['Не удалось загрузить историю импорта.', 'Не удалось проверить файл.', 'Не удалось импортировать файл.', 'После изменения колонок проверьте файл ещё раз.', 'Импортировано: {imported} · Дубли: {skipped} · Ошибки: {failed}'],
  en: ['Couldn’t load import history.', 'Couldn’t check the file.', 'Couldn’t import the file.', 'Check the file again after changing the column mapping.', 'Imported: {imported} · Duplicates: {skipped} · Errors: {failed}'],
  es: ['No se pudo cargar el historial de importación.', 'No se pudo comprobar el archivo.', 'No se pudo importar el archivo.', 'Vuelve a comprobar el archivo después de cambiar la asignación de columnas.', 'Importadas: {imported} · Duplicadas: {skipped} · Errores: {failed}'],
  fr: ['Impossible de charger l’historique des imports.', 'Impossible de vérifier le fichier.', 'Impossible d’importer le fichier.', 'Vérifiez à nouveau le fichier après avoir modifié la correspondance des colonnes.', 'Lignes importées : {imported} · Doublons : {skipped} · Erreurs : {failed}'],
  de: ['Der Importverlauf konnte nicht geladen werden.', 'Die Datei konnte nicht geprüft werden.', 'Die Datei konnte nicht importiert werden.', 'Prüfen Sie die Datei nach einer Änderung der Spaltenzuordnung erneut.', 'Importiert: {imported} · Duplikate: {skipped} · Fehler: {failed}'],
  el: ['Δεν ήταν δυνατή η φόρτωση του ιστορικού εισαγωγών.', 'Δεν ήταν δυνατός ο έλεγχος του αρχείου.', 'Δεν ήταν δυνατή η εισαγωγή του αρχείου.', 'Ελέγξτε ξανά το αρχείο μετά την αλλαγή της αντιστοίχισης στηλών.', 'Εισήχθησαν: {imported} · Διπλότυπα: {skipped} · Σφάλματα: {failed}'],
  tr: ['İçe aktarma geçmişi yüklenemedi.', 'Dosya kontrol edilemedi.', 'Dosya içe aktarılamadı.', 'Sütun eşleştirmesini değiştirdikten sonra dosyayı tekrar kontrol edin.', 'İçe aktarılan: {imported} · Yinelenen: {skipped} · Hata: {failed}'],
  ar: ['تعذّر تحميل سجل الاستيراد.', 'تعذّر التحقّق من الملف.', 'تعذّر استيراد الملف.', 'تحقّق من الملف مجددًا بعد تغيير مطابقة الأعمدة.', 'المستوردة: {imported} · المكرّرة: {skipped} · الأخطاء: {failed}'],
  th: ['โหลดประวัติการนำเข้าไม่สำเร็จ', 'ตรวจสอบไฟล์ไม่สำเร็จ', 'นำเข้าไฟล์ไม่สำเร็จ', 'ตรวจสอบไฟล์อีกครั้งหลังเปลี่ยนการจับคู่คอลัมน์', 'นำเข้าแล้ว {imported} · รายการซ้ำ {skipped} · ข้อผิดพลาด {failed}'],
  hy: ['Չհաջողվեց բեռնել ներմուծումների պատմությունը։', 'Չհաջողվեց ստուգել ֆայլը։', 'Չհաջողվեց ներմուծել ֆայլը։', 'Սյունակների համապատասխանեցումը փոխելուց հետո նորից ստուգեք ֆայլը։', 'Ներմուծված՝ {imported} · Կրկնվող՝ {skipped} · Սխալներ՝ {failed}'],
  ha: ['An kasa loda tarihin shigo da bayanai.', 'An kasa duba fayil ɗin.', 'An kasa shigo da fayil ɗin.', 'Sake duba fayil ɗin bayan ka canza daidaitawar ginshiƙai.', 'An shigo da {imported} · Maimaitattu: {skipped} · Kurakurai: {failed}'],
  kk: ['Импорт тарихын жүктеу мүмкін болмады.', 'Файлды тексеру мүмкін болмады.', 'Файлды импорттау мүмкін болмады.', 'Бағандардың сәйкестігін өзгерткеннен кейін файлды қайта тексеріңіз.', 'Импортталды: {imported} · Қайталанғаны: {skipped} · Қателер: {failed}'],
};

export const financeImportSectionsCopy: Record<Language, readonly [
  crm: string, file: string, settings: string, history: string, unnamedImport: string,
]> = {
  ru: ['Подключить CRM', 'Загрузить файл вместо сообщения', 'Дополнительные настройки финансов', 'История импорта', 'Импорт'],
  en: ['Connect a CRM', 'Upload a file instead', 'Additional finance settings', 'Import history', 'Import'],
  es: ['Conectar un CRM', 'Subir un archivo', 'Más ajustes financieros', 'Historial de importación', 'Importación'],
  fr: ['Connecter un CRM', 'Importer depuis un fichier', 'Paramètres financiers supplémentaires', 'Historique des imports', 'Import'],
  de: ['CRM verbinden', 'Stattdessen eine Datei hochladen', 'Weitere Finanzeinstellungen', 'Importverlauf', 'Import'],
  el: ['Σύνδεση CRM', 'Μεταφόρτωση αρχείου', 'Πρόσθετες οικονομικές ρυθμίσεις', 'Ιστορικό εισαγωγών', 'Εισαγωγή'],
  tr: ['CRM bağla', 'Bunun yerine dosya yükle', 'Diğer finans ayarları', 'İçe aktarma geçmişi', 'İçe aktarma'],
  ar: ['ربط نظام CRM', 'رفع ملف بدلًا من ذلك', 'إعدادات مالية إضافية', 'سجل الاستيراد', 'استيراد'],
  th: ['เชื่อมต่อ CRM', 'อัปโหลดไฟล์แทน', 'การตั้งค่าการเงินเพิ่มเติม', 'ประวัติการนำเข้า', 'นำเข้า'],
  hy: ['Միացնել CRM-ը', 'Տվյալները ներմուծել ֆայլից', 'Լրացուցիչ ֆինանսական կարգավորումներ', 'Ներմուծումների պատմություն', 'Ներմուծում'],
  ha: ['Haɗa CRM', 'Loda fayil maimakon saƙo', 'Ƙarin saitunan kuɗi', 'Tarihin shigo da bayanai', 'Shigo da bayanai'],
  kk: ['CRM қосу', 'Хабарлама орнына файл жүктеу', 'Қосымша қаржы баптаулары', 'Импорт тарихы', 'Импорт'],
};
