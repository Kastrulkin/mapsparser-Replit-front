import { Navigate, useLocation, useParams, Link } from "react-router-dom";
import SeoMeta from "@/components/SeoMeta";
import { promotionLinkSearch } from "@/content/promotionContent";
import { contentCopy } from "@/content/contentCopy";
import reviewSolutionLocales from "@/content/reviewSolutionLocales.json";
import { solutions } from "@/content/solutions";
import { publicMenuCopy } from "@/i18n/publicMenuCopy";
import { useLanguage } from "@/i18n/LanguageContext.logic";
import { PageFrame, ListHero, SectionRenderer, RelatedMaterials } from "./ContentShared";
import { Button } from "@/components/ui/button";

export default function SolutionPage() {
  const { slug } = useParams();
  const { search } = useLocation();
  const { language } = useLanguage();
  const query = promotionLinkSearch(search, language);
  const original = solutions.find((item) => item.slug === slug);
  if (!original) return <Navigate to={`/articles${query}`} replace />;

  const translated = slug === "ai-review-replies" && language !== "ru" ? reviewSolutionLocales[language] : null;
  const solution = translated ? {
    ...original,
    title: translated.title,
    excerpt: translated.excerpt,
    seoTitle: `${translated.title} — LocalOS`,
    seoDescription: translated.excerpt,
    body: translated.body,
    related: original.related.map((link, index) => ({
      ...link,
      title: translated.related[index],
      label: [contentCopy[language].navigation.documents.name, contentCopy[language].navigation.articles.name, publicMenuCopy[language][3]][index],
    })),
  } : original;

  return (
    <PageFrame>
      <SeoMeta title={solution.seoTitle} description={solution.seoDescription} path={`/solutions/${solution.slug}`} />
      <ListHero eyebrow="LocalOS" title={solution.title} description={solution.excerpt} />
      <main className="px-4 py-14 sm:px-6 lg:px-8">
        <article className="mx-auto max-w-4xl">
          <SectionRenderer sections={solution.body} />
          <RelatedMaterials items={solution.related} />
          <Button asChild><Link to={`/demo${query}`}>{publicMenuCopy[language][5]}</Link></Button>
        </article>
      </main>
    </PageFrame>
  );
}
