import spanishArticles from './article-locales/es.json';
import { addLocalizedSolutionPages } from "./localizedSolutionPages";
import { getLocalizedSolution } from "./getLocalizedSolution";
import { addLocalizedArticlePages, articleLanguages } from "./localizedArticlePages";
import { localizedDocs } from "./localizedDocs";
import { ruSections } from "./publicDocsContent";
import { publishedArticles } from "./articles";
import { publishedDocuments } from "./documents";
import { solutions } from "./solutions";
import { describe, expect, it } from "vitest";
import { publishedCases } from "./cases";
import { promotionContent, promotionKeys } from "./promotionContent";
import { buildPublicPageFallbacks } from "./publicPageFallbacks";

describe("public page fallback manifest", () => {
  it("has the exact finite public route set and renderer contract", () => {
    const manifest = buildPublicPageFallbacks();
    const promotion = promotionContent();
    const expectedRoutes = ["/contact", "/faq", ...promotionKeys.map((key) => promotion[key].path), "/growth", ...["content", "average_ticket", "automation"].map((key) => `/growth?direction=${key}`), ...ruSections.map((item) => item.slug === "overview" ? "/docs" : `/docs/${item.slug}`), "/about", "/pricing", "/cases", ...publishedCases.map((caseItem) => `/cases/${caseItem.slug}`), "/articles", "/documents", ...publishedArticles.map((item) => `/articles/${item.slug}`), ...publishedDocuments.map((item) => `/documents/${item.slug}`), ...solutions.map((item) => `/solutions/${item.slug}`)].sort();

    expect(manifest.version).toBe(1);
    const translatedPaths = ["/", "/about", "/pricing", "/faq", "/contact", "/growth",
      ...promotionKeys.map((key) => promotion[key].path),
      ...["content", "average_ticket", "automation"].map((key) => `/growth?direction=${key}`),
    ];
    const localizedRoutes = articleLanguages.flatMap((language) =>
      translatedPaths.map((path) => `${path}${path.includes("?") ? "&" : "?"}lang=${language}`));
    const docRoutes = Object.entries(localizedDocs).flatMap(([language, { sections }]) =>
      sections.map(({ slug }) => `${slug === "overview" ? "/docs" : `/docs/${slug}`}?lang=${language}`));
    expect(Object.keys(manifest.routes).sort()).toEqual([...new Set([...expectedRoutes, ...localizedRoutes, ...docRoutes])].sort());
    for (const page of Object.values(manifest.routes)) {
      expect(page).toMatchObject({ title: expect.any(String), description: expect.any(String), heading: expect.any(String), intro: expect.any(Array), sections: expect.any(Array) });
      expect(page.title).not.toHaveLength(0);
      expect(page.description).not.toHaveLength(0);
      expect(page.heading).not.toHaveLength(0);
      for (const section of page.sections) {
        for (const link of section.links ?? []) expect(link.href.startsWith("/") || link.href.startsWith("https://")).toBe(true);
      }
    }
  });

  it.each(Object.entries(localizedDocs))("serves %s documentation for every existing section", (language, docs) => {
    const { routes } = buildPublicPageFallbacks();
    for (const section of docs.sections) {
      const base = section.slug === "overview" ? "/docs" : `/docs/${section.slug}`;
      const localized = `${base}?lang=${language}`;
      const alternates = {
        ru: base,
        ...Object.fromEntries(Object.keys(localizedDocs).map((locale) => [locale, `${base}?lang=${locale}`])),
      };
      expect(routes[base].alternates).toEqual(alternates);
      expect(routes[localized]).toMatchObject({
        language, heading: section.title, description: section.summary, alternates,
      });
      expect(routes[localized].sections.at(-1)?.links).toHaveLength(docs.sections.length);
      expect(routes[localized].sections.at(-1)?.links?.every(({ href }) => href.endsWith(`?lang=${language}`))).toBe(true);
    }
  });

  it("gives both public solutions matching browser and server translations", () => {
    const manifest = buildPublicPageFallbacks();
    addLocalizedSolutionPages(manifest);
    for (const { slug, body, related } of solutions) {
      const root = `/solutions/${slug}`;
      for (const language of articleLanguages) {
        const path = `${root}?lang=${language}`;
        const solution = getLocalizedSolution(slug, language);
        expect(solution?.body).toHaveLength(body.length);
        expect(solution?.related.map(({ title }) => title).filter(Boolean)).toHaveLength(related.length);
        expect(manifest.routes[path]).toMatchObject({
          language, heading: solution?.title, title: solution?.seoTitle,
          alternates: { ru: root, [language]: path },
        });
      }
    }
  });

  it("uses the edited Spanish titles and excerpts in pre-rendered pages", () => {
    const manifest = buildPublicPageFallbacks();
    addLocalizedArticlePages(manifest, () => spanishArticles);
    const listing = manifest.routes["/articles?lang=es"];
    for (const article of spanishArticles) {
      const path = `/articles/${article.slug}?lang=es`;
      expect(listing.sections[0].links).toContainEqual({ href: path, label: article.title });
      expect(manifest.routes[path]).toMatchObject({
        title: article.seoTitle, heading: article.title, description: article.seoDescription, intro: [article.excerpt],
      });
    }
  });

  it("shares truthful home metadata and canonical prices", () => {
    const manifest = buildPublicPageFallbacks();
    const home = manifest.routes["/"];
    const pricing = manifest.routes["/pricing"];

    const copy = promotionContent().home;
    expect(home).toMatchObject({ title: copy.seoTitle, description: copy.description, heading: copy.title, intro: [copy.description] });
    expect(home.sections.map((section) => section.heading)).toContain("Начните с аудита карт");
    expect(pricing.sections.map((section) => section.heading)).toEqual(expect.arrayContaining([
      expect.stringContaining("1 200 ₽"),
      expect.stringContaining("5 000 ₽"),
      expect.stringContaining("25 000 ₽"),
    ]));
    expect(JSON.stringify(manifest)).not.toMatch(/170%|3\s*месяц|от\s*15\s*000/i);
  });

  it("uses the published case copy without changing its text or metrics", () => {
    const manifest = buildPublicPageFallbacks();

    for (const caseItem of publishedCases) {
      const page = manifest.routes[`/cases/${caseItem.slug}`];
      expect(page).toMatchObject({ title: caseItem.seoTitle, description: caseItem.seoDescription, heading: caseItem.title, intro: [caseItem.excerpt] });
      expect(page.sections).toEqual(expect.arrayContaining([
        expect.objectContaining({ heading: "Исходная ситуация", paragraphs: [caseItem.situation] }),
        expect.objectContaining({ heading: "Показатели опубликованного кейса", items: caseItem.metrics.map((metric) => `${metric.label}: ${metric.value}`) }),
        expect.objectContaining({ heading: "Что сделали", items: caseItem.actions }),
        expect.objectContaining({ heading: "Результат", paragraphs: [caseItem.result] }),
      ]));
      expect(manifest.routes["/prodvizhenie-na-yandex-kartah"].sections).toEqual(expect.arrayContaining([
        expect.objectContaining({ heading: caseItem.title, items: caseItem.metrics.map((metric) => `${metric.label}: ${metric.value}`) }),
      ]));
      expect(manifest.routes["/cases"].sections).toEqual(expect.arrayContaining([
        expect.objectContaining({ heading: caseItem.title, items: caseItem.metrics.map((metric) => `${metric.label}: ${metric.value}`) }),
      ]));
    }
  });
});


