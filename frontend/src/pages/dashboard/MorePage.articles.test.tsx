import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter, Outlet, Route, Routes } from "react-router-dom";
import { afterEach, expect, it, vi } from "vitest";
import { MorePage } from "./MorePage";

vi.mock("@/i18n/LanguageContext.logic", () => ({
  useLanguage: () => ({ language: "ru" }),
}));
vi.mock("@/config/featureFlags", () => ({ featureFlags: { webTracking: true } }));

afterEach(cleanup);

it.each([false, true])("opens articles from the cabinet with web analytics available: %s", (available) => {
  render(
    <MemoryRouter initialEntries={["/dashboard/more"]}>
      <Routes>
        <Route path="/dashboard" element={<Outlet context={{ currentBusiness: { web_tracking_available: available } }} />}>
          <Route path="more" element={<MorePage />} />
        </Route>
      </Routes>
    </MemoryRouter>,
  );

  const articles = screen.getByRole("link", { name: "Статьи" });
  expect(articles.getAttribute("href")).toBe("/articles");
  const beforeBrowserNavigation = vi.fn((event: Event) => {
    expect(event.defaultPrevented).toBe(false);
    event.preventDefault();
  });
  window.addEventListener("click", beforeBrowserNavigation, { once: true });
  fireEvent.click(articles);
  expect(beforeBrowserNavigation).toHaveBeenCalledOnce();
});
