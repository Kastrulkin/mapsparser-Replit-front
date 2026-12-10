import { describe, expect, it } from "vitest";
import { publishedArticles } from "./articles";
import { contentCopy } from "./contentCopy";
import en from "./article-locales/en.json";
import fr from "./article-locales/fr.json";
import es from "./article-locales/es.json";
import el from "./article-locales/el.json";
import de from "./article-locales/de.json";
import th from "./article-locales/th.json";
import ar from "./article-locales/ar.json";
import ha from "./article-locales/ha.json";
import tr from "./article-locales/tr.json";
import hy from "./article-locales/hy.json";
import kk from "./article-locales/kk.json";

const localizedArticles = [
  { language: "en", articles: en, copy: contentCopy.en },
  { language: "fr", articles: fr, copy: contentCopy.fr },
  { language: "es", articles: es, copy: contentCopy.es },
  { language: "el", articles: el, copy: contentCopy.el },
  { language: "de", articles: de, copy: contentCopy.de },
  { language: "th", articles: th, copy: contentCopy.th },
  { language: "ar", articles: ar, copy: contentCopy.ar },
  { language: "ha", articles: ha, copy: contentCopy.ha },
  { language: "tr", articles: tr, copy: contentCopy.tr },
  { language: "hy", articles: hy, copy: contentCopy.hy },
  { language: "kk", articles: kk, copy: contentCopy.kk },
];
const compiledAiSlug = "compiled-ai-pochemu-ii-dolzhen-dumat-odin-raz";
const cyrillic = /[А-Яа-яЁё]/;

const localCurrency: Record<string, RegExp> = {
  en: /\$\s*\d/u, es: /€/u, fr: /€/u, el: /€/u, de: /€/u,
  tr: /\b(?:TL|lira)/iu, ar: /درهم|د\.إ/u, th: /฿/u,
  hy: /֏|դրամ/u, ha: /₦/u, kk: /₸|теңге/u,
};
const articlesWithPriceExamples = [
  "skolko-salonu-stoit-klient-po-rekomendatsii",
  "kak-podnyat-tseny-v-salone-krasoty",
  "pochemu-na-yandeks-kartah-nazhimayut-zapisatsya",
  "kak-vesti-prais-list-salona-krasoty",
  "kak-uvelichit-sredniy-chek",
  "kak-vesti-kartochku-biznesa-v-yandeks-kartah-i-2gis",
  "pochemu-salon-s-polnoi-zapisyu-mozhet-rabotat-v-minus",
];

describe("article translations", () => {
  localizedArticles.forEach(({ language, articles, copy }) => {
    it(`provides complete localized article cards in ${language}`, () => {
      expect(articles.map(({ slug }) => slug).sort()).toEqual(publishedArticles.map(({ slug }) => slug).sort());
      const originals = new Map(publishedArticles.map((article) => [article.slug, article]));
      for (const article of articles) {
        const original = originals.get(article.slug);
        expect(article.title, article.slug).not.toBe(original?.title);
        expect(article.excerpt, article.slug).not.toBe(original?.excerpt);
        const sharedKazakhCategory = language === "kk" && ["Бизнес", "Кафе"].includes(article.category);
        if (!sharedKazakhCategory) expect(article.category, article.slug).not.toBe(original?.category);
        expect(article.tags, article.slug).not.toEqual(original?.tags);
      }
      if (language !== "kk") expect(JSON.stringify(articles)).not.toMatch(cyrillic);
    });

    it(`uses the local currency in business examples in ${language}`, () => {
      for (const slug of articlesWithPriceExamples) {
        const article = articles.find((item) => item.slug === slug);
        expect(article, slug).toBeDefined();
        const example = JSON.stringify(article?.body);
        expect(example, slug).toMatch(localCurrency[language]);
        expect(example, slug).not.toMatch(/₽|\brubles?\b|\broubles?\b/iu);
        if (language !== "en") expect(example, slug).not.toMatch(/\$\s*\d/u);
      }
    });

    it(`keeps the salon price increase calculation consistent in ${language}`, () => {
      const article = articles.find(({ slug }) => slug === "kak-podnyat-tseny-v-salone-krasoty");
      const rows = article?.body[0]?.table?.rows ?? [];
      expect(rows).toHaveLength(4);

      const integerAmounts = (values: string[]) => values.map((value) => {
        const digits = value.replace(/[^0-9]/g, "");
        expect(digits, value).not.toBe("");
        return Number(digits);
      });
      const [prices, pay, materials, remaining] = rows.map(([, ...values]) => integerAmounts(values));
      expect(prices.map((price, index) => price - pay[index] - materials[index])).toEqual(remaining);
      const [oldNet, newNet] = remaining;
      expect(oldNet * 30).toBe(newNet * 25);

      const comparison = article?.body[3]?.body ?? "";
      const shownAmounts = Array.from(comparison.matchAll(/[0-9]+(?:[,.\s\u202f][0-9]{3})*/g),
        ([amount]) => integerAmounts([amount])[0]);
      expect(shownAmounts).toEqual(expect.arrayContaining([oldNet * 30, newNet * 26, newNet * 23]));
    });

    it(`contains translated resource navigation in ${language}`, () => {
      for (const [label, russian] of [
        [copy.materials, contentCopy.ru.materials],
        [copy.navigation.articles.name, contentCopy.ru.navigation.articles.name],
        [copy.articles.title, contentCopy.ru.articles.title],
      ]) {
        expect(label).not.toBe(russian);
        if (language !== "kk") expect(label).not.toMatch(cyrillic);
      }
    });
  });

  it("keeps the Greek article metadata complete and free of known broken machine-translation fragments", () => {
    const serialized = JSON.stringify(el);

    expect(el.every((article) => typeof article.seoDescription === "string" && article.seoDescription.length > 0)).toBe(true);
    expect(serialized).not.toMatch(/seoDeπρόγραμμαion|πρόγραμμαs|εντολήs|μέση απόδειξη|συνεχής άγχος|Γεμάτη καταχώριση|μικρά studios|full-time|audit καταχώρισης|food photography|marketing budget|ζωντανή landing|πλαίσιο πλοήγησης/);
  });

  it("keeps the Turkish articles natural and free of known machine-translation fragments", () => {
    const serialized = JSON.stringify(tr);

    expect(tr.every((article) => typeof article.seoDescription === "string" && article.seoDescription.length > 0)).toBe(true);
    expect(serialized).not.toMatch(/kartlardaki bir kartı|tam bir kayıt|teknisyenler penceresiz|mini bir site|canlı iniş|kurşun büyümesi|Reaksiyon hızı|Kartlar aktiviteyi|puannin|puanlarden|Yorumlarin|incelemeler|inceleme/);
  });

  it("keeps every Compiled AI article aligned with the v2 runtime boundary", () => {
    const articleSets = [
      { language: "ru", articles: publishedArticles },
      ...localizedArticles.map(({ language, articles }) => ({ language, articles })),
    ];

    articleSets.forEach(({ language, articles }) => {
      const article = articles.find((candidate) => candidate.slug === compiledAiSlug);
      const serialized = JSON.stringify(article);

      expect(article, `missing Compiled AI article in ${language}`).toBeDefined();
      expect(serialized, `missing v2 source in ${language}`).toContain("2604.05150v2");
      expect(serialized, `stale v1 source in ${language}`).not.toContain("2604.05150v1");
      expect(article?.body[6]?.items, `incomplete runtime boundary in ${language}`).toHaveLength(4);
    });
  });
});
