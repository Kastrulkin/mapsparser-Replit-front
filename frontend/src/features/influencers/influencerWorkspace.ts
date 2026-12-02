import { creatorRowLabels, creatorFilterLabels, mobileCreatorIntro, mobileCreatorOffer, offerServiceSuggestion } from '@/i18n/creatorCatalogLabels';
import type { Language } from '@/i18n/LanguageContext.logic';
import { localizedNumberFormat } from '@/i18n/localizedNumberFormat';

export type InfluencerAccess = {
  status: 'available' | 'registration_required' | 'payment_required' | 'setup_required' | 'approval_required' | 'unavailable';
  reason: string;
  cta_label: string;
  cta_target: { screen?: string; action_id?: string | null };
};

export type InfluencerCreator = {
  id: string;
  result_id: string;
  display_name: string;
  description?: string;
  profile_type?: string;
  identity_status?: string;
  platform?: string;
  platforms?: string[];
  public_url?: string;
  city?: string;
  area?: string;
  audience_count?: number | null;
  audience_size_band?: string;
  primary_topic?: string;
  topics?: string[];
  content_styles?: string[];
  formats?: string[];
  accepts_barter?: boolean | null;
  price_min?: number | null;
  price_max?: number | null;
  currency?: string | null;
  availability_text?: string | null;
  confirmation_status?: 'observed' | 'creator_confirmed' | 'business_confirmed' | 'expired' | null;
  confirmed_at?: string | null;
  contactability?: string;
  verification_status?: string;
  score?: number;
  fit_reasons?: string[];
  shortlist_status?: 'suggested' | 'shortlisted' | 'rejected';
  disposition?: 'available' | 'shortlisted' | 'excluded';
  disposition_reason?: string;
  account_status?: string;
  evidence?: Array<{ type?: string; summary?: string; source_url?: string; observed_at?: string; confidence?: number }>;
};

export type InfluencerWorkspaceData = {
  feature_state?: Record<string, unknown>;
  next_action?: string;
  offer?: Record<string, unknown>;
  latest_search?: {
    id?: string;
    status?: string;
    brief?: Record<string, unknown>;
    results_count?: number;
    shortlisted_count?: number;
  } | null;
  creators?: InfluencerCreator[];
  counts?: { total?: number; returned?: number; shortlisted?: number };
  cursor?: string | null;
  preview?: { limited?: boolean; visible_limit?: number; hidden_count?: number; required_tier?: string; required_tier_name?: string };
  filters?: { platforms?: string[]; cities?: string[]; topics?: string[]; formats?: string[]; audience_size_bands?: string[] };
  access?: {
    discovery?: InfluencerAccess;
    offer?: InfluencerAccess;
    message_generation?: InfluencerAccess;
    sender_setup?: InfluencerAccess;
    send?: InfluencerAccess;
  };
};

export type InfluencerWorkspaceFilters = {
  query?: string;
  platform?: string;
  city?: string;
  district?: string;
  metro?: string;
  audience_geography?: string;
  topic?: string;
  format?: string;
  audience_size_band?: string;
  shortlisted?: boolean;
  barter?: boolean;
  contactable?: boolean;
  disposition?: 'available' | 'shortlisted' | 'excluded';
};

export const influencerWorkspaceQuery = (businessId: string, filters: InfluencerWorkspaceFilters = {}, cursor = '') => {
  const params = new URLSearchParams({ business_id: businessId, limit: '30' });
  if (filters.platform) params.set('platform', filters.platform);
  if (filters.query) params.set('query', filters.query);
  if (filters.city) params.set('city', filters.city);
  if (filters.district) params.set('district', filters.district);
  if (filters.metro) params.set('metro', filters.metro);
  if (filters.audience_geography) params.set('audience_geography', filters.audience_geography);
  if (filters.topic) params.set('topic', filters.topic);
  if (filters.format) params.set('format', filters.format);
  if (filters.audience_size_band) params.set('audience_size_band', filters.audience_size_band);
  if (filters.shortlisted) params.set('shortlisted', 'true');
  if (filters.barter) params.set('barter', 'true');
  if (filters.contactable) params.set('contactable', 'true');
  if (filters.disposition) params.set('disposition', filters.disposition);
  if (cursor) params.set('cursor', cursor);
  return params;
};

