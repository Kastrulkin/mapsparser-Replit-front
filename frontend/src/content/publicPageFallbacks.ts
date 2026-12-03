import { localizedDocs } from "./localizedDocs";
import { ru } from "../i18n/locales/ru";
import { en } from "../i18n/locales/en";
import { ar } from "../i18n/locales/ar";
import { de } from "../i18n/locales/de";
import { el } from "../i18n/locales/el";
import { es } from "../i18n/locales/es";
import { fr } from "../i18n/locales/fr";
import { ha } from "../i18n/locales/ha";
import { hy } from "../i18n/locales/hy";
import { kk } from "../i18n/locales/kk";
import { th } from "../i18n/locales/th";
import { tr } from "../i18n/locales/tr";
import { mapArticleLinks } from "./mapArticleLinks";
import { ruSections, ruAgentQuickstart } from "./publicDocsContent";
import { leadJourneyDirections } from "./growthDirections";
import { localizePublicLeadJourneyDirections, publicLeadJourneyCopyFor } from "../i18n/publicLeadJourneyCopy";
import { publicHeroCopy } from "../i18n/publicHeroCopy";
import { publicDirectionsCopy } from "../i18n/publicDirectionsCopy";
import { publicWorkCopy } from "../i18n/publicWorkCopy";
import { publicServiceHero } from "../i18n/publicServiceHero";
import { publicServiceScope } from "../i18n/publicServiceScope";
import { publicServiceStart } from "../i18n/publicServiceStart";
import { localizedPromotionFaq } from "./localizedPromotionFaq";
import { publicFaqPageCopy } from "../i18n/publicFaqPageCopy";
import { publicLandingLabels } from "../i18n/publicLandingLabels";
import { pricingPageCopy } from "../i18n/pricingPageCopy";
import { publicMenuCopy, publicMenuDetails } from "../i18n/publicMenuCopy";
import type { Language } from "../i18n/LanguageContext.logic";
import { publicContentSchema } from "./publicContentSchema";
import { publishedArticles } from "./articles";
import { publishedDocuments } from "./documents";
import { solutions } from "./solutions";
import { aboutStoryCopy } from "./aboutStoryCopy";
import { publishedCases } from "./cases";
import { collectionCopy } from "./collectionCopy";
import { type PromotionKey, growthPromotionPath, promotionContent, promotionKeys, promotionTrust, promotionCreatorExamples, promotionExamples, promotionFaqGroups, promotionWorkSteps, promotionPricing, promotionLandingQuestions } from "./promotionContent";
import { publicSubscriptionPrices, subscriptionPlanCopy } from "./subscriptionPlanCopy";

const isMenuLanguage = (language: string): language is Language => Object.prototype.hasOwnProperty.call(publicMenuCopy, language);

export type PublicPageSection = {
  heading: string;
  id?: string;
  paragraphs?: string[];
  items?: string[];
  links?: Array<{ href: string; label: string }>;
};

export type PublicPageFallback = {
  title: string;
  description: string;
  heading: string;
  intro: string[];
  sections: PublicPageSection[];
  schema?: unknown;
  language?: string;
  alternates?: Record<string, string>;
};

export type PublicPageFallbackManifest = {
  version: 1;
  publicShell?: string;
  routes: Record<string, PublicPageFallback>;
};

const paragraphs = (text: string) => text.split("\n\n").filter(Boolean);

