import type { Language } from './LanguageContext.logic';

export const riderraTemplateDialogCopy: Record<Language, readonly [
  intro: string, sender: string, selected: string, status: string, enabled: string, pending: string,
  upload: string, rates: string, companies: string, noFile: string, sample: string, sampleTitle: string,
  recipient: string, chooseSample: string, subject: string, body: string, clear: string, instructions: string,
  activeInstructions: string, revoke: string, revokeWarning: string, keep: string, confirmRevoke: string,
  close: string, authorize: string,
]> = {
  ru: [
    'Выберите проверенную группу и прочитайте пример письма перед подтверждением.', 'Отправитель', 'В выбранной группе', 'Статус', 'Уже включён', 'Ждёт вашего решения',
    'Администратору: загрузить проверенные JSON', 'Тарифы · snapshot005 JSON', 'Проверенные компании · JSON members', 'Файл не выбран', 'Пример письма', 'Пример перед разрешением',
    'Адресат {index} из {count}', 'Выбрать пример', 'Тема', 'Текст', 'Очистить выбор', 'Откройте администраторские детали и выберите два проверенных JSON-файла. До явного разрешения никаких изменений не будет.',
    'Можно добавить следующую проверенную группу. Или отозвать разрешение для новых писем.', 'Отозвать разрешение', 'Новые письма будут остановлены.', 'Оставить', 'Подтвердить отзыв', 'Закрыть', 'Разрешить эту группу по согласованному шаблону',
  ],
  en: [
    'Select a reviewed group and read the sample email before authorizing it.', 'Sender', 'In selected group', 'Status', 'Already active', 'Awaiting your approval',
    'Admin: upload verified JSON files', 'Rates · snapshot005 JSON', 'Reviewed companies · JSON members', 'No file selected', 'Email sample', 'Preview before approval',
    'Recipient {index} of {count}', 'Choose a sample', 'Subject', 'Message', 'Clear selection', 'Open the admin section and choose two verified JSON files. Changes take effect only when you authorize the group.',
    'You can add another reviewed group or revoke authorization for new emails.', 'Revoke authorization', 'New emails will be stopped.', 'Keep authorization', 'Confirm revocation', 'Close', 'Authorize this group to use the approved template',
  ],
  es: [
    'Selecciona un grupo revisado y lee el correo de ejemplo antes de autorizarlo.', 'Remitente', 'En el grupo seleccionado', 'Estado', 'Ya está activa', 'Pendiente de tu aprobación',
    'Administración: subir archivos JSON verificados', 'Tarifas · snapshot005 JSON', 'Empresas revisadas · JSON members', 'Ningún archivo seleccionado', 'Correo de ejemplo', 'Vista previa antes de autorizar',
    'Destinatario {index} de {count}', 'Elegir un ejemplo', 'Asunto', 'Mensaje', 'Borrar selección', 'Abre la sección de administración y selecciona dos archivos JSON verificados. Los cambios solo se aplican al autorizar el grupo.',
    'Puedes añadir otro grupo revisado o revocar la autorización para nuevos correos.', 'Revocar autorización', 'Se detendrán los nuevos correos.', 'Mantener autorización', 'Confirmar revocación', 'Cerrar', 'Autorizar a este grupo a usar la plantilla aprobada',
  ],
  fr: [
    'Sélectionnez un groupe vérifié et lisez l’exemple d’e-mail avant de l’autoriser.', 'Expéditeur', 'Dans le groupe sélectionné', 'Statut', 'Déjà actif', 'En attente de votre approbation',
    'Administration : importer les fichiers JSON vérifiés', 'Tarifs · snapshot005 JSON', 'Entreprises vérifiées · JSON members', 'Aucun fichier sélectionné', 'Exemple d’e-mail', 'Aperçu avant autorisation',
    'Destinataire {index} sur {count}', 'Choisir un exemple', 'Objet', 'Message', 'Effacer la sélection', 'Ouvrez la section d’administration et sélectionnez deux fichiers JSON vérifiés. Les changements prennent effet lorsque vous autorisez le groupe.',
    'Vous pouvez ajouter un autre groupe vérifié ou retirer l’autorisation pour les nouveaux e-mails.', 'Retirer l’autorisation', 'L’envoi de nouveaux e-mails sera bloqué.', 'Conserver l’autorisation', 'Confirmer le retrait', 'Fermer', 'Autoriser ce groupe à utiliser le modèle approuvé',
  ],
  de: [
    'Wählen Sie eine geprüfte Gruppe und lesen Sie die Beispiel-E-Mail, bevor Sie die Gruppe autorisieren.', 'Absender', 'In der ausgewählten Gruppe', 'Status', 'Bereits aktiv', 'Wartet auf Ihre Freigabe',
    'Administration: geprüfte JSON-Dateien hochladen', 'Tarife · snapshot005 JSON', 'Geprüfte Unternehmen · JSON members', 'Keine Datei ausgewählt', 'Beispiel-E-Mail', 'Vorschau vor der Autorisierung',
    'Empfänger {index} von {count}', 'Beispiel auswählen', 'Betreff', 'Nachricht', 'Auswahl löschen', 'Öffnen Sie den Administrationsbereich und wählen Sie zwei geprüfte JSON-Dateien. Änderungen werden mit der Autorisierung der Gruppe wirksam.',
    'Sie können eine weitere geprüfte Gruppe hinzufügen oder die Autorisierung für neue E-Mails widerrufen.', 'Autorisierung widerrufen', 'Neue E-Mails werden gestoppt.', 'Autorisierung behalten', 'Widerruf bestätigen', 'Schließen', 'Diese Gruppe für die freigegebene Vorlage autorisieren',
  ],
  el: [
    'Επιλέξτε μια ελεγμένη ομάδα και διαβάστε το δείγμα email πριν την εξουσιοδοτήσετε.', 'Αποστολέας', 'Στην επιλεγμένη ομάδα', 'Κατάσταση', 'Ήδη ενεργό', 'Αναμένει την έγκρισή σας',
    'Διαχείριση: μεταφόρτωση ελεγμένων αρχείων JSON', 'Τιμές · snapshot005 JSON', 'Ελεγμένες επιχειρήσεις · JSON members', 'Δεν επιλέχθηκε αρχείο', 'Δείγμα email', 'Προεπισκόπηση πριν από την εξουσιοδότηση',
    'Παραλήπτης {index} από {count}', 'Επιλέξτε δείγμα', 'Θέμα', 'Μήνυμα', 'Καθαρισμός επιλογής', 'Ανοίξτε την ενότητα διαχείρισης και επιλέξτε δύο ελεγμένα αρχεία JSON. Οι αλλαγές εφαρμόζονται όταν εξουσιοδοτήσετε την ομάδα.',
    'Μπορείτε να προσθέσετε άλλη ελεγμένη ομάδα ή να ανακαλέσετε την εξουσιοδότηση για νέα email.', 'Ανάκληση εξουσιοδότησης', 'Τα νέα email θα σταματήσουν.', 'Διατήρηση εξουσιοδότησης', 'Επιβεβαίωση ανάκλησης', 'Κλείσιμο', 'Εξουσιοδότηση της ομάδας για το εγκεκριμένο πρότυπο',
  ],
  tr: [
    'İncelenmiş bir grup seçin ve yetki vermeden önce örnek e-postayı okuyun.', 'Gönderen', 'Seçili grupta', 'Durum', 'Zaten etkin', 'Onayınız bekleniyor',
    'Yönetici: doğrulanmış JSON dosyalarını yükle', 'Tarifeler · snapshot005 JSON', 'İncelenen şirketler · JSON members', 'Dosya seçilmedi', 'Örnek e-posta', 'Yetki vermeden önce önizleme',
    'Alıcı {index} / {count}', 'Örnek seç', 'Konu', 'Mesaj', 'Seçimi temizle', 'Yönetici bölümünü açıp doğrulanmış iki JSON dosyası seçin. Değişiklikler gruba yetki verdiğinizde uygulanır.',
    'İncelenmiş başka bir grup ekleyebilir veya yeni e-postalar için yetkiyi kaldırabilirsiniz.', 'Yetkiyi kaldır', 'Yeni e-postalar durdurulacak.', 'Yetkiyi koru', 'Yetkiyi kaldırmayı onayla', 'Kapat', 'Bu gruba onaylı şablonu kullanma yetkisi ver',
  ],
  ar: [
    'اختر مجموعة خضعت للمراجعة واقرأ نموذج الرسالة قبل التصريح لها.', 'المرسل', 'في المجموعة المحددة', 'الحالة', 'مفعّل بالفعل', 'بانتظار موافقتك',
    'للإدارة: رفع ملفات JSON المراجعة', 'الأسعار · snapshot005 JSON', 'الشركات التي خضعت للمراجعة · JSON members', 'لم يُحدد ملف', 'نموذج الرسالة', 'معاينة قبل التصريح',
    'المستلم {index} من {count}', 'اختيار نموذج', 'الموضوع', 'الرسالة', 'مسح التحديد', 'افتح قسم الإدارة واختر ملفّي JSON تمت مراجعتهما. تدخل التغييرات حيز التنفيذ عند التصريح للمجموعة.',
    'يمكنك إضافة مجموعة أخرى خضعت للمراجعة أو سحب تصريح الرسائل الجديدة.', 'سحب التصريح', 'سيتوقف إرسال الرسائل الجديدة.', 'الإبقاء على التصريح', 'تأكيد سحب التصريح', 'إغلاق', 'التصريح لهذه المجموعة باستخدام القالب المعتمد',
  ],
  th: [
    'เลือกกลุ่มที่ตรวจสอบแล้วและอ่านตัวอย่างอีเมลก่อนอนุญาต', 'ผู้ส่ง', 'ในกลุ่มที่เลือก', 'สถานะ', 'เปิดใช้แล้ว', 'รอการอนุมัติจากคุณ',
    'สำหรับผู้ดูแล: อัปโหลดไฟล์ JSON ที่ตรวจสอบแล้ว', 'อัตราค่าบริการ · snapshot005 JSON', 'บริษัทที่ตรวจสอบแล้ว · JSON members', 'ยังไม่ได้เลือกไฟล์', 'ตัวอย่างอีเมล', 'ดูตัวอย่างก่อนอนุญาต',
    'ผู้รับคนที่ {index} จาก {count} คน', 'เลือกตัวอย่าง', 'หัวเรื่อง', 'ข้อความ', 'ล้างรายการที่เลือก', 'เปิดส่วนสำหรับผู้ดูแลแล้วเลือกไฟล์ JSON ที่ตรวจสอบแล้วสองไฟล์ การเปลี่ยนแปลงจะเริ่มเมื่อคุณอนุญาตกลุ่ม',
    'คุณเพิ่มกลุ่มที่ตรวจสอบแล้วอีกกลุ่มหรือเพิกถอนสิทธิ์ส่งอีเมลใหม่ได้', 'เพิกถอนสิทธิ์', 'ระบบจะหยุดส่งอีเมลใหม่', 'คงสิทธิ์ไว้', 'ยืนยันการเพิกถอน', 'ปิด', 'อนุญาตให้กลุ่มนี้ใช้เทมเพลตที่อนุมัติแล้ว',
  ],
  hy: [
    'Ընտրեք ստուգված խումբը և կարդացեք նամակի օրինակը նախքան թույլտվություն տալը։', 'Ուղարկող', 'Ընտրված խմբում', 'Կարգավիճակ', 'Արդեն ակտիվ է', 'Սպասում է ձեր հաստատմանը',
    'Ադմինիստրատորին՝ վերբեռնել ստուգված JSON ֆայլերը', 'Գներ · snapshot005 JSON', 'Ստուգված ընկերություններ · JSON members', 'Ֆայլ ընտրված չէ', 'Նամակի օրինակ', 'Նախադիտում թույլտվությունից առաջ',
    'Ստացող {index}՝ {count}-ից', 'Ընտրել օրինակը', 'Թեմա', 'Նամակի տեքստ', 'Մաքրել ընտրությունը', 'Բացեք ադմինիստրատորի բաժինը և ընտրեք երկու ստուգված JSON ֆայլ։ Փոփոխությունները կկիրառվեն խմբին թույլտվություն տալուց հետո։',
    'Կարող եք ավելացնել մեկ այլ ստուգված խումբ կամ չեղարկել նոր նամակների թույլտվությունը։', 'Չեղարկել թույլտվությունը', 'Նոր նամակների ուղարկումը կդադարեցվի։', 'Պահպանել թույլտվությունը', 'Հաստատել չեղարկումը', 'Փակել', 'Թույլ տալ այս խմբին օգտագործել հաստատված ձևանմուշը',
  ],
  ha: [
    'Zaɓi rukunin da aka duba, sannan ka karanta samfurin imel kafin ka ba da izini.', 'Mai aikawa', 'A rukunin da aka zaɓa', 'Matsayi', 'An riga an kunna', 'Ana jiran amincewarka',
    'Ga mai gudanarwa: loda fayilolin JSON da aka tabbatar', 'Farashi · snapshot005 JSON', 'Kamfanonin da aka duba · JSON members', 'Ba a zaɓi fayil ba', 'Samfurin imel', 'Duba samfurin kafin ba da izini',
    'Mai karɓa na {index} cikin {count}', 'Zaɓi samfuri', 'Take', 'Saƙo', 'Goge zaɓi', 'Buɗe sashen gudanarwa ka zaɓi fayilolin JSON guda biyu da aka tabbatar. Canje-canje za su fara aiki bayan ka ba rukunin izini.',
    'Za ka iya ƙara wani rukunin da aka duba ko ka janye izinin sabbin imel.', 'Janye izini', 'Za a dakatar da sabbin imel.', 'Bar izinin', 'Tabbatar da janyewa', 'Rufe', 'Ba wannan rukuni izinin amfani da samfurin da aka amince da shi',
  ],
  kk: [
    'Тексерілген топты таңдап, рұқсат берер алдында хат үлгісін оқыңыз.', 'Жіберуші', 'Таңдалған топта', 'Күйі', 'Қосулы', 'Растауыңызды күтеді',
    'Әкімшіге: тексерілген JSON файлдарын жүктеу', 'Тарифтер · snapshot005 JSON', 'Тексерілген компаниялар · JSON members', 'Файл таңдалмаған', 'Хат үлгісі', 'Рұқсат беру алдындағы алдын ала қарау',
    'Алушы {index} / {count}', 'Үлгіні таңдау', 'Тақырып', 'Хат мәтіні', 'Таңдауды тазалау', 'Әкімші бөлімін ашып, тексерілген екі JSON файлын таңдаңыз. Өзгерістер топқа рұқсат бергенде қолданылады.',
    'Басқа тексерілген топты қоса аласыз немесе жаңа хаттарға берілген рұқсатты қайтарып ала аласыз.', 'Рұқсатты қайтарып алу', 'Жаңа хаттарды жіберу тоқтайды.', 'Рұқсатты сақтау', 'Рұқсатты қайтарып алуды растау', 'Жабу', 'Бұл топқа келісілген үлгіні қолдануға рұқсат беру',
  ],
};