export const creatorAudienceBands: Record<Language, readonly [string, string, string, string, string]> = {
  ru: ['до 10 тыс.', '10–100 тыс.', '100–500 тыс.', 'от 500 тыс.', 'не подтверждена'],
  en: ['Up to 10,000', '10,000–100,000', '100,000–500,000', '500,000 or more', 'Unverified'],
  es: ['Hasta 10 mil', '10–100 mil', '100–500 mil', '500 mil o más', 'Sin verificar'],
  fr: ['Jusqu’à 10 000', '10 000 à 100 000', '100 000 à 500 000', '500 000 ou plus', 'Non vérifiée'],
  de: ['Bis 10.000', '10.000–100.000', '100.000–500.000', 'Ab 500.000', 'Nicht bestätigt'],
  el: ['Έως 10 χιλ.', '10–100 χιλ.', '100–500 χιλ.', '500 χιλ. και άνω', 'Χωρίς επιβεβαίωση'],
  tr: ['10 bine kadar', '10–100 bin', '100–500 bin', '500 bin ve üzeri', 'Doğrulanmadı'],
  ar: ['حتى ١٠ آلاف', 'من ١٠ إلى ١٠٠ ألف', 'من ١٠٠ إلى ٥٠٠ ألف', '٥٠٠ ألف فأكثر', 'غير مؤكّد'],
  th: ['ไม่เกิน 10,000', '10,000–100,000', '100,000–500,000', 'ตั้งแต่ 500,000 ขึ้นไป', 'ยังไม่ยืนยัน'],
  hy: ['Մինչև 10 հազ.', '10–100 հազ.', '100–500 հազ.', '500 հազ. և ավելի', 'Հաստատված չէ'],
  ha: ['Har dubu 10', 'Dubu 10 zuwa 100', 'Dubu 100 zuwa 500', 'Dubu 500 ko fiye', 'Ba a tabbatar ba'],
  kk: ['10 мыңға дейін', '10–100 мың', '100–500 мың', '500 мыңнан бастап', 'Расталмаған'],
};

export const influencerAudienceLabel = (creator: InfluencerCreator, language: Language = 'ru') => {
  if (creator.audience_count) return localizedNumberFormat(language).format(creator.audience_count);
  const [nano, micro, mid, macro, unverified] = creatorAudienceBands[language];
  switch (creator.audience_size_band) {
    case 'nano': return nano;
    case 'micro': return micro;
    case 'mid': return mid;
    case 'macro': return macro;
    default: return unverified;
  }
};

const influencerPlatformLabels: Record<string, string> = {
  telegram: 'Telegram',
  vk: 'VK',
  instagram: 'Instagram',
  threads: 'Threads',
  tiktok: 'TikTok',
  youtube: 'YouTube',
};

const websiteLabels: Record<Language, string> = {
  ru: 'Сайт', en: 'Website', es: 'Sitio web', fr: 'Site web', de: 'Website',
  el: 'Ιστότοπος', tr: 'Web sitesi', ar: 'موقع إلكتروني', th: 'เว็บไซต์',
  hy: 'Կայք', ha: 'Shafin yanar gizo', kk: 'Веб-сайт',
};

export const influencerPlatformLabel = (platform?: string, language: Language = 'ru') => {
  if (platform === 'website') return websiteLabels[language];
  return influencerPlatformLabels[platform || ''] || platform || creatorFilterLabels[language][0];
};

