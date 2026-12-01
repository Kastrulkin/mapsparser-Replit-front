import { promotionLinkSearch } from "@/content/promotionContent";
import type { MouseEvent } from "react";
import { useArticleViewCounts } from "./useArticleViewCounts";
import { publicContentSchema } from "@/content/publicContentSchema";
import SeoMeta from "@/components/SeoMeta";
import { Button } from "@/components/ui/button";
import { ArrowUpRight } from "lucide-react";
import { contentCopy } from "@/content/contentCopy";
import type { ArticleContent } from "@/content/contentTypes";
import { useLocalizedArticles } from "@/content/useLocalizedArticles";
import { useLanguage, type Language } from '@/i18n/LanguageContext.logic';
import { Link, Navigate, useLocation, useParams } from "react-router-dom";
import {
	DetailHeader,
	PageFrame,
	RelatedMaterials,
	SectionRenderer,
} from "./ContentShared";


const BURNOUT_ARTICLE_SLUG = "pochemu-predprinimateli-vygorayut";
const STATS_SECTION_INDEX = 4;
const SCHEME_SECTION_INDEX = 9;

const articleVisualClassName = "mt-6 mb-10 h-auto w-full rounded-[20px]";

const renderArticleVisual = (src: string, alt: string) => (
  <img
    alt={alt}
    className={articleVisualClassName}
    height="1024"
    src={src}
    width="1536"
  />
);

const renderInlineArticleVisual = (article: ArticleContent, sectionIndex: number) => {
  if (article.slug === BURNOUT_ARTICLE_SLUG && article.statsImage && sectionIndex === STATS_SECTION_INDEX) {
    return renderArticleVisual(article.statsImage, article.statsImageAlt ?? "");
  }

  if (article.slug === BURNOUT_ARTICLE_SLUG && article.schemeImage && sectionIndex === SCHEME_SECTION_INDEX) {
    return renderArticleVisual(article.schemeImage, article.schemeImageAlt ?? "");
  }

  return null;
};

const articleVideoHeading: Record<Language, string> = {
  ru: "Видео по теме",
  en: "Related video",
  es: "Vídeo relacionado",
  fr: "Vidéo sur le sujet",
  de: "Video zum Thema",
  kk: "Тақырыпқа қатысты бейне",
  tr: "Konuyla ilgili video",
  el: "Σχετικό βίντεο",
  ar: "فيديو حول الموضوع",
  ha: "Bidiyo kan wannan batu",
  hy: "Տեսանյութ թեմայի մասին",
  th: "วิดีโอที่เกี่ยวข้อง",
};

const ArticleVideo = ({ video }: { video: NonNullable<ArticleContent["video"]> }) => {
  const { language } = useLanguage();
  return (
    <section aria-labelledby="article-video-title" className="mb-12">
      <h2 className="mb-4 text-balance text-2xl font-semibold tracking-tight" id="article-video-title">
        {articleVideoHeading[language]}
      </h2>
      <div className="aspect-video overflow-hidden rounded-[20px] border border-black/10 bg-black dark:border-white/10">
        <iframe
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
          allowFullScreen
          className="h-full w-full"
          loading="lazy"
          referrerPolicy="strict-origin-when-cross-origin"
          src={`https://www.youtube-nocookie.com/embed/${video.youtubeId}`}
          title={video.title}
        />
      </div>
    </section>
  );
};

const mapsCta = {
  title: "Проверьте карточку на картах",
  description: "LocalOS поможет сравнить карточку с конкурентами и подскажет, что проверить в услугах, ценах и отзывах.",
  label: "Как это работает",
  href: "/prodvizhenie-na-yandex-kartah",
};

const servicesCta = {
  ...mapsCta,
  title: "Найдите повторы в прайсе",
  description: "LocalOS предложит, какие услуги объединить. Проверьте варианты и цены перед применением.",
};

const reviewsCta = {
  title: "Подготовьте ответ на отзыв",
  description: "LocalOS предложит черновик ответа. Проверьте детали и решите, что опубликовать.",
  label: "Как это работает",
  href: "/solutions/ai-review-replies",
};

const withArticleContext = (href: string, query: string) => {
  if (!href.startsWith("/") || href.startsWith("//")) return href;
  const url = new URL(href, "https://localos.pro");
  new URLSearchParams(query).forEach((value, key) => {
    if (key === "lang" || !url.searchParams.has(key)) url.searchParams.set(key, value);
  });
  return url.pathname + url.search + url.hash;
};