export const buildPublicPageFallbacks = (): PublicPageFallbackManifest => {
  const about = aboutStoryCopy.ru;
  const plans = subscriptionPlanCopy("ru");
  const caseCollection = collectionCopy.ru.cases;
  const routes: Record<string, PublicPageFallback> = {
    "/about": {
      title: about.metaTitle,
      description: about.metaDescription,
      heading: about.title,
      intro: [about.intro],
      sections: [
        { heading: about.storyTitle, paragraphs: [about.storyIntro], items: about.industries },
        { heading: about.chapterOneTitle, paragraphs: paragraphs(about.chapterOneText) },
        { heading: about.chapterTwoTitle, paragraphs: paragraphs(about.chapterTwoText) },
        { heading: about.chapterThreeTitle, paragraphs: paragraphs(about.chapterThreeText) },
        { heading: about.channelTitle, paragraphs: [about.channelText] },
        { heading: "Тарифы LocalOS", paragraphs: ["«Карты» — 1 200 ₽ в месяц, «Привлечение» — 5 000 ₽ в месяц, «Управление» — 25 000 ₽ в месяц. Публикации и отправки выполняются после подтверждения."], links: [{ href: "/pricing", label: "Посмотреть тарифы" }, { href: "/contact", label: "Обсудить задачу" }] },
      ],
    },
    "/pricing": {
      title: "Тарифы LocalOS для локального бизнеса",
      description: "Тарифы LocalOS: Карты — 1 200 ₽, Привлечение — 5 000 ₽, Управление — 25 000 ₽ в месяц. Публикации и отправки выполняются после подтверждения.",
      heading: "Тарифы LocalOS",
      intro: [plans.subtitle, plans.approval],
      sections: [
        { heading: `${plans.starter.name} — ${publicSubscriptionPrices.starter.rub} ₽ в месяц`, paragraphs: [plans.starter.lead], items: plans.starter.features },
        { heading: `${plans.professional.name} — ${publicSubscriptionPrices.professional.rub} ₽ в месяц`, paragraphs: [plans.professional.lead], items: plans.professional.features },
        { heading: `${plans.concierge.name} — ${publicSubscriptionPrices.concierge.rub} ₽ в месяц`, paragraphs: [plans.concierge.lead], items: plans.concierge.features },
        { heading: "Подтверждение действий", paragraphs: [plans.approval], links: [{ href: "/contact", label: "Обсудить задачу" }] },
      ],
    },
    "/cases": {
      title: caseCollection.seoTitle,
      description: caseCollection.seoDescription,
      heading: caseCollection.title,
      intro: [caseCollection.description, caseCollection.libraryDescription],
      sections: publishedCases.map((caseItem) => ({ heading: caseItem.title, paragraphs: [caseItem.excerpt], items: caseItem.metrics.map((metric) => `${metric.label}: ${metric.value}`), links: [{ href: `/cases/${caseItem.slug}`, label: "Читать кейс" }] })),
    },
  };

  for (const caseItem of publishedCases) {
    routes[`/cases/${caseItem.slug}`] = {
      title: caseItem.seoTitle,
      description: caseItem.seoDescription,
      heading: caseItem.title,
      intro: [caseItem.excerpt],
      sections: [
        { heading: "Исходная ситуация", paragraphs: [caseItem.situation] },
        { heading: "Показатели опубликованного кейса", items: caseItem.metrics.map((metric) => `${metric.label}: ${metric.value}`) },
        { heading: "Что сделали", items: caseItem.actions },
        { heading: "Результат", paragraphs: [caseItem.result] },
        ...caseItem.body.map((section) => ({ heading: section.title, ...(section.body ? { paragraphs: [section.body] } : {}), ...(section.items ? { items: section.items } : {}) })),
        ...(caseItem.related.length ? [{ heading: "Материалы по теме", links: caseItem.related.map((link) => ({ href: link.href, label: link.title })) }] : []),
      ],
    };
  }

  const sections = (body: Array<{ title: string; body?: string; items?: string[]; bodyLinks?: Array<{ text: string; href: string }> }>) => body.map((section) => ({ heading: section.title, paragraphs: section.body ? [section.body] : [], items: section.items || [], links: (section.bodyLinks || []).map((link) => ({ href: link.href, label: link.text })) }));
  const related = (links: Array<{ title: string; href: string }>) => ({ heading: "Материалы по теме", links: links.map((item) => ({ href: item.href, label: item.title })) });
  const articleCopy = { seoTitle: "Статьи для владельцев локального бизнеса — LocalOS", seoDescription: "Статьи LocalOS о картах, отзывах, клиентах, финансах и автоматизации регулярной работы локального бизнеса.", title: "Статьи о бизнесе, клиентах и росте", description: "Практические разборы о картах, отзывах, клиентах, финансах и ежедневной работе владельца." };
  routes["/articles"] = { title: articleCopy.seoTitle, description: articleCopy.seoDescription, heading: articleCopy.title, intro: [articleCopy.description], sections: publishedArticles.map((item) => ({ heading: item.title, paragraphs: [item.excerpt], links: [{ href: `/articles/${item.slug}`, label: "Читать статью" }] })) };
  routes["/documents"] = { title: collectionCopy.ru.documents.seoTitle, description: collectionCopy.ru.documents.seoDescription, heading: collectionCopy.ru.documents.title, intro: [collectionCopy.ru.documents.description], sections: publishedDocuments.map((item) => ({ heading: item.title, paragraphs: [item.excerpt], links: [{ href: `/documents/${item.slug}`, label: "Открыть документ" }] })) };
  for (const item of publishedArticles) {
    routes[`/articles/${item.slug}`] = { title: item.seoTitle, description: item.seoDescription, heading: item.title, intro: [item.excerpt], sections: [{ heading: "Дата публикации", paragraphs: [item.publishedAt] }, ...sections(item.body), related(item.related)], schema: publicContentSchema(item, "articles", "Статьи") };
  }
  for (const item of publishedDocuments) {
    routes[`/documents/${item.slug}`] = { title: item.seoTitle, description: item.seoDescription, heading: item.title, intro: [item.excerpt], sections: [{ heading: "Что внутри", items: item.inside }, ...sections(item.body), related(item.related)], schema: publicContentSchema(item, "documents", "Документы") };
  }
  for (const item of solutions) {
    routes[`/solutions/${item.slug}`] = { title: item.seoTitle, description: item.seoDescription, heading: item.title, intro: [item.excerpt], sections: [...sections(item.body), related(item.related)] };
  }
  const languages = Object.keys(publicMenuCopy);
  const localizePath = (path: string, language: string) => language === "ru" ? path : `${path}${path.includes("?") ? "&" : "?"}lang=${language}`;
  const alternatesFor = (path: string) => Object.fromEntries(languages.map((language) => [language, localizePath(path, language)]));
  for (const language in publicMenuCopy) {
    if (!isMenuLanguage(language)) continue;
    const directions = localizePublicLeadJourneyDirections(leadJourneyDirections, language);
    const publicGrowthCopy = publicLeadJourneyCopyFor(language);
    const withLanguage = (path: string) => localizePath(path, language);
    routes[withLanguage("/growth")] = { title: publicGrowthCopy.seoTitle, description: publicGrowthCopy.seoDescription, heading: publicGrowthCopy.title, intro: [publicGrowthCopy.intro], language, alternates: alternatesFor("/growth"), sections: directions.map((item) => ({ heading: item.title, paragraphs: [item.preview], links: [{ href: withLanguage(growthPromotionPath(item.key) ?? `/growth?direction=${item.key}`), label: item.choiceCta || publicGrowthCopy.defaultChoice }] })) };
    for (const item of directions) {
      if (growthPromotionPath(item.key)) continue;
      const path = `/growth?direction=${item.key}`;
      routes[withLanguage(path)] = { language, alternates: alternatesFor(path), title: `${item.detailTitle} — LocalOS`, description: item.detail, heading: item.detailTitle, intro: [item.detail], sections: [
        ...(item.detailSections ? item.detailSections.map((section) => ({ heading: section.title, items: section.items })) : item.steps.map((step) => ({ heading: step.title, paragraphs: [step.description] }))),
        ...(item.detailSections ? [] : [{ heading: publicGrowthCopy.businessRoleTitle, paragraphs: [item.businessRole] }, { heading: publicGrowthCopy.localosRoleTitle, paragraphs: [item.localosRole] }]),
        { heading: item.continueTitle || publicGrowthCopy.continueTitle, paragraphs: [item.continueText || publicGrowthCopy.continueText], links: [{ href: withLanguage(`/login?tab=register&source=lead_journey&journey=${item.key}`), label: publicGrowthCopy.continueButton }, { href: withLanguage("/growth"), label: publicGrowthCopy.allDirections }] },
      ] };
    }
  }
  for (const section of ruSections) {
    const route = section.slug === "overview" ? "/docs" : `/docs/${section.slug}`;
    routes[route] = { title: `${section.title} - Документация LocalOS`, description: section.summary, heading: section.title, intro: [section.summary], sections: [...section.items.map((item) => ({ heading: item.title, paragraphs: [item.text, ...(item.status ? [item.status] : [])] })), { heading: "Как подключить агента", paragraphs: [ruAgentQuickstart], links: [{ href: "/api/agent-api/openapi.json", label: "Контракт Agent API" }, { href: "/localos-agents-ru.txt", label: "Инструкция для агентов" }] }, { heading: "Разделы документации", links: ruSections.map((item) => ({ href: item.slug === "overview" ? "/docs" : `/docs/${item.slug}`, label: item.title })) }] };
  }

  const docsPath = (slug: string) => slug === "overview" ? "/docs" : `/docs/${slug}`;
  for (const [language, docs] of Object.entries(localizedDocs)) {
    const labels: Record<string, string> = docs.statuses;
    for (const section of docs.sections) {
      const path = docsPath(section.slug);
      const alternatePaths = Object.entries(localizedDocs)
        .filter(([, copy]) => copy.sections.some(({ slug }) => slug === section.slug))
        .map(([locale]) => [locale, `${path}?lang=${locale}`]);
      const alternates = { ru: path, ...Object.fromEntries(alternatePaths) };
      routes[path].alternates = alternates;
      routes[`${path}?lang=${language}`] = {
        language, alternates,
        title: `${section.title} - ${docs.shell.pageTitleSuffix}`,
        description: section.summary, heading: section.title, intro: [section.summary],
        sections: [
          ...section.items.map(({ title, text, status }) => ({
            heading: title,
            paragraphs: status ? [text, labels[status] ?? status] : [text],
          })),
          {
            heading: docs.shell.machineTitle,
            links: [
              { href: "/api/agent-api/openapi.json", label: docs.openApiLabel },
              { href: "/localos-agents.txt", label: docs.shell.agentTextButton },
            ],
          },
          {
            heading: docs.navigationTitle,
            links: docs.sections.map((item) => ({
              href: `${docsPath(item.slug)}?lang=${language}`,
              label: item.title,
            })),
          },
        ],
      };
    }
  }

  const promotion = promotionContent();
  const trust = promotionTrust();
  const pricing = promotionPricing();
  for (const key of promotionKeys) {
    const page = promotion[key];
    const home = key === 'home';
    const routeCases = home ? publishedCases.slice(0, 1) : key === 'maps' ? publishedCases : [];
    routes[page.path] = {
      title: page.seoTitle, description: page.description, heading: page.title,
      intro: [page.description],
      sections: [
        { heading: 'LocalOS', paragraphs: [`${trust.before} ${trust.emphasis} ${trust.after}`] },
        ...(!home ? [{ heading: 'Направление', links: [{ href: '/', label: 'Главная' }], paragraphs: [page.label] }] : []),
        { heading: home ? 'С чего хотите начать?' : 'Работа по направлению', paragraphs: [page.reason], links: home ? promotionKeys.filter((direction) => direction !== 'home').map((direction) => ({ href: promotion[direction].path, label: promotion[direction].label })) : [] },
        ...page.sections.map((section) => ({ heading: section.title, paragraphs: [section.text], items: section.items || [] })),
        ...(!home ? [{ heading: 'Пример работы', paragraphs: ['Тексты для вашей компании подготовим с учётом её услуг и цен.'] }] : []),
        ...(key === 'maps' ? promotionExamples().map((item) => ({ heading: item.title, paragraphs: [item.text] })) : []),
        ...(key === 'bloggers' ? promotionCreatorExamples().map((item) => ({ heading: item.title, paragraphs: [item.text] })) : []),
        { heading: 'Как начнём работу', items: promotionWorkSteps(false, key).map((step) => `${step.title}. ${step.text}`) },
        ...routeCases.map((item) => ({ heading: item.title, paragraphs: [item.excerpt, 'Кейс по продвижению на Картах.'], items: item.metrics.map((metric) => `${metric.label}: ${metric.value}`), links: [{ href: `/cases/${item.slug}`, label: 'Читать кейс' }] })),
        ...(home ? [{ heading: 'Начните с аудита карт', paragraphs: ['Укажите email и ссылку на карточку на картах, чтобы получить аудит.'] }] : []),
        ...(key === 'maps' ? [{ heading: 'Практика работы с картами', links: mapArticleLinks }] : []),
        { heading: home ? 'Поможем выбрать способ продвижения' : `Обсудим направление «${page.label}»`, paragraphs: ['Оставьте имя и телефон. Менеджер обсудит задачу, состав работ и стоимость.'], links: [{ href: '/contact', label: 'Контакты' }, ...(home ? promotionKeys.filter((direction) => direction !== 'home').map((direction) => ({ href: promotion[direction].path, label: promotion[direction].label })) : [])] },
        { heading: pricing.title, paragraphs: [pricing.note], items: pricing.plans.map((plan) => `${plan.name} — ${plan.price}. ${plan.lead}`), links: [{ href: `/pricing?direction=${key}`, label: pricing.link }] },
        { heading: 'Вопросы и ответы', links: [{ href: `/faq?direction=${key}${home ? '' : `#${key}`}`, label: 'Все вопросы и ответы' }] },
        ...promotionLandingQuestions(key).map(({ question, answer }) => ({ heading: question, paragraphs: [answer] })),
      ],
    };
  }
  routes['/faq'] = {
    title: 'Вопросы и ответы о продвижении — LocalOS',
    description: 'Как начать работу с LocalOS, предоставить доступы и согласовать материалы. Ответы о Картах, блогерах, партнёрах и стоимости.',
    heading: 'Вопросы и ответы', intro: ['Как начинаем работу, какие доступы нужны и что входит в продвижение.'],
    sections: [
      ...promotionFaqGroups().flatMap((group) => [
        { id: group.id, heading: group.title, paragraphs: [] },
        ...group.questions.map((item) => ({ heading: item.question, paragraphs: [item.answer] })),
      ]),
      { heading: 'Не нашли ответ?', paragraphs: ['Оставьте заявку. Менеджер свяжется с вами и ответит на вопросы.'], links: [{ href: '/contact', label: 'Контакты' }, { href: '/pricing', label: 'Посмотреть тарифы' }] },
    ],
  };
  const homeAlternates = alternatesFor("/");
  routes["/"] = { ...routes["/"], language: "ru", alternates: homeAlternates };
  const englishPromotion = promotionContent(true);
  for (const language of languages) {
    if (!isMenuLanguage(language) || language === "ru") continue;
    const home = englishPromotion.home;
    const hero = language === "en" ? undefined : publicHeroCopy[language];
    const directions = language === "en" ? undefined : publicDirectionsCopy[language];
    const work = language === "en" ? undefined : publicWorkCopy[language];
    const [maps, creators, partners] = publicMenuDetails[language];
    const description = hero?.[2] ?? home.description;
    const workLabel = publicMenuCopy[language][1];
    routes[localizePath("/", language)] = {
      language, alternates: homeAlternates,
      title: hero ? `${hero[0]} — LocalOS` : home.seoTitle,
      heading: hero?.[1] ?? home.title,
      description,
      intro: [description],
      sections: [
        {
          heading: directions?.[0] ?? "Where would you like to start?",
          paragraphs: [directions?.[1] ?? home.reason],
          links: [maps, creators, partners].map((label, index) => ({
            href: localizePath([englishPromotion.maps.path, englishPromotion.bloggers.path, englishPromotion.partners.path][index], language),
            label,
          })),
        },
        {
          heading: work?.heading ?? workLabel,
          paragraphs: work ? [work.intro] : [],
          items: (work?.steps ?? promotionWorkSteps(true, "home")).map(({ title, text }) => `${title}. ${text}`),
        },
        {
          heading: publicLeadJourneyCopyFor(language).title,
          links: [{ href: localizePath("/growth", language), label: publicLeadJourneyCopyFor(language).allDirections }],
        },
      ],
    };
  }
  const services: Exclude<PromotionKey, "home">[] = ["maps", "bloggers", "partners"];
  for (const service of services) {
    const page = englishPromotion[service];
    const alternates = alternatesFor(page.path);
    routes[page.path] = { ...routes[page.path], language: "ru", alternates };
    for (const language of languages) {
      if (!isMenuLanguage(language) || language === "ru") continue;
      const hero = language === "en" ? undefined : publicServiceHero[language][service];
      const scope = language === "en" ? undefined : publicServiceScope[language][service];
      const work = language === "en" ? undefined : publicWorkCopy[language];
      const start = language === "en" ? undefined : publicServiceStart[language][service];
      const description = hero?.[2] ?? page.description;
      const steps = work?.steps.map((step, index) => index === 1 && start ? start : step) ?? promotionWorkSteps(true, service);
      routes[localizePath(page.path, language)] = {
        language, alternates,
        title: hero ? `${hero[0]} — LocalOS` : page.seoTitle,
        heading: hero?.[1] ?? page.title,
        description,
        intro: [description],
        sections: [
          ...(scope ? [{
            heading: scope[0], paragraphs: [scope[1]],
            items: [scope[2], scope[3], scope[4]].map(([title, text]) => `${title}. ${text}`),
          }] : page.sections.map((section) => ({ heading: section.title, paragraphs: [section.text], items: section.items ?? [] }))),
          {
            heading: work?.heading ?? publicMenuCopy[language][1],
            paragraphs: work ? [work.intro] : [],
            items: steps.map(({ title, text }) => `${title}. ${text}`),
          },
          {
            heading: publicMenuDetails[language][6],
            links: [{ href: localizePath("/growth", language), label: publicLeadJourneyCopyFor(language).allDirections }],
          },
        ],
      };
    }
  }
  const monthlyPeriod: Record<Language, string> = {
    ru: "/месяц", en: "/month", es: "/mes", fr: "/mois", de: "/Monat", el: "/μήνα",
    tr: "/ay", ar: "/شهر", th: "/เดือน", hy: "/ամիս", ha: "/wata", kk: "/ай",
  };
  const tiers: (keyof typeof publicSubscriptionPrices)[] = ["starter", "professional", "concierge"];
  const pricingAlternates = alternatesFor("/pricing");
  const aboutAlternates = alternatesFor("/about");
  routes["/pricing"] = { ...routes["/pricing"], language: "ru", alternates: pricingAlternates };
  routes["/about"] = { ...routes["/about"], language: "ru", alternates: aboutAlternates };
  for (const language of languages) {
    if (!isMenuLanguage(language) || language === "ru") continue;
    const plans = subscriptionPlanCopy(language);
    const [heading, description, help,, discuss] = pricingPageCopy[language];
    routes[localizePath("/pricing", language)] = {
      language, alternates: pricingAlternates, title: heading, heading, description,
      intro: [plans.subtitle, plans.approval],
      sections: [
        ...tiers.map((tier) => ({
          heading: `${plans[tier].name} — $${publicSubscriptionPrices[tier].usd} ${monthlyPeriod[language]}`,
          paragraphs: [plans[tier].lead], items: plans[tier].features,
        })),
        { heading: help, links: [{ href: localizePath("/contact", language), label: discuss }] },
      ],
    };
    const story = aboutStoryCopy[language];
    routes[localizePath("/about", language)] = {
      language, alternates: aboutAlternates, title: story.metaTitle, heading: story.title,
      description: story.metaDescription, intro: [story.intro],
      sections: [
        { heading: story.storyTitle, paragraphs: [story.storyIntro], items: story.industries },
        { heading: story.chapterOneTitle, paragraphs: paragraphs(story.chapterOneText) },
        { heading: story.chapterTwoTitle, paragraphs: paragraphs(story.chapterTwoText) },
        { heading: story.chapterThreeTitle, paragraphs: paragraphs(story.chapterThreeText) },
        { heading: story.channelTitle, paragraphs: [story.channelText], links: [{ href: "https://t.me/meowandco", label: story.channelButton }] },
        { heading, links: [{ href: localizePath("/pricing", language), label: publicMenuCopy[language][3] }] },
      ],
    };
  }
  const faqAlternates = alternatesFor("/faq");
  routes["/faq"] = { ...routes["/faq"], language: "ru", alternates: faqAlternates };
  for (const language of languages) {
    if (!isMenuLanguage(language) || language === "ru") continue;
    const [,,, intro,,,,,,, more, contact, ask, viewPrices] = publicFaqPageCopy[language];
    const heading = publicLandingLabels[language][3];
    routes[localizePath("/faq", language)] = {
      language, alternates: faqAlternates, title: `${heading} — LocalOS`, heading, description: intro, intro: [intro],
      sections: [
        ...localizedPromotionFaq(language).flatMap((group) => [
          { id: group.id, heading: group.title },
          ...group.questions.map(({ question, answer }) => ({ heading: question, paragraphs: [answer] })),
        ]),
        { heading: more, paragraphs: [contact], links: [
          { href: localizePath("/contact", language), label: ask },
          { href: localizePath("/pricing", language), label: viewPrices },
        ] },
      ],
    };
  }
  const contactLocales = { ru, en, ar, de, el, es, fr, ha, hy, kk, th, tr };
  const contactAlternates = alternatesFor("/contact");
  for (const language of languages) {
    if (!isMenuLanguage(language)) continue;
    const contact = contactLocales[language].contact;
    routes[localizePath("/contact", language)] = {
      language, alternates: contactAlternates,
      title: `${contact.title} — LocalOS`, heading: contact.title,
      description: contact.subtitle, intro: [contact.subtitle],
      sections: [
        { heading: contact.contactsTitle, paragraphs: [`${contact.emailTitle} · info@localos.pro`] },
        { heading: contact.workingHoursTitle, paragraphs: [contact.workingDays1, contact.workingDays2] },
      ],
    };
  }
  return { version: 1, publicShell: "public-seo-index.html", routes };
};