const influencerTopicLabels: Record<string, string> = {
  local_places: 'Места рядом',
  guides_and_selections: 'Подборки и гиды',
  food_cafes: 'Еда и рестораны',
  family_parenting: 'Семья и дети',
  beauty_wellness: 'Красота и здоровье',
  personal_lifestyle: 'Лайфстайл',
  visual_ugc: 'Визуальный контент',
  reviews: 'Обзоры',
  events_entertainment: 'События и досуг',
  travel: 'Путешествия',
  expert: 'Экспертный контент',
  education: 'Образование',
  fashion: 'Стиль и мода',
  home_design: 'Дом и интерьер',
  sports_fitness: 'Спорт и фитнес',
  business: 'Бизнес',
  auto_transport: 'Авто и транспорт',
  deals_and_promotions: 'Акции и скидки',
  news_and_information: 'Новости и аналитика',
  dance: 'Танцы',
  urbanism: 'Городская среда',
};

const translatedTopics: Record<Exclude<Language, 'ru'>, string[]> = {
  en: ['Local places', 'Guides and lists', 'Food and dining', 'Family and parenting', 'Beauty and wellness', 'Lifestyle', 'Visual content', 'Reviews', 'Events and entertainment', 'Travel', 'Expert advice', 'Education', 'Style and fashion', 'Home and interiors', 'Sports and fitness', 'Business', 'Cars and transport', 'Deals and discounts', 'News and analysis', 'Dance', 'Urban life'],
  es: ['Lugares cercanos', 'Guías y selecciones', 'Comida y restaurantes', 'Familia y crianza', 'Belleza y bienestar', 'Estilo de vida', 'Contenido visual', 'Reseñas', 'Eventos y ocio', 'Viajes', 'Consejos de expertos', 'Educación', 'Estilo y moda', 'Hogar y decoración', 'Deporte y fitness', 'Negocios', 'Coches y transporte', 'Ofertas y descuentos', 'Noticias y análisis', 'Baile', 'Vida urbana'],
  fr: ['Adresses locales', 'Guides et sélections', 'Cuisine et restaurants', 'Famille et parentalité', 'Beauté et bien-être', 'Art de vivre', 'Contenu visuel', 'Avis', 'Événements et loisirs', 'Voyages', 'Conseils d’experts', 'Éducation', 'Style et mode', 'Maison et décoration', 'Sport et forme', 'Entrepreneuriat', 'Auto et transports', 'Offres et réductions', 'Actualités et analyses', 'Danse', 'Vie urbaine'],
  de: ['Orte in der Nähe', 'Tipps und Guides', 'Essen und Restaurants', 'Familie und Kinder', 'Beauty und Wellness', 'Lifestyle', 'Visuelle Inhalte', 'Rezensionen', 'Veranstaltungen und Freizeit', 'Reisen', 'Fachtipps', 'Bildung', 'Stil und Mode', 'Wohnen und Einrichtung', 'Sport und Fitness', 'Wirtschaft', 'Autos und Verkehr', 'Angebote und Rabatte', 'Nachrichten und Analysen', 'Tanz', 'Stadtleben'],
  el: ['Μέρη στη γειτονιά', 'Οδηγοί και επιλογές', 'Φαγητό και εστιατόρια', 'Οικογένεια και παιδιά', 'Ομορφιά και ευεξία', 'Τρόπος ζωής', 'Οπτικό περιεχόμενο', 'Κριτικές', 'Εκδηλώσεις και ψυχαγωγία', 'Ταξίδια', 'Συμβουλές ειδικών', 'Εκπαίδευση', 'Στιλ και μόδα', 'Σπίτι και διακόσμηση', 'Άθληση και γυμναστική', 'Επιχειρήσεις', 'Αυτοκίνητα και μεταφορές', 'Προσφορές και εκπτώσεις', 'Ειδήσεις και αναλύσεις', 'Χορός', 'Ζωή στην πόλη'],
  tr: ['Yakındaki yerler', 'Rehberler ve seçkiler', 'Yemek ve restoranlar', 'Aile ve çocuklar', 'Güzellik ve sağlıklı yaşam', 'Yaşam tarzı', 'Görsel içerik', 'İncelemeler', 'Etkinlikler ve eğlence', 'Seyahat', 'Uzman tavsiyeleri', 'Eğitim', 'Stil ve moda', 'Ev ve dekorasyon', 'Spor ve fitness', 'İş dünyası', 'Otomobil ve ulaşım', 'Fırsatlar ve indirimler', 'Haber ve analiz', 'Dans', 'Şehir yaşamı'],
  ar: ['أماكن قريبة', 'أدلة ومختارات', 'الطعام والمطاعم', 'الأسرة وتربية الأطفال', 'الجمال والعافية', 'أسلوب الحياة', 'المحتوى المرئي', 'المراجعات', 'الفعاليات والترفيه', 'السفر', 'نصائح الخبراء', 'التعليم', 'الأناقة والموضة', 'المنزل والديكور', 'الرياضة واللياقة', 'الأعمال', 'السيارات والنقل', 'العروض والخصومات', 'الأخبار والتحليلات', 'الرقص', 'الحياة في المدينة'],
  th: ['สถานที่ใกล้เคียง', 'คู่มือและรายการแนะนำ', 'อาหารและร้านอาหาร', 'ครอบครัวและการเลี้ยงลูก', 'ความงามและสุขภาพ', 'ไลฟ์สไตล์', 'คอนเทนต์ภาพ', 'รีวิว', 'กิจกรรมและความบันเทิง', 'ท่องเที่ยว', 'คำแนะนำจากผู้เชี่ยวชาญ', 'การศึกษา', 'สไตล์และแฟชั่น', 'บ้านและการตกแต่ง', 'กีฬาและฟิตเนส', 'ธุรกิจ', 'รถยนต์และการเดินทาง', 'โปรโมชันและส่วนลด', 'ข่าวและบทวิเคราะห์', 'การเต้น', 'ชีวิตในเมือง'],
  hy: ['Մոտակա վայրեր', 'Ուղեցույցներ և ընտրանիներ', 'Սնունդ և ռեստորաններ', 'Ընտանիք և երեխաներ', 'Գեղեցկություն և առողջություն', 'Ապրելակերպ', 'Տեսողական բովանդակություն', 'Կարծիքներ', 'Միջոցառումներ և ժամանց', 'Ճամփորդություն', 'Մասնագետների խորհուրդներ', 'Կրթություն', 'Ոճ և նորաձևություն', 'Տուն և ինտերիեր', 'Սպորտ և ֆիթնես', 'Բիզնես', 'Մեքենաներ և տրանսպորտ', 'Առաջարկներ և զեղչեր', 'Լուրեր և վերլուծություն', 'Պար', 'Քաղաքային կյանք'],
  ha: ['Wuraren kusa', 'Jagorori da jerin shawarwari', 'Abinci da gidajen cin abinci', 'Iyali da tarbiyyar yara', 'Kyau da walwala', 'Salon rayuwa', 'Abun ciki na gani', 'Sharhi', 'Bukukuwa da nishaɗi', 'Tafiye-tafiye', 'Shawarwarin ƙwararru', 'Ilimi', 'Salo da kwalliya', 'Gida da ƙawata ciki', 'Wasanni da motsa jiki', 'Kasuwanci', 'Motoci da sufuri', 'Tayi da rangwame', 'Labarai da nazari', 'Rawa', 'Rayuwar birni'],
  kk: ['Маңайдағы орындар', 'Нұсқаулықтар мен топтамалар', 'Тағам және мейрамханалар', 'Отбасы және бала тәрбиесі', 'Сұлулық пен денсаулық', 'Өмір салты', 'Визуалды контент', 'Шолулар', 'Іс-шаралар мен ойын-сауық', 'Саяхат', 'Сарапшылар кеңесі', 'Білім', 'Стиль және сән', 'Үй және интерьер', 'Спорт және фитнес', 'Бизнес', 'Автокөлік және көлік', 'Акциялар мен жеңілдіктер', 'Жаңалықтар мен талдау', 'Би', 'Қала өмірі'],
};

