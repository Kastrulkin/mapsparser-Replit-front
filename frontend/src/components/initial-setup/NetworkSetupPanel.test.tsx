import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { expect, it, vi } from 'vitest';
import { api } from '@/services/api';
import { NetworkSetupPanel } from './NetworkSetupPanel';
import { networkChatRequest } from './networkChatRequest';

vi.mock('@/services/api', () => ({ api: { get: vi.fn(), post: vi.fn() } }));
const blank = { name: 'Бисквит', can_manage: true, working: false, points: [], partners: [] };
const endpoint = '/operator/initial-setup/parent/network-points';
const links = Array.from({ length: 20 }, (_, index) => 'https://yandex.ru/maps/org/biscuit/' + (10000 + index));

it('keeps map groups and discovery in the network flow', () => {
  expect(networkChatRequest(links.join(' '))).toEqual({ action: 'preview', text: links.join('\n') });
  expect(networkChatRequest('Можешь поискать остальные точки сети?')).toEqual({ action: 'discover' });
  expect(networkChatRequest('Конкурент: ' + links[0])).toBeNull();
});

it('shows the two card providers under one address and opens the reviews from their own cabinet', async () => {
  const address = 'Орёл, улица Революции, 2';
  vi.mocked(api.get).mockResolvedValue({ data: { network: { ...blank, points: [{
    id: 'display-point', name: 'Бисквит', address, partners: 'ready', cards: [
      { point_id: 'yandex-cabinet', url: links[0], provider: 'yandex', status: 'ready', reviews: { status: 'ready', count: 3 } },
      { point_id: '2gis-cabinet', url: 'https://2gis.ru/orel/firm/42', provider: '2gis', status: 'ready' },
    ],
  }] } } });

  render(<MemoryRouter><NetworkSetupPanel businessId="parent" request={null} /></MemoryRouter>);
  expect(await screen.findByText('Карточки прочитаны · 2 из 2')).toBeVisible();
  expect(screen.getByText('Точки · 1')).toBeVisible();
  const recent = within(screen.getByRole('region', { name: 'Последние результаты' }));
  expect(recent.getAllByText(address)).toHaveLength(1);
  expect(recent.getByText(/Яндекс Карты · Карточка прочитана/)).toBeVisible();
  expect(recent.getByText('2ГИС · Карточка прочитана')).toBeVisible();
  fireEvent.click(screen.getByText('Показать точки · 1'));
  const element = screen.getByText('Бисквит · ' + address).closest('li');
  if (!element) throw new Error('Expected an address row');
  const row = within(element);
  expect(row.getByRole('link', { name: 'Яндекс Карты' })).toHaveAttribute('href', links[0]);
  expect(row.getByRole('link', { name: '2ГИС' })).toHaveAttribute('href', 'https://2gis.ru/orel/firm/42');
  expect(row.getByRole('link', { name: 'Открыть отзывы' })).toHaveAttribute('href', '/dashboard/card?tab=reviews&business_id=yandex-cabinet');
});

it('previews the whole list, confirms only usable rows and shows partnerships before point history', async () => {
  vi.mocked(api.get).mockResolvedValue({ data: { network: blank } });
  vi.mocked(api.post)
    .mockResolvedValueOnce({ data: { rows: [
      ...links.map((url, index) => ({ row: index + 1, name: '', address: '', status: 'new', links: [{ url, provider: 'yandex' }] })),
      { row: 21, name: '', address: '', status: 'invalid', links: [], note: 'Нужна прямая ссылка.' },
    ] } })
    .mockResolvedValueOnce({ data: { added: 20, network: { ...blank, points: [{
      id: 'point', name: 'Бисквит', partners: 'ready',
      cards: [
        { url: links[0], provider: 'yandex', status: 'ready', capture_method: 'registry', reviews: { status: 'partial', count: 14, total: 17 } },
        { url: 'https://2gis.ru/orel/firm/42', provider: '2gis', status: 'queued' },
      ],
    }] } } });

  render(<MemoryRouter><NetworkSetupPanel businessId="parent" request={{ action: 'preview', text: links.join('\n') }} /></MemoryRouter>);
  expect(await screen.findByText('Проверка списка · 21')).toBeVisible();
  expect(screen.getByRole('checkbox', { name: /Точка 21/ })).toBeDisabled();
  fireEvent.click(screen.getByRole('button', { name: 'Добавить и собрать данные · 20' }));
  await waitFor(() => expect(api.post).toHaveBeenLastCalledWith(endpoint, expect.objectContaining({
    action: 'apply', confirmed: true, selected: Array.from({ length: 20 }, (_, index) => index + 1),
    rows: links.map(url => ({ name: '', address: '', links: [url] })),
  })));
  expect(await screen.findByText('Сохранено отзывов · 14')).toBeVisible();
  expect(screen.getByText('Карточки прочитаны · 1 из 2')).toBeVisible();
  expect(screen.getByText('В очереди · 1')).toBeVisible();
  const recent = within(screen.getByRole('region', { name: 'Последние результаты' }));
  expect(recent.getByText(/Взяли данные из базы · Отзывов сохранено: 14 из 17/)).toBeVisible();
  const partnerships = screen.getByRole('region', { name: 'Партнёрства' });
  const points = screen.getByText('Показать точки · 1');
  expect(partnerships.compareDocumentPosition(points) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  expect(points.compareDocumentPosition(screen.getByText('Карточки прочитаны · 1 из 2')) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
});
