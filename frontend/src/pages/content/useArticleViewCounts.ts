import { useEffect, useState } from "react";
import { newAuth } from "@/lib/auth_new";
import { browserCookieValue } from "@/lib/browserSessionFetch";

export const useArticleViewCounts = (language: string) => {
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
    const count = new Intl.NumberFormat(language).format(views[`/articles/${slug}`] ?? 0);
    return language === "ru" ? `Просмотры за 30 дней · ${count}` : `Views in 30 days · ${count}`;
  };
};