const topicKeys = Object.keys(influencerTopicLabels);

export const influencerTopicLabel = (topic?: string, language: Language = 'ru') => {
  if (!topic) return creatorRowLabels[language][2];
  const key = topicKeys.find((key) => key === topic || influencerTopicLabels[key] === topic);
  if (!key) return topic;
  return language === 'ru' ? influencerTopicLabels[key] : translatedTopics[language][topicKeys.indexOf(key)] ?? topic;
};

const profileTypeLabels: Record<Language, readonly [string, string, string, string, string, string]> = {
  ru: ['Автор', 'Канал', 'Сообщество', 'СМИ', 'Подборки', 'Тип требует проверки'],
  en: ['Creator', 'Channel', 'Community', 'Media outlet', 'Curated listings', 'Profile type needs review'],
  es: ['Creador', 'Canal', 'Comunidad', 'Medio', 'Selecciones', 'Tipo de perfil pendiente de revisión'],
  fr: ['Créateur', 'Chaîne', 'Communauté', 'Média', 'Sélections', 'Type de profil à vérifier'],
  de: ['Creator', 'Kanal', 'Community', 'Medium', 'Sammlungen', 'Profiltyp prüfen'],
  el: ['Δημιουργός', 'Κανάλι', 'Κοινότητα', 'Μέσο ενημέρωσης', 'Συλλογές', 'Ο τύπος προφίλ χρειάζεται έλεγχο'],
  tr: ['İçerik üreticisi', 'Kanal', 'Topluluk', 'Medya kuruluşu', 'Derlemeler', 'Profil türü kontrol edilmeli'],
  ar: ['صانع محتوى', 'قناة', 'مجتمع', 'وسيلة إعلام', 'مختارات', 'نوع الملف يحتاج إلى مراجعة'],
  th: ['ครีเอเตอร์', 'ช่อง', 'ชุมชน', 'สื่อ', 'รายการแนะนำ', 'ต้องตรวจสอบประเภทโปรไฟล์'],
  hy: ['Հեղինակ', 'Ալիք', 'Համայնք', 'Լրատվամիջոց', 'Ընտրանիներ', 'Էջի տեսակը պետք է ստուգել'],
  ha: ['Mai ƙirƙirar abun ciki', 'Tasha', 'Al’umma', 'Kafar watsa labarai', 'Tarukan zaɓaɓɓu', 'A duba nau’in shafin'],
  kk: ['Автор', 'Арна', 'Қауымдастық', 'БАҚ', 'Топтамалар', 'Профиль түрін тексеру қажет'],
};

