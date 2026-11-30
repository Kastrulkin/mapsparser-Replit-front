import { expect, test } from '@playwright/test';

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
    const colors = await firstItem.evaluate((item) => ({
      item: getComputedStyle(item).color,
      description: getComputedStyle(item.lastElementChild || item).color,
    }));
    expect(colors.description).toBe(colors.item);
    await page.keyboard.press('Escape');
    await expect(trigger).toBeFocused();
    await page.keyboard.press('Enter');
    await menu.getByRole('menuitem', { name: /^Документы/ }).focus();
    await page.keyboard.press('Enter');
  }
  await expect(page).toHaveURL(/\/documents$/);
  await expect(page.locator('h1')).toContainText('Документы');
});

test('pricing returns to the restored home and keeps both forms available', async ({ page }) => {
  await page.goto('/pricing?lang=ru');
  await expect(page.locator('h1')).toHaveText('Тарифы LocalOS');
  await page.getByRole('banner').getByRole('link', { name: 'Local OS' }).click();
  await expect(page.locator('h1')).toContainText('Привлекайте клиентов рядом');
  const audit = page.getByRole('region', { name: 'Начните с аудита карт' });
  await expect(audit.getByLabel('Email')).toBeVisible();
  await expect(audit.getByLabel('Ссылка на карточку на картах')).toBeVisible();
  await page.getByRole('button', { name: 'Хочу клиентов' }).first().click();
  await expect(page.getByRole('dialog').getByLabel('Имя')).toBeFocused();
  await expect(page.getByRole('dialog').getByLabel('Номер телефона')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog')).toHaveCount(0);
});
