import { test, expect } from '@playwright/test';

const conversation = { id: 'thread', subject: 'Тендер', lead_name: 'Компания', workstream_id: 'work', lead_id: 'lead', status: 'active', state: 'waiting_partner', history_complete: true, last_message_at: '2026-12-10T09:00:00Z' };

test('old preview counts remain historical after import and linking', async ({ page }) => {
  await page.route('**/api/outreach/mail/**', async route => route.fulfill({ json: route.request().url().includes('/sources') ? { sources: [{ id: 'gmail', routes: [], routed: true, counts: { threads: 1964, unlinked: 0 }, sync_result: { checked_at: '2026-12-11T11:00:00Z', complete: true }, preview: { status: 'completed', complete: true, checked_at: '2026-12-10T19:00:00Z', threads_checked: 1956, messages: 2513, matched: 1804, unlinked: 152, conflicts: 0 } }] } : { items: [], total: 0 } }));
  await page.goto('/e2e/fixtures/outreach-mail.html');
  await expect(page.getByText(/Архив предварительной сверки до импорта/)).toBeVisible();
  await expect(page.getByText(/Без привязки на момент сверки: 152/)).toBeVisible();
  await expect(page.getByText(/Диалогов: 1964 · Нужно связать: 0/)).toBeVisible();
});

test('conversation keeps the task, both directions and paused touches visible', async ({ page }, testInfo) => {
  await page.route('**/api/outreach/mail/**', async route => {
    const url = new URL(route.request().url());
    if (url.pathname.endsWith('/sources')) return route.fulfill({ json: { sources: [], can_configure: false } });
    if (url.pathname.endsWith('/conversations')) return route.fulfill({ json: { items: [conversation], total: 1 } });
    return route.fulfill({ json: { ...conversation, next_step: 'Согласовать ТЗ', next_action_at: '2026-12-20T09:00:00Z', tasks: [{ external_url: 'https://yougile.com/task/example' }],
      messages: [{ id: 'in', direction: 'inbound', occurred_at: '2026-12-10T08:00:00Z', body_text: 'Приглашаем обсудить условия' }, { id: 'out', direction: 'outbound', occurred_at: '2026-12-10T09:00:00Z', body_text: 'Отправили уточнения к ТЗ' }],
      future_touches: [{ id: 'touch', channel: 'email', status: 'queued', campaign_status: 'paused', scheduled_at: '2026-12-20T09:00:00Z', message_text: 'Письмо, которое стоит на паузе' }],
    } });
  });
  await page.goto('/e2e/fixtures/outreach-mail.html');
  await expect(page.getByRole('heading', { name: 'Диалоги (1)' })).toBeVisible();
  await page.getByRole('button', { name: /Компания.*Ждём партнёра/ }).click();
  await expect(page.getByRole('dialog')).toBeVisible();
  await expect(page.getByText('Последнее входящее', { exact: true })).toBeVisible();
  await expect(page.getByText('Последнее исходящее', { exact: true })).toBeVisible();
  await expect(page.getByText(/Следующий шаг: Согласовать ТЗ/)).toBeVisible();
  await expect(page.getByRole('link', { name: 'Открыть текущую задачу' })).toHaveAttribute('href', 'https://yougile.com/task/example');
  await expect(page.getByText(/На паузе/)).toBeVisible();
  await page.screenshot({ path: testInfo.outputPath('conversation-detail.png'), fullPage: true });
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await page.screenshot({ path: testInfo.outputPath('conversations.png'), fullPage: true });
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
  expect(overflow).toBe(false);
});


test('revoked access clears private conversations after refresh', async ({ page }) => {
  let revoked = false;
  await page.route('**/api/outreach/mail/**', async route => {
    if (revoked) return route.fulfill({ status: 403, json: { error: 'Нет доступа к переписке' } });
    return route.fulfill({ json: route.request().url().includes('/sources') ? { sources: [] } : { items: [conversation], total: 1 } });
  });
  await page.goto('/e2e/fixtures/outreach-mail.html');
  await expect(page.getByRole('button', { name: /Компания.*Ждём партнёра/ })).toBeVisible();
  revoked = true;
  await page.getByRole('button', { name: 'Обновить список' }).click();
  await expect(page.getByRole('button', { name: /Компания.*Ждём партнёра/ })).toHaveCount(0);
  await expect(page.getByRole('alert')).toBeVisible();
});


