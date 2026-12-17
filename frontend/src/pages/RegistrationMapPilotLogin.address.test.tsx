import '@testing-library/jest-dom/vitest';
import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, expect, it, vi } from 'vitest';
import Login from './Login';

vi.mock('@/components/Footer', () => ({ default: () => null }));
vi.mock('@/i18n/LanguageContext.logic', () => ({ useLanguage: () => ({ language: 'ru' }) }));

afterEach(() => {
  cleanup();
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  window.localStorage.clear();
});

it.each([
  'Санкт-Петербург, улица Савушкина, 127',
  'улица Савушкина, 127',
  'улица Савушкина, 127, Санкт-Петербург',
  'Санкт-Петербург, улица Савушкина, 127, Санкт-Петербург',
])('shows the city once in the result and after selection for %s', async address => {
  const fetchMock = vi.fn()
    .mockResolvedValueOnce({ ok: true, json: async () => ({ branches: [{
      name: 'Оливер', city: 'Санкт-Петербург', address, country: 'RU', token: 'test-branch',
    }] }) })
    .mockResolvedValueOnce({ ok: true, json: async () => ({ success: true, email_sent: true }) });
  vi.stubGlobal('fetch', fetchMock);
  render(<MemoryRouter initialEntries={['/login?tab=register&registration_pilot=test-pilot']}><Login /></MemoryRouter>);
  expect(screen.queryByLabelText('Email *')).not.toBeInTheDocument();
  fireEvent.change(screen.getByLabelText('Название бизнеса *'), { target: { value: 'Оливер' } });
  fireEvent.click(screen.getByRole('button', { name: 'Найти мой бизнес' }));

  const results = await screen.findByRole('list', { name: 'Выберите свой филиал' });
  expect(within(results).getAllByRole('button')).toHaveLength(1);
  const result = within(results).getByRole('button', { name: /^Оливер/ });
  expect(within(result).getByText('Санкт-Петербург, улица Савушкина, 127', { exact: true })).toBeVisible();
  fireEvent.click(result);
  expect(screen.getByRole('status')).toHaveTextContent(/^Санкт-Петербург, улица Савушкина, 127$/);

  fireEvent.change(screen.getByLabelText('Email *'), { target: { value: 'onboarding@example.test' } });
  fireEvent.change(screen.getByLabelText('Пароль *'), { target: { value: 'synthetic-test-only' } });
  fireEvent.click(screen.getByRole('checkbox'));
  fireEvent.click(screen.getByRole('button', { name: 'Зарегистрироваться' }));
  await screen.findByRole('region', { name: 'Аккаунт и бизнес созданы' });
  expect(fetchMock).toHaveBeenLastCalledWith('/api/auth/register-with-business', expect.objectContaining({
    body: expect.stringContaining(JSON.stringify({ business_address: address }).slice(1, -1)),
    method: 'POST',
  }));
});

it('opens the public branch search from sign-in and supports manual registration', async () => {
  vi.stubEnv('PROD', true);
  vi.stubEnv('VITE_REGISTRATION_BRANCH_SEARCH', 'false');
  render(<MemoryRouter initialEntries={['/login']}><Login /></MemoryRouter>);
  fireEvent.click(screen.getByRole('button', { name: 'Регистрация' }));
  expect(await screen.findByRole('button', { name: 'Найти мой бизнес' })).toBeVisible();
  fireEvent.click(screen.getByRole('button', { name: 'Указать адрес вручную' }));
  expect(screen.getByLabelText('Email *')).toBeVisible();
});

it('looks up a public branch with no invitation and submits only the selected signed result', async () => {
  vi.stubEnv('PROD', true);
  const chosen = { name: 'Оливер', address: 'ул. Савушкина, 127', city: 'Санкт-Петербург', country: 'RU', token: 'signed-branch' };
  const fetchMock = vi.fn()
    .mockResolvedValueOnce({ ok: true, json: async () => ({ branches: [chosen] }) })
    .mockResolvedValueOnce({ ok: true, json: async () => ({ success: true, email_sent: true, map_check_awaiting_email: true }) });
  vi.stubGlobal('fetch', fetchMock);
  render(<MemoryRouter initialEntries={['/login?tab=register']}><Login /></MemoryRouter>);
  expect(screen.queryByLabelText('Адрес *')).not.toBeInTheDocument();
  expect(screen.queryByLabelText('Email *')).not.toBeInTheDocument();
  const name = screen.getByLabelText('Название бизнеса *');
  fireEvent.change(name, { target: { value: 'Оливер' } });
  fireEvent.keyDown(name, { key: 'Enter' });
  fireEvent.click(await screen.findByRole('button', { name: /Оливер.*Савушкина/ }));
  expect(fetchMock).toHaveBeenCalledTimes(1);
  expect(JSON.parse(fetchMock.mock.calls[0][1].body)).toEqual({ name: 'Оливер', city: '' });
  fireEvent.change(screen.getByLabelText('Email *'), { target: { value: 'new@example.test' } });
  fireEvent.change(screen.getByLabelText('Пароль *'), { target: { value: 'synthetic-test-only' } });
  fireEvent.click(screen.getByRole('checkbox'));
  fireEvent.click(screen.getByRole('button', { name: 'Зарегистрироваться' }));
  await screen.findByRole('region', { name: 'Аккаунт и бизнес созданы' });
  const submitted = JSON.parse(fetchMock.mock.calls[1][1].body);
  expect(submitted).toMatchObject({ business_branch_token: chosen.token, business_address: chosen.address, business_city: chosen.city });
  expect(submitted).not.toHaveProperty('registration_pilot');
});

