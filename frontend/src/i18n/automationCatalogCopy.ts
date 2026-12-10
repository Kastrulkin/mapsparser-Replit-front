import type { Language } from './LanguageContext.logic';

type SourceLabel = readonly [title: string, description: string];
type SourceKey = 'business_profile' | 'services' | 'reviews' | 'prospectingleads' | 'outreach_drafts';
type CatalogCopy = {
  heading: string;
  connected: string;
  available: string;
  noneConnected: string;
  noneAvailable: string;
  empty: string;
  sources: Record<SourceKey, SourceLabel> & Partial<Record<string, SourceLabel>>;
};

export const automationCatalogCopy: Record<Language, CatalogCopy> = {
  ru: {
    heading: 'Источники данных',
    connected: 'Подключённые источники',
    available: 'Доступно в LocalOS',
    noneConnected: 'Подключённых источников пока нет.',
    noneAvailable: 'Доступных источников LocalOS пока нет.',
    empty: 'Выберите задачу, чтобы увидеть её источники.',
    sources: {
      business_profile: ['Профиль бизнеса', 'Название, тип, город и адрес.'],
      services: ['Услуги', 'Текущий список услуг и цены.'],
      reviews: ['Отзывы', 'Свежие отзывы из подключённых карточек.'],
      prospectingleads: ['Потенциальные клиенты', 'Список потенциальных клиентов и статусы работы с ними.'],
      outreach_drafts: ['Черновики сообщений', 'Сообщения, подготовленные для потенциальных клиентов.'],
    },
  },
  en: {
    heading: 'Data sources',
    connected: 'Connected sources',
    available: 'Available in LocalOS',
    noneConnected: 'No sources connected yet.',
    noneAvailable: 'No LocalOS sources are available yet.',
    empty: 'Select a task to see its sources.',
    sources: {
      business_profile: ['Business profile', 'Business name, type, city and address.'],
      services: ['Services', 'Current services and prices.'],
      reviews: ['Reviews', 'Recent reviews from connected listings.'],
      prospectingleads: ['Prospects', 'Potential customers and the status of each contact.'],
      outreach_drafts: ['Message drafts', 'Messages prepared for potential customers.'],
    },
  },
  es: {
    heading: 'Fuentes de datos',
    connected: 'Fuentes conectadas',
    available: 'Disponibles en LocalOS',
    noneConnected: 'Aún no hay fuentes conectadas.',
    noneAvailable: 'Aún no hay fuentes de LocalOS disponibles.',
    empty: 'Selecciona una tarea para ver sus fuentes.',
    sources: {
      business_profile: ['Perfil del negocio', 'Nombre, tipo de negocio, ciudad y dirección.'],
      services: ['Servicios', 'Servicios y precios vigentes.'],
      reviews: ['Reseñas', 'Reseñas recientes de las fichas conectadas.'],
      prospectingleads: ['Clientes potenciales', 'Clientes potenciales y estado de cada contacto.'],
      outreach_drafts: ['Borradores de mensajes', 'Mensajes preparados para clientes potenciales.'],
    },
  },
  fr: {
    heading: 'Sources de données',
    connected: 'Sources connectées',
    available: 'Disponibles dans LocalOS',
    noneConnected: 'Aucune source connectée pour le moment.',
    noneAvailable: 'Aucune source LocalOS disponible pour le moment.',
    empty: 'Sélectionnez une tâche pour voir ses sources.',
    sources: {
      business_profile: ['Profil de l’établissement', 'Nom, type d’établissement, ville et adresse.'],
      services: ['Prestations', 'Prestations et tarifs en vigueur.'],
      reviews: ['Avis', 'Avis récents issus des fiches connectées.'],
      prospectingleads: ['Prospects', 'Clients potentiels et état de chaque prise de contact.'],
      outreach_drafts: ['Brouillons de messages', 'Messages préparés pour les clients potentiels.'],
    },
  },
  de: {
    heading: 'Datenquellen',
    connected: 'Verbundene Quellen',
    available: 'In LocalOS verfügbar',
    noneConnected: 'Es sind noch keine Quellen verbunden.',
    noneAvailable: 'Derzeit sind keine LocalOS-Quellen verfügbar.',
    empty: 'Wählen Sie eine Aufgabe aus, um ihre Quellen zu sehen.',
    sources: {
      business_profile: ['Unternehmensprofil', 'Name, Branche, Stadt und Adresse.'],
      services: ['Leistungen', 'Aktuelle Leistungen und Preise.'],
      reviews: ['Bewertungen', 'Aktuelle Bewertungen aus verbundenen Einträgen.'],
      prospectingleads: ['Potenzielle Kunden', 'Potenzielle Kunden und der jeweilige Kontaktstatus.'],
      outreach_drafts: ['Nachrichtenentwürfe', 'Vorbereitete Nachrichten an potenzielle Kunden.'],
    },
  },
  el: {
    heading: 'Πηγές δεδομένων',
    connected: 'Συνδεδεμένες πηγές',
    available: 'Διαθέσιμες στο LocalOS',
    noneConnected: 'Δεν έχουν συνδεθεί ακόμη πηγές.',
    noneAvailable: 'Δεν υπάρχουν ακόμη διαθέσιμες πηγές LocalOS.',
    empty: 'Επιλέξτε μια εργασία για να δείτε τις πηγές της.',
    sources: {
      business_profile: ['Προφίλ επιχείρησης', 'Επωνυμία, είδος επιχείρησης, πόλη και διεύθυνση.'],
      services: ['Υπηρεσίες', 'Τρέχουσες υπηρεσίες και τιμές.'],
      reviews: ['Κριτικές', 'Πρόσφατες κριτικές από τις συνδεδεμένες καταχωρίσεις.'],
      prospectingleads: ['Πιθανοί πελάτες', 'Πιθανοί πελάτες και στάδιο επικοινωνίας για κάθε επαφή.'],
      outreach_drafts: ['Προσχέδια μηνυμάτων', 'Μηνύματα που έχουν ετοιμαστεί για πιθανούς πελάτες.'],
    },
  },
  tr: {
    heading: 'Veri kaynakları',
    connected: 'Bağlı kaynaklar',
    available: 'LocalOS’ta kullanılabilir',
    noneConnected: 'Henüz bağlı kaynak yok.',
    noneAvailable: 'Henüz kullanılabilir LocalOS kaynağı yok.',
    empty: 'Kaynaklarını görmek için bir görev seçin.',
    sources: {
      business_profile: ['İşletme profili', 'İşletmenin adı, türü, şehri ve adresi.'],
      services: ['Hizmetler', 'Güncel hizmetler ve fiyatlar.'],
      reviews: ['Yorumlar', 'Bağlı işletme profillerindeki son yorumlar.'],
      prospectingleads: ['Potansiyel müşteriler', 'Potansiyel müşteriler ve her biriyle iletişimin durumu.'],
      outreach_drafts: ['Mesaj taslakları', 'Potansiyel müşteriler için hazırlanan mesajlar.'],
    },
  },
  ar: {
    heading: 'مصادر البيانات',
    connected: 'المصادر المتصلة',
    available: 'متاحة في LocalOS',
    noneConnected: 'لم تُربط أي مصادر بعد.',
    noneAvailable: 'لا تتوفر مصادر من LocalOS حاليًا.',
    empty: 'اختر مهمة للاطّلاع على مصادرها.',
    sources: {
      business_profile: ['ملف النشاط التجاري', 'اسم النشاط ونوعه ومدينته وعنوانه.'],
      services: ['الخدمات', 'الخدمات والأسعار الحالية.'],
      reviews: ['التقييمات', 'أحدث تقييمات العملاء من الملفات التجارية المرتبطة.'],
      prospectingleads: ['العملاء المحتملون', 'العملاء المحتملون وحالة التواصل مع كلٍّ منهم.'],
      outreach_drafts: ['مسودات الرسائل', 'رسائل أُعدّت للعملاء المحتملين.'],
    },
  },
  th: {
    heading: 'แหล่งข้อมูล',
    connected: 'แหล่งข้อมูลที่เชื่อมต่อแล้ว',
    available: 'พร้อมใช้ใน LocalOS',
    noneConnected: 'ยังไม่ได้เชื่อมต่อแหล่งข้อมูล',
    noneAvailable: 'ตอนนี้ยังไม่มีแหล่งข้อมูลจาก LocalOS ให้ใช้',
    empty: 'เลือกงานเพื่อดูแหล่งข้อมูลของงานนั้น',
    sources: {
      business_profile: ['โปรไฟล์ธุรกิจ', 'ชื่อ ประเภทธุรกิจ เมือง และที่อยู่'],
      services: ['บริการ', 'รายการบริการและราคาปัจจุบัน'],
      reviews: ['รีวิว', 'รีวิวล่าสุดจากโปรไฟล์ธุรกิจที่เชื่อมต่อ'],
      prospectingleads: ['ผู้มีโอกาสเป็นลูกค้า', 'รายชื่อผู้มีโอกาสเป็นลูกค้าและสถานะการติดต่อ'],
      outreach_drafts: ['ข้อความฉบับร่าง', 'ข้อความที่เตรียมไว้สำหรับผู้มีโอกาสเป็นลูกค้า'],
    },
  },
  hy: {
    heading: 'Տվյալների աղբյուրներ',
    connected: 'Միացված աղբյուրներ',
    available: 'Հասանելի է LocalOS-ում',
    noneConnected: 'Դեռ աղբյուրներ միացված չեն։',
    noneAvailable: 'LocalOS-ի հասանելի աղբյուրներ դեռ չկան։',
    empty: 'Ընտրեք առաջադրանքը՝ դրա աղբյուրները տեսնելու համար։',
    sources: {
      business_profile: ['Բիզնեսի պրոֆիլ', 'Բիզնեսի անվանումը, տեսակը, քաղաքը և հասցեն։'],
      services: ['Ծառայություններ', 'Ընթացիկ ծառայություններն ու գները։'],
      reviews: ['Կարծիքներ', 'Վերջին կարծիքները միացված էջերից։'],
      prospectingleads: ['Հնարավոր հաճախորդներ', 'Հնարավոր հաճախորդներն ու նրանց հետ կապի կարգավիճակը։'],
      outreach_drafts: ['Հաղորդագրությունների սևագրեր', 'Հնարավոր հաճախորդների համար պատրաստված հաղորդագրություններ։'],
    },
  },
  ha: {
    heading: 'Majiyoyin bayanai',
    connected: 'Majiyoyin da aka haɗa',
    available: 'Akwai a LocalOS',
    noneConnected: 'Ba a haɗa wata majiya ba tukuna.',
    noneAvailable: 'Babu wata majiyar LocalOS a halin yanzu.',
    empty: 'Zaɓi aiki don ganin majiyoyinsa.',
    sources: {
      business_profile: ['Bayanan kasuwanci', 'Suna, nau’in kasuwanci, birni da adireshi.'],
      services: ['Ayyuka', 'Ayyukan da ake bayarwa da farashinsu na yanzu.'],
      reviews: ['Ra’ayoyin kwastomomi', 'Sabbin ra’ayoyi daga shafukan kasuwanci da aka haɗa.'],
      prospectingleads: ['Masu yiwuwar zama kwastomomi', 'Mutanen da za su iya zama kwastomomi da matsayin tuntuɓar kowannensu.'],
      outreach_drafts: ['Saƙonnin da aka shirya', 'Saƙonnin da aka shirya wa masu yiwuwar zama kwastomomi.'],
    },
  },
  kk: {
    heading: 'Дереккөздер',
    connected: 'Қосылған дереккөздер',
    available: 'LocalOS-та қолжетімді',
    noneConnected: 'Әзірге ешбір дереккөз қосылмаған.',
    noneAvailable: 'Әзірге қолжетімді LocalOS дереккөзі жоқ.',
    empty: 'Дереккөздерін көру үшін тапсырманы таңдаңыз.',
    sources: {
      business_profile: ['Бизнес профилі', 'Атауы, бизнес түрі, қаласы және мекенжайы.'],
      services: ['Қызметтер', 'Қазіргі қызметтер мен бағалар.'],
      reviews: ['Пікірлер', 'Қосылған карточкалардағы соңғы пікірлер.'],
      prospectingleads: ['Әлеуетті клиенттер', 'Әлеуетті клиенттер және әрқайсысымен байланыс күйі.'],
      outreach_drafts: ['Хабарлама нобайлары', 'Әлеуетті клиенттерге арнап дайындалған хабарламалар.'],
    },
  },
};
