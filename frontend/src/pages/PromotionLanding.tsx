import { publicServiceLinks } from "@/i18n/publicServiceLinks";
import { publicExampleCopy } from "@/i18n/publicExampleCopy";
import { publicServiceStart } from "@/i18n/publicServiceStart";
import { publicServiceScope } from "@/i18n/publicServiceScope";
import { publicServiceHero } from "@/i18n/publicServiceHero";
import { publicFaqPageCopy } from "@/i18n/publicFaqPageCopy";
import { publicLandingSections } from "@/i18n/publicLandingSections";
import { contentCopy } from "@/content/contentCopy";
import { publicPartnersFaq } from "@/i18n/publicPartnersFaq";
import { publicCreatorsFaq } from "@/i18n/publicCreatorsFaq";
import { publicMapsFaq } from "@/i18n/publicMapsFaq";
import { publicLandingFaq } from "@/i18n/publicLandingFaq";
import { landingTrustSeparator, publicLandingLabels } from "@/i18n/publicLandingLabels";
import { localizedPricingSummary } from "@/i18n/publicPricingSummary";
import { publicWorkCopy } from "@/i18n/publicWorkCopy";
import { publicDirectionsCopy } from "@/i18n/publicDirectionsCopy";
import { publicHeroCopy } from "@/i18n/publicHeroCopy";
import { publicMenuCopy, publicMenuDetails } from "@/i18n/publicMenuCopy";
import { mapArticleLinks } from "@/content/mapArticleLinks";
import yandexMapsLogo from '@/assets/promotion/yandex-maps.png';
import googleMapsLogo from '@/assets/promotion/google-maps.png';
import twoGisLogo from '@/assets/promotion/2gis.png';
import directionMap from '@/assets/promotion/petersburg-map-clean-v2.webp';
import creatorPhoto from '@/assets/promotion/local-creator-v1.webp';
import { ArrowDown, ArrowRight, Check, MapPin, MoveUpRight } from 'lucide-react';
import { Link, useLocation } from 'react-router-dom';
import { useEffect } from 'react';
import Footer from '@/components/Footer';
import SeoMeta from '@/components/SeoMeta';
import { PublicBrandBackdrop } from '@/components/PublicBrandBackdrop';
import { Button } from '@/components/ui/button';
import { PromotionLeadDialog } from '@/components/promotion/PromotionLeadDialog';
import { PromotionFaqItems } from '@/components/promotion/PromotionFaqItems';
import { PromotionIllustration, PromotionExample } from '@/components/promotion/PromotionIllustration';
import { PromotionDirectionPreview } from '@/components/promotion/PromotionDirectionPreview';
import { promotionContent, promotionLinkSearch, promotionContextSearch, promotionWorkSteps, promotionPricing, promotionLandingQuestions, type PromotionKey } from '@/content/promotionContent';
import { useLocalizedCases } from '@/content/useLocalizedCollections';
import { useLanguage } from '@/i18n/LanguageContext.logic';
import { PromotionAuditForm } from '@/components/promotion/PromotionAuditForm';
import '@/components/promotion/promotion.css';

