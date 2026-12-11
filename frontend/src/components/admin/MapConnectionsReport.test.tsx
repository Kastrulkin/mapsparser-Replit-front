import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { HttpError, newAuth } from '@/lib/auth_new';
import { MapConnectionsReport } from './MapConnectionsReport';

vi.mock('@/lib/auth_new', async importOriginal => ({
  ...await importOriginal<typeof import('@/lib/auth_new')>(),
  newAuth: { makeRequest: vi.fn() },
}));

afterEach(() => { cleanup(); vi.mocked(newAuth.makeRequest).mockReset(); });

const missing = { status: 'unknown', link_saved: false, last_sync_at: null };
const branch = (id: string, address: string, gis: string) => ({
  id, name: 'Кофейня', address, entity_group: 'client', network_name: 'Сеть', city: 'Пермь',
  maps: { yandex: missing, '2gis': { ...missing, status: gis }, google: missing, apple: missing },
});

it('matches the selected status to the selected maps provider and searches within branches', async () => {
  vi.mocked(newAuth.makeRequest).mockResolvedValue({ businesses: [branch('a', 'Ленина, 1', 'connected'), branch('b', 'Мира, 7', 'sync_error')] });
  render(<MapConnectionsReport />);
  await screen.findByRole('columnheader', { name: '2ГИС' });
  fireEvent.change(screen.getByRole('combobox', { name: 'Площадка' }), { target: { value: '2gis' } });
  fireEvent.change(screen.getByRole('combobox', { name: 'Статус' }), { target: { value: 'sync_error' } });
  expect(within(screen.getByRole('table')).getByRole('rowheader', { name: /Мира, 7/ })).toBeVisible();
  expect(within(screen.getByRole('table')).queryByRole('rowheader', { name: /Ленина, 1/ })).not.toBeInTheDocument();
  fireEvent.change(screen.getByRole('textbox', { name: 'Найти филиал' }), { target: { value: 'Ленина' } });
  expect(screen.getByRole('status')).toHaveTextContent('По этим условиям филиалов нет.');
});

it('clears the previous report if the administrator loses access on refresh', async () => {
  vi.mocked(newAuth.makeRequest)
    .mockResolvedValueOnce({ businesses: [branch('a', 'Ленина, 1', 'connected')] })
    .mockRejectedValueOnce(new HttpError('Forbidden', 403, 'forbidden'));
  render(<MapConnectionsReport />);
  await screen.findByRole('rowheader', { name: /Ленина, 1/ });
  fireEvent.click(screen.getByRole('button', { name: 'Обновить' }));
  expect(await screen.findByRole('alert')).toHaveTextContent('Не удалось загрузить отчёт');
  expect(screen.queryByRole('table')).not.toBeInTheDocument();
});
