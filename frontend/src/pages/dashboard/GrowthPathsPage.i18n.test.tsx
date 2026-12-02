import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter, Outlet, Route, Routes } from 'react-router-dom';
import { afterEach, expect, it, vi } from 'vitest';
import { LanguageProvider } from '@/i18n/LanguageContext';
import { newAuth } from '@/lib/auth_new';
import { GrowthPathsPage } from './GrowthPathsPage';

vi.mock('@/lib/auth_new', () => ({ newAuth: { makeRequest: vi.fn() } }));

afterEach(() => {
  cleanup();
  localStorage.removeItem('language');
  vi.resetAllMocks();
});

function renderPaths() {
  render(
    <LanguageProvider>
      <MemoryRouter>
        <Routes>
          <Route element={<Outlet context={{ currentBusinessId: 'salon' }} />}>
            <Route index element={<GrowthPathsPage />} />
          </Route>
        </Routes>
      </MemoryRouter>
    </LanguageProvider>,
  );
}

it('renders French cards and keeps action links localized with a Russian API label', async () => {
  localStorage.setItem('language', 'fr');
  vi.mocked(newAuth.makeRequest).mockImplementation(async path => {
    if (!path.startsWith('/growth-paths?')) return {};
    return { paths: [
      { flow_type: 'maps', status: 'available', access: { status: 'available' } },
      { flow_type: 'content', status: 'available', access: { status: 'available' },
        action: { id: 'draft', cta_label: 'Открыть черновик', cta_target: { screen: 'content' } } },
    ] };
  });
  renderPaths();
  expect(await screen.findByRole('heading', { name: 'Mettre vos fiches à jour' })).toBeVisible();
  expect(screen.getByRole('link', { name: 'Vérifier une fiche' })).toHaveAttribute('href', '/dashboard/card?business_id=salon');
  expect(screen.getByRole('link', { name: /ouvrir/i }).getAttribute('href')).toBe('/dashboard/content?journey_action=draft&business_id=salon');
  expect(screen.queryByText('Открыть черновик')).not.toBeInTheDocument();
});

it('shows a Thai failure message and recovers on retry', async () => {
  localStorage.setItem('language', 'th');
  let loadCount = 0;
  vi.mocked(newAuth.makeRequest).mockImplementation(async path => {
    if (!path.startsWith('/growth-paths?')) return {};
    if (++loadCount === 1) throw new Error('Ошибка сервера');
    return { paths: [] };
  });
  renderPaths();
  expect(await screen.findByRole('alert')).toHaveTextContent('โหลดทางเลือกไม่สำเร็จ');
  fireEvent.click(screen.getByRole('button', { name: 'ลองอีกครั้ง' }));
  expect(await screen.findByRole('heading', { name: 'ยังไม่มีทางเลือก' })).toBeVisible();
});
