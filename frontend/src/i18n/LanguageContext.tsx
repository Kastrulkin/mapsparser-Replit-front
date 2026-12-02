import React, { ReactNode, useEffect, useMemo, useState } from "react";
import { LanguageContext, type Language, type Translations } from './LanguageContext.logic';

import { resolveInitialLanguage, urlWithLanguage } from './languagePreference';

const isTranslationRecord = (value: unknown): value is Record<string, unknown> =>
  Boolean(value) && typeof value === 'object' && !Array.isArray(value);

const mergeTranslations = <Fallback extends Record<string, unknown>>(
  fallback: Fallback,
  selected: unknown,
): Fallback => {
  const result = { ...fallback };
  if (!isTranslationRecord(selected)) return result;
  Object.entries(selected).forEach(([key, value]) => {
    const fallbackValue = fallback[key];
    const mergedValue = isTranslationRecord(fallbackValue) && isTranslationRecord(value)
      ? mergeTranslations(fallbackValue, value)
      : value;
    Object.assign(result, { [key]: mergedValue });
  });
  return result;
};

const detectInitialLanguage = (): Language => {
  const pathname = typeof window === "undefined" ? "" : window.location.pathname;
  const search = typeof window === "undefined" ? "" : window.location.search;
  const saved = typeof window === "undefined" ? null : window.localStorage.getItem("language");
  const browserLanguage = typeof navigator === "undefined" ? "" : navigator.language;
  return resolveInitialLanguage(pathname, search, saved, browserLanguage);
};

const loadTranslations = async (language: Language): Promise<Record<string, unknown>> => {
  switch (language) {
    case "ru":
      return import("./locales/ru").then((module) => module.ru);
    case "en":
      return import("./locales/en").then((module) => module.en);
    case "fr":
      return import("./locales/fr").then((module) => module.fr);
    case "es":
      return import("./locales/es").then((module) => module.es);
    case "el":
      return import("./locales/el").then((module) => module.el);
    case "de":
      return import("./locales/de").then((module) => module.de);
    case "th":
      return import("./locales/th").then((module) => module.th);
    case "ar":
      return import("./locales/ar").then((module) => module.ar);
    case "ha":
      return import("./locales/ha").then((module) => module.ha);
    case "tr":
      return import("./locales/tr").then((module) => module.tr);
    case "hy":
      return import("./locales/hy").then((module) => module.hy);
    case "kk":
      return import("./locales/kk").then((module) => module.kk);
  }
};

interface LanguageProviderProps {
  children: ReactNode;
}

const LanguageLoadingFallback = () => (
  <div className="flex min-h-screen items-center justify-center bg-background px-4 py-12">
    <span className="h-8 w-8 animate-spin rounded-full border-2 border-slate-200 border-t-orange-500 motion-reduce:animate-none" aria-hidden="true" />
    <span className="sr-only">LocalOS</span>
  </div>
);

export const LanguageProvider: React.FC<LanguageProviderProps> = ({ children }) => {
  const [language, setLanguageState] = useState<Language>(detectInitialLanguage);
  const [translations, setTranslations] = useState<{ language: Language; t: Translations } | null>(null);

  const displayedLanguage = translations?.language ?? language;

  useEffect(() => {
    localStorage.setItem("language", language);
    document.documentElement.lang = displayedLanguage;
    document.documentElement.dir = displayedLanguage === "ar" ? "rtl" : "ltr";
  }, [language, displayedLanguage]);

  useEffect(() => {
    let active = true;

    const applyTranslations = async () => {
      try {
        const loadedTranslations = await loadTranslations(language);
        const fallbackTranslations = (await import('./locales/en')).en;

        if (active) {
          setTranslations({ language, t: mergeTranslations(fallbackTranslations, loadedTranslations) });
        }
      } catch (error) {
        console.error("Failed to load translations:", error);

        if (!active || language === "en") {
          return;
        }

        const fallbackTranslations = (await import('./locales/en')).en;

        if (active) {
          setTranslations({ language, t: fallbackTranslations });
        }
      }
    };

    void applyTranslations();

    return () => {
      active = false;
    };
  }, [language]);

  const setLanguage = (lang: Language) => {
    const { pathname, search, hash } = window.location;
    window.history.replaceState(window.history.state, '', urlWithLanguage(pathname, search, hash, lang));
    setLanguageState(lang);
  };

  const value = useMemo(() => {
    if (!translations) {
      return null;
    }

    return {
      ...translations,
      setLanguage,
    };
  }, [translations]);

  if (!value) {
    return <LanguageLoadingFallback />;
  }

  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
};

export type { Language } from './LanguageContext.logic';
