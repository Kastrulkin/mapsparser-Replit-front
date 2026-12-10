import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { LanguageProvider } from '@/i18n/LanguageContext';
import { api } from '@/services/api';
import { TelegramOpportunityRadar } from './TelegramOpportunityRadar';

vi.mock('@/services/api', () => ({
  api: {
    get: vi.fn(),
    post: vi.fn(),
    patch: vi.fn(),
  },
}));

describe('TelegramOpportunityRadar demo mode', () => {
  beforeEach(() => {
    window.localStorage.clear();
    window.localStorage.setItem('language', 'tr');
    vi.mocked(api.get).mockRejectedValue(new Error('demo_route_not_allowed'));
  });

  it('renders localized empty demo state without calling restricted routes', async () => {
    const { container } = render(
      <LanguageProvider>
        <TelegramOpportunityRadar businessId="demo-business" mode="work" demoMode />
      </LanguageProvider>,
    );

    await waitFor(() => expect(container.textContent).toContain('Bulunan mesajlar'));
    expect(api.get).not.toHaveBeenCalled();
    expect(container.textContent).not.toContain('demo_route_not_allowed');
    expect(container.textContent).not.toMatch(/[А-Яа-яЁё]/);
  });
});

it('localizes radar signals and reports a failed status update', async () => {
  window.localStorage.setItem('language', 'es');
  vi.mocked(api.get).mockImplementation(async (path) => path.endsWith('/sources') ? { data: { sources: [] } } : {
    data: { opportunities: [{
      id: 'op-1', chat_title: 'Example channel', status: 'new', message_text: 'Mensaje de prueba',
      signal_type: 'sales_request', score: 83, reason: 'Слова поиска: reserva · Найдены маркеры: cita',
    }] },
  });
  vi.mocked(api.post).mockRejectedValue(new Error('Не удалось сохранить'));
  render(
    <LanguageProvider>
      <TelegramOpportunityRadar businessId="example" mode="work" />
    </LanguageProvider>,
  );
  expect(await screen.findByText(/Solicitud de un cliente · Puntuación 83/))
    .toHaveTextContent('Términos de búsqueda: reserva · Frases coincidentes: cita');
  fireEvent.click(screen.getByRole('button', { name: 'Útil' }));
  expect(await screen.findByRole('alert')).toHaveTextContent('No se pudo cambiar el estado del mensaje.');
  expect(api.post).toHaveBeenCalledWith('/telegram-opportunity-radar/opportunities/op-1/status', {
    business_id: 'example', status: 'useful',
  });
});
