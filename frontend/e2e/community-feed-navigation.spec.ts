import test, { expect } from './offline-test';

test('returns from the community feed to Today with the sidebar collapsed', async ({ page }) => {
  const business = { id: 'feed-business', name: 'Тестовый бизнес', subscription_tier: 'concierge', subscription_status: 'active' };
  await page.addInitScript(() => {
    localStorage.setItem('auth_token', 'feed-fixture');
    localStorage.setItem('selectedBusinessId', 'feed-business');
    localStorage.setItem('dashboard_sidebar_collapsed', 'true');
    localStorage.setItem('language', 'ru');
  });
  await page.route('**/api/**', async (route) => {
    const url = new URL(route.request().url());
    if (url.pathname === '/api/auth/me') {
      return route.fulfill({ json: { id: 'owner', name: 'Владелец', businesses: [business] } });
    }
    if (url.pathname === '/api/business/feed-business') return route.fulfill({ json: business });
    if (url.pathname === '/api/operator/feed') {
      expect(url.searchParams.get('scope_id')).toBe(business.id);
      return route.fulfill({ json: { items: [], topics: [], topic_trends: [], cursor: null } });
    }
    return route.fulfill({ json: { success: true, businesses: [business], items: [] } });
  });

  await page.goto('/dashboard/today');
  await page.getByRole('button', { name: 'Вся лента' }).click();
  await expect(page.getByRole('heading', { name: 'Сообщения и новости вашей индустрии' })).toBeVisible();
  const navigation = page.getByRole('navigation', { name: 'Расположение в кабинете' });
  await expect(navigation.getByText('Лента')).toHaveAttribute('aria-current', 'page');
  await expect(navigation.getByRole('listitem')).toHaveText(['Сегодня', 'Лента']);
  const back = navigation.getByRole('link', { name: 'Сегодня', exact: true });
  await expect(back).toBeInViewport();

  const todayRequest = page.waitForRequest(request => new URL(request.url()).pathname === '/api/operator/today');
  await back.click();
  expect(new URL((await todayRequest).url()).searchParams.get('scope_id')).toBe(business.id);
  await expect(page).toHaveURL(url => url.pathname === '/dashboard/today');
  await expect(page.getByRole('heading', { name: 'Сегодня', exact: true })).toBeVisible();
});
