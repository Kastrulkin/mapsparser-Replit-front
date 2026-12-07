import { render, screen } from '@testing-library/react';
import { MemoryRouter, Outlet, Route, Routes } from 'react-router-dom';
import { afterEach, expect, it, vi } from 'vitest';
import { LanguageProvider } from '@/i18n/LanguageContext';
import { newAuth } from '@/lib/auth_new';
import { PartnershipSearchPage } from './PartnershipSearchPage';

vi.mock('@/lib/auth_new', () => ({ newAuth: { makeRequest: vi.fn() } }));
afterEach(() => vi.restoreAllMocks());

it.each(['/partnership/drafts?', '/partnership/send-batches?'])(
  'shows a failed %s request instead of silently losing it', async failedPath => {
    vi.spyOn(newAuth, 'makeRequest').mockImplementation(async path => {
      if (path.startsWith(failedPath)) throw new Error('Проверяемая ошибка загрузки');
      return { items: [], drafts: [], batches: [], enabled: false };
    });
    const context = {
      currentBusinessId: 'qa-business',
      currentBusiness: { id: 'qa-business', name: 'Riderra QA', subscription_tier: 'professional', subscription_status: 'active' },
      businesses: [], user: {}, controlScope: null,
    };
    render(<MemoryRouter><LanguageProvider><Routes><Route element={<Outlet context={context} />}>
      <Route index element={<PartnershipSearchPage />} />
    </Route></Routes></LanguageProvider></MemoryRouter>);
    expect(await screen.findByText('Проверяемая ошибка загрузки')).toBeVisible();
  },
);
