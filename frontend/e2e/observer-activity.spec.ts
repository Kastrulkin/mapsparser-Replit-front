import test, { expect } from './offline-test';

test('a viewer uses the partnership journal and can follow prepared posts', async ({ page }) => {
  const business = { id: 'observer-business', name: 'Тестовый бизнес', subscription_tier: 'concierge', subscription_status: 'active' };
  await page.addInitScript(() => {
    localStorage.setItem('auth_token', 'observer-fixture');
    localStorage.setItem('selectedBusinessId', 'observer-business');
    localStorage.setItem('language', 'ru');
  });
  const requestedAreas: string[] = [];
  await page.route('**/api/**', async (route) => {
    const url = new URL(route.request().url());
    if (url.pathname === '/api/auth/me') {
      return route.fulfill({ json: { id: 'observer', name: 'Наблюдатель', businesses: [business] } });
    }
    if (url.pathname === '/api/business/observer-business') return route.fulfill({ json: business });
    if (url.pathname.startsWith('/api/partnership/')) throw new Error('The operation workspace was loaded for a viewer');
    if (url.pathname === '/api/operator/activity') {
      expect(route.request().method()).toBe('GET');
      expect(url.searchParams.get('business_id')).toBe(business.id);
      if (url.searchParams.get('access_only') === '1') return route.fulfill({ json: { can_operate: false } });
      const area = url.searchParams.get('area') ?? '';
      requestedAreas.push(area);
      return route.fulfill({
        json: {
          can_operate: false,
          items: [{
            id: 'fixture-item',
            kind: area === 'content' ? 'post_task' : 'campaign',
            title: area === 'content' ? 'Подготовка черновика' : 'Кампания аутрича',
            status: 'completed',
            started_at: '2026-12-03T17:00:00Z',
            finished_at: '2026-12-03T17:10:00Z',
            counts: area === 'content' ? {} : { confirmed_sent: 2, queued: 1 },
          }],
          next_offset: null,
          previous_offset: null,
        },
      });
    }
    return route.fulfill({ json: { success: true, businesses: [business], items: [] } });
  });

  await page.goto('/dashboard/partnerships');
  await expect(page.getByRole('heading', { name: 'Журнал аутрича' })).toBeVisible();
  await expect(page.getByText('Отправки подтверждены')).toBeVisible();
  await expect(page.getByRole('button', { name: /Запустить|Отправить|Повторить запуск/ })).toHaveCount(0);
  await page.getByRole('link', { name: 'Все действия' }).click();
  await page.getByRole('button', { name: 'Контент', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Подготовка черновика' })).toBeVisible();
  expect(requestedAreas).toEqual(expect.arrayContaining(['outreach', 'content']));
});
