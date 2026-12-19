import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, expect, it, vi } from 'vitest';
import { FirstListingReport } from './FirstListingReport';
import { PriceListQuality, type PriceQuality } from './PriceListQuality';
import { TodayPriceReview } from './TodayPriceReview';
import { listingNextStep } from './listingNextStep';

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


const menu: PriceQuality = {
  duplicates: [['Стрижка на Садовой', 'Стрижка у метро Парк']], prices: ['Укладка'], missing: [],
  search_titles: [], durations: [{ key: 'm', name: 'Массаж', source: 'third', minutes: [90, 120], choice: null }],
  decisions: [
    { kind: 'duplicate', names: ['Стрижка на Садовой', 'Стрижка у метро Парк'], title: 'Стрижка', source: 'first', choice: null },
    { kind: 'price', names: ['Укладка'], price: '1 ₽', source: 'second', choice: null },
  ],
};

it('orders active commitments, prices and prepared work the same way on Today and Chat', () => {
  const pending = { quality: menu, changes: 12, replies: 10 };
  expect(listingNextStep({ ...pending, blocked: true, working: true })).toBe('attention');
  expect(listingNextStep({ ...pending, working: true })).toBe('tracking');
  expect(listingNextStep(pending)).toBe('price');
  expect(listingNextStep({ ...pending, hints: false })).toBe('services');
  expect(listingNextStep({ replies: 10 })).toBe('replies');
  expect(listingNextStep({})).toBe('summary');
});

it('handles one decision per step and rejects malformed amounts before sending', async () => {
  api.get.mockResolvedValueOnce(response(3)).mockResolvedValueOnce(response(4)).mockResolvedValueOnce(response(5));
  api.post.mockResolvedValueOnce(response(4)).mockResolvedValueOnce(response(5));
  const display = (quality: PriceQuality, quiet = false) => <PriceListQuality business="branch" quality={quality} ru onChanged={changed} quiet={quiet} />;
  const view = render(display(menu));
  const input = await screen.findByRole('textbox', { name: 'Стоимость в рублях' });
  expect(screen.queryByRole('button', { name: '90 минут' })).toBeNull();
  const submit = screen.getByRole('button', { name: 'Сохранить цену в черновике' });
  for (const value of ['0', '1 ₽', '1,00', '999 999 999', '1500 USD']) {
    fireEvent.change(input, { target: { value } });
    fireEvent.click(submit);
    expect(input).toHaveFocus();
    expect(screen.getByRole('alert')).toBeVisible();
    expect(api.post).not.toHaveBeenCalled();
  }
  fireEvent.change(input, { target: { value: 'от 2500' } });
  expect(screen.queryByRole('alert')).toBeNull();
  fireEvent.click(submit);
  await waitFor(() => expect(changed).toHaveBeenCalledTimes(1));
  expect(api.post).toHaveBeenLastCalledWith('/operator/initial-setup/branch', {
    action: 'price_decision', revision: 3, source: 'second', choice: 'price', amount: 'от 2500',
  });
  const priced: PriceQuality = { ...menu, decisions: menu.decisions?.map(item =>
    item.kind === 'price' ? { ...item, choice: 'price', amount: 'от 2500 ₽' } : item) };
  view.rerender(display(priced));
  expect(await screen.findByRole('button', { name: 'Оставить отдельно' })).toBeVisible();
  expect(screen.getByText(/разные поисковые запросы/)).toBeVisible();
  fireEvent.click(screen.getByRole('button', { name: 'Объединить в черновике' }));
  await waitFor(() => expect(changed).toHaveBeenCalledTimes(2));
  expect(api.post).toHaveBeenLastCalledWith('/operator/initial-setup/branch', {
    action: 'price_decision', revision: 4, source: 'first', choice: 'merge',
  });
  const merged: PriceQuality = { ...priced, decisions: priced.decisions?.map(item => item.kind === 'duplicate' ? { ...item, choice: 'merge' } : item) };
  view.rerender(display(merged));
  expect(await screen.findByRole('button', { name: '90 минут' })).toBeVisible();
  fireEvent.click(screen.getByText(/Возможные дубли/));
  expect(screen.getByText('1 ₽ → от 2500 ₽')).toBeVisible();
  view.rerender(display(merged, true));
  expect(screen.queryByRole('button', { name: '90 минут' })).toBeNull();
  expect(screen.getByText('1 ₽ → от 2500 ₽')).toBeVisible();
});

it('opens price questions only on request and keeps postponing separate from a price decision', async () => {
  api.get.mockResolvedValueOnce(response(3));
  render(<MemoryRouter><TodayPriceReview quality={menu} ru business="branch" onChanged={changed} /></MemoryRouter>);
  expect(screen.getByRole('heading', { name: 'В прайсе одна цена по 1 ₽' })).toBeVisible();
  fireEvent.click(screen.getByRole('button', { name: 'Позже' }));
  expect(api.get).not.toHaveBeenCalled();
  fireEvent.click(screen.getByRole('button', { name: 'Продолжить проверку прайса' }));
  expect(await screen.findByRole('textbox', { name: 'Стоимость в рублях' })).toBeVisible();
  expect(api.post).not.toHaveBeenCalled();
});
