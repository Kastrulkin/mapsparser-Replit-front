import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter, Outlet, Route, Routes } from 'react-router-dom';
import { afterEach, expect, it, vi } from 'vitest';
import { LanguageProvider } from '@/i18n/LanguageContext';
import { ClientCommunicationWorkspace } from './ClientCommunicationWorkspace';

vi.mock('./ClientDialogueGraph', () => ({ ClientDialogueGraph: () => null }));
vi.mock('@/lib/auth_new', () => ({ newAuth: { getToken: () => null } }));
vi.mock('@/components/AIAgentSettings', () => ({ AIAgentSettings: () => null }));
vi.mock('../ChatsPage', () => ({ ChatsPage: () => null, EmployeeChatTest: () => null }));

afterEach(() => {
  cleanup();
  localStorage.removeItem('language');
  vi.unstubAllGlobals();
});

function renderWorkspace(outletContext: object) {
  return render(
    <LanguageProvider>
      <MemoryRouter>
        <Routes>
          <Route element={<Outlet context={outletContext} />}>
            <Route index element={<ClientCommunicationWorkspace />} />
          </Route>
        </Routes>
      </MemoryRouter>
    </LanguageProvider>,
  );
}

it('shows the business selection prompt in Kazakh', async () => {
  localStorage.setItem('language', 'kk');
  renderWorkspace({});
  expect(await screen.findByText('Клиенттермен байланысты баптау үшін бизнесті таңдаңыз.')).toHaveAttribute('role', 'status');
});

it('keeps Spanish navigation when switching from settings to the staff inbox', async () => {
  localStorage.setItem('language', 'es');
  const fetchRequests = vi.fn(async () => Response.json({ conversations: [] }));
  vi.stubGlobal('fetch', fetchRequests);
  renderWorkspace({ currentBusinessId: 'salon', currentBusiness: { id: 'salon' } });

  expect(await screen.findByRole('heading', { name: 'Atención al cliente' })).toBeVisible();
  expect(screen.getByRole('button', { name: 'Ajustes del agente' })).toHaveAttribute('aria-pressed', 'true');
  fireEvent.click(screen.getByRole('button', { name: 'Derivadas al equipo' }));

  expect(await screen.findByRole('heading', { name: 'Mensajes de clientes' })).toBeVisible();
  expect(await screen.findByRole('heading', { name: 'Solicitudes para el equipo' })).toBeVisible();
  expect(screen.getByText('Aún no hay solicitudes. Cuando un cliente pida ayuda, su conversación aparecerá aquí.')).toBeVisible();
  fireEvent.click(screen.getByRole('button', { name: 'Actualizar' }));
  expect(fetchRequests).toHaveBeenCalledTimes(2);
  fireEvent.click(screen.getByText('Más secciones de atención'));
  expect(screen.getByRole('button', { name: 'Derivadas al equipo' })).toHaveAttribute('aria-pressed', 'true');
});
