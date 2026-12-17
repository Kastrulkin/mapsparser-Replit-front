import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, expect, it, vi } from 'vitest';
import { FirstListingReport } from './FirstListingReport';
import type { PriceQuality } from './PriceListQuality';

const api = vi.hoisted(() => ({ get: vi.fn(), post: vi.fn() }));
vi.mock('@/services/api', () => ({ api }));
afterEach(() => { cleanup(); vi.resetAllMocks(); });

const changed = vi.fn();
function response(revision: number, canEdit = true) {
  return { data: { available: true, setup: {
    business_id: 'branch', revision, can_edit: canEdit, sources: [], services: [], seo_prepared: true,
  } } };
}

function today(choice: number | 'later' | null, confirmed = true) {
  const quality: PriceQuality = {
    duplicates: [['Детская стрижка у метро', 'Детская стрижка на Садовой']],
    prices: ['Ламинирование волос'], missing: [], search_titles: [],
    durations: [{ name: 'Общий массаж', minutes: [90, 120], key: 'massage', source: 'source', choice }],
  };
  return <MemoryRouter><FirstListingReport report={{
    automatic: true, title: 'Оливер', address: 'Савушкина, 127', texts: 0, priority: 0, unanswered: 0,
    services: 63, changes: typeof choice === 'number' ? 57 : 56, price_quality: quality,
  }} business="branch" ru confirmedAt={confirmed ? '2026-12-17T12:00:00Z' : undefined} onServicesChanged={changed} /></MemoryRouter>;
}

it('keeps the original tariff list, defers the question and uses the new revision after another tab answers', async () => {
  api.get.mockResolvedValueOnce(response(14)).mockResolvedValueOnce(response(15)).mockResolvedValueOnce(response(16));
  api.post.mockResolvedValueOnce(response(15)).mockResolvedValueOnce(response(17));
  const view = render(today(null));
  expect(screen.getByText(/Подготовили 56 правок/)).toBeTruthy();
  fireEvent.click(screen.getByText(/Возможные дубли — 1 пара · 1 цена по 1 ₽/));
  expect(screen.getByText('Детская стрижка у метро · Детская стрижка на Садовой')).toBeTruthy();
  expect(screen.getByText('Ламинирование волос')).toBeTruthy();
  fireEvent.click(await screen.findByRole('button', { name: 'Уточню позже' }));
  await waitFor(() => expect(changed).toHaveBeenCalledTimes(1));
  expect(api.post).toHaveBeenCalledWith('/operator/initial-setup/branch', {
    action: 'service_duration', key: 'massage', choice: 'later', source: 'source', revision: 14,
  });
  view.rerender(today('later'));
  await screen.findByRole('button', { name: 'Уточнить' });
  expect(screen.queryByText('Сколько длится общий массаж?')).toBeNull();
  view.rerender(today(90));
  expect(screen.getByText(/Подготовили 57 правок/)).toBeTruthy();
  expect(screen.getByText('Общий массаж · 90 минут в черновике')).toBeTruthy();
  fireEvent.click(await screen.findByRole('button', { name: 'Изменить' }));
  fireEvent.click(screen.getByRole('button', { name: '2 часа' }));
  await waitFor(() => expect(changed).toHaveBeenCalledTimes(2));
  expect(api.post).toHaveBeenLastCalledWith('/operator/initial-setup/branch', {
    action: 'service_duration', key: 'massage', choice: 120, source: 'source', revision: 16,
  });
});

it('keeps the question out of previews and prevents writes by a reader', async () => {
  api.get.mockResolvedValue(response(14, false));
  const view = render(today(null, false));
  expect(screen.queryByLabelText('Проверка прайса')).toBeNull();
  expect(api.get).not.toHaveBeenCalled();
  view.rerender(today(null));
  await screen.findByText('Для ответа нужен доступ к настройкам филиала.');
  expect(screen.queryByRole('button', { name: '90 минут' })).toBeNull();
  expect(api.post).not.toHaveBeenCalled();
});
