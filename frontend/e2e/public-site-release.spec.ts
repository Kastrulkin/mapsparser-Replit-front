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
