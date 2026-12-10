import { fireEvent, render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { expect, it, vi } from 'vitest';

import { LanguageContext } from '@/i18n/LanguageContext.logic';
import { en } from '@/i18n/locales/en';
import { newAuth } from '@/lib/auth_new';
import { TelegramResearchSetup } from './TelegramResearchSetup';

vi.mock('@/lib/auth_new', () => ({ newAuth: { makeRequest: vi.fn() } }));

it('localizes the Spanish channel catalogue and subscription feedback', async () => {
  vi.mocked(newAuth.makeRequest).mockImplementation(async (path) => {
    if (path.includes('/community-sources/catalog')) {
      return { items: [{ id: 'channel-1', title: 'Travel news', documents_count: 1200 }], total: 1 };
    }
    if (path.endsWith('/subscribe')) return { message: 'Канал добавлен.' };
    return { account: { authorized: true, radar_enabled: true }, sources: [{ id: 'source-1', title: 'News', sync_status: 'needs_account', last_sync_error: 'Нужно переподключить аккаунт' }] };
  });

  render(
    <MemoryRouter>
      <LanguageContext.Provider value={{ language: 'es', setLanguage: vi.fn(), t: en }}>
        <TelegramResearchSetup businessId="business-1" mode="sources" />
      </LanguageContext.Provider>
    </MemoryRouter>,
  );

  expect(await screen.findByText('Catálogo de canales públicos de LocalOS')).toBeVisible();
  expect(screen.getByText('Vuelve a conectar la cuenta')).toBeVisible();
  expect(screen.getByRole('textbox', { name: 'Nombre o tema del canal' })).toBeVisible();
  const channel = await screen.findByText('Travel news');
  const card = channel.closest('div');
  if (!card) throw new Error('Channel card not rendered');
  fireEvent.click(within(card).getByRole('button', { name: 'Añadir' }));

  expect(await screen.findByText(/Canal añadido. Sus publicaciones servirán/)).toBeVisible();
  expect(within(card).getByRole('button', { name: 'Añadido' })).toBeDisabled();
});

it('localizes the Spanish code and two-step verification flow', async () => {
  vi.mocked(newAuth.makeRequest).mockReset();
  vi.mocked(newAuth.makeRequest).mockImplementation(async (path) => {
    if (path.endsWith('/connect')) return { authorized: false };
    if (path.endsWith('/confirm')) return { password_required: true };
    return { account: { authorized: false }, enabled: true };
  });

  render(
    <MemoryRouter>
      <LanguageContext.Provider value={{ language: 'es', setLanguage: vi.fn(), t: en }}>
        <TelegramResearchSetup businessId="business-1" mode="connection" />
      </LanguageContext.Provider>
    </MemoryRouter>,
  );

  fireEvent.change(screen.getByLabelText('Número de teléfono'), { target: { value: '+12025550101' } });
  fireEvent.change(screen.getByLabelText('ID de la aplicación'), { target: { value: '123' } });
  fireEvent.change(screen.getByLabelText('Clave de la aplicación'), { target: { value: 'synthetic-key' } });
  fireEvent.click(screen.getByRole('button', { name: 'Obtener código' }));
  fireEvent.change(await screen.findByLabelText('Código de Telegram'), { target: { value: '12345' } });
  expect(screen.getByRole('status')).toHaveTextContent('Hemos enviado un código a Telegram.');
  fireEvent.click(screen.getByRole('button', { name: 'Conectar cuenta' }));
  expect(await screen.findByLabelText('Contraseña de verificación en dos pasos')).toBeVisible();
  expect(screen.getByRole('button', { name: 'Conectar cuenta' })).toBeDisabled();
});

it('shows actionable Spanish messages for permission and readiness results', async () => {
  vi.mocked(newAuth.makeRequest).mockReset();
  vi.mocked(newAuth.makeRequest).mockImplementation(async (path) => {
    if (path.endsWith('/preflight/radar')) return { ready: true };
    if (path.endsWith('/preflight/outreach')) return { ready: false, reason_code: 'outreach_permission_required' };
    return { account: { authorized: true, radar_enabled: true, outreach_enabled: false } };
  });

  render(
    <MemoryRouter>
      <LanguageContext.Provider value={{ language: 'es', setLanguage: vi.fn(), t: en }}>
        <TelegramResearchSetup businessId="business-1" mode="connection" />
      </LanguageContext.Provider>
    </MemoryRouter>,
  );

  fireEvent.click(await screen.findByRole('button', { name: 'Comprobar disponibilidad' }));
  expect(await screen.findByText(/Permite el envío de mensajes/)).toBeVisible();
  expect(screen.queryByText('outreach_permission_required')).not.toBeInTheDocument();
  fireEvent.click(screen.getByRole('switch', { name: 'Mensajes en tu nombre' }));
  expect(await screen.findByRole('status')).toHaveTextContent('Envío de mensajes permitido.');
  expect(screen.queryByText(/Permite el envío de mensajes/)).not.toBeInTheDocument();
});
