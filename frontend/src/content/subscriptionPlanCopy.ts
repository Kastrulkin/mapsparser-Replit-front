// Compatibility display values; charges are owned by the billing backend.
export const publicSubscriptionPrices = {
  starter: { rub: '1 200', usd: '15' },
  professional: { rub: '5 000', usd: '55' },
  concierge: { rub: '25 000', usd: '310' },
};

const allFeatureCopy: Record<string, { subtitle: string; lead: string; features: string[]; approval: string }> = {
  ru: { subtitle: 'Все функции на каждом тарифе. Выберите нужное количество кредитов.', lead: 'Все возможности LocalOS', features: ['Карты, услуги, отзывы и аналитика', 'Партнёры, блогеры и видимость в AI-чатах', 'Контент и подключённые соцсети', 'Финансы и средний чек', 'ИИ-сотрудники, Оператор и рабочие чаты'], approval: 'Все функции доступны на любом активном тарифе. Тарифы отличаются количеством кредитов. Публикации и отправки — после вашего подтверждения.' },
  en: { subtitle: 'Every feature on every plan. Choose your credit allowance.', lead: 'All LocalOS features', features: ['Maps, services, reviews and analytics', 'Partners, creators and AI visibility', 'Content and connected social channels', 'Finance and average transaction value', 'AI employees, Operator and work chats'], approval: 'All features are available on every active plan. Plans differ by credits. Posts and messages require your approval.' },
  hy: { subtitle: 'Բոլոր հնարավորությունները՝ յուրաքանչյուր սակագնում։ Ընտրեք կրեդիտների քանակը։', lead: 'LocalOS-ի բոլոր հնարավորությունները', features: ['Քարտեզներ, ծառայություններ, կարծիքներ և վերլուծություն', 'Գործընկերներ և հեղինակներ', 'Բովանդակություն և սոցիալական ցանցեր', 'Ֆինանսներ և միջին գնում', 'AI աշխատակիցներ և աշխատանքային զրույցներ'], approval: 'Բոլոր հնարավորությունները հասանելի են յուրաքանչյուր ակտիվ սակագնում։ Հրապարակումներն ու հաղորդագրությունները պահանջում են ձեր հաստատումը։' },
  kk: { subtitle: 'Әр тарифте барлық мүмкіндік бар. Кредит санын таңдаңыз.', lead: 'LocalOS-тың барлық мүмкіндігі', features: ['Карталар, қызметтер, пікірлер және талдау', 'Серіктестер, авторлар және AI көрінуі', 'Контент және әлеуметтік желілер', 'Қаржы және орташа чек', 'AI қызметкерлері және жұмыс чаттары'], approval: 'Барлық мүмкіндік әр белсенді тарифте бар. Тарифтер кредит санымен ерекшеленеді. Жариялау мен жіберу үшін растауыңыз қажет.' },
  tr: { subtitle: 'Her planda tüm özellikler. Kredi miktarınızı seçin.', lead: 'Tüm LocalOS özellikleri', features: ['Haritalar, hizmetler, yorumlar ve analiz', 'İş ortakları, içerik üreticileri ve AI görünürlüğü', 'İçerik ve bağlı sosyal kanallar', 'Finans ve ortalama sepet tutarı', 'AI çalışanları ve iş sohbetleri'], approval: 'Tüm özellikler her aktif planda mevcuttur. Planlar kredi miktarına göre değişir. Paylaşımlar ve mesajlar onayınızı gerektirir.' },
};
export const subscriptionPlanCopy = (language: string) => {
  const namesByLanguage: Record<string, string[]> = { ru: ['Карты', 'Привлечение', 'Управление'], hy: ['Քարտեզներ', 'Ձեռքբերում', 'Կառավարում'], kk: ['Карталар', 'Клиент тарту', 'Басқару'], tr: ['Haritalar', 'Müşteri Kazanımı', 'Yönetim'], en: ['Maps', 'Acquisition', 'Management'] };
  const names = namesByLanguage[language] || namesByLanguage.en;
  const copy = allFeatureCopy[language] || allFeatureCopy.en;
  const plan = (name: string) => ({ name, lead: copy.lead, features: copy.features });
  return { subtitle: copy.subtitle, starter: plan(names[0]), professional: plan(names[1]), concierge: plan(names[2]), approval: copy.approval };
};
