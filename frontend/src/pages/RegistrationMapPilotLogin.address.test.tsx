import '@testing-library/jest-dom/vitest';
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, expect, it, vi } from 'vitest';
import Login from './Login';

vi.mock('@/components/Footer', () => ({ default: () => null }));
vi.mock('@/i18n/LanguageContext.logic', () => ({ useLanguage: () => ({ language: 'ru' }) }));

afterEach(() => {
  cleanup();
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
