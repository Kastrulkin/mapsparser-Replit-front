import '@testing-library/jest-dom/vitest';
import { cleanup, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, expect, it, vi } from 'vitest';
import { MemoryRouter } from 'react-router-dom';
import { LanguageContext, type Language } from '@/i18n/LanguageContext.logic';
import { en } from '@/i18n/locales/en';
import { StorageOAuthSettings } from './StorageOAuthSettings';
const item = { provider: 'google', name: 'Google Диск', client_id: 'client', secret_saved: false, version: 0, redirect_uri: 'https://localos.pro/api/operator/google-drive/callback' };
const renderSettings = (language: Language = 'ru') => render(
  <LanguageContext.Provider value={{ language, setLanguage: vi.fn(), t: en }}>
    <MemoryRouter><StorageOAuthSettings /></MemoryRouter>
  </LanguageContext.Provider>,
);

afterEach(() => { cleanup(); vi.unstubAllGlobals(); });
it('saves credentials, clears the secret, and keeps it masked on read', async () => {
  const fetcher = vi.fn((_url: RequestInfo | URL, options?: RequestInit) => Promise.resolve(new Response(JSON.stringify({ encryption_ready: true, items: [{ ...item, secret_saved: options?.method === 'POST', version: options?.method === 'POST' ? 1 : 0 }] }))));
  vi.stubGlobal('fetch', fetcher);
  renderSettings();
  const field = await screen.findByLabelText('Client Secret · Google Диск');
  await userEvent.type(field, 'private-secret');
  await userEvent.click(screen.getByRole('button', { name: 'Сохранить Google Диск' }));
  await waitFor(() => expect(field).toHaveValue(''));
  expect(field).toHaveAttribute('type', 'password');
  expect(JSON.parse(String(fetcher.mock.calls.find(call => call[1]?.method === 'POST')?.[1]?.body))).toMatchObject({ client_secret: 'private-secret', version: 0 });
  expect(screen.getByText('Настройки сохранены.')).toBeInTheDocument();
});
it('hides credential forms on permission failure', async () => {
  vi.stubGlobal('fetch', vi.fn(() => Promise.resolve(new Response(JSON.stringify({ error: 'Только администратор' }), { status: 403 }))));
  renderSettings();
  await screen.findByRole('alert');
  expect(screen.queryByLabelText('Client Secret · Google Диск')).not.toBeInTheDocument();
});

it('shows localized instructions and disables saving without server encryption', async () => {
  vi.stubGlobal('fetch', vi.fn(() => Promise.resolve(new Response(JSON.stringify({ encryption_ready: false, items: [item] })))));
  renderSettings('es');

  expect(screen.getByRole('heading', { name: 'Almacenamiento de fotos' })).toBeVisible();
  expect(await screen.findByText('Configura la clave de cifrado del servidor para guardar secretos.')).toBeVisible();
  expect(screen.getByRole('button', { name: 'Guardar Google Drive' })).toBeDisabled();
});

it('shows a localized reason when saving a stale version fails', async () => {
  vi.stubGlobal('fetch', vi.fn((_url: RequestInfo | URL, options?: RequestInit) => Promise.resolve(
    options?.method === 'POST'
      ? new Response(JSON.stringify({ error: 'Настройки изменились. Обновите страницу перед сохранением.' }), { status: 400 })
      : new Response(JSON.stringify({ encryption_ready: true, items: [item] })),
  )));
  renderSettings('es');

  await userEvent.type(await screen.findByLabelText('Client Secret · Google Drive'), 'test-secret');
  await userEvent.click(screen.getByRole('button', { name: 'Guardar Google Drive' }));

  expect(await screen.findByRole('alert')).toHaveTextContent('Recarga la página antes de guardar.');
});
