export const SITE_URL = "https://localos.pro";

import type { Language } from '@/i18n/LanguageContext.logic';

const dateLocales: Record<Language, string> = {
  ru: "ru-RU",
  en: "en-US",
  fr: "fr-FR",
  es: "es-ES",
  el: "el-GR",
  de: "de-DE",
  th: "th-TH",
  ar: "ar",
  ha: "ha-NG",
  tr: "tr-TR",

  hy: "hy-AM",
  kk: "kk-KZ",};

const kazakhMonths = [
  "қаңтар", "ақпан", "наурыз", "сәуір", "мамыр", "маусым",
  "шілде", "тамыз", "қыркүйек", "қазан", "қараша", "желтоқсан",
];

export const formatContentDate = (date: string, language: Language = "ru") => {
  const value = new Date(date);
  if (language === "kk" && Number.isFinite(value.getTime())) {
    return `${value.getUTCFullYear()} жылғы ${value.getUTCDate()} ${kazakhMonths[value.getUTCMonth()]}`;
  }
  return new Intl.DateTimeFormat(dateLocales[language], {
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(value);
};

export const makeBreadcrumbSchema = (items: { name: string; path: string }[]) => ({
  "@context": "https://schema.org",
  "@type": "BreadcrumbList",
  itemListElement: items.map((item, index) => ({
    "@type": "ListItem",
    position: index + 1,
    name: item.name,
    item: `${SITE_URL}${item.path}`,
  })),
});

export const withContentContext = (href: string, query: string) => {
  if (!href.startsWith("/") || href.startsWith("//")) return href;
  const url = new URL(href, SITE_URL);
  new URLSearchParams(query).forEach((value, key) => {
    if (key === "lang" || !url.searchParams.has(key)) url.searchParams.set(key, value);
  });
  return url.pathname + url.search + url.hash;
};
