import '@testing-library/jest-dom/vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { YandexBrowserConnection } from './YandexBrowserConnection';
vi.mock('@/components/operator/OperatorVoice.logic', () => ({ voiceHeaders: () => ({ Authorization: 'Bearer test' }) }));
const json = (data: unknown, status = 200) => new Response(JSON.stringify(data), { status, headers: { 'Content-Type': 'application/json' } });
const lease = { status: 'not_connected', available: true, owned: true, busy: true, session_id: 'lease-a', expires_at: Date.now() / 1000 + 1200 };
beforeEach(() => {
  URL.createObjectURL = vi.fn(() => 'blob:test-frame');
  URL.revokeObjectURL = vi.fn();
});
afterEach(() => { cleanup(); vi.unstubAllGlobals(); });

it('explains the first action and keeps a failed login open without claiming success', async () => {
  const fetcher = vi.fn((url: string) => Promise.resolve(url.endsWith('/frame') ? new Response('jpeg')
    : url.endsWith('/start') ? json(lease)
      : url.endsWith('/finish') ? json({ error: 'Завершите вход в Яндекс' }, 400)
        : json({ status: 'not_connected', available: true })));
  vi.stubGlobal('fetch', fetcher);
  render(<YandexBrowserConnection />);
  await screen.findByText('Требуется вход в Яндекс');
  await userEvent.click(screen.getByRole('button', { name: 'Подключить Яндекс.Бизнес' }));
  const window = await screen.findByRole('application');
  await screen.findByAltText('Страница Яндекса в защищённом браузере');
  fireEvent.keyDown(window, { key: 'a' });
  fireEvent.keyDown(window, { key: 'Enter' });
  await userEvent.click(screen.getByRole('button', { name: 'Вход выполнен, проверить' }));
  await screen.findByText('Завершите вход в Яндекс');
  expect(screen.getByRole('application')).toBeInTheDocument();
  expect(screen.queryByText(/Вход сохранён/)).not.toBeInTheDocument();
  const actions = fetcher.mock.calls.filter(call => call[0].endsWith('/action'));
  expect(actions).toHaveLength(2);
});

it('closes the display and releases its image when login is confirmed', async () => {
  const fetcher = vi.fn((url: string) => Promise.resolve(url.endsWith('/frame') ? new Response('jpeg')
    : url.endsWith('/start') ? json(lease)
      : url.endsWith('/finish') ? json({ status: 'session_saved', verified_at: '2026-12-10T10:00:00Z', available: true })
        : json({ status: 'not_connected', available: true })));
  vi.stubGlobal('fetch', fetcher);
  render(<YandexBrowserConnection />);
  await screen.findByText('Требуется вход в Яндекс');
  await userEvent.click(screen.getByRole('button', { name: 'Подключить Яндекс.Бизнес' }));
  await screen.findByAltText('Страница Яндекса в защищённом браузере');
  await userEvent.click(screen.getByRole('button', { name: 'Вход выполнен, проверить' }));
  await screen.findByText(/Вход сохранён/);
  expect(screen.queryByRole('application')).not.toBeInTheDocument();
  expect(URL.revokeObjectURL).toHaveBeenCalled();
});

it('does not show another administrator session or allow taking it over', async () => {
  vi.stubGlobal('fetch', vi.fn(() => Promise.resolve(json({ status: 'not_connected', busy: true, owned: false, available: true }))));
  render(<YandexBrowserConnection />);
  await screen.findByText('Открыто окно входа');
  expect(screen.getByRole('button', { name: 'Подключить Яндекс.Бизнес' })).toBeDisabled();
  expect(screen.queryByRole('application')).not.toBeInTheDocument();
});

it('closes a late-created session after navigating away', async () => {
  let resolveStart: ((value: Response) => void) | undefined;
  const fetcher = vi.fn((url: string) => url.endsWith('/start') ? new Promise<Response>(resolve => { resolveStart = resolve; })
    : Promise.resolve(json({ status: 'not_connected', available: true })));
  vi.stubGlobal('fetch', fetcher);
  const view = render(<YandexBrowserConnection />);
  await screen.findByText('Требуется вход в Яндекс');
  await userEvent.click(screen.getByRole('button', { name: 'Подключить Яндекс.Бизнес' }));
  view.unmount(); resolveStart?.(json(lease));
  await waitFor(() => expect(fetcher.mock.calls.some(call => call[0].endsWith('/close'))).toBe(true));
});

it('removes the private display after permissions are lost', async () => {
  const fetcher = vi.fn((url: string) => Promise.resolve(url.endsWith('/frame') ? json({ error: 'Доступ отозван' }, 403)
    : url.endsWith('/start') ? json(lease) : json({ status: 'not_connected', available: true })));
  vi.stubGlobal('fetch', fetcher);
  render(<YandexBrowserConnection />);
  await screen.findByText('Требуется вход в Яндекс');
  await userEvent.click(screen.getByRole('button', { name: 'Подключить Яндекс.Бизнес' }));
  await screen.findByText('Доступ отозван');
  expect(screen.queryByRole('application')).not.toBeInTheDocument();
  expect(screen.queryByAltText('Страница Яндекса в защищённом браузере')).not.toBeInTheDocument();
});
