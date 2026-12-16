import { expect, test } from '@playwright/test';

const promotionLandings = [
  ['/', 'Нужно ли разбираться в системе?'],
  ['/prodvizhenie-na-yandex-kartah', 'Что входит в работу с карточкой?'],
  ['/lokalnye-blogery', 'Как выбираете блогеров?'],
  ['/lokalnye-partnery', 'Что даёт и получает каждый партнёр?'],
];

for (const [path, question] of promotionLandings) {
  test(`${path} has the proof line and places pricing and FAQ after the final request`, async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (error) => errors.push(error.message));
    await page.goto(`${path}?lang=ru`);
    await expect(page.locator('.promotion-hero + p')).toHaveText('LocalOS уже работает в 240+ точках малого бизнеса — от отдельных компаний до сетей.');
    const finalRequest = page.locator('section[aria-labelledby="final-title"]');
    await expect(finalRequest.locator('+ section#pricing')).toBeVisible();
    const pricing = page.getByRole('region', { name: 'Тарифы', exact: true });
    await expect(pricing.getByText('1 200 ₽ в месяц', { exact: true })).toBeVisible();
    await expect(pricing.getByText('5 000 ₽ в месяц', { exact: true })).toBeVisible();
    await expect(pricing.getByText('25 000 ₽ в месяц', { exact: true })).toBeVisible();
    const faq = pricing.locator('+ section#faq');
    await expect(faq).toBeVisible();
    const item = faq.locator('details').filter({ hasText: question });
    await item.locator('summary').press('Enter');
    await expect(item.locator('p')).toBeVisible();
    await finalRequest.getByRole('button', { name: 'Хочу клиентов', exact: true }).click();
    const dialog = page.getByRole('dialog');
    await expect(dialog.getByLabel('Номер телефона')).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(dialog).toHaveCount(0);
    expect(errors).toEqual([]);
  });
}

const pages = [
  ['/', 'Привлекайте клиентов рядом'],
  ['/prodvizhenie-na-yandex-kartah', 'Увеличивайте поток клиентов с Карт'],
  ['/lokalnye-blogery', 'Привлекайте внимание к бизнесу через локальных блогеров'],
  ['/lokalnye-partnery', 'Привлекайте клиентов через рекомендации бизнесов по соседству'],
  ['/faq', 'Вопросы и ответы'],
  ['/pricing', 'Тарифы LocalOS'],
  ['/about', 'Мы начинали бизнес'],
  ['/articles', 'Статьи'],
  ['/articles/kak-vesti-prais-list-salona-krasoty', 'Как вести прайс-лист салона красоты'],
  ['/documents', 'Документы'],
  ['/cases', 'Кейсы'],
];

for (const [path, heading] of pages) {
  test(`${path} shows the shared public navigation`, async ({ page, isMobile }) => {
    const errors: string[] = [];
    page.on('pageerror', (error) => errors.push(error.message));
    await page.goto(`${path}?lang=ru`);
    await expect(page.locator('h1')).toContainText(heading);
    const header = page.getByRole('banner');
    if (isMobile) {
      await header.getByRole('button', { name: 'Открыть меню' }).click();
      await header.locator('summary').filter({ hasText: 'Направления' }).click();
      await expect(header.getByRole('link', { name: 'Карты', exact: true })).toBeVisible();
    } else {
      const directions = header.getByRole('button', { name: 'Направления' });
      await directions.focus();
      await page.keyboard.press('Enter');
      await expect(page.getByRole('menuitem', { name: 'Карты', exact: true })).toBeVisible();
      await page.keyboard.press('Escape');
      await expect(directions).toBeFocused();
    }
    await expect(header.getByRole('link', { name: 'Тарифы', exact: true })).toBeVisible();
    await expect(header.getByRole('link', { name: 'Вопросы', exact: true })).toBeVisible();
    await expect(header.getByRole('link', { name: 'Вход', exact: true })).toHaveAttribute('href', '/login');
    await expect(header.getByRole('link', { name: 'Посмотреть демо', exact: true })).toHaveAttribute('href', '/demo');
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    expect(errors).toEqual([]);
  });
}

test('the public direction directory links directly to the three landings', async ({ page }) => {
  await page.goto('/growth?lang=ru&utm_source=browser');
  const main = page.getByRole('main');
  for (const path of ['/prodvizhenie-na-yandex-kartah', '/lokalnye-blogery', '/lokalnye-partnery']) {
    await expect(main.locator(`a[href="${path}?lang=ru&utm_source=browser"]`)).toBeVisible();
  }
  await main.getByRole('link', { name: /Инфлюенсеры рядом/ }).click();
  await expect(page).toHaveURL(/\/lokalnye-blogery\?lang=ru&utm_source=browser$/);
  await expect(page.locator('h1')).toContainText('Привлекайте внимание к бизнесу через локальных блогеров');
});

test('materials show titles above their descriptions and remain keyboard accessible', async ({ page, isMobile }) => {
  await page.goto('/prodvizhenie-na-yandex-kartah?lang=ru');
  const header = page.getByRole('banner');
  if (isMobile) {
    await header.getByRole('button', { name: 'Открыть меню' }).click();
    await header.getByRole('link', { name: 'Документы', exact: true }).click();
  } else {
    const trigger = header.getByRole('button', { name: 'Материалы' });
    await trigger.focus();
    await page.keyboard.press('Enter');
    const menu = page.getByRole('menu');
    await expect(menu.getByRole('menuitem')).toHaveCount(6);
    for (const item of await menu.getByRole('menuitem').all()) {
      const { indent, gap } = await item.evaluate((element) => {
        const [title, description] = Array.from(element.children, (child) => child.getBoundingClientRect());
        return { indent: description.x - title.x, gap: description.top - title.bottom };
      });
      expect(indent).toBeCloseTo(0);
      expect(gap).toBeGreaterThan(0);
    }
    const firstItem = menu.getByRole('menuitem').first();
    await firstItem.focus();
    await expect.poll(() => firstItem.evaluate((item) =>
      getComputedStyle(item.lastElementChild || item).color === getComputedStyle(item).color,
    )).toBe(true);
    await page.keyboard.press('Escape');
    await expect(trigger).toBeFocused();
    await page.keyboard.press('Enter');
    await menu.getByRole('menuitem', { name: /^Документы/ }).focus();
    await page.keyboard.press('Enter');
  }
  await expect(page).toHaveURL(/\/documents$/);
  await expect(page.locator('h1')).toContainText('Документы');
});

test('pricing returns to business registration and the contact form without a separate audit request', async ({ page }) => {
  await page.goto('/pricing?lang=ru');
  await expect(page.locator('h1')).toHaveText('Тарифы LocalOS');
  await page.getByRole('banner').getByRole('link', { name: 'Local OS' }).click();
  await expect(page.locator('h1')).toContainText('Привлекайте клиентов рядом');
  const find = page.getByRole('link', { name: 'Найти мой бизнес' });
  await expect(find).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Начните с аудита карт' })).toHaveCount(0);
  await expect(page.getByLabel('Ссылка на карточку на картах')).toHaveCount(0);
  await page.getByRole('button', { name: 'Хочу клиентов' }).first().click();
  await expect(page.getByRole('dialog').getByLabel('Имя')).toBeFocused();
  await expect(page.getByRole('dialog').getByLabel('Номер телефона')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await find.click();
  await expect(page).toHaveURL(/\/login\?.*tab=register/);
  await expect(page.getByLabel('Название бизнеса *')).toBeVisible();
});
