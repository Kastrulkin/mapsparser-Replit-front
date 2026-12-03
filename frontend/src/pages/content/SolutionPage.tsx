import { Navigate, useLocation, useParams, Link } from "react-router-dom";
import SeoMeta from "@/components/SeoMeta";
import { promotionLinkSearch } from "@/content/promotionContent";
import { getLocalizedSolution } from "@/content/getLocalizedSolution";
import { publicMenuCopy } from "@/i18n/publicMenuCopy";
import { useLanguage } from "@/i18n/LanguageContext.logic";
import { PageFrame, ListHero, SectionRenderer, RelatedMaterials } from "./ContentShared";
import { Button } from "@/components/ui/button";

export default function SolutionPage() {
  const { slug } = useParams();
  const { search } = useLocation();
  const { language } = useLanguage();
  const query = promotionLinkSearch(search, language);
  const solution = getLocalizedSolution(slug, language);
  if (!solution) return <Navigate to={`/articles${query}`} replace />;
  const canonicalQuery = language !== "ru" ? `?lang=${language}` : "";

  const related = solution.related.map(link => ({ ...link, href: link.href + query }));

  return (
    <PageFrame>
      <SeoMeta title={solution.seoTitle} description={solution.seoDescription} path={`/solutions/${solution.slug}${canonicalQuery}`} />
      <ListHero eyebrow="LocalOS" title={solution.title} description={solution.excerpt} />
      <main className="px-4 py-14 sm:px-6 lg:px-8">
        <article className="mx-auto max-w-4xl">
          <SectionRenderer sections={solution.body} />
          <RelatedMaterials items={related} />
          <Button asChild><Link to={`/demo${query}`}>{publicMenuCopy[language][5]}</Link></Button>
        </article>
      </main>
    </PageFrame>
  );
}
