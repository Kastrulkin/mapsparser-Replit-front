import '@testing-library/jest-dom/vitest';
import { act, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { LanguageContext } from '@/i18n/LanguageContext.logic';
import { en } from '@/i18n/locales/en';
import TelegramControlPage from './TelegramControlPage';

const json = (payload: unknown, status = 200) => Promise.resolve(new Response(JSON.stringify(payload), { status, headers: { 'Content-Type': 'application/json' } }));
const bootstrap = {
  success: true, user: { id: 'max-user', name: 'Owner' }, today_v2_enabled: false,
  selected_scope: { kind: 'business', id: 'business-1', name: 'MAX Business', business_ids: ['business-1'], can_switch: false },
  web_session_token: 'max-session', summary: { attention_items: [] }, catalog: { businesses: [], total_choices: 1 },
  navigation: [{ key: 'today', label: 'Сегодня', group: 'primary', status: 'available' }, { key: 'operator', label: 'Оператор', group: 'primary', status: 'available' }],
};
const renderControl = () => render(<LanguageContext.Provider value={{ language: 'ru', setLanguage: vi.fn(), t: en }}><TelegramControlPage /></LanguageContext.Provider>);

beforeEach(() => {
  window.history.replaceState({}, '', '/max/control');
  window.WebApp = { initData: 'signed-max-data' };
  window.localStorage.setItem('localos-mini-onboarding-v3:max-user', 'completed');
});
afterEach(() => { vi.unstubAllGlobals(); delete window.WebApp; window.localStorage.clear(); window.sessionStorage.clear(); window.history.replaceState({}, '', '/'); });

it('uses MAX bootstrap and shared mobile APIs, with a separate Operator channel', async () => {
  const calls: Array<{ url: string; body?: string }> = [];
  vi.stubGlobal('fetch', vi.fn((input: RequestInfo | URL, init?: RequestInit) => {
    const url = String(input); calls.push({ url, body: typeof init?.body === 'string' ? init.body : undefined });
    if (url === '/api/operator/max/bootstrap') return json(bootstrap);
    if (url.startsWith('/api/operator/mobile/workspace')) return json({ items: [], summary: { attention_items: [] } });
    if (url.startsWith('/api/operator/mobile/operator/history')) return json({ items: [{ id: 'm1', role: 'operator', content: 'История MAX', status: 'completed' }] });
    return json({});
  }));
  renderControl();
  const navigation = await screen.findByRole('navigation', { name: 'Главное меню' });
  await userEvent.click(within(navigation).getByRole('button', { name: 'Чат' }));
  expect(await screen.findByText('История MAX', {}, { timeout: 5000 })).toBeInTheDocument();
  expect(calls.some(call => call.url === '/api/operator/max/bootstrap' && call.body?.includes('signed-max-data'))).toBe(true);
  expect(calls.some(call => call.url.includes('/api/operator/telegram/'))).toBe(false);
  expect(window.sessionStorage.getItem('localos_mini_session')).toBe('max-session');
});

it('shows account linking on a valid unbound identity and removes the previous session', async () => {
  window.sessionStorage.setItem('localos_mini_session', 'previous-account');
  vi.stubGlobal('fetch', vi.fn(() => json({ success: false, code: 'max_link_required', error: 'Подключите аккаунт' }, 401)));
  renderControl();
  expect(await screen.findByRole('heading', { name: 'Подключите свой LocalOS к MAX' })).toBeVisible();
  expect(window.sessionStorage.getItem('localos_mini_session')).toBeNull();
  expect(screen.queryByText('MAX Business')).not.toBeInTheDocument();
});

it('keeps the entered linking code after a rejected attempt', async () => {
  vi.stubGlobal('fetch', vi.fn((input: RequestInfo | URL) => String(input) === '/api/max/link'
    ? json({ success: false, error: 'Код истёк' }, 409)
    : json({ success: false, code: 'max_link_required', error: 'Подключите аккаунт' }, 401)));
  renderControl();
  const user = userEvent.setup();
  const code = await screen.findByLabelText('Код из кабинета LocalOS');
  await user.type(code, 'synthetic-expired-code');
  await user.click(screen.getByRole('button', { name: 'Подключить аккаунт' }));
  await waitFor(() => expect(screen.getByRole('alert')).toHaveTextContent('Код истёк'));
  expect(code).toHaveValue('synthetic-expired-code');
});

it('shows actual MAX delivery status and changes it only after the account confirms the update', async () => {
  let updates = 0;
  let connectionReads = 0;
  let enabled = false;
  const fetchMock = vi.fn((input: RequestInfo | URL, init?: RequestInit) => {
    const url = String(input);
    if (url === '/api/operator/max/bootstrap') return json({
      ...bootstrap, navigation: [...bootstrap.navigation, { key: 'settings', label: 'Настройки', group: 'more', status: 'available' }],
    });
    if (url === '/api/max/connection') {
      expect(init?.headers).toMatchObject({ Authorization: 'Bearer max-session' });
      if (init?.method !== 'PATCH') {
        connectionReads += 1;
        return json({ connection: { notifications_enabled: enabled } });
      }
      expect(init.body).toBe(JSON.stringify({ notifications_enabled: true }));
      updates += 1;
      if (updates === 1) return json({ success: false }, 503);
      enabled = true;
      return json({ connection: { notifications_enabled: enabled } });
    }
    return json({ items: [], summary: { attention_items: [] } });
  });
  vi.stubGlobal('fetch', fetchMock);
  const firstView = renderControl();
  const user = userEvent.setup();
  await user.click(within(await screen.findByRole('navigation', { name: 'Главное меню' })).getByRole('button', { name: 'Меню' }));
  await user.click(await screen.findByRole('button', { name: 'Настройки и подключения' }));
  const delivery = within(await screen.findByRole('region', { name: 'Доставка в MAX' }));
  await user.click(await delivery.findByRole('button', { name: 'Включить доставку' }));
  expect(await delivery.findByRole('alert')).toHaveTextContent('Не удалось изменить доставку');
  expect(delivery.getByRole('status')).toHaveTextContent('Доставка выключена');
  await user.click(delivery.getByRole('button', { name: 'Включить доставку' }));
  expect(await delivery.findByRole('button', { name: 'Выключить доставку' })).toBeVisible();
  expect(delivery.getByRole('status')).toHaveTextContent('Доставка включена');
  const readsBeforeReopen = connectionReads;
  firstView.unmount();
  renderControl();
  await user.click(within(await screen.findByRole('navigation', { name: 'Главное меню' })).getByRole('button', { name: 'Меню' }));
  await user.click(await screen.findByRole('button', { name: 'Настройки и подключения' }));
  expect(await screen.findByRole('button', { name: 'Выключить доставку' })).toBeInTheDocument();
  expect(connectionReads).toBeGreaterThan(readsBeforeReopen);
}, 10_000);

it('keeps Telegram settings independent of the MAX account', async () => {
  window.history.replaceState({}, '', '/telegram/control');
  window.Telegram = { WebApp: { initData: 'signed-telegram-data' } };
  try {
    const fetchMock = vi.fn((input: RequestInfo | URL) => {
      if (String(input) === '/api/operator/telegram/bootstrap') return json({
        ...bootstrap, navigation: [...bootstrap.navigation, { key: 'settings', label: 'Настройки', group: 'more', status: 'available' }],
      });
      return json({ items: [], summary: { attention_items: [] }, preferences: { reviews: true } });
    });
    vi.stubGlobal('fetch', fetchMock);
    renderControl();
    const user = userEvent.setup();
    await user.click(within(await screen.findByRole('navigation', { name: 'Главное меню' })).getByRole('button', { name: 'Меню' }));
    await user.click(await screen.findByRole('button', { name: 'Настройки и подключения' }));
    expect(await screen.findByRole('checkbox', { name: /Новые отзывы/ })).toBeChecked();
    expect(fetchMock.mock.calls.some(([input]) => String(input) === '/api/max/connection')).toBe(false);
  } finally {
    delete window.Telegram;
  }
});

it('does not show the previous business card when the selected business receives a 502', async () => {
  const first = { ...bootstrap.selected_scope, can_switch: true };
  const second = { ...first, id: 'business-2', name: 'Other business', business_ids: ['business-2'] };
  const navigation = [...bootstrap.navigation, { key: 'cards', label: 'Карты и отзывы', group: 'more', status: 'available' }];
  const catalog = { businesses: [first, second], total_choices: 2 };
  vi.stubGlobal('fetch', vi.fn((input: RequestInfo | URL) => {
    const url = String(input);
    if (url === '/api/operator/max/bootstrap') return json({ ...bootstrap, selected_scope: first, navigation, catalog });
    if (url === '/api/operator/max/scope') return json({ ...bootstrap, selected_scope: second, navigation });
    if (url.startsWith('/api/operator/mobile/modules/cards')) {
      if (url.includes('scope_id=business-2')) return Promise.resolve(new Response('Bad Gateway', { status: 502 }));
      return json({ items: [{ id: 'private-card', title: 'Private card from business one' }] });
    }
    return json({ items: [], summary: { attention_items: [] } });
  }));
  renderControl();
  const user = userEvent.setup();
  const openCards = async () => {
    await user.click(within(await screen.findByRole('navigation', { name: 'Главное меню' })).getByRole('button', { name: 'Меню' }));
    await user.click(await screen.findByRole('button', { name: 'Карты' }));
  };
  await openCards();
  expect(await screen.findByText('Private card from business one')).toBeInTheDocument();
  await user.click(screen.getByRole('button', { name: /MAX Business/ }));
  await user.click(await screen.findByRole('button', { name: /Other business/ }));
  await waitFor(() => expect(screen.queryByRole('heading', { name: 'Где работаем?' })).not.toBeInTheDocument());
  await openCards();
  expect(await screen.findByText(/Сервис временно вернул некорректный ответ/)).toBeInTheDocument();
  expect(screen.queryByText('Private card from business one')).not.toBeInTheDocument();
});

it('keeps content plan items out of cards when the cards request fails', async () => {
  const navigation = [...bootstrap.navigation,
    { key: 'content', label: 'Контент', group: 'more', status: 'available' },
    { key: 'cards', label: 'Карты и отзывы', group: 'more', status: 'available' },
  ];
  vi.stubGlobal('fetch', vi.fn((input: RequestInfo | URL) => {
    const url = String(input);
    if (url === '/api/operator/max/bootstrap') return json({ ...bootstrap, navigation });
    if (url.startsWith('/api/operator/mobile/modules/content')) return json({
      items: [{ id: 'post-fixture', title: 'Post that is not a map card', plan_id: 'p1', plan_title: 'Fixture content plan', draft_text: 'Fixture text', scheduled_for: '2026-12-01' }],
    });
    if (url.startsWith('/api/operator/mobile/modules/cards')) return Promise.resolve(new Response('Bad Gateway', { status: 502 }));
    return json({ items: [], summary: { attention_items: [] } });
  }));
  renderControl();
  const user = userEvent.setup();
  const menu = async () => user.click(within(await screen.findByRole('navigation', { name: 'Главное меню' })).getByRole('button', { name: 'Меню' }));
  await menu();
  await user.click(await screen.findByRole('button', { name: 'Контент', exact: true }));
  expect(await screen.findByText('Fixture content plan')).toBeInTheDocument();
  await menu();
  await user.click(await screen.findByRole('button', { name: 'Карты', exact: true }));
  await screen.findByRole('heading', { name: 'Карты' });
  expect(await screen.findByText(/Сервис временно вернул некорректный ответ/)).toBeInTheDocument();
  expect(screen.queryByText('Post that is not a map card')).not.toBeInTheDocument();
});

it('does not show the previous business on Today when the new summary fails', async () => {
  const first = { ...bootstrap.selected_scope, can_switch: true };
  const second = { ...first, id: 'business-2', name: 'Other business', business_ids: ['business-2'] };
  vi.stubGlobal('fetch', vi.fn((input: RequestInfo | URL) => {
    const url = String(input);
    if (url === '/api/operator/max/bootstrap') return json({ ...bootstrap, today_v2_enabled: true, selected_scope: first, catalog: { businesses: [first, second], total_choices: 2 } });
    if (url === '/api/operator/max/scope') return json({ ...bootstrap, today_v2_enabled: true, selected_scope: second });
    if (url.startsWith('/api/operator/mobile/today')) {
      if (url.includes('scope_id=business-2')) return Promise.resolve(new Response('Bad Gateway', { status: 502 }));
      return json({ scope: first, focus_action: { title: 'Private task from business one', screen: 'reviews' } });
    }
    return json({ items: [], summary: { attention_items: [] } });
  }));
  renderControl();
  const user = userEvent.setup();
  expect(await screen.findByText('Private task from business one')).toBeVisible();
  await user.click(screen.getByRole('button', { name: /MAX Business/ }));
  await user.click(await screen.findByRole('button', { name: /Other business/ }));
  await waitFor(() => expect(screen.getByRole('button', { name: 'Повторить', exact: true })).toBeVisible());
  expect(screen.queryByText('Private task from business one')).not.toBeInTheDocument();
  expect(screen.queryByText('На сегодня всё')).not.toBeInTheDocument();
});

it('opens Today directly on a first MAX launch and keeps the tour in the menu', async () => {
  window.localStorage.removeItem('localos-mini-onboarding-v3:max-user');
  vi.stubGlobal('fetch', vi.fn((input: RequestInfo | URL) => {
    const url = String(input);
    if (url === '/api/operator/max/bootstrap') return json({ ...bootstrap, today_v2_enabled: true });
    if (url.startsWith('/api/operator/mobile/today')) return json({ scope: bootstrap.selected_scope });
    return json({ items: [], summary: { attention_items: [] } });
  }));
  renderControl();
  const user = userEvent.setup();
  await waitFor(() => expect(screen.getByPlaceholderText('Что поручить?')).toBeVisible());
  expect(screen.queryByRole('dialog', { name: 'С чего начнём?' })).not.toBeInTheDocument();

  await user.click(within(screen.getByRole('navigation', { name: 'Главное меню' })).getByRole('button', { name: 'Меню' }));
  await user.click(await screen.findByRole('button', { name: 'Ещё', exact: true }));
  await user.click(await screen.findByRole('button', { name: 'Как пользоваться LocalOS', exact: true }, { timeout: 5000 }));
  await expect(await screen.findByRole('dialog', { name: 'С чего начнём?' }, { timeout: 5000 })).toBeVisible();
});

it.each(['max', 'telegram'])('returns through the menu hierarchy in %s', async (platform) => {
  window.history.replaceState({}, '', `/${platform}/control`);
  let hostBack: (() => void) | undefined;
  const bridge = {
    initData: 'signed-menu-data',
    BackButton: {
      show: vi.fn(),
      hide: vi.fn(),
      onClick: (handler: () => void) => { hostBack = handler; },
      offClick: () => { hostBack = undefined; },
    },
  };
  if (platform === 'max') window.WebApp = bridge;
  else window.Telegram = { WebApp: bridge };
  try {
    vi.stubGlobal('fetch', vi.fn((input: RequestInfo | URL) => {
      if (String(input) === `/api/operator/${platform}/bootstrap`) return json({
        ...bootstrap,
        navigation: [
          ...bootstrap.navigation,
          ...[
            ['reviews', 'Отзывы'],
            ['tasks', 'В работе'],
            ['feed', 'Лента'],
            ['work_journal', 'Планёрка и журнал'],
          ].map(([key, label]) => ({ key, label, group: 'more', status: 'available' })),
        ],
      });
      return json({ items: [], summary: { attention_items: [] } });
    }));
    renderControl();
    const user = userEvent.setup();
    const nav = await screen.findByRole('navigation', { name: 'Главное меню' });
    const main = within(screen.getByRole('main'));
    const heading = (name: string) => main.findByRole('heading', { name, level: 1 }, { timeout: 5000 });
    const open = async (label: string) => user.click(await main.findByRole('button', { name: label, exact: true }));
    await user.click(within(nav).getByRole('button', { name: 'Меню', exact: true }));
    await heading('Меню');

    for (const section of ['Отзывы', 'В работе', 'Ещё']) {
      await open(section);
      await heading(section);
      await open('Назад');
      await heading('Меню');
    }

    await open('Ещё');
    await heading('Ещё');
    await open('Лента');
    await heading('Лента');
    await open('Назад');
    await heading('Ещё');

    await open('Планёрка и журнал');
    await heading('Планёрка и журнал');
    await open('Назад');
    await heading('Ещё');
    await open('Назад');
    await heading('Меню');

    await open('Отзывы');
    await heading('Отзывы');
    expect(hostBack).toBeTypeOf('function');
    act(() => hostBack?.());
    await heading('Меню');
  } finally {
    delete window.Telegram;
  }
}, 18_000);

it.each(['max', 'telegram'])('accepts a cabinet invite inside %s after the user confirms', async platform => {
  const invite = 'cabinet_' + 'A'.repeat(43);
  window.history.replaceState({}, '', platform === 'max'
    ? '/max/control?WebAppStartParam=' + invite
    : '/telegram/control#CabinetActivation=' + invite);
  if (platform === 'telegram') window.Telegram = { WebApp: { initData: 'signed-telegram-data' } };
  const fetchMock = vi.fn((input: RequestInfo | URL, options?: RequestInit) => {
    if (String(input) === `/api/operator/${platform}/bootstrap`) {
      expect(JSON.parse(String(options?.body))).toMatchObject({ activation: invite, personal_data_consent: true });
      return json(bootstrap);
    }
    return json({ items: [], summary: { attention_items: [] } });
  });
  vi.stubGlobal('fetch', fetchMock);
  try {
    renderControl();
    const user = userEvent.setup();
    const confirm = screen.getByRole('button', { name: 'Принять приглашение' });
    expect(confirm).toBeDisabled();
    expect(fetchMock).not.toHaveBeenCalled();
    await user.click(screen.getByRole('checkbox'));
    await user.click(confirm);
    expect(await screen.findByRole('button', { name: /MAX Business/ })).toBeVisible();
    expect(fetchMock.mock.calls.some(([input]) => String(input).includes('/journeys/claim'))).toBe(false);
  } finally {
    delete window.Telegram;
  }
});