test('a failed native check keeps its old success visible without claiming Gmail was checked', async ({ page }) => {
  await page.route('**/api/outreach/mail/**', async route => route.fulfill({ json: route.request().url().includes('/sources') ? { sources: [{ id: 'mail', routes: [], display_name: 'Рабочий ящик', native_error: 'email_imap_dsn_scope_unverified', native_last_success: '2026-12-08T07:06:26Z' }] } : { items: [], total: 0 } }));
  await page.goto('/e2e/fixtures/outreach-mail.html');
  await expect(page.getByRole('alert')).toContainText('Не удалось определить адресата технического письма о доставке');
  await expect(page.getByRole('alert')).toContainText('08.12.2026');
  await expect(page.getByRole('button', { name: 'Синхронизировать с Gmail' })).toHaveCount(0);
});


test('business Gmail setup keeps the selected cabinet in a scoped session', async ({ page }) => {
  let connectBody: unknown;
  await page.route('**/api/outreach/mail/**', async route => {
    if (route.request().url().endsWith('/connect')) { connectBody = route.request().postDataJSON(); return route.fulfill({ json: { url: '#connected' } }); }
    return route.fulfill({ json: route.request().url().includes('/sources') ? { sources: [{ id: 'own-mail', routes: [], can_configure: true, display_name: 'Ящик компании' }], can_configure: false } : { items: [], total: 0 } });
  });
  await page.goto('/e2e/fixtures/outreach-mail.html');
  await page.getByText('Подключить Gmail и настроить ярлыки', { exact: true }).click();
  await page.getByRole('button', { name: 'Подключить чтение Gmail' }).click();
  await expect.poll(() => connectBody).toEqual({ scope_type: 'business', business_id: 'cabinet' });
});

test('first import waits for the entire preview, including later pages', async ({ page }) => {
  let started = false; let checks = 0;
  const writes: string[] = [];
  await page.route('**/api/outreach/mail/**', async route => {
    const path = new URL(route.request().url()).pathname;
    if (route.request().method() === 'POST') {
      writes.push(path); started = true;
      return route.fulfill({ json: { job_id: 'preview', status: 'queued' } });
    }
    if (path.endsWith('/sources')) {
      if (started) checks++;
      const complete = checks > 1;
      return route.fulfill({ json: { sources: [{ id: 'gmail', routes: [{ label_id: 'A', label_name: 'Клиент', import_enabled: false }], routed: true, read_enabled: true, can_configure: true, can_sync: true,
        preview: started ? { job_id: 'preview', status: complete ? 'completed' : 'queued', complete, threads_checked: complete ? 31 : 20, messages: complete ? 62 : 40, matched: complete ? 31 : 20, unlinked: 0, conflicts: 0, checked_at: complete ? '2026-12-10T10:00:00Z' : null } : null }] } });
    }
    return route.fulfill({ json: { items: [], total: 0 } });
  });
  await page.goto('/e2e/fixtures/outreach-mail.html');
  const sync = page.getByRole('button', { name: 'Синхронизировать с Gmail' });
  await expect(sync).toBeDisabled();
  await page.getByRole('button', { name: 'Предварительная сверка', exact: true }).click();
  await expect(page.getByText(/Сверяем историю порциями/)).toBeVisible();
  await expect(sync).toBeDisabled();
  await expect(page.getByText(/Сверена вся подборка/)).toBeVisible({ timeout: 10000 });
  await expect(page.getByText(/Веток: 31/)).toBeVisible();
  expect(writes).toEqual(['/api/outreach/mail/sources/gmail/preview']);
  await expect(sync).toBeEnabled();
});

test('a failed preview survives reload and resumes without importing', async ({ page }) => {
  let resumed: unknown;
  await page.route('**/api/outreach/mail/**', async route => {
    if (route.request().method() === 'POST') { resumed = route.request().postDataJSON(); return route.fulfill({ json: { job_id: 'saved-preview', status: 'queued' } }); }
    return route.fulfill({ json: route.request().url().includes('/sources') ? { sources: [{ id: 'gmail', routes: [{ label_id: 'A', label_name: 'Клиент', import_enabled: false }], routed: true, read_enabled: true, can_configure: true, can_sync: true,
      preview: { job_id: 'saved-preview', status: 'failed', error: true, complete: false, threads_checked: 20, messages: 40, matched: 19, unlinked: 1, conflicts: 0 } }] } : { items: [], total: 0 } });
  });
  await page.goto('/e2e/fixtures/outreach-mail.html');
  await page.reload();
  await expect(page.getByText(/Веток: 20/)).toBeVisible();
  await expect(page.getByRole('button', { name: 'Синхронизировать с Gmail' })).toBeDisabled();
  await page.getByRole('button', { name: 'Продолжить сверку' }).click();
  await expect.poll(() => resumed).toEqual({ scope_type: 'business', business_id: 'cabinet', restart: false });
});

