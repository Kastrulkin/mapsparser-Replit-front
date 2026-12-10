import type { Language } from './LanguageContext.logic';

export const partnershipDetailProposalCopy: Record<Language, readonly [
  room: readonly [heading: string, prepare: string, hint: string, ready: string, open: string, create: string, template: string],
  outreach: readonly [draft: string, heading: string, emailSetup: string, telegramSetup: string, exclusions: string],
  editor: readonly [heading: string, website: string, telegram: string, whatsapp: string],
]> = {
  ru: [
    ['Цифровая комната','Подготовьте предложение перед первым письмом','В комнате можно показать предложение, обсудить его и обменяться файлами. Сбор данных расходует кредиты и помогает подобрать предложение под услуги партнёра.','Комната готова','Открыть комнату','Создать комнату','Создать без сбора данных'],
    ['Первое письмо','Связь с партнёром','Подключить или проверить почту','Настроить Telegram компании','Исключения из контактов'],
    ['Редактировать данные компании','Сайт','Ссылка на Telegram','Ссылка на WhatsApp'],
  ],
  en: [
    ['Proposal room','Prepare a proposal before the first message','Use the room to share the proposal, chat, and exchange files. Collecting data uses credits and helps tailor the proposal to the partner’s services.','Room ready','Open room','Create room','Create without collecting data'],
    ['First message','Contacting the partner','Connect or check email','Set up business Telegram','Contact exclusions'],
    ['Edit business details','Website','Telegram link','WhatsApp link'],
  ],
  es: [
    ['Sala de propuesta','Prepara una propuesta antes del primer mensaje','Utiliza la sala para presentar la propuesta, conversar y compartir archivos. Recopilar datos consume créditos y ayuda a adaptar la propuesta a los servicios del socio.','Sala lista','Abrir sala','Crear sala','Crear sin recopilar datos'],
    ['Primer mensaje','Contacto con el socio','Conectar o comprobar el correo','Configurar el Telegram del negocio','Exclusiones de contacto'],
    ['Editar datos del negocio','Sitio web','Enlace de Telegram','Enlace de WhatsApp'],
  ],
  fr: [
    ['Espace de proposition','Préparez une proposition avant le premier message','Présentez la proposition, échangez avec le partenaire et partagez des fichiers dans cet espace. La collecte de données utilise des crédits et aide à adapter la proposition aux prestations du partenaire.','Espace prêt','Ouvrir l’espace','Créer un espace','Créer sans collecter de données'],
    ['Premier message','Contacter le partenaire','Connecter ou vérifier l’adresse e-mail','Configurer le compte Telegram de l’établissement','Exclusions de contact'],
    ['Modifier les données de l’établissement','Site web','Lien Telegram','Lien WhatsApp'],
  ],
  de: [
    ['Angebotsraum','Bereiten Sie vor der ersten Nachricht ein Angebot vor','Im Angebotsraum können Sie das Angebot teilen, chatten und Dateien austauschen. Die Datenerfassung kostet Credits und hilft, das Angebot an die Leistungen des Partners anzupassen.','Angebotsraum bereit','Angebotsraum öffnen','Angebotsraum erstellen','Ohne Datenerfassung erstellen'],
    ['Erste Nachricht','Kontakt zum Partner','E-Mail verbinden oder prüfen','Telegram für den Betrieb einrichten','Kontaktausschlüsse'],
    ['Betriebsdaten bearbeiten','Website','Telegram-Link','WhatsApp-Link'],
  ],
  el: [
    ['Χώρος πρότασης','Ετοιμάστε πρόταση πριν από το πρώτο μήνυμα','Στον χώρο αυτό μπορείτε να παρουσιάσετε την πρόταση, να συνομιλήσετε και να ανταλλάξετε αρχεία. Η συλλογή δεδομένων καταναλώνει πιστώσεις και βοηθά να προσαρμόσετε την πρόταση στις υπηρεσίες του συνεργάτη.','Ο χώρος είναι έτοιμος','Άνοιγμα χώρου','Δημιουργία χώρου','Δημιουργία χωρίς συλλογή δεδομένων'],
    ['Πρώτο μήνυμα','Επικοινωνία με τον συνεργάτη','Σύνδεση ή έλεγχος email','Ρύθμιση Telegram της επιχείρησης','Εξαιρέσεις επαφών'],
    ['Επεξεργασία στοιχείων επιχείρησης','Ιστότοπος','Σύνδεσμος Telegram','Σύνδεσμος WhatsApp'],
  ],
  tr: [
    ['Teklif odası','İlk mesajdan önce bir teklif hazırlayın','Odada teklifi paylaşabilir, sohbet edebilir ve dosya alışverişi yapabilirsiniz. Veri toplamak kredi kullanır ve teklifi iş ortağının hizmetlerine göre uyarlamanıza yardımcı olur.','Oda hazır','Odayı aç','Oda oluştur','Veri toplamadan oluştur'],
    ['İlk mesaj','İş ortağıyla iletişim','E-postayı bağla veya kontrol et','İşletmenin Telegram hesabını ayarla','İletişim dışı bırakılanlar'],
    ['İşletme bilgilerini düzenle','Web sitesi','Telegram bağlantısı','WhatsApp bağlantısı'],
  ],
  ar: [
    ['غرفة العرض','أعدّ عرضًا قبل إرسال الرسالة الأولى','استخدم الغرفة لعرض الاقتراح والمحادثة وتبادل الملفات. يستهلك جمع البيانات أرصدة ويساعد على إعداد عرض يناسب خدمات الشريك.','الغرفة جاهزة','فتح الغرفة','إنشاء غرفة','إنشاء دون جمع البيانات'],
    ['الرسالة الأولى','التواصل مع الشريك','ربط البريد الإلكتروني أو التحقق منه','إعداد تيليجرام للنشاط التجاري','جهات الاتصال المستثناة'],
    ['تعديل بيانات النشاط التجاري','الموقع الإلكتروني','رابط تيليجرام','رابط واتساب'],
  ],
  th: [
    ['ห้องข้อเสนอ','เตรียมข้อเสนอก่อนส่งข้อความแรก','ใช้ห้องนี้นำเสนอข้อเสนอ พูดคุย และแลกเปลี่ยนไฟล์ การเก็บข้อมูลใช้เครดิตและช่วยปรับข้อเสนอให้เข้ากับบริการของพาร์ตเนอร์','ห้องพร้อมแล้ว','เปิดห้อง','สร้างห้อง','สร้างโดยไม่เก็บข้อมูล'],
    ['ข้อความแรก','การติดต่อพาร์ตเนอร์','เชื่อมต่อหรือตรวจสอบอีเมล','ตั้งค่า Telegram ของธุรกิจ','รายชื่อที่ไม่ติดต่อ'],
    ['แก้ไขข้อมูลธุรกิจ','เว็บไซต์','ลิงก์ Telegram','ลิงก์ WhatsApp'],
  ],
  hy: [
    ['Առաջարկի սենյակ','Պատրաստեք առաջարկ նախքան առաջին հաղորդագրությունը','Սենյակում կարող եք ներկայացնել առաջարկը, շփվել և փոխանակել ֆայլեր։ Տվյալների հավաքումը կրեդիտներ է ծախսում և օգնում է առաջարկը հարմարեցնել գործընկերոջ ծառայություններին։','Սենյակը պատրաստ է','Բացել սենյակը','Ստեղծել սենյակ','Ստեղծել առանց տվյալների հավաքման'],
    ['Առաջին հաղորդագրությունը','Կապ գործընկերոջ հետ','Միացնել կամ ստուգել էլ․ փոստը','Կարգավորել բիզնեսի Telegram-ը','Կոնտակտների բացառություններ'],
    ['Խմբագրել բիզնեսի տվյալները','Կայք','Telegram-ի հղում','WhatsApp-ի հղում'],
  ],
  ha: [
    ['Ɗakin tayi','Ku shirya tayin kafin saƙon farko','Ku yi amfani da ɗakin don nuna tayin, yin hira da musayar fayiloli. Tattara bayanai yana amfani da kiredit kuma yana taimaka wa tayin ya dace da hidimomin abokin hulɗa.','Ɗakin ya shirya','Buɗe ɗakin','Ƙirƙiri ɗaki','Ƙirƙiri ba tare da tattara bayanai ba'],
    ['Saƙon farko','Tuntuɓar abokin hulɗa','Haɗa ko duba imel','Saita Telegram na kasuwanci','Waɗanda aka ware daga tuntuɓa'],
    ['Gyara bayanan kasuwanci','Shafin yanar gizo','Mahaɗin Telegram','Mahaɗin WhatsApp'],
  ],
  kk: [
    ['Ұсыныс бөлмесі','Алғашқы хатқа дейін ұсыныс дайындаңыз','Бөлмеде ұсынысты көрсетіп, оны талқылауға және файл алмасуға болады. Дерек жинауға кредит жұмсалады және ол ұсынысты серіктестің қызметтеріне бейімдеуге көмектеседі.','Бөлме дайын','Бөлмені ашу','Бөлме жасау','Дерек жинамай жасау'],
    ['Алғашқы хат','Серіктеспен байланысу','Электрондық поштаны қосу немесе тексеру','Компанияның Telegram аккаунтын баптау','Байланыстан шығарылғандар'],
    ['Компания деректерін өңдеу','Сайт','Telegram сілтемесі','WhatsApp сілтемесі'],
  ],
};