export default function PromotionLanding({ direction = 'home' }: { direction?: PromotionKey }) {
  const { language } = useLanguage();
  const [homeCase, mapsCases, caseIntro, allCases, contact, finalHeadings, homeIntro, serviceIntro] = publicLandingSections[language];
  const [exampleLink, readingTitle, priceListLink, bookingLink] = publicServiceLinks[language];
  const articleLabels = [priceListLink, bookingLink];
  const caseCopy = contentCopy[language];
  const [mapsLabel, bloggersLabel, partnersLabel,,,, directionsLabel] = publicMenuDetails[language];
  const serviceLabels = { home: 'LocalOS', maps: mapsLabel, bloggers: bloggersLabel, partners: partnersLabel };
  const location = useLocation();
  const english = language !== 'ru';
  const content = promotionContent(english);
  const hero = direction === 'home' && language !== 'ru' && language !== 'en' ? publicHeroCopy[language] : undefined;
  const serviceHero = direction !== 'home' && language !== 'ru' && language !== 'en'
    ? publicServiceHero[language][direction] : undefined;
  const localizedHero = hero ?? serviceHero;
  const page = localizedHero ? {
    ...content[direction], label: serviceLabels[direction], eyebrow: localizedHero[0],
    title: localizedHero[1], description: localizedHero[2], seoTitle: `${localizedHero[0]} — LocalOS`,
  } : content[direction];
  const [breadcrumbLabel, homeLabel] = publicFaqPageCopy[language];
  const home = direction === 'home';
  const example = language === 'ru' || language === 'en' ? undefined : publicExampleCopy[language];
  const serviceScope = direction !== 'home' && language !== 'ru' && language !== 'en'
    ? publicServiceScope[language] : undefined;
  const scope = serviceScope && direction !== 'home' ? serviceScope[direction] : undefined;
  const scopeSteps = scope ? [scope[2], scope[3], scope[4]] : undefined;

  const workCopy = language !== 'ru' && language !== 'en' ? publicWorkCopy[language] : undefined;
  const serviceStart = direction !== 'home' && language !== 'ru' && language !== 'en'
    ? publicServiceStart[language][direction] : undefined;
  const workSteps = workCopy
    ? workCopy.steps.map((step, index) => index === 1 && serviceStart ? serviceStart : step)
    : promotionWorkSteps(english, direction);
  const directionsCopy = home && language !== 'ru' && language !== 'en' ? publicDirectionsCopy[language] : undefined;
  const directionSections = directionsCopy ? [directionsCopy[6], directionsCopy[7], directionsCopy[8]] : undefined;
  const sectionLabels = publicMenuDetails[language];

  const maps = direction === 'maps';
  const l = (ru: string, en: string) => english ? en : ru;
  const directions: PromotionKey[] = ['maps', 'bloggers', 'partners'];
  const publicSearch = promotionLinkSearch(location.search, language);
  const context = promotionContextSearch(location.search, direction, language);
  const { cases: localizedCases, isLoading: isLoadingCases } = useLocalizedCases(language);
  const cases = isLoadingCases ? [] : localizedCases.slice(0, 1);
  const [trustBefore, trustEmphasis, trustAfter, faqHeading, faqLink] = publicLandingLabels[language];
  const pricing = language === 'ru' || language === 'en' ? promotionPricing(english) : localizedPricingSummary(language);
  const faqCopy = { home: publicLandingFaq, maps: publicMapsFaq, bloggers: publicCreatorsFaq, partners: publicPartnersFaq }[direction];
  const translatedQuestions = language === 'ru' || language === 'en'
    ? undefined
    : faqCopy[language];
  const questions = translatedQuestions?.map(([question, answer]) => ({ question, answer }))
    ?? promotionLandingQuestions(direction, english);

  useEffect(() => {
    if (!location.hash) { window.scrollTo(0, 0); return; }
    const id = location.hash === '#agents' ? 'how-it-works' : location.hash.slice(1);
    const timeout = window.setTimeout(() => document.getElementById(id)?.scrollIntoView(), 100);
    return () => window.clearTimeout(timeout);
  }, [location.pathname, location.hash]);

  return <div className="promotion-page relative isolate bg-background text-foreground" dir={language === "ar" ? "rtl" : "ltr"} data-promotion-page={direction}>
    <SeoMeta title={page.seoTitle} description={page.description} path={language === "ru" ? page.path : `${page.path}?lang=${language}`} />
    <PublicBrandBackdrop />
    <main id="main-content" className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
      {!home && <nav aria-label={breadcrumbLabel} className="promotion-breadcrumbs">
        <Link to={`/${promotionLinkSearch(location.search, language)}`}>{homeLabel}</Link>
        <span aria-hidden="true">/</span><span aria-current="page">{page.label}</span>
      </nav>}
      <section className={`promotion-hero grid items-center gap-10 lg:grid-cols-2 lg:gap-12 ${home ? 'py-8 lg:py-16' : 'pb-8 pt-4 lg:pb-14 lg:pt-6'}`} aria-labelledby="promotion-title">
        <div>
          <p className="promotion-eyebrow"><span />{page.eyebrow}</p>
          {maps && <ul className="mb-5 flex flex-wrap gap-x-4 gap-y-2 text-xs font-medium text-muted-foreground">
            <li className="flex items-center gap-1.5"><img src={yandexMapsLogo} alt="" width={18} height={18} />{l('Яндекс Карты', 'Yandex Maps')}</li>
            <li className="flex items-center gap-1.5"><img src={googleMapsLogo} alt="" width={18} height={18} />Google Maps</li>
            <li className="flex items-center gap-1.5"><img src={twoGisLogo} alt="" width={18} height={18} />{l('2ГИС', '2GIS')}</li>
          </ul>}
          <h1 id="promotion-title" className="whitespace-normal sm:whitespace-pre-line text-balance text-4xl font-semibold leading-[1.1] tracking-tight text-primary sm:text-5xl">{page.title}</h1>
          <p className="mt-6 max-w-xl text-base leading-8 text-muted-foreground sm:text-lg">{page.description}</p>
          <div className="mt-8 flex flex-wrap items-center gap-5">
            {home ? <Button variant="brand" size="lg" asChild className="min-h-12 px-7"><a href="#directions">{(hero?.[3] ?? l('Выбрать направление', 'Explore features'))}<ArrowDown size={16} className="ms-2" aria-hidden="true" /></a></Button>
              : <PromotionLeadDialog key={page.key} page={page} className="min-h-12 px-7" />}
            <a href={home ? '#how-it-works' : '#examples'} className="inline-flex min-h-11 items-center gap-2 text-sm font-medium underline-offset-4 hover:underline">{home ? publicMenuCopy[language][1] : exampleLink}<ArrowDown size={15} aria-hidden="true" /></a>
          </div>

        </div>
        {home ? <PromotionIllustration direction="home" english={english} labels={hero ? [hero[4], hero[5], hero[6]] : undefined} /> : <PromotionDirectionPreview direction={direction} english={english} />}
      </section>
      <p className="mb-6 border-s-2 border-warning ps-4 text-sm leading-6 text-muted-foreground">
        {trustBefore} <strong className="font-semibold text-primary">{trustEmphasis}</strong>{landingTrustSeparator(language)}{trustAfter}
      </p>

      <section id={home ? 'directions' : 'work-scope'} className="promotion-section scroll-mt-24 sm:scroll-mt-36 xl:scroll-mt-24" aria-labelledby="direction-title">
        <div className="promotion-section-heading">
          <p className="promotion-eyebrow">{home ? publicMenuCopy[language][0] : serviceScope?.label ?? l('Работа по направлению', 'Scope of work')}</p>
          <h2 id="direction-title">{home ? (directionsCopy?.[0] ?? l('С чего хотите начать?', 'Where would you like to start?')) : scope?.[0] ?? (maps ? l('Как клиенты выбирают компанию на Картах', 'How customers choose a business on maps') : direction === 'bloggers' ? l('Как подбираем блогеров', 'How we select creators') : l('Как подбираем партнёров', 'How we select partners'))}</h2>
          <p>{directionsCopy?.[1] ?? scope?.[1] ?? page.reason}</p>
        </div>
        <div className="grid gap-4 md:grid-cols-3">{page.sections.map((section, index) => {
          const target = content[directions[index]];
          const translatedSection = directionSections?.[index];
          const title = translatedSection ? sectionLabels[index] : scopeSteps?.[index]?.[0] ?? section.title;
          const items = translatedSection ? [translatedSection[1], translatedSection[2]] : section.items;

          return <article className={home ? "promotion-direction" : "promotion-scope-step"} key={title}>
            {home && <div className={`promotion-direction-art promotion-direction-art-${target.key}`} aria-hidden="true"><img src={target.key === 'bloggers' ? creatorPhoto : directionMap} alt="" width={600} height={400} loading="lazy" decoding="async" />{target.key === 'maps' && <span className="promotion-direction-art-label"><MapPin size={14} />{hero?.[4] ?? l('Ваш бизнес', 'Your business')}</span>}{target.key === 'partners' && <><span className="promotion-direction-art-label">{directionsCopy?.[4] ?? l('Кофейня', 'Café')}</span><span className="promotion-direction-art-label">{directionsCopy?.[5] ?? l('Студия', 'Studio')}</span></>}</div>}
            {!home && <span className="promotion-step-number">0{index + 1}</span>}
            <h3 className="mt-4 text-xl font-semibold tracking-tight text-primary">{title}</h3>
            <p className="mt-3 text-sm leading-7 text-muted-foreground">{translatedSection?.[0] ?? scopeSteps?.[index]?.[1] ?? section.text}</p>
            {items && <ul className="mt-5 space-y-2 text-sm">{items.map((text) => <li key={text} className="flex items-start gap-2"><Check size={15} className="mt-0.5 shrink-0 text-muted-foreground" aria-hidden="true" />{text}</li>)}</ul>}
            {home && <Link className="promotion-direction-link mt-auto inline-flex min-h-11 items-center gap-2 pt-5 text-sm font-semibold text-primary underline-offset-4 hover:underline" to={`${target.path}${promotionLinkSearch(location.search, language)}`}><span className="sr-only">{title}: </span>{directionsCopy?.[2] ?? l('Подробнее', 'Learn more')}<ArrowRight size={16} aria-hidden="true" /></Link>}
          </article>;
        })}</div>
        {home && <Link to={`/growth${publicSearch}`} className="mt-6 inline-flex min-h-11 items-center gap-2 text-sm text-muted-foreground underline underline-offset-4">{directionsCopy?.[3] ?? l('Все возможности LocalOS', 'All LocalOS capabilities')}<ArrowRight size={14} aria-hidden="true" /></Link>}
      </section>

      {!home && <section id="examples" className="promotion-section scroll-mt-24 sm:scroll-mt-36 xl:scroll-mt-24" aria-labelledby="example-title">
        <div className="promotion-section-heading"><p className="promotion-eyebrow">{example?.[0] ?? l('Примеры', 'Examples')}</p><h2 id="example-title">{(example && { maps: example[1], bloggers: example[2], partners: example[3] }[direction]) ?? (maps ? l('Что подготовим для карточки', 'What we prepare for your listing') : direction === 'bloggers' ? l('Пример подбора блогеров', 'A sample creator shortlist') : l('Пример совместной акции', 'A sample joint promotion'))}</h2><p>{example?.[4] ?? l('Тексты и условия подготовим с учётом ваших услуг и цен.', 'We prepare the text and terms using your services and prices.')}</p></div>
        <PromotionExample direction={direction} english={english} />
      </section>}

      {maps ? (
        <section className="promotion-section promotion-faq-section" aria-labelledby="maps-articles-title">
          <h2 id="maps-articles-title">{readingTitle}</h2>
          <ul className="mt-4 space-y-3">
            {mapArticleLinks.map(({ href, label }, index) => (
              <li key={href}><Link className="underline underline-offset-4" to={`${href}${publicSearch}`}>{articleLabels[index] ?? label}</Link></li>
            ))}
          </ul>
        </section>
      ) : null}
      <section id="how-it-works" className="promotion-section scroll-mt-24 sm:scroll-mt-36 xl:scroll-mt-24" aria-labelledby="process-title">
        {home && <span id="agents" className="block scroll-mt-36" aria-hidden="true" />}
        <div className="promotion-section-heading"><p className="promotion-eyebrow">{workCopy?.eyebrow ?? l('Начало работы', 'Getting started')}</p><h2 id="process-title">{workCopy?.heading ?? l('Как начнём работу', 'How we get started')}</h2>{home && <p>{workCopy?.intro ?? l('Вы рассказываете о бизнесе и предоставляете доступы. Мы занимаемся продвижением и показываем результат.', 'You share business details and provide access. We handle marketing and report on the work.')}</p>}</div>
        <ol className="promotion-process grid gap-5 md:grid-cols-2 lg:grid-cols-4">{workSteps.map((step, index) => <li key={step.title} className="border-t border-border pt-5"><span className="text-xs font-medium text-muted-foreground">0{index + 1}</span><h3 className="mt-4 text-lg font-semibold text-primary">{step.title}</h3><p className="mt-3 text-sm leading-7 text-muted-foreground">{step.text}</p></li>)}</ol>
      </section>

      {(home || maps) && <section className="promotion-section promotion-cases-section" aria-labelledby="case-title">
        <div className="promotion-section-heading"><p className="promotion-eyebrow">{caseCopy.navigation.cases.name}</p><h2 id="case-title">{home ? homeCase : mapsCases}</h2><p>{caseIntro}</p></div>
        <div className="promotion-home-case">{cases.map((item) => <article key={item.slug} className="promotion-case">
          <span className="text-xs font-medium text-muted-foreground">{`${mapsLabel} / `}{item.industry}</span>
          <h3 className="mt-5 text-xl font-semibold leading-snug tracking-tight text-primary">{item.title}</h3>
          <p className="my-5 text-sm leading-7 text-muted-foreground">{item.excerpt}</p>
          <ul className="mb-6 space-y-2">{item.metrics.map((metric) => <li key={metric.label} className="flex items-baseline justify-between gap-3 border-t border-border pt-2 text-xs text-muted-foreground"><span>{metric.label}</span><strong className="whitespace-nowrap text-lg font-semibold tabular-nums text-primary">{metric.value}</strong></li>)}</ul>
          <Link to={`/cases/${item.slug}${publicSearch}`} className="mt-auto inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-primary hover:underline">{caseCopy.shared.readMore}<MoveUpRight size={15} aria-hidden="true" /></Link>
        </article>)}</div>
        {maps && <div className="promotion-more-cases">{(isLoadingCases ? [] : localizedCases.slice(1, 3)).map((item) => <Link key={item.slug} to={`/cases/${item.slug}${publicSearch}`}><span>{item.industry}</span><strong>{item.title}</strong><ArrowRight size={18} aria-hidden="true" /></Link>)}</div>}
        {home && <Link to={`/cases${promotionLinkSearch(location.search, language)}`} className="mt-5 inline-flex min-h-11 items-center gap-2 text-sm underline underline-offset-4">{allCases}<ArrowRight size={14} aria-hidden="true" /></Link>}
      </section>}

      {home && <PromotionAuditForm />}

      <section className="promotion-final mb-4 text-center" aria-labelledby="final-title">
        <p className="promotion-eyebrow justify-center">{contact}</p>
        <h2 id="final-title" className="mx-auto max-w-2xl text-balance text-3xl font-semibold tracking-tight text-primary sm:text-4xl">{finalHeadings[direction]}</h2>
        <p className="mx-auto mt-5 max-w-xl text-sm leading-7 text-muted-foreground">{home ? homeIntro : serviceIntro}</p>
        <div className="mt-7"><PromotionLeadDialog key={page.key} page={page} /></div>
        <nav aria-label={directionsLabel} className="mt-8 flex flex-wrap justify-center gap-x-7 gap-y-3">{directions.filter((key) => key !== direction).map((key) => <Link key={key} to={`${content[key].path}${promotionLinkSearch(location.search, language)}`} className="inline-flex min-h-11 items-center gap-1 text-xs text-muted-foreground underline underline-offset-4">{serviceLabels[key]}<ArrowRight size={12} aria-hidden="true" /></Link>)}</nav>
      </section>
      <section id="pricing" className="promotion-section promotion-faq-section" aria-labelledby="landing-pricing-title">
        <div className="promotion-section-heading">
          <h2 id="landing-pricing-title">{pricing.title}</h2>
          <p>{pricing.note}</p>
        </div>
        <div className="grid gap-4 md:grid-cols-3">
          {pricing.plans.map((plan) => (
            <article key={plan.id} className="rounded-2xl border border-border bg-card p-5">
              <h3 className="text-lg font-semibold text-primary">{plan.name}</h3>
              <p className="mt-2 text-xl font-semibold tabular-nums text-primary">{plan.price}</p>
              <p className="mt-3 text-sm leading-6 text-muted-foreground">{plan.lead}</p>
            </article>
          ))}
        </div>
        <Link to={`/pricing${context}`} className="mt-3 inline-flex min-h-11 items-center gap-2 text-sm font-semibold underline underline-offset-4">{pricing.link}<ArrowRight size={15} aria-hidden="true" /></Link>
      </section>
      <section id="faq" className="promotion-section promotion-faq-section" aria-labelledby="landing-faq-title">
        <div className="promotion-section-heading">
          <h2 id="landing-faq-title">{faqHeading}</h2>
        </div>
        <div className="max-w-4xl"><PromotionFaqItems questions={questions} /></div>
        <Link to={`/faq${context}${home ? '' : `#${direction}`}`} className="mt-3 inline-flex min-h-11 items-center gap-2 text-sm underline underline-offset-4">{faqLink}<ArrowRight size={15} aria-hidden="true" /></Link>
      </section>
    </main><Footer />
  </div>;
}
