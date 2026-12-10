import type { Language } from './LanguageContext.logic';

type DetailCopy = readonly [
  enabled: string, disabled: string, style: string, settings: string,
  communications: string, outreach: string, documents: string, email: string,
  tables: string, reviews: string, partnerships: string, services: string,
  booking: string, custom: string, maps: string,
];

export const automationDetailCopy: Record<Language, DetailCopy> = {
  ru: ['Сценарий включён', 'Сценарий ещё не включён', 'Стиль', 'К настройкам', 'Коммуникации', 'Поиск клиентов', 'Документы', 'Письма', 'Таблицы', 'Отзывы', 'Партнёрства', 'Услуги', 'Бронирование', 'Своя задача', 'Карты'],
  en: ['Workflow enabled', 'Workflow not enabled yet', 'Style', 'Open settings', 'Communications', 'Find customers', 'Documents', 'Email', 'Spreadsheets', 'Reviews', 'Partnerships', 'Services', 'Bookings', 'Custom task', 'Maps'],
  es: ['Flujo activado', 'El flujo aún no está activado', 'Estilo', 'Abrir ajustes', 'Comunicaciones', 'Búsqueda de clientes', 'Documentos', 'Correo electrónico', 'Hojas de cálculo', 'Reseñas', 'Colaboraciones', 'Servicios', 'Reservas', 'Tarea personalizada', 'Mapas'],
  fr: ['Scénario activé', 'Scénario pas encore activé', 'Style', 'Ouvrir les paramètres', 'Communications', 'Recherche de clients', 'Documents', 'E-mails', 'Feuilles de calcul', 'Avis', 'Partenariats', 'Prestations', 'Réservations', 'Tâche personnalisée', 'Cartes'],
  de: ['Ablauf aktiviert', 'Ablauf noch nicht aktiviert', 'Stil', 'Einstellungen öffnen', 'Kommunikation', 'Kunden finden', 'Dokumente', 'E-Mails', 'Tabellen', 'Bewertungen', 'Partnerschaften', 'Leistungen', 'Buchungen', 'Eigene Aufgabe', 'Karten'],
  el: ['Η ροή εργασίας είναι ενεργή', 'Η ροή εργασίας δεν έχει ενεργοποιηθεί ακόμη', 'Ύφος', 'Άνοιγμα ρυθμίσεων', 'Επικοινωνία', 'Αναζήτηση πελατών', 'Έγγραφα', 'Email', 'Υπολογιστικά φύλλα', 'Κριτικές', 'Συνεργασίες', 'Υπηρεσίες', 'Κρατήσεις', 'Προσαρμοσμένη εργασία', 'Χάρτες'],
  tr: ['İş akışı etkin', 'İş akışı henüz etkin değil', 'Üslup', 'Ayarları aç', 'İletişim', 'Müşteri bulma', 'Belgeler', 'E-posta', 'E-tablolar', 'Yorumlar', 'İş ortaklıkları', 'Hizmetler', 'Rezervasyonlar', 'Özel görev', 'Haritalar'],
  ar: ['سير العمل مفعّل', 'لم يُفعّل سير العمل بعد', 'الأسلوب', 'فتح الإعدادات', 'التواصل', 'البحث عن عملاء', 'المستندات', 'البريد الإلكتروني', 'جداول البيانات', 'التقييمات', 'الشراكات', 'الخدمات', 'الحجوزات', 'مهمة مخصصة', 'الخرائط'],
  th: ['เปิดใช้ขั้นตอนงานแล้ว', 'ยังไม่ได้เปิดใช้ขั้นตอนงาน', 'สไตล์', 'เปิดการตั้งค่า', 'การสื่อสาร', 'หาลูกค้า', 'เอกสาร', 'อีเมล', 'สเปรดชีต', 'รีวิว', 'พาร์ตเนอร์', 'บริการ', 'การจอง', 'งานที่กำหนดเอง', 'แผนที่'],
  hy: ['Սցենարը միացված է', 'Սցենարը դեռ միացված չէ', 'Ոճ', 'Բացել կարգավորումները', 'Հաղորդակցություն', 'Հաճախորդների որոնում', 'Փաստաթղթեր', 'Էլ․ նամակներ', 'Աղյուսակներ', 'Կարծիքներ', 'Գործընկերություն', 'Ծառայություններ', 'Ամրագրումներ', 'Սեփական առաջադրանք', 'Քարտեզներ'],
  ha: ['An kunna tsarin aiki', 'Ba a kunna tsarin aiki ba tukuna', 'Salo', 'Buɗe saituna', 'Sadarwa', 'Neman kwastomomi', 'Takardu', 'Imel', 'Teburan bayanai', 'Ra’ayoyin kwastomomi', 'Haɗin gwiwa', 'Ayyuka', 'Ajiyar lokaci', 'Aikin da ka tsara', 'Taswira'],
  kk: ['Сценарий қосылған', 'Сценарий әлі қосылмаған', 'Мәнері', 'Баптауларды ашу', 'Байланыс', 'Клиент іздеу', 'Құжаттар', 'Электрондық пошта', 'Кестелер', 'Пікірлер', 'Серіктестік', 'Қызметтер', 'Брондау', 'Жеке тапсырма', 'Карталар'],
};

export const automationCategoryLabel = (category: string | undefined, language: Language) => {
  const [, , , , communications, outreach, documents, email, tables, reviews, partnerships,
    services, booking, custom, maps] = automationDetailCopy[language];
  const labels = new Map(Object.entries({
    communications, outreach, documents, email, tables, reviews, partnerships, services, booking, custom,
    local_seo: maps,
  }));
  return category ? labels.get(category) || category : custom;
};
