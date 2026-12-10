import type { Language } from './LanguageContext.logic';

export const financeCrmRequestCopy: Record<Language, readonly [
  title: string, intro: string, success: string, name: string, url: string, optional: string,
  contact: string, data: string, pending: string, send: string, open: string, error: string,
]> = {
  ru: ['Моей CRM нет в списке', 'Укажите CRM, которую хотите подключить.', 'Запрос отправлен. Статус появится здесь.', 'Название CRM', 'Ссылка на CRM', 'необязательно', 'Как связаться', 'Что хотите загружать?', 'Отправляем запрос…', 'Отправить запрос', 'Указать мою CRM', 'Не удалось отправить запрос. Попробуйте ещё раз.'],
  en: ['My CRM isn’t listed', 'Tell us which CRM you’d like to connect.', 'Request sent. You can check its status here.', 'CRM name', 'CRM website', 'optional', 'Contact details', 'What would you like to import?', 'Sending request…', 'Send request', 'Request my CRM', 'Couldn’t send the request. Try again.'],
  es: ['Mi CRM no aparece', 'Indica qué CRM quieres conectar.', 'Solicitud enviada. Aquí podrás consultar su estado.', 'Nombre del CRM', 'Sitio web del CRM', 'opcional', 'Datos de contacto', '¿Qué quieres importar?', 'Enviando solicitud…', 'Enviar solicitud', 'Solicitar mi CRM', 'No se pudo enviar la solicitud. Inténtalo de nuevo.'],
  fr: ['Mon CRM ne figure pas dans la liste', 'Indiquez le CRM que vous souhaitez connecter.', 'Demande envoyée. Vous pourrez suivre son état ici.', 'Nom du CRM', 'Site du CRM', 'facultatif', 'Coordonnées', 'Que souhaitez-vous importer ?', 'Envoi de la demande…', 'Envoyer la demande', 'Proposer mon CRM', 'Impossible d’envoyer la demande. Réessayez.'],
  de: ['Mein CRM steht nicht in der Liste', 'Geben Sie das CRM an, das Sie verbinden möchten.', 'Anfrage gesendet. Den Status sehen Sie hier.', 'CRM-Name', 'Website des CRM', 'optional', 'Kontaktdaten', 'Was möchten Sie importieren?', 'Anfrage wird gesendet…', 'Anfrage senden', 'Mein CRM anfragen', 'Die Anfrage konnte nicht gesendet werden. Versuchen Sie es erneut.'],
  el: ['Το CRM μου δεν είναι στη λίστα', 'Πείτε μας ποιο CRM θέλετε να συνδέσετε.', 'Το αίτημα στάλθηκε. Μπορείτε να βλέπετε την κατάστασή του εδώ.', 'Όνομα CRM', 'Ιστότοπος CRM', 'προαιρετικό', 'Στοιχεία επικοινωνίας', 'Τι θέλετε να εισαγάγετε;', 'Αποστολή αιτήματος…', 'Αποστολή αιτήματος', 'Αίτημα για το CRM μου', 'Δεν ήταν δυνατή η αποστολή. Δοκιμάστε ξανά.'],
  tr: ['CRM sistemim listede yok', 'Bağlamak istediğiniz CRM sistemini belirtin.', 'Talep gönderildi. Durumunu burada görebilirsiniz.', 'CRM adı', 'CRM web sitesi', 'isteğe bağlı', 'İletişim bilgileri', 'Neleri içe aktarmak istiyorsunuz?', 'Talep gönderiliyor…', 'Talebi gönder', 'CRM sistemimi bildir', 'Talep gönderilemedi. Tekrar deneyin.'],
  ar: ['نظام CRM الذي أستخدمه غير مدرج', 'أخبرنا بنظام CRM الذي تريد ربطه.', 'أُرسل الطلب. يمكنك متابعة حالته هنا.', 'اسم نظام CRM', 'موقع نظام CRM', 'اختياري', 'بيانات التواصل', 'ما البيانات التي تريد استيرادها؟', 'جارٍ إرسال الطلب…', 'إرسال الطلب', 'طلب إضافة نظام CRM', 'تعذّر إرسال الطلب. حاول مرة أخرى.'],
  th: ['ไม่มี CRM ของฉันในรายการ', 'ระบุ CRM ที่คุณต้องการเชื่อมต่อ', 'ส่งคำขอแล้ว คุณตรวจสอบสถานะได้ที่นี่', 'ชื่อ CRM', 'เว็บไซต์ CRM', 'ไม่บังคับ', 'ข้อมูลติดต่อ', 'ต้องการนำเข้าข้อมูลอะไร?', 'กำลังส่งคำขอ…', 'ส่งคำขอ', 'ขอเพิ่ม CRM ของฉัน', 'ส่งคำขอไม่สำเร็จ ลองอีกครั้ง'],
  hy: ['Իմ CRM-ը ցուցակում չկա', 'Նշեք, թե որ CRM-ն եք ուզում միացնել։', 'Հայտն ուղարկված է։ Այստեղ կարող եք հետևել դրա կարգավիճակին։', 'CRM-ի անունը', 'CRM-ի կայքը', 'ըստ ցանկության', 'Կոնտակտային տվյալներ', 'Ի՞նչ եք ուզում ներմուծել։', 'Ուղարկում ենք հայտը…', 'Ուղարկել հայտը', 'Առաջարկել իմ CRM-ը', 'Չհաջողվեց ուղարկել հայտը։ Կրկին փորձեք։'],
  ha: ['Babu CRM ɗina a jerin', 'Faɗa mana CRM ɗin da kake son haɗawa.', 'An aika buƙatar. Za ka iya duba matsayinta a nan.', 'Sunan CRM', 'Shafin CRM', 'na zaɓi', 'Bayanan tuntuɓa', 'Me kake son shigo da shi?', 'Ana aika buƙatar…', 'Aika buƙata', 'Nemi a ƙara CRM ɗina', 'An kasa aika buƙatar. Sake gwadawa.'],
  kk: ['Менің CRM жүйем тізімде жоқ', 'Қай CRM жүйесін қосқыңыз келетінін көрсетіңіз.', 'Сұрау жіберілді. Күйін осы жерден көре аласыз.', 'CRM атауы', 'CRM сайты', 'міндетті емес', 'Байланыс деректері', 'Нені импорттағыңыз келеді?', 'Сұрау жіберіліп жатыр…', 'Сұрау жіберу', 'CRM жүйемді ұсыну', 'Сұрау жіберілмеді. Қайта көріңіз.'],
};

