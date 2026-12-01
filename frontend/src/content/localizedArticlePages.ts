import { contentCopy } from "./contentCopy";
import type { ArticleContent } from "./contentTypes";
import type { PublicPageFallbackManifest } from "./publicPageFallbacks";
import { publicContentSchema } from "./publicContentSchema";

export const articleLanguages = ["en", "fr", "es", "el", "de", "th", "ar", "ha", "tr", "hy", "kk"] satisfies Array<keyof typeof contentCopy>;

export function addLocalizedArticlePages(
  manifest: PublicPageFallbackManifest,
  loadArticles: (language: typeof articleLanguages[number]) => ArticleContent[],
) {
  const routes = manifest.routes;
  const articlePaths = Object.keys(routes).filter((route) => route.startsWith("/articles/"));
  for (const language of articleLanguages) {
    const articles = loadArticles(language).filter((article) => !article.draft);
    const slugs = new Set(articles.map((article) => `/articles/${article.slug}`));
    const missing = articlePaths.filter((path) => !slugs.has(path));
    if (missing.length) throw new Error(`Missing ${language} article translations: ${missing.join(", ")}`);
    const copy = contentCopy[language].articles;
    const href = (path: string) => path === "/articles" || articlePaths.includes(path) ? `${path}?lang=${language}` : path;
    const links = articles
      .filter((article) => articlePaths.includes(`/articles/${article.slug}`))
      .map((article) => ({ href: href(`/articles/${article.slug}`), label: article.title }));
    if (!links.length) continue;
    routes[href("/articles")] = {
      title: copy.seoTitle, description: copy.seoDescription, heading: copy.title, intro: [copy.description],
      sections: [{ heading: copy.latest, links }],
    };
    for (const article of articles) {
      const path = `/articles/${article.slug}`;
      if (!articlePaths.includes(path)) continue;
      routes[href(path)] = {
        title: article.seoTitle,
        description: article.seoDescription,
        heading: article.title,
        intro: [article.excerpt],
        sections: article.body.map((section) => ({
          heading: section.title,
          paragraphs: [
            ...(section.body ? [section.body] : []),
            ...(section.table ? [section.table.caption] : []),
          ],
          items: [
            ...(section.table?.rows.map((row) => row.join(" · ")) ?? []),
            ...(section.items ?? []),
          ],
          links: (section.bodyLinks ?? []).map((link) => ({ href: href(link.href), label: link.text })),
        })).concat([{
          heading: contentCopy[language].shared.related,
          paragraphs: [],
          items: [],
          links: article.related.map((link) => ({ href: href(link.href), label: link.title })),
        }]),
        schema: publicContentSchema(article, "articles", contentCopy[language].navigation.articles.name, language),
      };
    }
  }
  for (const path of ["/articles", ...articlePaths]) {
    const page = routes[path];
    if (!page) continue;
    const alternates = { ru: path, ...Object.fromEntries(articleLanguages
      .filter((language) => routes[`${path}?lang=${language}`])
      .map((language) => [language, `${path}?lang=${language}`])) };
    for (const [language, url] of Object.entries(alternates)) {
      Object.assign(routes[url], { language, alternates });
    }
  }
  return manifest;
}
