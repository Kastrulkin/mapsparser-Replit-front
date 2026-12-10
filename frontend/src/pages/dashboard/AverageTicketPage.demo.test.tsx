import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Outlet, Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { LanguageProvider } from '@/i18n/LanguageContext';
import { newAuth } from '@/lib/auth_new';
import { AverageTicketPage } from './AverageTicketPage';

const toastSpy = vi.hoisted(() => vi.fn());

vi.mock('@/hooks/use-toast', () => ({
  useToast: () => ({ toast: toastSpy }),
}));

vi.mock('@/lib/auth_new', () => ({
  newAuth: { makeRequest: vi.fn() },
}));

const ContextRoute = () => (
  <Outlet context={{
    currentBusinessId: 'demo-business',
    user: { id: 'demo-user', demo_mode: true },
  }} />
);

describe('AverageTicketPage demo mode', () => {
  beforeEach(() => {
    window.localStorage.clear();
    window.localStorage.setItem('language', 'tr');
    toastSpy.mockReset();
    vi.mocked(newAuth.makeRequest).mockReset();
    vi.mocked(newAuth.makeRequest).mockRejectedValue(new Error('demo_route_not_allowed'));
  });

  it('uses a local demo overview without calling a forbidden API route or showing an error toast', async () => {
    render(
      <MemoryRouter>
        <LanguageProvider>
          <Routes>
            <Route element={<ContextRoute />}>
              <Route index element={<AverageTicketPage />} />
            </Route>
          </Routes>
        </LanguageProvider>
      </MemoryRouter>,
    );

    expect(await screen.findByRole('heading', { name: 'Ortalama sepet' })).toBeInTheDocument();
    expect(screen.getByText('Kurgusal demo verileri · hiçbir şey kaydedilmez')).toBeInTheDocument();
    const money = new Intl.NumberFormat('tr', { style: 'currency', currency: 'TRY', maximumFractionDigits: 0 });
    expect(screen.getByText(money.format(1440))).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Ekip cümlesini göster' }));
    expect(screen.getByText((value) => value.startsWith('Köpek tıraşından sonra') && value.includes(money.format(240)))).toBeInTheDocument();

    await waitFor(() => {
      expect(newAuth.makeRequest).not.toHaveBeenCalled();
      expect(toastSpy).not.toHaveBeenCalled();
    });
  });
});

it('renders the working matrix tabs in the selected language', async () => {
  window.localStorage.setItem('language', 'es');
  vi.mocked(newAuth.makeRequest).mockResolvedValue({
    latest_matrix: { id: 'matrix', matrix: { rows: [] } },
    kpis: { average_ticket: 1440.25, add_on_rate: 14.5 },
  });

  render(
    <MemoryRouter>
      <LanguageProvider>
        <Routes>
          <Route element={<Outlet context={{ currentBusinessId: 'business', user: { id: 'owner' } }} />}>
            <Route index element={<AverageTicketPage />} />
          </Route>
        </Routes>
      </LanguageProvider>
    </MemoryRouter>,
  );

  const matrixTab = await screen.findByRole('tab', { name: 'Matriz de ventas adicionales' });
  const currency = new Intl.NumberFormat('es-ES', { style: 'currency', currency: 'RUB', maximumFractionDigits: 0 });
  expect(screen.getByText(currency.format(1440.25).replace(/\s+/g, ' '))).toBeVisible();
  expect(screen.getByText('14,5 %')).toBeVisible();
  expect(screen.getByText('Hoy no hay citas que coincidan')).toBeInTheDocument();
  fireEvent.mouseDown(matrixTab, { button: 0, ctrlKey: false });
  expect(await screen.findByRole('columnheader', { name: 'Servicio principal' })).toBeInTheDocument();
  expect(screen.getByRole('columnheader', { name: 'Compatibilidad' })).toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: 'Vínculo' }));
  expect(screen.getByRole('dialog', { name: 'Añadir una combinación manualmente' })).toBeInTheDocument();
  expect(screen.getByPlaceholderText('Por qué encajan estos servicios')).toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Añadir' })).toBeDisabled();
  fireEvent.click(screen.getByRole('button', { name: 'Cancelar' }));
  fireEvent.mouseDown(screen.getByRole('tab', { name: 'Paquetes' }), { button: 0, ctrlKey: false });
  expect(await screen.findByText('Todavía no hay paquetes')).toBeInTheDocument();

});
