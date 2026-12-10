import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Outlet, Route, Routes } from 'react-router-dom';
import { expect, it, vi } from 'vitest';

import { loadPartnershipLeads } from '@/components/prospecting/partnershipApi';
import { LanguageContext, type Language } from '@/i18n/LanguageContext.logic';
import { en } from '@/i18n/locales/en';
import { partnershipCatalogCopy, partnershipCatalogStatusCopy } from '@/i18n/partnershipCatalogCopy';
import { PartnershipSearchPage } from './PartnershipSearchPage';

vi.mock('@/components/prospecting/partnershipApi', async importOriginal => ({
  ...(await importOriginal<typeof import('@/components/prospecting/partnershipApi')>()),
  loadPartnershipLeads: vi.fn(),
}));

it.each<Language>(['ru', 'en', 'es', 'fr', 'de', 'el', 'tr', 'ar', 'th', 'hy', 'ha', 'kk'])(
  'shows search, empty results and failures in the catalog language (%s)',
  async language => {
    const load = vi.mocked(loadPartnershipLeads);
    load.mockReset();
    load.mockResolvedValue({ items: [], count: 0 });
    const [, title, , , search, action, empty] = partnershipCatalogCopy[language];
    const context = { currentBusinessId: 'test', currentBusiness: null, businesses: [], user: { demo_mode: true }, controlScope: null };
    render(
      <LanguageContext.Provider value={{ language, t: en, setLanguage: vi.fn() }}>
        <MemoryRouter><Routes><Route element={<Outlet context={context} />}>
          <Route index element={<PartnershipSearchPage />} />
        </Route></Routes></MemoryRouter>
      </LanguageContext.Provider>,
    );
    expect(screen.getByRole('heading', { name: title, exact: true })).toBeInTheDocument();
    expect(await screen.findByRole('heading', { name: empty, exact: true })).toBeInTheDocument();
    load.mockRejectedValue(new Error('Не удалось выполнить запрос'));
    await userEvent.type(screen.getByRole('textbox', { name: search }), 'Example');
    await userEvent.click(screen.getByRole('button', { name: action, exact: true }));
    expect(await screen.findByRole('alert')).toHaveTextContent(partnershipCatalogStatusCopy[language][0]);
  },
);