it('discards a late search result when the visitor changes the name', async () => {
  let finish: () => void;
  const response = new Promise<Response>(resolve => {
    finish = () => resolve(Response.json({ branches: [{ name: 'Первый', city: 'Казань', address: 'Улица, 1', token: 'old' }] }));
  });
  const fetchMock = vi.fn().mockReturnValue(response);
  vi.stubGlobal('fetch', fetchMock);
  render(<MemoryRouter initialEntries={['/login?tab=register']}><Login /></MemoryRouter>);
  const name = screen.getByLabelText('Название бизнеса *');
  fireEvent.change(name, { target: { value: 'Первый' } });
  fireEvent.click(screen.getByRole('button', { name: 'Найти мой бизнес' }));
  fireEvent.change(name, { target: { value: 'Второй' } });
  expect(fetchMock.mock.calls[0][1].signal.aborted).toBe(true);
  await act(async () => {
    finish();
    await response;
  });
  expect(screen.queryByRole('list', { name: 'Выберите свой филиал' })).not.toBeInTheDocument();
  expect(name).toHaveValue('Второй');
});

it('allows manual entry after a failed lookup, keeping the business name', async () => {
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: false, json: async () => ({ code: 'business_lookup_unavailable' }) }));
  render(<MemoryRouter initialEntries={['/login?tab=register']}><Login /></MemoryRouter>);
  fireEvent.change(screen.getByLabelText('Название бизнеса *'), { target: { value: 'Заря' } });
  fireEvent.click(screen.getByRole('button', { name: 'Найти мой бизнес' }));
  expect(await screen.findByText(/Поиск временно недоступен/)).toBeVisible();
  fireEvent.click(screen.getByRole('button', { name: 'Указать адрес вручную' }));
  expect(screen.getByLabelText('Название бизнеса *')).toHaveValue('Заря');
  expect(screen.getByLabelText('Адрес *')).toBeVisible();
});

it('does not ask the owner to find a branch again when arriving from a prepared audit', () => {
  render(<MemoryRouter initialEntries={['/login?tab=register&source=public_audit&audit_slug=demo&business_name=Кофе&business_address=Мира+1&business_city=Казань']}><Login /></MemoryRouter>);
  expect(screen.queryByRole('button', { name: 'Найти мой бизнес' })).not.toBeInTheDocument();
  expect(screen.getByLabelText('Адрес *')).toHaveValue('Мира 1');
  expect(screen.getByLabelText('Город *')).toHaveValue('Казань');
});

it('continues in the authenticated pilot without creating another user', async () => {
  vi.stubEnv('VITE_LOCALOS_BRANCH_WORKSPACE_PILOT_ID', 'point');
  vi.stubEnv('VITE_LOCALOS_JOURNEY_SHELL', 'true');
  const { newAuth } = await import('../lib/auth_new');
  const calls = vi.spyOn(newAuth, 'makeRequest')
    .mockResolvedValueOnce({branches: [{ name: 'Оливер', city: 'Санкт-Петербург', address: 'Савушкина, 127', token: 'branch' }]})
    .mockResolvedValueOnce({registration_map_check: {status: 'pending'}});
  try {
    render(<MemoryRouter initialEntries={['/login?tab=register&business_id=point']}><Login /></MemoryRouter>);
    fireEvent.change(await screen.findByLabelText('Название бизнеса *'), {target: {value: 'Оливер'}});
    fireEvent.click(screen.getByRole('button', {name: 'Найти мой бизнес'}));
    fireEvent.click(await screen.findByRole('button', {name: /Оливер.*Савушкина/}));
    expect(screen.queryByLabelText('Email *')).not.toBeInTheDocument();
    expect(calls).toHaveBeenCalledTimes(1);
    fireEvent.click(screen.getByRole('button', {name:'Подтвердить филиал и начать проверку'}));
    expect(calls).toHaveBeenLastCalledWith('/operator/today/branch?business_id=point',
      expect.objectContaining({method: 'POST',body: JSON.stringify({action:'select',token:'branch'})}));
  } finally {
    calls.mockRestore();
  }
});

it('leaves other registrations on the standard screen', () => {
  vi.stubEnv('VITE_LOCALOS_BRANCH_WORKSPACE_PILOT_ID', 'point');
  vi.stubEnv('VITE_LOCALOS_JOURNEY_SHELL', 'true');
  render(<MemoryRouter initialEntries={['/login?tab=register&business_id=other']}><Login /></MemoryRouter>);
  expect(screen.queryByText('Регистрация филиала')).not.toBeInTheDocument();
  expect(screen.queryByRole('button', {name:'Подтвердить филиал и начать проверку'})).not.toBeInTheDocument();
});
