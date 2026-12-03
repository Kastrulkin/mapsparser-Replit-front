import type { Language } from "../i18n/LanguageContext.logic";
import { publicMenuCopy } from "../i18n/publicMenuCopy";
import { contentCopy } from "./contentCopy";
import automationSolutionLocales from "./automationSolutionLocales.json";
import reviewSolutionLocales from "./reviewSolutionLocales.json";
import { solutions } from "./solutions";

export function getLocalizedSolution(slug: string | undefined, language: Language) {
  const original = solutions.find((item) => item.slug === slug);
  if (!original) return null;
  const locales = slug === "ai-review-replies" ? reviewSolutionLocales : automationSolutionLocales;
  const translated = language === "ru" ? null : locales[language];
  return translated ? {
    ...original,
    title: translated.title,
    excerpt: translated.excerpt,
    seoTitle: `${translated.title} — LocalOS`,
    seoDescription: translated.excerpt,
    body: translated.body,
    related: original.related.map((link, index) => ({
      ...link,
      title: translated.related[index],
      label: link.href.startsWith("/documents/") ? contentCopy[language].navigation.documents.name
        : link.href.startsWith("/articles/") ? contentCopy[language].navigation.articles.name
          : publicMenuCopy[language][3],
    })),
  } : original;

}
