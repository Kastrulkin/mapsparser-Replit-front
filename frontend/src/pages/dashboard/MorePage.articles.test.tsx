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
        <Route path="/articles" element={<h1>Список статей</h1>} />
      </Routes>
    </MemoryRouter>,
  );

  const articles = screen.getByRole("link", { name: "Статьи" });
  expect(articles.getAttribute("href")).toBe("/articles");
  fireEvent.click(articles);
  expect(screen.getByRole("heading", { name: "Список статей" })).toBeTruthy();
});
