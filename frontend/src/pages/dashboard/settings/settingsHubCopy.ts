import { Language } from '@/i18n/LanguageContext.logic';

import { HubStatus, SettingsHubModuleKey } from './settingsHubState';

type StatusLabelKey = HubStatus | 'partially_configured';

type ModuleCopy = {
  label: string;
  description: string;
};

export type SettingsHubCopy = {
  page: {
    eyebrow: string;
    title: string;
    description: string;
    openDetails: string;
    loading: string;
  };
  status: Record<StatusLabelKey, string>;
  summary: {
    communications: { label: string; hint: string };
    publications: { label: string; hint: string };
    crm: { label: string; hint: string };
  };
  nextStep: {
    readyTitle: string;
    readyDescription: string;
    openContentPlan: string;
    eyebrow: string;
    description: string;
    titles: Record<string, string>;
    actions: Record<string, string>;
  };
  modules: Record<SettingsHubModuleKey, ModuleCopy>;
  metaRows: {
    ownerBot: string;
    publicationTarget: string;
    connected: string;
    missing: string;
    set: string;
    number: string;
    added: string;
    sending: string;
    configured: string;
    notConfigured: string;
  };
  actions: Record<string, string>;
  secondaryLinks: {
    agents: string;
    network: string;
  };
  details: Record<string, { title: string; description: string }>;
  routes: {
    settingsEyebrow: string;
    publicationsTitle: string;
    publicationsDescription: string;
    integrationsTitle: string;
    integrationsDescription: string;
    backToHub: string;
  };
};

const en: SettingsHubCopy = {
  page: {
    eyebrow: 'LocalOS',
    title: 'Settings and connections',
    description: 'Connect services, check their state, and control the safety of external actions.',
    openDetails: 'All connections',
    loading: 'Refreshing setup state...',
  },
  status: {
    ready: 'Ready',
    attention: 'Needs attention',
    not_configured: 'Not configured',
    manual: 'Manual',
    error: 'Error',
    partially_configured: 'Partially configured',
  },
  summary: {
    communications: { label: 'Communications', hint: 'Owner updates and client messaging.' },
    publications: { label: 'Publications', hint: 'Channels for approved content.' },
    crm: { label: 'CRM & Data', hint: 'Finance inputs and service connectors.' },
  },
  nextStep: {
    readyTitle: 'Core setup is ready',
    readyDescription: 'You can review details or continue with content and automation workflows.',
    openContentPlan: 'Open content plan',
    eyebrow: 'Recommended next step',
    description: 'Finish this first so the rest of setup has a clear path forward.',
    titles: {
      'Set Telegram publication target': 'Choose a Telegram channel for posts',
      'Connect Telegram owner bot': 'Connect the LocalOS bot in Telegram',
      'Add WhatsApp number': 'Add WhatsApp number',
      'Connect Google Sheets': 'Connect Google Sheets',
      'Connect Google Business': 'Connect Google Business',
      'Configure Meta': 'Configure Meta',
      'Connect VK': 'Connect VK',
      'Connect CRM': 'Connect CRM',
    },
    actions: {
      'Set publication target': 'Choose post channel',
      'Connect bot': 'Connect LocalOS bot',
      'Connect number': 'Connect number',
      'Connect Google': 'Connect Google',
      'Configure Meta': 'Configure Meta',
      'Connect VK': 'Connect VK',
      'Connect CRM': 'Connect CRM',
    },
  },
  modules: {
    telegram: { label: 'Telegram', description: 'LocalOS bot for account control plus a separate channel or chat for posts.' },
    whatsapp: { label: 'WhatsApp', description: 'Business number and client message sending.' },
    google_sheets: { label: 'Google Sheets', description: 'Agent access to table rows.' },
    google: { label: 'Google Business', description: 'Google profile, reviews, and posts.' },
    vk: { label: 'VK', description: 'Community posts after review.' },
    meta: { label: 'Meta', description: 'Instagram and Facebook in a controlled mode.' },
    crm: { label: 'CRM', description: 'Records and payments for the finance model.' },
    maton: { label: 'Maton.ai', description: 'Shared key for external services.' },
  },
  metaRows: {
    ownerBot: 'LocalOS owner bot',
    publicationTarget: 'Post channel/chat',
    connected: 'connected',
    missing: 'missing',
    set: 'set',
    number: 'Number',
    added: 'added',
    sending: 'Sending',
    configured: 'configured',
    notConfigured: 'not configured',
  },
  actions: {
    'Connect bot': 'Connect LocalOS bot',
    'Set publication target': 'Choose post channel',
    'Check connection': 'Check connection',
    Advanced: 'Advanced',
    'Configure sending': 'Configure sending',
    'Connect number': 'Connect number',
    'Connect Google': 'Connect Google',
    'Open details': 'Open details',
    'Connect VK': 'Connect VK',
    'Configure Meta': 'Configure Meta',
    'Connect CRM': 'Connect CRM',
    'Connect Maton': 'Connect Maton',
  },
  secondaryLinks: {
    agents: 'Agents',
    network: 'Network',
  },
  details: {
    telegram: {
      title: 'Telegram setup',
      description: 'Connect the LocalOS bot for account control, updates, work results, and Telegram-side actions. Separately choose the channel or chat where approved posts should be sent.',
    },
    whatsapp: {
      title: 'WhatsApp setup',
      description: 'Add the business number and configure sending credentials when they are available.',
    },
    crm: {
      title: 'CRM setup',
      description: 'Choose a CRM provider, preview imported data, then confirm when the preview is right.',
    },
    publications: {
      title: 'Publication channels',
      description: 'Review channel setup and keep external publishing behind preview and approval.',
    },
    integrations: {
      title: 'Connections',
      description: 'Sign in to Google, VK, or Meta, or add the Maton API key.',
    },
  },
  routes: {
    settingsEyebrow: 'Settings',
    publicationsTitle: 'Publication channels',
    publicationsDescription: 'Connect channels that can receive approved content from LocalOS.',
    integrationsTitle: 'Connections',
    integrationsDescription: 'Sign in to Google, VK, or Meta, or add the Maton API key.',
    backToHub: 'Back to hub',
  },
};

