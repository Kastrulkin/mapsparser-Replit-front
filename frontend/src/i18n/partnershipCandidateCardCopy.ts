import type { Language } from './LanguageContext.logic';

export const partnershipCandidateCardCopy: Record<Language, readonly [
  metadata: readonly [deferred: string, followUp: string, pipeline: string, stage: string, group: string, company: string, phone: string, email: string],
  proposal: readonly [next: string, title: string, hint: string, prepared: string, open: string, prepare: string, manual: string],
  details: readonly [heading: string, collection: string, notStarted: string, sources: string, provider: string, openSource: string, template: string, postpone: string, irrelevant: string, remove: string, full: string, contacts: string, resume: string, start: string],
  editor: readonly [untitled: string, noAddress: string, edit: string, heading: string, name: string, category: string, city: string, address: string, cancel: string, save: string],
]> = {
  ru: [
    ['Причина переноса','Вернуться','Воронка','Этап','Группа','Компания','Телефон','Эл. почта'],
    ['Следующий шаг','Подготовьте предложение для партнёра','LocalOS соберёт факты и результаты проверки на одной странице. Вы сможете проверить предложение перед отправкой.','Предложение готово','Открыть предложение','Подготовить предложение','Отметить ручную отправку'],
    ['Дополнительные действия и детали','Сбор данных','Не запускался','Объединённые источники','Источник данных','Открыть источник','Предложение по шаблону','Отложить','Неактуален','Удалить','Вся информация','Найти контакты','Вернуть в работу','Взять в работу'],
    ['Без названия','Адрес не указан','Редактировать','Данные партнёра','Название компании','Категория','Город','Адрес','Отмена','Сохранить данные'],
  ],
  en: [
    ['Reason for deferring','Follow up','Pipeline','Stage','Group','Business','Phone','Email'],
    ['Next step','Prepare a partner proposal','LocalOS will put the facts and review results on one page. You can review the proposal before sending it.','Proposal ready','Open proposal','Prepare proposal','Mark as sent manually'],
    ['More actions and details','Data collection','Not started','Sources combined','Data source','Open source','Use a proposal template','Defer','No longer relevant','Delete','View details','Find contacts','Resume work','Start working'],
    ['Untitled','No address','Edit','Partner details','Business name','Category','City','Address','Cancel','Save details'],
  ],
  es: [
    ['Motivo del aplazamiento','Seguimiento','Proceso','Etapa','Grupo','Negocio','Teléfono','Correo electrónico'],
    ['Siguiente paso','Prepara una propuesta para el socio','LocalOS reunirá los datos y los resultados de la revisión en una página. Podrás revisar la propuesta antes de enviarla.','Propuesta lista','Abrir propuesta','Preparar propuesta','Marcar como enviada manualmente'],
    ['Más acciones y detalles','Recopilación de datos','Sin iniciar','Fuentes combinadas','Fuente de datos','Abrir fuente','Usar una plantilla de propuesta','Aplazar','Ya no es relevante','Eliminar','Ver detalles','Buscar contactos','Retomar','Empezar'],
    ['Sin nombre','Sin dirección','Editar','Datos del socio','Nombre del negocio','Categoría','Ciudad','Dirección','Cancelar','Guardar datos'],
  ],
  fr: [
    ['Motif du report','Relancer','Suivi','Étape','Groupe','Établissement','Téléphone','E-mail'],
    ['Prochaine étape','Préparez une proposition pour ce partenaire','LocalOS réunira les faits et les résultats de la vérification sur une page. Vous pourrez relire la proposition avant de l’envoyer.','Proposition prête','Ouvrir la proposition','Préparer la proposition','Marquer comme envoyée manuellement'],
    ['Autres actions et détails','Collecte des données','Non lancée','Sources regroupées','Source des données','Ouvrir la source','Utiliser un modèle de proposition','Reporter','Plus pertinent','Supprimer','Voir les détails','Trouver les coordonnées','Reprendre','Commencer'],
    ['Sans nom','Adresse non indiquée','Modifier','Informations sur le partenaire','Nom de l’établissement','Catégorie','Ville','Adresse','Annuler','Enregistrer'],
  ],
  de: [
    ['Grund der Rückstellung','Wiedervorlage','Bearbeitung','Phase','Gruppe','Betrieb','Telefon','E-Mail'],
    ['Nächster Schritt','Ein Angebot für den Partner vorbereiten','LocalOS fasst die Fakten und Prüfergebnisse auf einer Seite zusammen. Prüfen Sie das Angebot vor dem Versand.','Angebot ist fertig','Angebot öffnen','Angebot vorbereiten','Als manuell gesendet markieren'],
    ['Weitere Aktionen und Details','Datenerfassung','Nicht gestartet','Zusammengeführte Quellen','Datenquelle','Quelle öffnen','Angebotsvorlage verwenden','Zurückstellen','Nicht mehr relevant','Löschen','Details anzeigen','Kontaktdaten suchen','Bearbeitung fortsetzen','Bearbeitung beginnen'],
    ['Ohne Namen','Keine Adresse angegeben','Bearbeiten','Partnerdaten','Name des Betriebs','Kategorie','Stadt','Adresse','Abbrechen','Daten speichern'],
  ],
  el: [
    ['Λόγος αναβολής','Επανεπικοινωνία','Πορεία','Στάδιο','Ομάδα','Επιχείρηση','Τηλέφωνο','Email'],
    ['Επόμενο βήμα','Ετοιμάστε πρόταση για τον συνεργάτη','Το LocalOS θα συγκεντρώσει τα στοιχεία και τα αποτελέσματα του ελέγχου σε μία σελίδα. Μπορείτε να ελέγξετε την πρόταση πριν τη στείλετε.','Η πρόταση είναι έτοιμη','Άνοιγμα πρότασης','Προετοιμασία πρότασης','Σήμανση ως χειροκίνητη αποστολή'],
    ['Περισσότερες ενέργειες και λεπτομέρειες','Συλλογή δεδομένων','Δεν ξεκίνησε','Συνδυασμένες πηγές','Πηγή δεδομένων','Άνοιγμα πηγής','Χρήση προτύπου πρότασης','Αναβολή','Δεν είναι πλέον σχετικό','Διαγραφή','Προβολή λεπτομερειών','Εύρεση επαφών','Συνέχεια εργασίας','Έναρξη εργασίας'],
    ['Χωρίς όνομα','Δεν έχει οριστεί διεύθυνση','Επεξεργασία','Στοιχεία συνεργάτη','Όνομα επιχείρησης','Κατηγορία','Πόλη','Διεύθυνση','Ακύρωση','Αποθήκευση στοιχείων'],
  ],
  tr: [
    ['Erteleme nedeni','Takip tarihi','Takip','Aşama','Grup','İşletme','Telefon','E-posta'],
    ['Sonraki adım','İş ortağı için teklif hazırlayın','LocalOS, bilgileri ve inceleme sonuçlarını tek sayfada toplar. Göndermeden önce teklifi kontrol edebilirsiniz.','Teklif hazır','Teklifi aç','Teklif hazırla','Elle gönderildi olarak işaretle'],
    ['Diğer işlemler ve ayrıntılar','Veri toplama','Başlatılmadı','Birleştirilen kaynaklar','Veri kaynağı','Kaynağı aç','Teklif şablonunu kullan','Ertele','Artık uygun değil','Sil','Ayrıntıları gör','İletişim bilgisi bul','Çalışmaya devam et','Çalışmaya başla'],
    ['İsimsiz','Adres belirtilmemiş','Düzenle','İş ortağı bilgileri','İşletme adı','Kategori','Şehir','Adres','İptal','Bilgileri kaydet'],
  ],
  ar: [
    ['سبب التأجيل','تاريخ المتابعة','مسار العمل','المرحلة','المجموعة','النشاط التجاري','الهاتف','البريد الإلكتروني'],
    ['الخطوة التالية','أعدّ عرضًا للشريك','سيجمع LocalOS المعلومات ونتائج المراجعة في صفحة واحدة. يمكنك مراجعة العرض قبل إرساله.','العرض جاهز','فتح العرض','إعداد عرض','وضع علامة أنه أُرسل يدويًا'],
    ['إجراءات وتفاصيل إضافية','جمع البيانات','لم يبدأ','المصادر المجمّعة','مصدر البيانات','فتح المصدر','استخدام قالب عرض','تأجيل','لم يعد مناسبًا','حذف','عرض التفاصيل','البحث عن بيانات اتصال','استئناف العمل','بدء العمل'],
    ['بلا اسم','العنوان غير محدد','تعديل','بيانات الشريك','اسم النشاط التجاري','الفئة','المدينة','العنوان','إلغاء','حفظ البيانات'],
  ],
  th: [
    ['เหตุผลที่เลื่อน','ติดตามอีกครั้ง','กระบวนการติดตาม','ขั้นตอน','กลุ่ม','ธุรกิจ','โทรศัพท์','อีเมล'],
    ['ขั้นตอนถัดไป','เตรียมข้อเสนอสำหรับพาร์ตเนอร์','LocalOS จะรวมข้อมูลและผลการตรวจไว้ในหน้าเดียว คุณตรวจข้อเสนอได้ก่อนส่ง','ข้อเสนอพร้อมแล้ว','เปิดข้อเสนอ','เตรียมข้อเสนอ','บันทึกว่าส่งเองแล้ว'],
    ['การดำเนินการอื่นและรายละเอียด','การเก็บข้อมูล','ยังไม่ได้เริ่ม','แหล่งข้อมูลที่นำมารวมกัน','แหล่งข้อมูล','เปิดแหล่งข้อมูล','ใช้เทมเพลตข้อเสนอ','เลื่อนไว้','ไม่ตรงเงื่อนไขแล้ว','ลบ','ดูรายละเอียด','ค้นหาข้อมูลติดต่อ','ทำงานต่อ','เริ่มทำงาน'],
    ['ไม่มีชื่อ','ไม่ได้ระบุที่อยู่','แก้ไข','ข้อมูลพาร์ตเนอร์','ชื่อธุรกิจ','หมวดหมู่','เมือง','ที่อยู่','ยกเลิก','บันทึกข้อมูล'],
  ],
  hy: [
    ['Հետաձգման պատճառ','Կրկին կապվել','Աշխատանքի ընթացք','Փուլ','Խումբ','Բիզնես','Հեռախոս','Էլ․ փոստ'],
    ['Հաջորդ քայլը','Պատրաստեք առաջարկ գործընկերոջ համար','LocalOS-ը փաստերն ու ստուգման արդյունքները կհավաքի մեկ էջում։ Ուղարկելուց առաջ կարող եք վերանայել առաջարկը։','Առաջարկը պատրաստ է','Բացել առաջարկը','Պատրաստել առաջարկ','Նշել որպես ձեռքով ուղարկված'],
    ['Լրացուցիչ գործողություններ և մանրամասներ','Տվյալների հավաքում','Չի սկսվել','Միավորված աղբյուրներ','Տվյալների աղբյուր','Բացել աղբյուրը','Օգտագործել առաջարկի ձևանմուշ','Հետաձգել','Այլևս արդիական չէ','Ջնջել','Դիտել մանրամասները','Գտնել կոնտակտները','Շարունակել աշխատանքը','Սկսել աշխատանքը'],
    ['Առանց անվան','Հասցեն նշված չէ','Խմբագրել','Գործընկերոջ տվյալները','Բիզնեսի անվանումը','Կատեգորիա','Քաղաք','Հասցե','Չեղարկել','Պահպանել տվյալները'],
  ],
  ha: [
    ['Dalilin ɗagewa','Sake tuntuɓa','Ci gaban aiki','Mataki','Rukuni','Kasuwanci','Waya','Imel'],
    ['Mataki na gaba','Ku shirya tayin ga abokin hulɗa','LocalOS zai tattara bayanai da sakamakon dubawa a shafi ɗaya. Za ku iya duba tayin kafin ku aika shi.','Tayin ya shirya','Buɗe tayin','Shirya tayin','Nuna cewa an aika da hannu'],
    ['Ƙarin ayyuka da bayanai','Tattara bayanai','Ba a fara ba','Tushen da aka haɗa','Tushen bayanai','Buɗe tushen','Yi amfani da samfurin tayi','Ɗage','Bai dace ba yanzu','Share','Duba cikakkun bayanai','Nemo bayanan tuntuɓa','Ci gaba da aiki','Fara aiki'],
    ['Babu suna','Ba a faɗi adireshi ba','Gyara','Bayanan abokin hulɗa','Sunan kasuwanci','Rukuni','Birni','Adireshi','Soke','Adana bayanai'],
  ],
  kk: [
    ['Кейінге қалдыру себебі','Қайта байланысу','Жұмыс барысы','Кезең','Топ','Компания','Телефон','Электрондық пошта'],
    ['Келесі қадам','Серіктеске ұсыныс дайындаңыз','LocalOS деректер мен тексеру нәтижелерін бір бетке жинайды. Ұсынысты жібермес бұрын қарап шыға аласыз.','Ұсыныс дайын','Ұсынысты ашу','Ұсыныс дайындау','Қолмен жіберілді деп белгілеу'],
    ['Қосымша әрекеттер мен мәліметтер','Дерек жинау','Әлі басталған жоқ','Біріктірілген дереккөздер','Дереккөзі','Дереккөзді ашу','Ұсыныс үлгісін пайдалану','Кейінге қалдыру','Енді өзекті емес','Жою','Мәліметтерді көру','Байланыс деректерін табу','Жұмысты жалғастыру','Жұмысты бастау'],
    ['Атауы жоқ','Мекенжайы көрсетілмеген','Өңдеу','Серіктестің деректері','Компания атауы','Санат','Қала','Мекенжай','Бас тарту','Деректерді сақтау'],
  ],
};
