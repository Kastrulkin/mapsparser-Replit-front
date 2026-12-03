import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Outlet, Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { LanguageProvider } from '@/i18n/LanguageContext';
import { api } from '@/services/api';
import { OperatorPage } from './OperatorPage';

vi.mock('@/services/api', () => ({
  api: {
    get: vi.fn(),
    post: vi.fn(),
  },
}));

const ContextRoute = () => (
  <Outlet context={{ currentBusinessId: 'demo-business', currentBusiness: { id: 'demo-business', name: 'Demo Business' } }} />
);

describe('OperatorPage localization', () => {
  beforeEach(() => {
    window.localStorage.clear();
    window.localStorage.setItem('language', 'el');
    vi.mocked(api.get).mockResolvedValue({ data: { messages: [], conversation: null } });
  });

  it('renders Greek Operator copy without loading the legacy daily summary', async () => {
    const { container } = render(
      <MemoryRouter>
        <LanguageProvider>
          <Routes>
            <Route element={<ContextRoute />}>
              <Route index element={<OperatorPage />} />
            </Route>
          </Routes>
        </LanguageProvider>
      </MemoryRouter>,
    );

    expect(await screen.findByRole('heading', { name: 'Διαχείριση μέσω συνομιλίας' })).toBeInTheDocument();
    await waitFor(() => expect(api.get).toHaveBeenCalled());
    expect(vi.mocked(api.get).mock.calls.some(([url]) => url === '/operator/summary')).toBe(false);
    expect(container.textContent).not.toMatch(/[А-Яа-яЁё]/);
    fireEvent.keyDown(screen.getByRole('button', { name: 'Μενού βοηθού' }), { key: 'ArrowDown' });
    expect(await screen.findByRole('menuitem', { name: 'Αναφορά προβλήματος' })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('menuitem', { name: 'Οδηγίες χρήσης' }));
    expect(await screen.findByRole('dialog', { name: 'Οδηγίες χρήσης' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Κλείσιμο' })).toBeInTheDocument();
    expect(container.textContent).not.toContain('Telegram shows the same summary');
  });

  it('keeps the saved conversation when history refresh has a temporary failure', async () => {
    window.localStorage.setItem('language', 'ru');
    window.localStorage.setItem('localos_operator_conversation_demo-business', 'saved-conversation');
    vi.mocked(api.get).mockRejectedValue({ response: { status: 503 } });

    render(
      <MemoryRouter>
        <LanguageProvider>
          <Routes>
            <Route element={<ContextRoute />}>
              <Route index element={<OperatorPage />} />
            </Route>
          </Routes>
        </LanguageProvider>
      </MemoryRouter>,
    );

    expect(await screen.findByText('Не удалось обновить историю. Последние сообщения сохранены на экране.')).toBeInTheDocument();
    expect(window.localStorage.getItem('localos_operator_conversation_demo-business')).toBe('saved-conversation');
    expect(screen.getByRole('button', { name: 'Повторить' })).toBeInTheDocument();
  });

  it('uses the localized top-up action from the Operator response', async () => {
    window.localStorage.setItem('language', 'es');
    window.localStorage.setItem('localos_operator_conversation_demo-business', 'saved-conversation');
    vi.mocked(api.get).mockResolvedValue({
      data: {
        conversation: { id: 'saved-conversation' },
        messages: [{ id: 'credit-error', role: 'operator', content: 'No tienes suficientes créditos.', result_json: {
          status: 'blocked',
          chat_response: 'No tienes suficientes créditos.',
          billing_url: '/dashboard/billing',
          ui_actions: [{ action: 'open_billing', label: 'Añadir créditos', href: '/dashboard/billing' }],
        } }],
      },
    });

    render(<MemoryRouter><LanguageProvider><Routes><Route element={<ContextRoute />}><Route index element={<OperatorPage />} /></Route></Routes></LanguageProvider></MemoryRouter>);

    expect(await screen.findByRole('link', { name: 'Añadir créditos' })).toHaveAttribute('href', expect.stringContaining('/dashboard/billing'));
  });

  it('opens localized capability cards from an object-based help result', async () => {
    window.localStorage.setItem('language', 'es');
    window.localStorage.setItem('localos_operator_conversation_demo-business', 'saved-conversation');
    vi.mocked(api.get).mockResolvedValue({
      data: {
        conversation: { id: 'saved-conversation' },
        messages: [{ id: 'help-reply', role: 'operator', content: 'Describe lo que necesitas.', result_json: {
          status: 'completed', intent: 'operator_help', chat_response: 'Describe lo que necesitas.',
          capabilities: [
            { key: 'reviews.read', title: 'Отзывы без ответа', status: 'approval_required' },
            { key: 'services.create', title: 'Добавление услуги', status: 'available' },
            { key: 'finance.prepare_transaction', title: 'Подготовка финансовой операции', status: 'approval_required' },
            { key: 'reviews.publish_external', title: 'Публикация ответов в карты', status: 'gap' },
          ],
        } }],
      },
    });

    render(<MemoryRouter><LanguageProvider><Routes><Route element={<ContextRoute />}><Route index element={<OperatorPage />} /></Route></Routes></LanguageProvider></MemoryRouter>);

    fireEvent.click(await screen.findByRole('button', { name: 'Ver funciones del Operador' }));
    expect(screen.getByRole('heading', { name: 'Disponible en el chat' })).toBeVisible();
    expect(screen.getByText('Reseñas sin respuesta')).toBeVisible();
    expect(screen.getByText('Añadir un servicio')).toBeVisible();
    expect(screen.getByText('Ejemplo: Añade una consulta por 25 euros')).toBeVisible();
    expect(screen.getByText('Ejemplo: Muéstrame las reseñas sin respuesta')).toBeVisible();
    expect(screen.getByText('Preparar una operación financiera')).toBeVisible();
    expect(screen.getByText('Ejemplo: Prepara un gasto de 50 euros en publicidad')).toBeVisible();
    expect(screen.getAllByText('Requiere confirmación')).toHaveLength(2);
    expect(screen.getByRole('heading', { name: 'Solo manual' })).toBeVisible();
    expect(screen.getByText('Publicar respuestas en las fichas')).toBeVisible();
  });

  it('clears stored history after access is revoked', async () => {
    window.localStorage.setItem('language', 'ru');
    window.localStorage.setItem('localos_operator_conversation_demo-business', 'saved-conversation');
    vi.mocked(api.get).mockRejectedValue({ response: { status: 403 } });
    render(<MemoryRouter><LanguageProvider><Routes><Route element={<ContextRoute />}><Route index element={<OperatorPage />} /></Route></Routes></LanguageProvider></MemoryRouter>);
    expect(await screen.findByText('Нет доступа к этой истории. Проверьте выбранный бизнес или обратитесь к владельцу.')).toBeInTheDocument();
    expect(window.localStorage.getItem('localos_operator_conversation_demo-business')).toBeNull();
  });
});
