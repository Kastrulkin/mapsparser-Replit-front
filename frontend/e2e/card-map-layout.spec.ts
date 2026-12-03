import test, { expect } from './offline-test';

test('the maps workspace keeps compact figures and independent platform and section controls', async ({ page }) => {
  const business = { id: 'map-layout', name: 'Тестовый бизнес', subscription_tier: 'concierge', subscription_status: 'active' };
  await page.addInitScript(() => {
    localStorage.setItem('auth_token', 'maps-layout-fixture');
    localStorage.setItem('selectedBusinessId', 'map-layout');
    localStorage.setItem('language', 'ru');
  });
  await page.route('**/api/**', async (route) => {
    const url = new URL(route.request().url());
    if (url.pathname === '/api/auth/me') {
      return route.fulfill({ json: { id: 'owner', name: 'Владелец', businesses: [business] } });
    }
    if (url.pathname === '/api/business/map-layout') return route.fulfill({ json: business });
    if (url.pathname === '/api/client-info') {
      return route.fulfill({ json: { success: true, mapLinks: [{ url: 'https://yandex.ru/maps/org/123' }] } });
    }
    if (url.pathname.endsWith('/external/summary')) {
      return route.fulfill({ json: { success: true, rating: url.searchParams.get('source') === 'yandex' ? 4.7 : 4.5, reviews_total: 12 } });
    }
    return route.fulfill({ json: { success: true, items: [], businesses: [business], services: [], posts: [] } });
  });

  await page.goto('/dashboard/card?tab=news');
  const workspace = page.locator('[data-tour-target="card-overview"]');
  await expect(workspace.getByRole('heading', { name: 'Управление картами' })).toBeVisible();
  await expect(workspace.getByText('Средняя оценка карточки на карте.')).toHaveCount(0);
  await expect(workspace.getByText('Карточка бизнеса', { exact: true })).toHaveCount(0);
  await expect(workspace.getByText('4.5', { exact: true })).toBeVisible();

  const platforms = workspace.getByRole('group', { name: 'Площадка' });
  const sections = workspace.getByRole('tablist', { name: 'Управление картами' });
  const yandex = platforms.getByRole('button', { name: 'Яндекс', exact: true });
  await yandex.click();
  await expect(yandex).toHaveAttribute('aria-pressed', 'true');
  await expect(workspace.getByText('4.7', { exact: true })).toBeVisible();
  await expect(sections.getByRole('tab', { name: 'Новости' })).toHaveAttribute('aria-selected', 'true');
  await sections.getByRole('tab', { name: 'Услуги' }).click();
  await expect(sections.getByRole('tab', { name: 'Услуги' })).toHaveAttribute('aria-selected', 'true');
  await expect(yandex).toHaveAttribute('aria-pressed', 'true');
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
});