export const influencerProfileTypeLabel = (profileType?: string, identityStatus?: string, language: Language = 'ru') => {
  const [author, channel, community, media, aggregator, needsReview] = profileTypeLabels[language];
  if (identityStatus === 'needs_review') return needsReview;
  switch (profileType) {
    case 'author': return author;
    case 'channel': return channel;
    case 'community': return community;
    case 'media': return media;
    case 'aggregator': return aggregator;
    default: return creatorFilterLabels[language][0];
  }
};

export const creatorOfferSummary = (workspace: InfluencerWorkspaceData | null | undefined, language: Language, suggestedService?: unknown) => {
  const suggestion = typeof suggestedService === 'string' ? suggestedService.trim() : '';
  const [defaultReward, terms] = mobileCreatorOffer[language];
  const offer = workspace?.offer || {};
  const service = typeof offer.service === 'string' ? offer.service : '';
  const reward = (typeof offer.reward === 'string' && offer.reward.trim()) || service || defaultReward;
  const threshold = typeof offer.threshold === 'number' || typeof offer.threshold === 'string' ? String(offer.threshold) : '3';
  return service || Object.keys(offer).length
    ? terms.replace(/\{(reward|count)\}/g, (_, key) => key === 'reward' ? reward : threshold)
    : (suggestion ? offerServiceSuggestion[language].replace('{service}', () => suggestion) : mobileCreatorIntro[language][5]);
};
