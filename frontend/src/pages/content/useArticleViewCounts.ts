import { localizedNumberFormat } from "@/i18n/localizedNumberFormat";
import type { Language } from "@/i18n/LanguageContext.logic";
import { useEffect, useState } from "react";
import { newAuth } from "@/lib/auth_new";
import { browserCookieValue } from "@/lib/browserSessionFetch";

const articleViewsLabels: Record<Language, string> = {
  ru: "Просмотры за 30 дней",
  en: "Views in 30 days",
  es: "Vistas en 30 días",
  fr: "Vues sur 30 jours",
  de: "Aufrufe in 30 Tagen",
  el: "Προβολές σε 30 ημέρες",
  th: "ยอดดูใน 30 วัน",
  ar: "المشاهدات خلال 30 يومًا",
  ha: "Yawan dubawa cikin kwanaki 30",
  tr: "Son 30 günde görüntülenme",
  hy: "Դիտումներ 30 օրում",
  kk: "30 күндегі қаралымдар",
};

export const useArticleViewCounts = (language: Language) => {
  const [views, setViews] = useState<Record<string, number> | null>(null);

  useEffect(() => {
    if (!newAuth.getToken() && !browserCookieValue("localos_csrf")) return;

    const controller = new AbortController();
    void newAuth.makeRequest("/admin/web-tracking/article-views", {
      signal: controller.signal,
      cache: "no-store",
    }).then((response) => {
      if (!controller.signal.aborted && response.success && response.views) {
        setViews(response.views);
      }
    }).catch(() => {
      // Analytics is optional on public article pages.
    });
    return () => controller.abort();
  }, []);

  return (slug: string) => {
    if (!views) return undefined;
    const count = localizedNumberFormat(language).format(views[`/articles/${slug}`] ?? 0);
    return `${articleViewsLabels[language]} · ${count}`;
  };
};