const ArticleAction = ({ article, query }: { article: ArticleContent; query: string }) => {
  const { language } = useLanguage();
  const copy = contentCopy[language].shared;
  const defaultCta = { title: copy.ctaTitle, description: copy.ctaDescription, label: copy.audit, href: "/login" };
  const isMapsArticle = article.category === "Карты" || article.category === "Кафе";
  let action = defaultCta;

  if (language === "ru") {
    if (article.slug === "kak-vesti-prais-list-salona-krasoty") action = servicesCta;
    else if (article.category === "Отзывы") action = reviewsCta;
    else if (isMapsArticle) action = mapsCta;
  }

  return (
    <aside aria-labelledby="article-action-title" className="mt-10 min-w-0 lg:mt-0 lg:self-stretch">
      <div className="rounded-3xl bg-gradient-to-br from-orange-600 to-amber-500 p-6 text-gray-950 sm:p-8 lg:sticky lg:top-24">
        <h2 id="article-action-title" className="text-balance text-2xl font-bold tracking-tight">
          {action.title}
        </h2>
        <p className="mt-3 leading-relaxed text-gray-950">{action.description}</p>
        <Button asChild className="mt-5 min-h-11 h-auto w-full justify-between whitespace-normal bg-gray-950 py-2.5 text-left text-white hover:bg-gray-800">
          <Link to={withArticleContext(action.href, query)}>
            {action.label}
            <ArrowUpRight aria-hidden="true" />
          </Link>
        </Button>
      </div>
    </aside>
  );
};

const ArticleDetailPage = () => {
  const { slug } = useParams();
  const { search } = useLocation();
  const { language } = useLanguage();
  const navigationQuery = promotionLinkSearch(search, language);
  const viewCountFor = useArticleViewCounts(language);
  const { articles, isLoading } = useLocalizedArticles(language);
  const article = articles.find((item) => item.slug === slug?.trim().replace(/[\\/]+$/g, ""));

  if (isLoading) {
    return <PageFrame><main className="flex min-h-[55vh] items-center justify-center px-4 text-muted-foreground">{contentCopy[language].shared.loading}</main></PageFrame>;
  }

  if (!article) {
    return <Navigate replace to={`/articles${navigationQuery}`} />;
  }

  const trackMapsClick = (event: MouseEvent<HTMLElement>) => {
    if (!(event.target instanceof Element) || !event.target.closest('a[href="/prodvizhenie-na-yandex-kartah"], a[href^="/prodvizhenie-na-yandex-kartah?"]')) return;
    if (window.localosMetrikaEnabled && typeof window.ym === "function") {
      try { window.ym(105600878, "reachGoal", "article_maps_service_click", { article: article.slug }); }
      catch { /* Analytics must not interrupt navigation. */ }
    }
  };

  const articleLanguageQuery = language === "ru" ? "" : `?lang=${language}`;
  const schema = publicContentSchema(article, "articles", contentCopy[language].navigation.articles.name, language);

  const otherArticles = articles
    .filter((item) => item.slug !== article.slug && item.category === article.category && !article.related.some((link) => link.href === `/articles/${item.slug}`))
    .slice(0, 2)
    .map((item) => ({
      title: item.title,
      href: `/articles/${item.slug}`,
      label: item.category,
    }));
  const relatedItems = [...article.related, ...otherArticles].filter(
    (item, index, items) => items.findIndex((candidate) => candidate.href === item.href) === index,
  );

  return (
    <PageFrame>
      <SeoMeta
        description={article.seoDescription}
        ogType="article"
        path={`/articles/${article.slug}${articleLanguageQuery}`}
        schema={schema}
        title={article.seoTitle}
      />
      <DetailHeader
        backHref={`/articles${navigationQuery}`}
        backLabel={contentCopy[language].articles.back}
        date={article.publishedAt}
        excerpt={article.excerpt}
        label={article.category}
        tags={article.tags}
        title={article.title}
        viewCount={viewCountFor(article.slug)}
      />
      <main onClickCapture={trackMapsClick} className={`px-4 pb-14 sm:px-6 lg:px-8 ${article.coverImage ? "pt-6" : "pt-14"}`}>
        <div className="mx-auto grid max-w-7xl items-start lg:grid-cols-[minmax(0,1fr)_minmax(17rem,22rem)] lg:gap-x-10 xl:gap-x-14">
          <article className="mx-auto w-full min-w-0 max-w-4xl lg:mx-0">
            {article.coverImage ? (
              <img
                alt={article.coverAlt ?? article.title}
                className="mb-8 h-52 w-full rounded-[20px] object-cover sm:h-80 lg:h-[420px]"
                height="1024"
                loading="eager"
                src={article.coverImage}
                width="1536"
              />
            ) : null}
            {article.video ? <ArticleVideo video={article.video} /> : null}
            <SectionRenderer
              renderAfterSection={(section) => renderInlineArticleVisual(article, article.body.indexOf(section))}
              sections={article.body}
            />
          </article>
          <ArticleAction article={article} query={navigationQuery} />
          <div className="mx-auto w-full min-w-0 max-w-4xl lg:col-start-1 lg:mx-0">
            <RelatedMaterials items={relatedItems.map((item) => ({ ...item, href: withArticleContext(item.href, navigationQuery) }))} />
          </div>
        </div>
      </main>
    </PageFrame>
  );
};

export default ArticleDetailPage;