describe("public content coverage", () => {
  it("includes the proof point, pricing and direction-specific answers in the first HTML response", () => {
    const { routes } = buildPublicPageFallbacks();
    const landings = [
      ["/", "Нужно ли разбираться в системе?"],
      ["/prodvizhenie-na-yandex-kartah", "Что входит в работу с карточкой?"],
      ["/lokalnye-blogery", "Как выбираете блогеров?"],
      ["/lokalnye-partnery", "Что даёт и получает каждый партнёр?"],
    ];
    for (const [path, question] of landings) {
      const sections = routes[path].sections;
      expect(sections[0].paragraphs).toContain("LocalOS уже работает в 240+ точках малого бизнеса — от отдельных компаний до сетей.");
      const pricingIndex = sections.findIndex((section) => section.heading === "Тарифы");
      expect(sections[pricingIndex - 1].heading).toMatch(/Поможем выбрать|Обсудим направление/);
      expect(sections[pricingIndex].items).toHaveLength(3);
      expect(sections[pricingIndex + 1].heading).toBe("Вопросы и ответы");
      const answer = sections.slice(pricingIndex + 2).find((section) => section.heading === question);
      expect(answer?.paragraphs?.[0]).toBeTruthy();
    }
  });

  it("exposes the new promotion addresses directly in the growth directory", () => {
    const { routes } = buildPublicPageFallbacks();
    const links = routes["/growth"].sections.flatMap((section) => section.links ?? []).map((link) => link.href);
    expect(links).toEqual(expect.arrayContaining([
      "/prodvizhenie-na-yandex-kartah", "/lokalnye-blogery", "/lokalnye-partnery", "/growth?direction=content",
    ]));
    for (const key of ["maps", "influencers", "partnerships"]) {
      expect(JSON.stringify(routes)).not.toContain(`/growth?direction=${key}`);
    }
  });

  it("links to the current maps landing throughout the public content", () => {
    const { routes } = buildPublicPageFallbacks();
    const current = "/prodvizhenie-na-yandex-kartah";
    const article = "/articles/kak-vesti-prais-list-salona-krasoty";

    expect(routes[current]).toBeDefined();
    expect(JSON.stringify(routes)).not.toContain("/solutions/yandex-maps");
    const articleLinks = routes[article].sections.flatMap((section) => section.links ?? []);
    expect(articleLinks.filter((link) => link.href === current)).toHaveLength(2);
  });

  it("includes every published article, document and solution with its actual body", () => {
    const { routes } = buildPublicPageFallbacks();
    for (const { prefix, items } of [{ prefix: "articles", items: publishedArticles }, { prefix: "documents", items: publishedDocuments }, { prefix: "solutions", items: solutions }]) {
      for (const item of items) {
        const page = routes[`/${prefix}/${item.slug}`];
        expect(page.heading).toBe(item.title);
        expect(page.title).toBe(item.seoTitle);
        for (const section of item.body) {
          if (section.body) expect(JSON.stringify(page)).toContain(section.body);
          for (const text of section.items || []) expect(JSON.stringify(page)).toContain(text);
        }
      }
    }
    expect(routes["/articles/missing"]).toBeUndefined();
    expect(routes["/solutions/missing"]).toBeUndefined();
  });
  it("provides review examples without the download form", () => {
    const page = buildPublicPageFallbacks().routes["/documents/shablony-otvetov-na-otzyvy"];
    expect(page.sections.map((section) => section.heading)).toEqual(expect.arrayContaining(["Положительный отзыв", "Отзыв без текста", "Претензия к ожиданию", "Конфликт"]));
  });
});
