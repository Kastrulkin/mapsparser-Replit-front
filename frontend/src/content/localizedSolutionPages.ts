import { contentCopy } from "./contentCopy";
import { getLocalizedSolution } from "./getLocalizedSolution";
import { articleLanguages } from "./localizedArticlePages";
import type { PublicPageFallbackManifest } from "./publicPageFallbacks";

export function addLocalizedReviewSolutionPages({ routes }: PublicPageFallbackManifest) {
  const slug = "ai-review-replies";
  const path = `/solutions/${slug}`;
  if (!routes[path]) return;
  const alternates = { ru: path, ...Object.fromEntries(articleLanguages.map(language => [language, `${path}?lang=${language}`])) };
  Object.assign(routes[path], { language: "ru", alternates });

  for (const language of articleLanguages) {
    const solution = getLocalizedSolution(slug, language);
    if (!solution) throw new Error(`Missing ${language} translation for ${path}`);
    routes[`${path}?lang=${language}`] = {
      language,
      alternates,
      title: solution.seoTitle,
      description: solution.seoDescription,
      heading: solution.title,
      intro: [solution.excerpt],
      sections: [
        ...solution.body.map(({ title, body }) => ({ heading: title, paragraphs: body ? [body] : [] })),
        {
          heading: contentCopy[language].shared.related,
          links: solution.related.map(link => ({ href: link.href, label: link.title })),
        },
      ],
    };
  }
}
