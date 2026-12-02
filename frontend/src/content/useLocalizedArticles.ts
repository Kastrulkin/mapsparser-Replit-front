import type { Language } from '@/i18n/LanguageContext.logic';
import { useEffect, useState } from "react";
import { publishedArticles } from "./articles";
import type { ArticleContent } from "./contentTypes";

const loadArticles = async (language: Language): Promise<ArticleContent[]> => {
  switch (language) {
    case "ru": return publishedArticles;
    case "en": return import("./article-locales/en.json").then((module) => module.default);
    case "fr": return import("./article-locales/fr.json").then((module) => module.default);
    case "es": return import("./article-locales/es.json").then((module) => module.default);
    case "el": return import("./article-locales/el.json").then((module) => module.default);
    case "de": return import("./article-locales/de.json").then((module) => module.default);
    case "th": return import("./article-locales/th.json").then((module) => module.default);
    case "ar": return import("./article-locales/ar.json").then((module) => module.default);
    case "ha": return import("./article-locales/ha.json").then((module) => module.default);
    case "tr": return import("./article-locales/tr.json").then((module) => module.default);
    case "hy": return import("./article-locales/hy.json").then((module) => module.default);
    case "kk": return import("./article-locales/kk.json").then((module) => module.default);
  }
};

export const mergeLocalizedArticles = (localizedArticles: ArticleContent[]) => {
  const localizedSlugs = new Set(localizedArticles.map((article) => article.slug));
  return [
    ...localizedArticles,
    ...publishedArticles.filter((article) => !localizedSlugs.has(article.slug)),
  ];
};

export const useLocalizedArticles = (language: Language) => {
  const [articles, setArticles] = useState<ArticleContent[]>(language === "ru" ? publishedArticles : []);
  const [isLoading, setIsLoading] = useState(language !== "ru");
  const [loadFailed, setLoadFailed] = useState(false);

  useEffect(() => {
    let active = true;
    setIsLoading(language !== "ru");
    setLoadFailed(false);
    setArticles(language === "ru" ? publishedArticles : []);

    void loadArticles(language).then((loaded) => {
      if (active) {
        setArticles(language === "ru" ? loaded : mergeLocalizedArticles(loaded));
        setIsLoading(false);
      }
    }).catch(() => {
      if (active) {
        setLoadFailed(true);
        setIsLoading(false);
      }
    });

    return () => {
      active = false;
    };
  }, [language]);

  return { articles, isLoading, loadFailed };
};
