import { publicPartnersFaq } from "@/i18n/publicPartnersFaq";
import { publicCreatorsFaq } from "@/i18n/publicCreatorsFaq";
import { publicMapsFaq } from "@/i18n/publicMapsFaq";
import { PromotionFaqItems } from '@/components/promotion/PromotionFaqItems';
import { publicLandingFaq } from '@/i18n/publicLandingFaq';
import { publicLandingLabels } from '@/i18n/publicLandingLabels';
import { publicFaqPageCopy } from '@/i18n/publicFaqPageCopy';
import { publicMenuDetails } from '@/i18n/publicMenuCopy';
import { Link, useLocation } from 'react-router-dom';
import { useEffect } from 'react';
import Footer from '@/components/Footer';
import SeoMeta from '@/components/SeoMeta';
import { PublicBrandBackdrop } from '@/components/PublicBrandBackdrop';
import { PromotionLeadDialog } from '@/components/promotion/PromotionLeadDialog';
import { promotionContent, promotionContextSearch, promotionFaqGroups, promotionLinkSearch, readPromotionDirection } from '@/content/promotionContent';
import { useLanguage } from '@/i18n/LanguageContext.logic';
import '@/components/promotion/promotion.css';

export default function PromotionFaq() {
  const { language } = useLanguage();
  const location = useLocation();
  const english = language !== 'ru';
  const [breadcrumb, home, current, intro, topics, start, access, prices, selected, back, more, contact, ask, viewPrices] = publicFaqPageCopy[language];
  const heading = publicLandingLabels[language][3];
  const [maps, bloggers, partners] = publicMenuDetails[language];
  const serviceLabels = { home: 'LocalOS', maps, bloggers, partners };
  const groupTitles = new Map(Object.entries({ start, access, pricing: prices, maps, bloggers, partners }));
  const direction = readPromotionDirection(location.search) || 'home';
  const page = promotionContent(english)[direction];
  const context = promotionContextSearch(location.search, direction, language);
  const sharedQuestions = language === 'ru' || language === 'en'
    ? undefined
    : publicLandingFaq[language].map(([question, answer]) => ({ question, answer }));
  const commonGroups = { start: sharedQuestions?.slice(0, 2), access: sharedQuestions?.slice(2, 4), pricing: sharedQuestions?.slice(4) };
  const serviceFaqs = new Map<string, Record<Exclude<typeof language, 'ru' | 'en'>, ReadonlyArray<readonly [string, string]>>>([
    ['maps', publicMapsFaq],
    ['bloggers', publicCreatorsFaq],
    ['partners', publicPartnersFaq],
  ]);
  const groups = promotionFaqGroups(english).map(group => {
    const { id } = group;
    const common = id === 'start' || id === 'access' || id === 'pricing';
    const serviceFaq = serviceFaqs.get(id);
    const serviceQuestions = language === 'ru' || language === 'en'
      ? undefined
      : serviceFaq?.[language].map(([question, answer]) => ({ question, answer }));
    return {
      ...group,
      title: groupTitles.get(id) ?? group.title,
      questions: (common ? commonGroups[id] : undefined) ?? serviceQuestions ?? group.questions,
    };
  });
  useEffect(() => {
    if (!location.hash) { window.scrollTo(0, 0); return; }
    const timer = window.setTimeout(() => document.getElementById(location.hash.slice(1))?.scrollIntoView(), 100);
    return () => window.clearTimeout(timer);
  }, [location.hash]);
  return <div className="promotion-page relative isolate bg-background" lang={language} dir={language === 'ar' ? 'rtl' : 'ltr'}>
    <SeoMeta path="/faq" title={`${heading} — LocalOS`} description={intro} />
    <PublicBrandBackdrop />
    <main className="mx-auto max-w-7xl px-4 pb-16 sm:px-6 lg:px-8">
      <nav aria-label={breadcrumb} className="promotion-breadcrumbs"><Link to={`/${promotionLinkSearch(location.search, language)}`}>{home}</Link><span aria-hidden="true">/</span><span aria-current="page">{current}</span></nav>
      <header className="max-w-3xl py-8 sm:py-10"><p className="promotion-eyebrow">LocalOS</p><h1 className="text-4xl font-semibold tracking-tight text-primary sm:text-5xl">{heading}</h1><p className="mt-5 text-base leading-8 text-muted-foreground">{intro}</p></header>
      {direction !== 'home' && <div className="mb-8 flex flex-wrap items-center gap-x-5 gap-y-2 border-s-2 border-warning ps-4"><span className="text-sm">{selected} <strong className="font-medium">{serviceLabels[direction]}</strong></span><Link to={page.path + context} className="inline-flex min-h-11 items-center text-sm underline underline-offset-4">{back}</Link></div>}
      <nav aria-label={topics} className="promotion-faq-topics mb-8 flex flex-wrap gap-2">{groups.map((group) => <a href={`#${group.id}`} aria-current={location.hash === `#${group.id}` ? 'location' : undefined} key={group.id} className="inline-flex min-h-11 items-center rounded-full border border-border bg-card px-4 text-xs hover:bg-secondary">{group.title}</a>)}</nav>
      <div className="max-w-4xl">{groups.map((group) => <section id={group.id} key={group.id} className="promotion-faq-section mb-8"><h2 className="mb-4 text-2xl font-semibold tracking-tight text-primary">{group.title}</h2><PromotionFaqItems questions={group.questions} language={language} /></section>)}</div>
      <div className="promotion-support-links border-t border-border pt-8"><div><h2 className="text-2xl font-semibold text-primary">{more}</h2><p className="mt-3 text-sm text-muted-foreground">{contact}</p></div><PromotionLeadDialog key={page.key} page={page} label={ask} /><Link to={`/pricing${context}`} className="inline-flex min-h-11 items-center text-sm underline underline-offset-4">{viewPrices}</Link></div>
    </main><Footer />
  </div>;
}
