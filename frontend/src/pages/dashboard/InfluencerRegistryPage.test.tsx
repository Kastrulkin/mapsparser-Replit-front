import { render, screen, within, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Outlet, Route, Routes } from 'react-router-dom';
import { expect, it, vi } from 'vitest';

import { LanguageContext, type Language } from '@/i18n/LanguageContext.logic';
import { creatorRegistryHeader, creatorRegistryPhases, creatorRegistryStatuses, creatorRegistryTable } from '@/i18n/creatorCatalogLabels';
import { en } from '@/i18n/locales/en';
import { newAuth } from '@/lib/auth_new';
import { InfluencerRegistryPage } from './InfluencerRegistryPage';

vi.mock('@/lib/auth_new', () => ({ newAuth: { makeRequest: vi.fn() } }));

it.each<Language>(['ru', 'en', 'es', 'fr', 'de', 'el', 'tr', 'ar', 'th', 'hy', 'ha', 'kk'])(
  'renders and switches registry phases in %s',
  async language => {
    const request = vi.mocked(newAuth.makeRequest);
    request.mockReset();
    request.mockImplementation(async path => path.startsWith('/creator-portal')
      ? { registry: {
          items: path.includes('stages=discovered') ? [{
            id: 'creator-1', display_name: 'Example Creator', stage: 'discovered',
            profile_type: 'author', channels: [{ platform: 'telegram', metrics: { subscribers: 1500 } }],
          }] : [],
          counts: { discovered: 1 }, filtered_total: 1,
        } }
      : { campaigns: [] });
    render(
      <LanguageContext.Provider value={{ language, t: en, setLanguage: vi.fn() }}>
        <MemoryRouter initialEntries={['/dashboard/influencers/registry']}>
          <Routes>
            <Route element={<Outlet context={{ currentBusinessId: 'preview' }} />}>
              <Route path="/dashboard/influencers/registry" element={<InfluencerRegistryPage />} />
            </Route>
          </Routes>
        </MemoryRouter>
      </LanguageContext.Provider>,
    );
    const nav = screen.getByRole('navigation', { name: creatorRegistryHeader[language][1] });
    const [base, communication] = within(nav).getAllByRole('button');
    expect(within(base).getByText(creatorRegistryPhases[language][0])).toBeInTheDocument();
    expect(base).toHaveAttribute('aria-pressed', 'true');
    const name = await screen.findByText('Example Creator');
    const row = name.closest('tr');
    if (!row) throw new Error('Expected a creator row');
    expect(within(row).getByText(creatorRegistryStatuses[language][0])).toBeInTheDocument();
    await userEvent.click(communication);
    expect(await screen.findByRole('heading', { name: creatorRegistryTable[language][9] })).toBeInTheDocument();
    expect(communication).toHaveAttribute('aria-pressed', 'true');
    expect(base).toHaveAttribute('aria-pressed', 'false');
    await waitFor(() => expect(request.mock.calls.some(([path]) => path.includes('stages=contacted'))).toBe(true));
  },
);
