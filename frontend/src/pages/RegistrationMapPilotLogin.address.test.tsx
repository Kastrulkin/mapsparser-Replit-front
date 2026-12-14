import '@testing-library/jest-dom/vitest';
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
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

it('opens the same branch search from sign-in and supports manual registration', async () => {
  vi.stubEnv('VITE_REGISTRATION_BRANCH_SEARCH', 'true');
  render(<MemoryRouter initialEntries={['/login']}><Login /></MemoryRouter>);
  fireEvent.click(screen.getByRole('button', { name: 'Регистрация' }));
  expect(await screen.findByRole('button', { name: 'Найти мой бизнес' })).toBeVisible();
  fireEvent.click(screen.getByRole('button', { name: 'Указать адрес вручную' }));
  expect(screen.getByLabelText('Email *')).toBeVisible();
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