export const financeCrmStatusCopy: Record<Language, readonly [
  reviewing: string, planned: string, connected: string, declined: string, closed: string, received: string,
]> = {
  ru: ['Изучаем подключение', 'Запланировано', 'Подключено', 'Пока не поддерживается', 'Запрос закрыт', 'Запрос получен'],
  en: ['Under review', 'Planned', 'Connected', 'Not currently supported', 'Request closed', 'Request received'],
  es: ['En revisión', 'Prevista', 'Conectado', 'No compatible por ahora', 'Solicitud cerrada', 'Solicitud recibida'],
  fr: ['En cours d’examen', 'Prévu', 'Connecté', 'Pas encore pris en charge', 'Demande clôturée', 'Demande reçue'],
  de: ['Wird geprüft', 'Geplant', 'Verbunden', 'Derzeit nicht unterstützt', 'Anfrage geschlossen', 'Anfrage erhalten'],
  el: ['Υπό εξέταση', 'Προγραμματισμένο', 'Συνδέθηκε', 'Δεν υποστηρίζεται προς το παρόν', 'Το αίτημα έκλεισε', 'Το αίτημα ελήφθη'],
  tr: ['İnceleniyor', 'Planlandı', 'Bağlandı', 'Şu anda desteklenmiyor', 'Talep kapatıldı', 'Talep alındı'],
  ar: ['قيد المراجعة', 'مخطط له', 'تم الربط', 'غير مدعوم حاليًا', 'أُغلق الطلب', 'تم استلام الطلب'],
  th: ['อยู่ระหว่างพิจารณา', 'อยู่ในแผน', 'เชื่อมต่อแล้ว', 'ยังไม่รองรับ', 'ปิดคำขอแล้ว', 'ได้รับคำขอแล้ว'],
  hy: ['Քննարկվում է', 'Նախատեսված է', 'Միացված է', 'Դեռ չի աջակցվում', 'Հայտը փակված է', 'Հայտը ստացվել է'],
  ha: ['Ana nazari', 'An tsara', 'An haɗa', 'Ba a tallafawa a yanzu', 'An rufe buƙatar', 'An karɓi buƙatar'],
  kk: ['Қаралып жатыр', 'Жоспарланған', 'Қосылды', 'Әзірге қолдау көрсетілмейді', 'Сұрау жабылды', 'Сұрау қабылданды'],
};

