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
