import { collectionCopy } from "./collectionCopy";
import { contentCopy } from "./contentCopy";
import type { CaseContent, DocumentContent } from "./contentTypes";
import { articleLanguages } from "./localizedArticlePages";
import { publicContentSchema } from "./publicContentSchema";
import type { PublicPageFallbackManifest } from "./publicPageFallbacks";

type Collection = "cases" | "documents";
type CollectionLanguage = typeof articleLanguages[number];

export function addLocalizedCollectionPages(
  manifest: PublicPageFallbackManifest,
  loadCollection: (collection: Collection, language: CollectionLanguage) => (CaseContent | DocumentContent)[],
) {
  const { routes } = manifest;
  for (const collection of ["cases", "documents"] satisfies Collection[]) {
    const root = `/${collection}`;
    const paths = Object.keys(routes).filter(path => path.startsWith(root + "/") && !path.includes("?"));
    for (const language of articleLanguages) {
      const copy = collectionCopy[language][collection];
      const shared = contentCopy[language].shared;
      const items = new Map(loadCollection(collection, language).filter(item => !item.draft)
        .map(item => [`${root}/${item.slug}`, item]));
      const localize = (path: string) => `${path}?lang=${language}`;

      routes[localize(root)] = {
        title: copy.seoTitle,
        description: copy.seoDescription,
        heading: copy.title,
        intro: [copy.description],
        sections: [{
          heading: copy.library,
          links: paths.map(path => {
            const item = items.get(path);
            if (!item) throw new Error(`Missing ${language} translation for ${path}`);
            return { href: localize(path), label: item.title };
          }),
        }],
      };

      for (const path of paths) {
        const item = items.get(path);
        if (!item) throw new Error(`Missing ${language} translation for ${path}`);
        const leadSections = "situation" in item
          ? [
            { heading: collectionCopy[language].cases.situation, paragraphs: [item.situation] },
            { heading: collectionCopy[language].cases.actions, items: item.actions },
            { heading: collectionCopy[language].cases.result, paragraphs: [item.result] },
          ]
          : [{ heading: collectionCopy[language].documents.inside, items: item.inside }];
        routes[localize(path)] = {
          title: item.seoTitle,
          description: item.seoDescription,
          heading: item.title,
          intro: [item.excerpt],
          sections: [
            ...leadSections,
            ...item.body.map(section => ({
              heading: section.title,
              paragraphs: section.body ? [section.body] : [],
              items: section.items,
              links: section.bodyLinks?.map(link => ({ href: link.href, label: link.text })),
            })),
            { heading: shared.related, links: item.related.map(link => ({ href: link.href, label: link.title })) },
          ],
          schema: "inside" in item
            ? publicContentSchema(item, "documents", contentCopy[language].navigation.documents.name, language)
            : undefined,
        };
      }
    }

    for (const path of [root, ...paths]) {
      const alternates = { ru: path, ...Object.fromEntries(articleLanguages.map(language => [language, `${path}?lang=${language}`])) };
      for (const [language, url] of Object.entries(alternates)) {
        Object.assign(routes[url], { language, alternates });
      }
    }
  }
}

export function localizePublicMaterialLinks(manifest: PublicPageFallbackManifest) {
  const { routes } = manifest;
  for (const page of Object.values(routes)) {
    if (!page.language || page.language === "ru" || !page.alternates) continue;
    for (const section of page.sections) {
      for (const link of section.links ?? []) {
        if (!link.href.startsWith("/") || link.href.startsWith("//")) continue;
        const url = new URL(link.href, "https://localos.pro");
        const alternate = routes[url.pathname]?.alternates?.[page.language];
        if (!alternate || !routes[alternate]) continue;
        url.searchParams.set("lang", page.language);
        link.href = url.pathname + url.search + url.hash;
      }
    }
  }
}