const ru: SettingsHubCopy = {
  page: {
    eyebrow: 'LocalOS',
    title: 'Настройки и подключения',
    description: 'Подключайте сервисы, проверяйте их состояние и управляйте безопасностью внешних действий.',
    openDetails: 'Все подключения',
    loading: 'Обновляем состояние настроек...',
  },
  status: {
    ready: 'Готово',
    attention: 'Нужно внимание',
    not_configured: 'Не настроено',
    manual: 'Вручную',
    error: 'Ошибка',
    partially_configured: 'Частично настроено',
  },
  summary: {
    communications: { label: 'Связь', hint: 'Уведомления владельцу и сообщения клиентам.' },
    publications: { label: 'Публикации', hint: 'Каналы для согласованного контента.' },
    crm: { label: 'CRM и данные', hint: 'Финансовые данные и сервисные подключения.' },
  },
  nextStep: {
    readyTitle: 'Базовая настройка готова',
    readyDescription: 'Можно проверить детали или перейти к контенту и автоматизации.',
    openContentPlan: 'Открыть контент-план',
    eyebrow: 'Рекомендуемый следующий шаг',
    description: 'Сделайте это первым, чтобы остальные настройки шли по понятному маршруту.',
    titles: {
      'Set Telegram publication target': 'Выберите Telegram-канал для постов',
      'Connect Telegram owner bot': 'Привяжите бот LocalOS в Telegram',
      'Add WhatsApp number': 'Добавьте номер WhatsApp',
      'Connect Google Sheets': 'Подключите Google Таблицы',
      'Connect Google Business': 'Подключите Google Business',
      'Configure Meta': 'Настройте Meta',
      'Connect VK': 'Подключите VK',
      'Connect CRM': 'Подключите CRM',
    },
    actions: {
      'Set publication target': 'Выбрать канал для постов',
      'Connect bot': 'Привязать бот LocalOS',
      'Connect number': 'Подключить номер',
      'Connect Google': 'Подключить Google',
      'Configure Meta': 'Настроить Meta',
      'Connect VK': 'Подключить VK',
      'Connect CRM': 'Подключить CRM',
    },
  },
  modules: {
    telegram: { label: 'Telegram', description: 'Бот LocalOS для управления аккаунтом и отдельный канал/чат для постов.' },
    whatsapp: { label: 'WhatsApp', description: 'Номер бизнеса и отправка сообщений клиентам.' },
    google_sheets: { label: 'Google Таблицы', description: 'Доступ агентов к строкам таблиц.' },
    google: { label: 'Google Business', description: 'Карточка, отзывы и публикации Google.' },
    vk: { label: 'VK', description: 'Публикации в сообщество после проверки.' },
    meta: { label: 'Meta', description: 'Instagram и Facebook в контролируемом режиме.' },
    crm: { label: 'CRM', description: 'Записи и оплаты для финансовой модели.' },
    maton: { label: 'Maton.ai', description: 'Единый ключ для сторонних сервисов.' },
  },
  metaRows: {
    ownerBot: 'Бот LocalOS в Telegram',
    publicationTarget: 'Канал/чат для постов',
    connected: 'подключен',
    missing: 'не указан',
    set: 'выбран',
    number: 'Номер',
    added: 'добавлен',
    sending: 'Отправка',
    configured: 'настроена',
    notConfigured: 'не настроена',
  },
  actions: {
    'Connect bot': 'Привязать бот LocalOS',
    'Set publication target': 'Выбрать канал для постов',
    'Check connection': 'Проверить подключение',
    Advanced: 'Расширенные настройки',
    'Configure sending': 'Настроить отправку',
    'Connect number': 'Подключить номер',
    'Connect Google': 'Подключить Google',
    'Open details': 'Открыть детали',
    'Connect VK': 'Подключить VK',
    'Configure Meta': 'Настроить Meta',
    'Connect CRM': 'Подключить CRM',
    'Connect Maton': 'Подключить Maton',
  },
  secondaryLinks: {
    agents: 'Сотрудники ИИ',
    network: 'Сеть локаций',
  },
  details: {
    telegram: {
      title: 'Настройка Telegram',
      description: 'Привяжите бот LocalOS для управления аккаунтом, уведомлений, результатов работы и действий из Telegram. Отдельно выберите канал или чат, куда LocalOS будет отправлять согласованные посты.',
    },
    whatsapp: {
      title: 'Настройка WhatsApp',
      description: 'Добавьте номер бизнеса и настройте отправку, когда доступы готовы.',
    },
    crm: {
      title: 'Настройка CRM',
      description: 'Выберите CRM, проверьте импортированные данные и подтвердите подключение.',
    },
    publications: {
      title: 'Каналы публикаций',
      description: 'Проверьте каналы и оставьте публикации за предпросмотром и подтверждением.',
    },
    integrations: {
      title: 'Подключения',
      description: 'Войдите в Google, VK или Meta либо добавьте API-ключ Maton.',
    },
  },
  routes: {
    settingsEyebrow: 'Настройки',
    publicationsTitle: 'Каналы публикаций',
    publicationsDescription: 'Подключите каналы, куда LocalOS сможет отправлять согласованный контент.',
    integrationsTitle: 'Подключения',
    integrationsDescription: 'Войдите в Google, VK или Meta либо добавьте API-ключ Maton.',
    backToHub: 'Назад к настройкам',
  },
};