export const financeCrmConnectionIntro: Record<Language, string> = {
  ru: 'Выберите CRM и подключите филиал. Проверьте полученные данные перед подтверждением импорта. Если вашей CRM нет в списке, укажите её ниже.',
  en: 'Choose a CRM and connect your location. Review the data before confirming the import. If your CRM is missing, request it below.',
  es: 'Elige un CRM y conecta tu sede. Revisa los datos antes de confirmar la importación. Si tu CRM no aparece, solicítalo abajo.',
  fr: 'Choisissez un CRM et connectez votre établissement. Vérifiez les données avant de confirmer l’import. Si votre CRM ne figure pas dans la liste, indiquez-le ci-dessous.',
  de: 'Wählen Sie ein CRM und verbinden Sie Ihren Standort. Prüfen Sie die Daten, bevor Sie den Import bestätigen. Fehlt Ihr CRM in der Liste, können Sie es unten anfragen.',
  el: 'Επιλέξτε CRM και συνδέστε το κατάστημά σας. Ελέγξτε τα δεδομένα πριν επιβεβαιώσετε την εισαγωγή. Αν το CRM σας λείπει, ζητήστε να προστεθεί παρακάτω.',
  tr: 'Bir CRM seçin ve şubenizi bağlayın. İçe aktarmayı onaylamadan önce verileri kontrol edin. CRM sisteminiz listede yoksa aşağıdan bildirin.',
  ar: 'اختر نظام CRM واربط فرعك به. راجع البيانات قبل تأكيد الاستيراد. إذا لم يكن نظامك مدرجًا، فاطلب إضافته أدناه.',
  th: 'เลือก CRM แล้วเชื่อมต่อสาขาของคุณ ตรวจสอบข้อมูลก่อนยืนยันการนำเข้า หากไม่มี CRM ของคุณในรายการ ให้ส่งคำขอด้านล่าง',
  hy: 'Ընտրեք CRM-ը և միացրեք ձեր մասնաճյուղը։ Ստուգեք տվյալները նախքան ներմուծումը հաստատելը։ Եթե ձեր CRM-ը ցուցակում չկա, նշեք այն ստորև։',
  ha: 'Zaɓi CRM ka haɗa reshen kasuwancinka. Duba bayanan kafin ka tabbatar da shigo da su. Idan CRM ɗinka ba ya cikin jerin, nemi a ƙara shi a ƙasa.',
  kk: 'CRM жүйесін таңдап, филиалыңызды қосыңыз. Импортты растамас бұрын деректерді тексеріңіз. CRM жүйеңіз тізімде болмаса, оны төменде көрсетіңіз.',
};

export const financeCrmCredentialsCopy: Record<Language, readonly [
  location: string, partner: string, user: string, partnerHint: string, userHint: string,
  connect: string, reconnect: string,
]> = {
  ru: ['ID филиала', 'Токен партнёра', 'Токен пользователя', 'Токен приложения', 'Токен пользователя с доступом к филиалу', 'Подключить', 'Переподключить'],
  en: ['Location ID', 'Partner token', 'User token', 'Application token', 'Token for a user with access to this location', 'Connect', 'Reconnect'],
  es: ['ID de la sede', 'Token de socio', 'Token de usuario', 'Token de la aplicación', 'Token de un usuario con acceso a esta sede', 'Conectar', 'Volver a conectar'],
  fr: ['Identifiant de l’établissement', 'Jeton partenaire', 'Jeton utilisateur', 'Jeton de l’application', 'Jeton d’un utilisateur ayant accès à cet établissement', 'Connecter', 'Reconnecter'],
  de: ['Standort-ID', 'Partner-Token', 'Benutzer-Token', 'Anwendungs-Token', 'Token eines Benutzers mit Zugriff auf diesen Standort', 'Verbinden', 'Erneut verbinden'],
  el: ['Αναγνωριστικό καταστήματος', 'Token συνεργάτη', 'Token χρήστη', 'Token εφαρμογής', 'Token χρήστη με πρόσβαση σε αυτό το κατάστημα', 'Σύνδεση', 'Επανασύνδεση'],
  tr: ['Şube kimliği', 'İş ortağı belirteci', 'Kullanıcı belirteci', 'Uygulama belirteci', 'Bu şubeye erişimi olan kullanıcının belirteci', 'Bağla', 'Yeniden bağla'],
  ar: ['معرّف الفرع', 'رمز الشريك', 'رمز المستخدم', 'رمز التطبيق', 'رمز مستخدم لديه صلاحية الوصول إلى هذا الفرع', 'ربط', 'إعادة الربط'],
  th: ['ID สาขา', 'โทเค็นพาร์ตเนอร์', 'โทเค็นผู้ใช้', 'โทเค็นแอปพลิเคชัน', 'โทเค็นของผู้ใช้ที่มีสิทธิ์เข้าถึงสาขานี้', 'เชื่อมต่อ', 'เชื่อมต่ออีกครั้ง'],
  hy: ['Մասնաճյուղի նույնացուցիչ', 'Գործընկերոջ թոքեն', 'Օգտատիրոջ թոքեն', 'Հավելվածի թոքեն', 'Այս մասնաճյուղին հասանելիություն ունեցող օգտատիրոջ թոքեն', 'Միացնել', 'Նորից միացնել'],
  ha: ['ID na reshe', 'Token na abokin hulɗa', 'Token na mai amfani', 'Token na manhaja', 'Token na mai amfani da ke da damar shiga wannan reshe', 'Haɗa', 'Sake haɗawa'],
  kk: ['Филиал идентификаторы', 'Серіктес токені', 'Пайдаланушы токені', 'Қолданба токені', 'Осы филиалға кіруге рұқсаты бар пайдаланушының токені', 'Қосу', 'Қайта қосу'],
};