for (const returned of ['mail_connected=1', 'mail_connection_error=1']) {
  test(`OAuth return gives the next step without starting import: ${returned}`, async ({ page }) => {
    const writes: string[] = [];
    await page.route('**/api/outreach/mail/**', async route => {
      if (route.request().method() === 'POST') writes.push(route.request().url());
      return route.fulfill({ json: route.request().url().includes('/sources') ? { sources: [{ id: 'mail', routes: [], read_enabled: true }] } : { items: [], total: 0 } });
    });
    await page.goto('/e2e/fixtures/outreach-mail.html?' + returned);
    if (returned.startsWith('mail_connected')) await expect(page.getByText(/Чтение Gmail подключено/)).toBeVisible();
    else await expect(page.getByRole('alert')).toContainText('Подключение Gmail не завершено');
    expect(writes).toEqual([]);
  });
}


test('a redirect flag alone cannot claim Gmail is connected', async ({ page }) => {
  await page.route('**/api/outreach/mail/**', route => route.fulfill({ json: route.request().url().includes('/sources') ? { sources: [] } : { items: [], total: 0 } }));
  await page.goto('/e2e/fixtures/outreach-mail.html?mail_connected=1');
  await expect(page.getByText(/Подключение ещё не подтверждено/)).toBeVisible();
  await expect(page.getByText(/Чтение Gmail подключено/)).toHaveCount(0);
});


test('Gmail updates an open conversation and does not reuse an obsolete native transport error', async ({ page }) => {
  await page.clock.install();
  let answered = false;
  await page.route('**/api/outreach/mail/**', async route => {
    const path = new URL(route.request().url()).pathname;
    if (path.endsWith('/sources')) return route.fulfill({ json: { sources: [{ id: 'gmail', read_enabled: true, routed: true, routes: [], native_error: 'old_imap_error', sync_result: { complete: true, checked_at: new Date().toISOString() } }] } });
    if (path.endsWith('/conversations')) return route.fulfill({ json: { items: [conversation], total: 1 } });
    return route.fulfill({ json: { ...conversation, state: answered ? 'needs_reply' : 'waiting_partner', messages: [{ id: 'in', direction: 'inbound', occurred_at: '2026-12-10T10:00:00Z', body_text: answered ? 'Согласуем звонок завтра' : 'Предыдущее письмо' }] } });
  });
  await page.goto('/e2e/fixtures/outreach-mail.html');
  await page.getByRole('button', { name: /Компания.*Ждём партнёра/ }).click();
  await expect(page.getByRole('dialog')).toContainText('Предыдущее письмо');
  await expect(page.getByRole('alert')).toHaveCount(0);
  answered = true;
  await page.clock.fastForward(31000);
  await expect(page.getByRole('dialog')).toContainText('Согласуем звонок завтра');
  await expect(page.getByRole('dialog')).toContainText('Нужно ответить');
});


test('paused conversations and completed provider records are not presented as a new reply task', async ({ page }) => {
  await page.route('**/api/outreach/mail/**', async route => {
    const path = new URL(route.request().url()).pathname;
    if (path.endsWith('/sources')) return route.fulfill({ json: { sources: [] } });
    if (path.endsWith('/conversations')) return route.fulfill({ json: { items: [{ ...conversation, state: 'paused' }], total: 1 } });
    return route.fulfill({ json: { ...conversation, state: 'paused', next_step: 'Пауза владельца сохраняется', messages: [], tasks: [{ external_url: 'https://yougile.com/task/old', external_type: 'deal', completed: true }] } });
  });
  await page.goto('/e2e/fixtures/outreach-mail.html');
  await page.getByRole('button', { name: /Компания.*На паузе/ }).click();
  await expect(page.getByRole('dialog')).toContainText('Пауза владельца сохраняется');
  await expect(page.getByRole('link', { name: 'Открыть завершённую запись YouGile' })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Открыть текущую задачу' })).toHaveCount(0);
});


test('another mailboxes native failure is hidden while the selected business failure remains visible', async ({ page }) => {
  await page.route('**/api/outreach/mail/**', route => route.fulfill({ json: route.request().url().includes('/sources') ? { sources: [
    { id: 'shared', display_name: 'Shared unrelated mailbox', native_error: null, native_applicable: false, routes: [] },
    { id: 'own', display_name: 'Riderra mailbox', native_error: 'email_imap_dsn_scope_unverified', native_applicable: true, routes: [] },
  ] } : { items: [], total: 0 } }));
  await page.goto('/e2e/fixtures/outreach-mail.html');
  await expect(page.getByRole('alert').filter({ hasText: 'Shared unrelated mailbox' })).toHaveCount(0);
  await expect(page.getByRole('alert').filter({ hasText: 'Riderra mailbox' })).toContainText('Не удалось определить адресата');
});
