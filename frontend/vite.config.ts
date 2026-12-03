import { addLocalizedSolutionPages } from "./src/content/localizedSolutionPages";
import { addLocalizedCollectionPages, localizePublicMaterialLinks } from "./src/content/localizedCollectionPages";
import { addLocalizedArticlePages } from "./src/content/localizedArticlePages";
import { defineConfig, type Plugin } from "vite";
import react from "@vitejs/plugin-react-swc";
import path from "path";
import { readFileSync, copyFileSync } from "node:fs";
import { buildPublicPageFallbacks } from "./src/content/publicPageFallbacks";

const publicManifest = buildPublicPageFallbacks();
const publicSitePaths = [
  ...Object.keys(publicManifest.routes).filter((route) => !route.includes("?")),
  "/contact", "/policy", "/privacy", "/requisites", "/data-deletion", "/docs/overview",
];

const publicPageFallbacks = (): Plugin => {
  let outputDirectory = path.resolve(__dirname, "dist");
  return {
  name: "public-page-fallbacks",
  configResolved(config) {
    outputDirectory = path.resolve(config.root, config.build.outDir);
  },
  writeBundle() {
    copyFileSync(path.join(outputDirectory, "index.html"), path.join(outputDirectory, "public-seo-index.html"));
  },
  generateBundle() {
    const manifest = publicManifest;
    addLocalizedArticlePages(manifest, (language) => JSON.parse(readFileSync(path.resolve(__dirname, `src/content/article-locales/${language}.json`), "utf8")));
    addLocalizedCollectionPages(manifest, (collection, language) => JSON.parse(readFileSync(path.resolve(__dirname, `src/content/collection-locales/${collection}-${language}.json`), "utf8")));
    addLocalizedSolutionPages(manifest);
    localizePublicMaterialLinks(manifest);
    const sitemap = readFileSync(path.resolve(__dirname, "public/sitemap.xml"), "utf8");
    const missingPages = Object.keys(manifest.routes)
      .filter((route) => /^(?:\/articles|\/cases|\/documents)(?:\/|\?lang=)/.test(route) || (/^\/docs(?:\/[a-z-]+)?\?lang=[a-z]{2}$/.test(route)) || /^\/solutions\/(?:ai-review-replies|business-automation)\?lang=/.test(route) || route.startsWith("/growth?") || route.startsWith("/?lang=") || /^\/(?:about|pricing|faq|contact)\?lang=/.test(route) || /^\/(?:prodvizhenie-na-yandex-kartah|lokalnye-blogery|lokalnye-partnery)\?lang=/.test(route))
      .map((route) => route.replaceAll("&", "&amp;"))
      .filter((route) => !sitemap.includes(`<loc>https://localos.pro${route}</loc>`))
      .map((route) => `  <url><loc>https://localos.pro${route}</loc></url>\n`)
      .join("");
    this.emitFile({ type: "asset", fileName: "sitemap.xml", source: sitemap.replace("</urlset>", `${missingPages}</urlset>`) });
    this.emitFile({ type: "asset", fileName: "public-page-fallbacks.json", source: JSON.stringify(manifest) });
    const seo = JSON.parse(readFileSync(path.resolve(__dirname, "public/content-seo.json"), "utf8"));
    for (const route of Object.keys(seo.routes)) if ((route.startsWith("/articles/") || route.startsWith("/documents/")) && !manifest.routes[route]) delete seo.routes[route];
    for (const [route, page] of Object.entries(manifest.routes)) {
      if (!page.language || page.language === "ru") seo.routes[route] = { ...seo.routes[route], title: page.title, description: page.description };
    }
    this.emitFile({ type: "asset", fileName: "content-seo.json", source: JSON.stringify(seo) });
    this.emitFile({ type: "asset", fileName: "localos-logo.png", source: readFileSync(path.resolve(__dirname, "src/assets/images/logo.png")) });
  },
  };
};

export default defineConfig({
  plugins: [react(), publicPageFallbacks()],
  define: { __LOCALOS_PUBLIC_SITE_PATHS__: JSON.stringify(publicSitePaths) },
  server: {
    host: '0.0.0.0',
    port: 3000,
    proxy: {
      '/api': {
        target: 'http://127.0.0.1:8000',
        changeOrigin: true,
        secure: false,
      },
    },
  },
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "src"),
    },
  },
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes("node_modules/react-router") || id.includes("node_modules/react-router-dom")) {
            return "router";
          }

          if (id.includes("node_modules/@tanstack/react-query")) {
            return "query";
          }

          if (id.includes("node_modules/recharts")) {
            return "charts";
          }

          if (id.includes("node_modules/lucide-react")) {
            return "icons";
          }

          if (id.includes("node_modules/framer-motion")) {
            return "motion";
          }

          if (id.includes("node_modules/@pbe/react-yandex-maps")) {
            return "maps";
          }

          if (
            id.includes("node_modules/react/")
            || id.includes("node_modules/react-dom/")
            || id.includes("node_modules/scheduler/")
          ) {
            return "react-core";
          }

          if (id.includes("node_modules/date-fns/")) {
            return "date-utils";
          }

          if (id.includes("node_modules/i18next/") || id.includes("node_modules/react-i18next/")) {
            return "i18n";
          }

          if (id.includes("node_modules/zod/")) {
            return "validation";
          }

          if (id.includes("node_modules/@xyflow/")) {
            return "workflow-graph";
          }

          if (id.includes("node_modules/react-hook-form/") || id.includes("node_modules/@hookform/")) {
            return "forms";
          }

          if (id.includes("node_modules/lodash/")) {
            return "lodash";
          }

          if (id.includes("node_modules")) {
            return "vendor";
          }

          return undefined;
        },
      },
    },
  },
});