export const getSettingsHubCopy = (language: Language): SettingsHubCopy => {
  if (language === 'ru') return ru;
  return en;
};

export const telegramPublishingGuide: Record<Language, readonly [
  heading: string, ownerBot: string, ownerBotDescription: string,
  channel: string, channelDescription: string, otherHeading: string,
  otherDescription: string, openIntegrations: string,
]> = {
  ru: ["Сначала бот, потом канал", "Бот LocalOS", "Подключите Telegram владельца, чтобы получать уведомления и результаты и выполнять команды прямо в Telegram.", "Канал для постов", "Выберите отдельный канал или чат. LocalOS будет отправлять туда только одобренные посты из контент-плана.", "Другие подключения", "Google, VK, Meta, CRM и технические проверки доступны в разделе «Подключения».", "Открыть подключения"],
  en: ["Connect the bot, then the channel", "LocalOS bot", "Link the owner's Telegram account to receive notifications and results and run commands in Telegram.", "Publishing channel", "Choose a separate channel or chat. LocalOS sends only approved posts from your content plan there.", "Other integrations", "Find Google, VK, Meta, your CRM and technical checks under Integrations.", "Open integrations"],
  es: ["Conecta primero el bot y después el canal", "Bot de LocalOS", "Vincula la cuenta de Telegram del propietario para recibir avisos y resultados y ejecutar comandos desde Telegram.", "Canal de publicación", "Elige un canal o chat aparte. LocalOS solo enviará allí las publicaciones aprobadas del plan de contenidos.", "Otras integraciones", "En Integraciones encontrarás Google, VK, Meta, el CRM y las comprobaciones técnicas.", "Abrir integraciones"],
  fr: ["Connectez le bot, puis le canal", "Bot LocalOS", "Associez le compte Telegram du propriétaire pour recevoir les notifications et les résultats et lancer des commandes dans Telegram.", "Canal de publication", "Choisissez un canal ou un groupe distinct. LocalOS y envoie uniquement les publications approuvées du calendrier éditorial.", "Autres intégrations", "Retrouvez Google, VK, Meta, le CRM et les vérifications techniques dans la rubrique Intégrations.", "Ouvrir les intégrations"],
  de: ["Zuerst den Bot verbinden, dann den Kanal", "LocalOS-Bot", "Verknüpfen Sie das Telegram-Konto des Inhabers, um Benachrichtigungen und Ergebnisse zu erhalten und Befehle in Telegram auszuführen.", "Kanal für Beiträge", "Wählen Sie einen separaten Kanal oder Chat. LocalOS sendet dorthin nur freigegebene Beiträge aus dem Redaktionsplan.", "Weitere Integrationen", "Google, VK, Meta, Ihr CRM und technische Prüfungen finden Sie unter Integrationen.", "Integrationen öffnen"],
  el: ["Συνδέστε πρώτα το bot και μετά το κανάλι", "Bot του LocalOS", "Συνδέστε τον λογαριασμό Telegram του ιδιοκτήτη για να λαμβάνετε ειδοποιήσεις και αποτελέσματα και να εκτελείτε εντολές στο Telegram.", "Κανάλι δημοσιεύσεων", "Επιλέξτε ξεχωριστό κανάλι ή συνομιλία. Το LocalOS στέλνει εκεί μόνο τις εγκεκριμένες αναρτήσεις του πλάνου περιεχομένου.", "Άλλες διασυνδέσεις", "Το Google, το VK, το Meta, το CRM και οι τεχνικοί έλεγχοι βρίσκονται στην ενότητα «Διασυνδέσεις».", "Άνοιγμα διασυνδέσεων"],
  tr: ["Önce botu, sonra kanalı bağlayın", "LocalOS botu", "Bildirimleri ve sonuçları almak, komutları Telegram üzerinden çalıştırmak için işletme sahibinin Telegram hesabını bağlayın.", "Yayın kanalı", "Ayrı bir kanal veya sohbet seçin. LocalOS buraya yalnızca içerik planında onaylanan gönderileri yollar.", "Diğer entegrasyonlar", "Google, VK, Meta, CRM ve teknik kontroller Entegrasyonlar bölümünde yer alır.", "Entegrasyonları aç"],
  ar: ["اربط البوت أولًا ثم القناة", "بوت LocalOS", "اربط حساب مالك النشاط على تيليغرام لتلقي الإشعارات والنتائج وتنفيذ الأوامر مباشرةً في تيليغرام.", "قناة النشر", "اختر قناة أو محادثة منفصلة. يرسل LocalOS إليها المنشورات المعتمدة من خطة المحتوى فقط.", "عمليات ربط أخرى", "ستجد Google وVK وMeta ونظام إدارة العملاء والفحوصات التقنية في قسم التكاملات.", "فتح التكاملات"],
  th: ["เชื่อมต่อบอตก่อน แล้วจึงเชื่อมต่อช่อง", "บอต LocalOS", "เชื่อมบัญชี Telegram ของเจ้าของธุรกิจเพื่อรับการแจ้งเตือน ดูผลการทำงาน และสั่งงานผ่าน Telegram", "ช่องสำหรับลงโพสต์", "เลือกช่องหรือแชทแยกต่างหาก LocalOS จะส่งเฉพาะโพสต์จากแผนเนื้อหาที่อนุมัติแล้วไปที่นั่น", "การเชื่อมต่ออื่น ๆ", "ดู Google, VK, Meta, CRM และการตรวจสอบทางเทคนิคได้ในหน้าการเชื่อมต่อ", "เปิดหน้าการเชื่อมต่อ"],
  hy: ["Նախ միացրեք բոտը, ապա՝ ալիքը", "LocalOS-ի բոտ", "Կապեք սեփականատիրոջ Telegram հաշիվը՝ ծանուցումներ ու արդյունքներ ստանալու և Telegram-ում հրամաններ կատարելու համար։", "Հրապարակումների ալիք", "Ընտրեք առանձին ալիք կամ զրույց։ LocalOS-ն այնտեղ կուղարկի միայն բովանդակության պլանի հաստատված հրապարակումները։", "Այլ միացումներ", "Google-ը, VK-ն, Meta-ն, CRM-ը և տեխնիկական ստուգումները հասանելի են «Միացումներ» բաժնում։", "Բացել միացումները"],
  ha: ["Haɗa bot ɗin kafin tashar", "Bot ɗin LocalOS", "Haɗa asusun Telegram na mai kasuwancin don samun sanarwa da sakamako, da ba da umarni a Telegram.", "Tashar wallafa saƙonni", "Zaɓi wata tasha ko hira dabam. LocalOS zai aika wurin saƙonnin da aka amince da su a tsarin wallafa kawai.", "Sauran haɗe-haɗe", "Za ka ga Google, VK, Meta, CRM da binciken fasaha a sashen Haɗe-haɗe.", "Buɗe sashen haɗe-haɗe"],
  kk: ["Алдымен ботты, содан кейін арнаны қосыңыз", "LocalOS боты", "Хабарландырулар мен нәтижелерді алу және пәрмендерді Telegram-да орындау үшін иесінің Telegram аккаунтын байланыстырыңыз.", "Жазба жариялайтын арна", "Бөлек арнаны немесе чатты таңдаңыз. LocalOS оған контент-жоспардағы мақұлданған жазбаларды ғана жібереді.", "Басқа қосылымдар", "Google, VK, Meta, CRM және техникалық тексерулер «Қосылымдар» бөлімінде орналасқан.", "Қосылымдарды ашу"],
};

export const legacySettingsLinks: Record<Language, readonly [
  backToContentPlan: string, openAgents: string,
]> = {
  ru: ["Вернуться в контент-план", "Открыть агентов"],
  en: ["Back to the content calendar", "Open Agents"],
  es: ["Volver al calendario de contenidos", "Abrir Agentes"],
  fr: ["Revenir au calendrier éditorial", "Ouvrir la rubrique Agents"],
  de: ["Zurück zum Redaktionsplan", "Agenten öffnen"],
  el: ["Επιστροφή στο ημερολόγιο περιεχομένου", "Άνοιγμα βοηθών"],
  tr: ["İçerik takvimine dön", "Ajanları aç"],
  ar: ["العودة إلى تقويم المحتوى", "فتح قسم الوكلاء"],
  th: ["กลับไปที่ปฏิทินเนื้อหา", "เปิดหน้าผู้ช่วย AI"],
  hy: ["Վերադառնալ բովանդակության օրացույցին", "Բացել օգնականների բաժինը"],
  ha: ["Komawa kalandar wallafa", "Buɗe sashen mataimaka"],
  kk: ["Контент күнтізбесіне оралу", "Агенттер бөлімін ашу"],
};
