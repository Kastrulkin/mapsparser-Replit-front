import type { Language } from '@/i18n/LanguageContext.logic';
import { useEffect, useState } from "react";
import { publishedCases } from "./cases";
import type { CaseContent, DocumentContent } from "./contentTypes";
import { publishedDocuments } from "./documents";

const loadDocuments = async (language: Language): Promise<DocumentContent[]> => {
  switch (language) {
    case "ru": return publishedDocuments;
    case "en": return import("./collection-locales/documents-en.json").then((module) => module.default);
    case "fr": return import("./collection-locales/documents-fr.json").then((module) => module.default);
    case "es": return import("./collection-locales/documents-es.json").then((module) => module.default);
    case "el": return import("./collection-locales/documents-el.json").then((module) => module.default);
    case "de": return import("./collection-locales/documents-de.json").then((module) => module.default);
    case "th": return import("./collection-locales/documents-th.json").then((module) => module.default);
    case "ar": return import("./collection-locales/documents-ar.json").then((module) => module.default);
    case "ha": return import("./collection-locales/documents-ha.json").then((module) => module.default);
    case "tr": return import("./collection-locales/documents-tr.json").then((module) => module.default);
    case "hy": return import("./collection-locales/documents-hy.json").then((module) => module.default);
    case "kk": return import("./collection-locales/documents-kk.json").then((module) => module.default);
  }
};

const loadCases = async (language: Language): Promise<CaseContent[]> => {
  switch (language) {
    case "ru": return publishedCases;
    case "en": return import("./collection-locales/cases-en.json").then((module) => module.default);
    case "fr": return import("./collection-locales/cases-fr.json").then((module) => module.default);
    case "es": return import("./collection-locales/cases-es.json").then((module) => module.default);
    case "el": return import("./collection-locales/cases-el.json").then((module) => module.default);
    case "de": return import("./collection-locales/cases-de.json").then((module) => module.default);
    case "th": return import("./collection-locales/cases-th.json").then((module) => module.default);
    case "ar": return import("./collection-locales/cases-ar.json").then((module) => module.default);
    case "ha": return import("./collection-locales/cases-ha.json").then((module) => module.default);
    case "tr": return import("./collection-locales/cases-tr.json").then((module) => module.default);
    case "hy": return import("./collection-locales/cases-hy.json").then((module) => module.default);
    case "kk": return import("./collection-locales/cases-kk.json").then((module) => module.default);
  }
};

export const useLocalizedDocuments = (language: Language) => {
  const [documents, setDocuments] = useState<DocumentContent[]>(language === "ru" ? publishedDocuments : []);
  const [isLoading, setIsLoading] = useState(language !== "ru");
  const [loadFailed, setLoadFailed] = useState(false);

  useEffect(() => {
    let active = true;
    setIsLoading(language !== "ru");
    setLoadFailed(false);
    setDocuments(language === "ru" ? publishedDocuments : []);
    void loadDocuments(language).then((loaded) => {
      if (active) {
        setDocuments(loaded);
        setIsLoading(false);
      }
    }).catch(() => {
      if (active) {
        setLoadFailed(true);
        setIsLoading(false);
      }
    });
    return () => { active = false; };
  }, [language]);

  return { documents, isLoading, loadFailed };
};

export const useLocalizedCases = (language: Language) => {
  const [cases, setCases] = useState<CaseContent[]>(language === "ru" ? publishedCases : []);
  const [isLoading, setIsLoading] = useState(language !== "ru");
  const [loadFailed, setLoadFailed] = useState(false);

  useEffect(() => {
    let active = true;
    setIsLoading(language !== "ru");
    setLoadFailed(false);
    setCases(language === "ru" ? publishedCases : []);
    void loadCases(language).then((loaded) => {
      if (active) {
        setCases(loaded);
        setIsLoading(false);
      }
    }).catch(() => {
      if (active) {
        setLoadFailed(true);
        setIsLoading(false);
      }
    });
    return () => { active = false; };
  }, [language]);

  return { cases, isLoading, loadFailed };
};
