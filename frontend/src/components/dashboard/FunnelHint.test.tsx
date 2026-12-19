import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Outlet, Route, Routes } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { FunnelHint } from './FunnelHint';
import { AccountMapHintSettings } from '@/components/dashboard/DashboardHintPreferences';
import { HttpError, newAuth } from '@/lib/auth_new';

vi.mock('@/config/featureFlags', () => ({ featureFlags: { funnelHints: true } }));
vi.mock('@/i18n/LanguageContext.logic', async importOriginal => ({
  ...await importOriginal<typeof import('@/i18n/LanguageContext.logic')>(),
  useLanguage: () => ({ language: 'ru' }),
}));
vi.mock('@/lib/auth_new', async importOriginal => {
  const original = await importOriginal<typeof import('@/lib/auth_new')>();
  return { ...original, newAuth: { makeRequest: vi.fn() } };
});

const request = vi.mocked(newAuth.makeRequest);
const review = {
  kind: 'review_replies', stage: 'first_assignment', count: 2, version: 'r'.repeat(64),
};
const ready = { id: 'accepted', status: 'ready', revision: 1, offer: review };

function workspace(context: { currentBusinessId: string; demoMode?: boolean; controlScope?: { kind: string; id: string } }) {
  return <MemoryRouter initialEntries={['/reviews']}>
    <Routes>
      <Route element={<Outlet context={context} />}>
        <Route path="reviews" element={<FunnelHint surface="reviews" />} />
      </Route>
    </Routes>
  </MemoryRouter>;
}

beforeEach(() => { request.mockReset(); });
afterEach(cleanup);

describe('Contextual requests', () => {
  it('opens a preview and saves the approved work only after confirmation', async () => {
    request.mockResolvedValueOnce({ offer: review, orders: [], can_manage: false });
    request.mockResolvedValueOnce({ offer: null, orders: [ready], can_manage: false });
    render(workspace({ currentBusinessId: 'point' }));
    fireEvent.click(await screen.findByRole('button', { name: 'Посмотреть и поручить' }));
    expect(screen.getByRole('dialog')).toBeVisible();
    expect(screen.getByText('Отзывов к разбору · 2')).toBeVisible();
    expect(request).toHaveBeenCalledTimes(1);
    fireEvent.click(screen.getByRole('button', { name: 'Поручить LocalOS' }));
    expect(await screen.findByText('Поручение принято')).toBeVisible();
    expect(request).toHaveBeenLastCalledWith(
      '/operator/funnel-hints?business_id=point&surface=reviews',
      expect.objectContaining({ method: 'POST', body: JSON.stringify({ action: 'accept', kind: review.kind, version: review.version }) }),
    );
  });

  it('keeps an accepted request when profile suggestions are off', async () => {
    request.mockResolvedValue({ offer: null, orders: [ready], can_manage: false });
    render(workspace({ currentBusinessId: 'point' }));
    expect(await screen.findByText('Поручение принято')).toBeVisible();
    expect(screen.queryByRole('button', { name: 'Посмотреть и поручить' })).not.toBeInTheDocument();
  });

  it('snoozes a suggestion and offers to restore it without creating a request', async () => {
    const available = { offer: review, orders: [], can_manage: false };
    request.mockResolvedValueOnce(available).mockResolvedValueOnce({ ...available, offer: null }).mockResolvedValueOnce(available);
    render(workspace({ currentBusinessId: 'point' }));
    fireEvent.click(await screen.findByRole('button', { name: 'Позже' }));
    const undo = await screen.findByRole('button', { name: 'Вернуть подсказку' });
    expect(screen.getByRole('status')).toHaveTextContent('Напомним через неделю');
    fireEvent.click(undo);
    expect(await screen.findByRole('button', { name: 'Посмотреть и поручить' })).toBeVisible();
    expect(request).toHaveBeenLastCalledWith(
      '/operator/funnel-hints?business_id=point&surface=reviews',
      expect.objectContaining({ body: JSON.stringify({ action: 'restore', kind: review.kind, version: review.version }) }),
    );
    expect(screen.queryByText('Поручение принято')).not.toBeInTheDocument();
  });

  it('lets the owner compare plan prices without requesting a consultation', async () => {
    request.mockResolvedValueOnce({ offer: { ...review, kind: 'plan_consultation' }, orders: [], can_manage: false });
    render(workspace({ currentBusinessId: 'point' }));
    fireEvent.click(await screen.findByRole('button', { name: 'Посмотреть и поручить' }));
    expect(screen.getByRole('link', { name: 'Сравнить тарифы' }))
      .toHaveAttribute('href', '/dashboard/profile?section=subscription#subscription');
    expect(screen.getByRole('button', { name: 'Попросить подобрать тариф' })).toBeVisible();
    expect(request).toHaveBeenCalledTimes(1);
  });

  it('clears the obsolete preview when the approved evidence changes', async () => {
    request.mockResolvedValueOnce({ offer: review, orders: [], can_manage: false });
    request.mockRejectedValueOnce(new HttpError('Данные изменились. Откройте предложение ещё раз.', 409, 'conflict'));
    request.mockResolvedValueOnce({ offer: { ...review, count: 1 }, orders: [], can_manage: false });
    render(workspace({ currentBusinessId: 'point' }));
    fireEvent.click(await screen.findByRole('button', { name: 'Посмотреть и поручить' }));
    fireEvent.click(screen.getByRole('button', { name: 'Поручить LocalOS' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect(screen.getByRole('alert')).toHaveTextContent('Данные изменились');
  });

  it('clears the preview and previous requests if access is revoked during approval', async () => {
    request.mockResolvedValueOnce({ offer: review, orders: [ready], can_manage: false });
    request.mockRejectedValueOnce(new HttpError('Нет доступа к бизнесу.', 403, 'forbidden'));
    render(workspace({ currentBusinessId: 'point' }));
    fireEvent.click(await screen.findByRole('button', { name: 'Посмотреть и поручить' }));
    fireEvent.click(screen.getByRole('button', { name: 'Поручить LocalOS' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Нет доступа к бизнесу');
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(screen.queryByText('Поручение принято')).not.toBeInTheDocument();
  });

  it('does not fetch or show prompts outside a selected real business', () => {
    const { rerender } = render(workspace({ currentBusinessId: 'point', demoMode: true }));
    rerender(workspace({ currentBusinessId: 'point', controlScope: { kind: 'network', id: 'network' } }));
    expect(request).not.toHaveBeenCalled();
  });

  it('uses the account setting to disable all funnel suggestions', async () => {
    request.mockResolvedValueOnce({ preferences: { enabled: true, maps_enabled: true } });
    request.mockResolvedValueOnce({ preferences: { enabled: false, maps_enabled: true } });
    render(<AccountMapHintSettings ru jump={false} businessId="point" />);
    fireEvent.click(await screen.findByRole('checkbox', { name: 'Показывать подсказки LocalOS' }));
    await waitFor(() => expect(request).toHaveBeenLastCalledWith(
      '/operator/funnel-hints/preferences?business_id=point',
      expect.objectContaining({ method: 'POST', body: JSON.stringify({ enabled: false }) }),
    ));
    expect(screen.getByRole('checkbox', { name: 'Показывать подсказки LocalOS' })).not.toBeChecked();
    expect(screen.getByRole('checkbox', { name: 'Показывать подсказки в Картах' })).toBeDisabled();
  });
});


it('offers the same service comparison in Chat and Today when all reviews have answers', async () => {
  const result = { title: 'Оливер', address: 'Савушкина, 127', texts: 12, unanswered: 0, priority: 0,
    services: 3, changes: 1, confirmed_at: '2026-12-15T12:00:00Z', automatic: true };
  const report = { id: 'report', requires_report: true, result, offer: { kind: 'review_first_results' }, status: 'completed' };
  const service = { business_id: 'point', business_name: result.title, address: result.address,
    kind: 'update_yandex_services', version: 'a'.repeat(64), listing_url: 'https://yandex.ru/maps/org/123456/',
    changes: [{ id: 'edit', name: 'Стрижка', proposed: 'Стрижка с укладкой', before: '', after: 'С укладкой феном' }] };
  const state = { offer: null, orders: [report], can_manage: false };
  const accepted = { ...state, map_work: { offers: [], orders: [{ id: 'work', status: 'ready', revision: 1, offer: service }], can_manage: false } };
  request.mockResolvedValueOnce({ ...state, map_work: { offers: [service], orders: [], can_manage: false } })
    .mockResolvedValue(accepted);
  const scope = { currentBusinessId: 'point' };
  const page = render(<MemoryRouter><FunnelHint surface="progress" scope={scope} /></MemoryRouter>);
  const compare = await screen.findByRole('button', { name: 'Посмотреть изменения' });
  expect(screen.getByText('Проверили 12 отзывов. Все с ответами.')).toBeTruthy();
  expect(screen.queryByText('Посмотреть услуги')).toBeNull();
  fireEvent.click(compare);
  expect(screen.getByText('Стрижка с укладкой')).toBeTruthy();
  expect(request).toHaveBeenCalledTimes(1);
  fireEvent.click(screen.getByRole('button', { name: 'Поручить обновление' }));
  await screen.findByText('Обновление услуг на Яндекс Картах');
  expect(request.mock.calls[1][1]?.body).toEqual(JSON.stringify({
    action: 'report_map_work', report_id: 'report',
    request: { action: 'accept', business_id: 'point', kind: service.kind, version: service.version },
  }));
  page.rerender(<MemoryRouter><FunnelHint surface="today" scope={scope} /></MemoryRouter>);
  await screen.findByText('Обновление услуг на Яндекс Картах');
  expect(screen.queryByText('Обновим услуги на Яндекс Картах?')).toBeNull();
});


it('does not promise more replies than the location needs', async () => {
  const scope = { currentBusinessId: 'point' };
  const display = (key: string) => <MemoryRouter><FunnelHint surface="progress" scope={scope} refreshKey={key} /></MemoryRouter>;
  const offer = { kind: 'review_first_results', branch: 'Оливер', count: 1, remaining: 0, version: 'a'.repeat(64) };
  request.mockResolvedValueOnce({ offer, orders: [] }).mockResolvedValueOnce({ offer: { ...offer, remaining: 1 }, orders: [] });
  const page = render(display('none'));
  await screen.findByText(/Отзывов без ответа не нашли/);
  expect(screen.queryByText(/10 ответов/)).toBeNull();
  page.rerender(display('one'));
  await screen.findByText(/подготовим 1 ответ на отзыв\./);
});

it('shows the verified welcome result in Chat, suppresses the duplicate request and clears the old branch', async () => {
  request.mockReset();
  const summary = { working: false, unanswered: 34, drafts: 34, changes: 36, checked: 63, regional_checked: 63, related: 20 };
  const check = { id: 'check', business_id: 'a', status: 'completed', branch: { name: 'Оливер', city: 'Санкт-Петербург', address: 'Савушкина, 127' },
    result: { services: 63, reviews: 74, review_texts: 74, details_status: 'ready', analysis: summary } };
  request.mockImplementation(async path => {
    if (path.includes('funnel-hints')) return { orders: [], offer: { kind:'review_first_results', count:1, version:'v' } };
    if (path.includes('business_id=b')) return { registration_map_check: null };
    if (path.includes('preview=check')) return { registration_map_check: { ...check, result: { analysis: {
      ...summary, edits: [], replies: [{ id: 'draft', text: 'Отзыв', reply: 'Черновик без публикации' }] } } } };
    return { registration_map_check: check };
  });
  const chat = (id: string) => <MemoryRouter>
    <FunnelHint registrationChat surface="progress" scope={{ currentBusinessId: id }} />
  </MemoryRouter>;
  const page = render(chat('a'));
  fireEvent.click(await screen.findByRole('button',{ name:'Посмотреть результат' }));
  expect(await screen.findByText('Черновик без публикации')).toBeVisible();
  expect(screen.queryByText('Посмотреть и поручить')).toBeNull();
  expect(screen.queryByText('Выбрать все для публикации')).toBeNull();
  expect(request.mock.calls.every(([,options]) => !options?.method || options.method === 'GET')).toBe(true);
  page.rerender(chat('b'));
  expect(screen.queryByText('Черновик без публикации')).toBeNull();
  expect(screen.queryByText(/Оливер/)).toBeNull();
  expect(await screen.findByText('Посмотреть и поручить')).toBeVisible();
});


it('approves only selected welcome drafts in Chat and sends no request until explicit consent', async () => {
  const summary = { working: false, unanswered: 2, drafts: 2, changes: 1, checked: 63, regional_checked: 63, related: 20 };
  const check = { id: 'welcome', business_id: 'point', status: 'completed',
    branch: { name: 'Оливер', city: 'Санкт-Петербург', address: 'Савушкина, 127' },
    result: { services: 63, reviews: 74, review_texts: 74, details_status: 'ready', analysis: summary } };
  const approved: string[] = [];
  request.mockImplementation(async (path, options) => {
    if (options?.method === 'POST') approved.push(String(options.body));
    if (path.includes('funnel-hints')) return { orders: [], offer: null };
    if (path.includes('preview=welcome')) return { registration_map_check: { ...check, result: { analysis: {
      ...summary, edits: [{ key:'edit' }], publication: { version: 'v1', access: false, requested: false },
      replies: [{ id: 'one', text: 'Быстро', reply: 'Спасибо' }, { id: 'two', text: 'Долго', reply: 'Извините' }],
    } } } };
    return { registration_map_check: check };
  });
  render(<MemoryRouter><FunnelHint registrationChat surface="progress" scope={{ currentBusinessId: 'point' }} /></MemoryRouter>);
  fireEvent.click(await screen.findByRole('button', { name: 'Посмотреть результат' }));
  fireEvent.click(await screen.findByRole('checkbox', { name: 'Опубликовать ответ 2' }));
  fireEvent.click(screen.getByRole('button', { name: /Дать доступ для публикации/ }));
  expect(screen.queryByText('Быстро')).toBeNull();
  fireEvent.click(screen.getByRole('radio', { name: 'Могу подтвердить сейчас' }));
  expect(approved).toEqual([]);
  fireEvent.click(screen.getByRole('button', { name: 'Поручить публикацию · 1' }));
  await waitFor(() => expect(approved).toHaveLength(1));
  expect(JSON.parse(approved[0])).toEqual({ action: 'request_publication', kind: 'review_replies',
    registration_id: 'welcome', selected: ['two'], version: 'v1', confirmation: 'ready' });
});


it('offers a priority review only after the welcome data is ready and the drafts match the branch', async () => {
  const summary = { working: false, unanswered: 35, drafts: 35, changes: 36 };
  const check = { id: 'check', status: 'completed', business_id: 'point',
    branch: { name: 'Оливер', city: 'Санкт-Петербург', address: 'Савушкина, 127' },
    result: { details_status: 'ready', services: 63, review_texts: 75, analysis: summary } };
  const offer = { kind: 'review_first_results', branch: 'Оливер', remaining: 35, count: 1, version: 'live' };
  const commands: string[] = [];
  request.mockImplementation(async (url, options) => {
    if (!url.includes('funnel-hints')) return { registration_map_check: check };
    if (options?.method === 'POST') commands.push(String(options.body));
    return { orders: [], offer: commands.length ? null : offer };
  });
  render(<MemoryRouter><FunnelHint registrationChat surface="progress" scope={{ currentBusinessId: 'point' }} /></MemoryRouter>);
  fireEvent.click(await screen.findByRole('button', { name: 'Выбрать первые 10' }));
  expect(commands).toEqual([]);
  expect(screen.getByText(/На карте ничего не изменим/)).toBeVisible();
  fireEvent.click(screen.getByRole('button', { name: 'Поручить LocalOS' }));
  await waitFor(() => expect(commands).toHaveLength(1));
  expect(JSON.parse(commands[0])).toEqual({ action: 'accept', kind: offer.kind, version: offer.version });
});


it('replaces the welcome summary with a single completed report and keeps every draft open to trial users', async () => {
  const items = Array.from({ length: 35 }, (_, i) => ({ id: String(i), text: 'Отзыв ' + i, reply: 'Ответ на отзыв ' + i, rating: 5 }));
  const registration = { id: 'welcome', business_id: 'point', status: 'completed',
    result: { details_status: 'ready', reviews: 75, services: 63,
      analysis: { working: false, drafts: 35, unanswered: 35, changes: 56, edits: [], replies: items } } };
  const result = { title: 'Оливер', address: 'Савушкина, 127', confirmed_at: '2026-12-17T10:00:00Z',
    texts: 75, services: 63, changes: 56, unanswered: 35, priority: 4, automatic: true };
  request.mockImplementation(async path => path.includes('funnel-hints') ? {
    offer: null, orders: [{ id: 'done', status: 'completed', requires_report: true, result,
      offer: { kind: 'review_first_results' }, replies: { state: 'ready', items: items.slice(0, 10) } }],
  } : { registration_map_check: registration });
  render(<MemoryRouter><FunnelHint registrationChat surface="progress" scope={{ currentBusinessId: 'point' }} /></MemoryRouter>);
  const all = await screen.findByRole('button', { name: 'Все 35 ответов' });
  expect(screen.getByText('Сначала 10 из 35 готовых ответов')).toBeVisible();
  expect(screen.queryByRole('link', { name: 'Открыть отзывы без ответа' })).toBeNull();
  await waitFor(() => expect(screen.queryByText('Посмотреть результат')).toBeNull());
  fireEvent.click(all);
  expect(await screen.findByText('Ответ на отзыв 34')).toBeVisible();
  expect(request.mock.calls.every(([, init]) => !init?.method || init.method === 'GET')).toBe(true);
});

describe('Today price overview', () => {
  const prices = ['Укладка', 'Ламинирование', 'Массаж ног'];
  const quality = {
    prices, missing: [], search_titles: [], duplicates: [], durations: [],
    decisions: prices.map(name => ({ kind: 'price', names: [name], source: name, choice: null, price: '1 ₽' })),
  };
  const result = { title: 'Оливер', address: 'Савушкина, 127', services: 63, changes: 56, texts: 75,
    unanswered: 35, priority: 4, automatic: true, confirmed_at: '2026-12-17T12:00:00Z', price_quality: quality };
  const orders = [{ id: 'report', status: 'completed', requires_report: true, result,
    offer: { kind: 'review_first_results' }, replies: { state: 'ready', items: [{ id: 'one', reply: 'Спасибо', text: 'Отлично' }] } }];
  const view = (id: string) => <MemoryRouter><FunnelHint surface="today" scope={{ currentBusinessId: id }}
    history={<p>Проверили карточку вчера</p>} /></MemoryRouter>;

  it('shows a single price action and keeps secondary results accessible without saving anything', async () => {
    request.mockResolvedValue({ orders, enabled: true });
    render(view('location'));
    expect(await screen.findByRole('button', { name: 'Проверить цены' })).toBeVisible();
    expect(screen.getByText('Подготовили 56 правок для Яндекс Карт')).toBeVisible();
    expect(screen.queryByRole('textbox')).toBeNull();
    expect(screen.getByText('Проверили карточку вчера')).not.toBeVisible();
    fireEvent.click(screen.getByText('История работы'));
    expect(screen.getByText('Проверили карточку вчера')).toBeVisible();
    fireEvent.click(screen.getByText('Готов 1 ответ на отзыв'));
    expect(screen.getByRole('button', { name: 'Посмотреть ответы' })).toBeVisible();
    fireEvent.click(screen.getByRole('button', { name: 'Позже' }));
    expect(screen.getByRole('button', { name: 'Продолжить проверку прайса' })).toBeVisible();
    expect(request).toHaveBeenCalledTimes(1);
  });

  it('resets the price prompt for a different branch and respects disabled hints', async () => {
    request.mockResolvedValueOnce({ orders, enabled: true }).mockResolvedValueOnce({ orders, enabled: true })
      .mockResolvedValueOnce({ orders: [], enabled: false });
    const page = render(view('branch1'));
    fireEvent.click(await screen.findByRole('button', { name: 'Позже' }));
    page.rerender(view('branch2'));
    expect(await screen.findByRole('button', { name: 'Проверить цены' })).toBeVisible();
    page.rerender(view('branch3'));
    await waitFor(() => expect(request).toHaveBeenCalledTimes(3));
    expect(screen.queryByText(/В прайсе три цены/)).toBeNull();
  });
});

describe('Unified service price approval', () => {
  const offer = {
    kind: 'update_yandex_services', version: 'p'.repeat(64), business_id: 'point', registration_id: 'check',
    access_verified_at: '2026-12-17', business_name: 'Оливер', address: 'Савушкина, 127',
    listing_url: 'https://yandex.ru/maps/org/123456/',
    price_plan: { original: 3, total: 2, changed: 2, pending: 0, edits: 1, merges: 1, kept: 0, prices: 1, corrected: 1, durations: 0 },
    changes: [{ id: '1', proposed: 'Стрижка', name: 'Стрижка у метро', merged_names: ['Стрижка у метро', 'Стрижка рядом'],
      before: 'С укладкой', after: 'Стрижка с укладкой', price_before: '1000 ₽', price_after: '1000 ₽' },
    { id: '2', name: 'Уход', proposed: 'Уход', before: '', after: '', price_confirmed: true, price_before: '1 ₽', price_after: 'от 2500 ₽' }],
  };
  const report = { id: 'done', status: 'completed', requires_report: true, offer: { kind: 'review_first_results' },
    result: { title: 'Оливер', address: offer.address, texts: 2, unanswered: 1, services: 3, changes: 1,
      automatic: true, confirmed_at: '2026-12-17T12:00:00Z' },
    replies: { state: 'ready', items: [{ id: 'review', text: 'Отзыв', reply: 'Спасибо' }] } };
  const phase = (status?: string) => ({
    offer: null, orders: [report], map_work: { offers: status ? [] : [offer], can_manage: false,
      orders: status ? [{ id: 'work', offer, status, revision: 1,
        verified_at: status === 'completed' ? '2026-12-17T12:45:00Z' : undefined }] : [] },
  });

  it('requires a separate approval after comparison and sends only a version-scoped request', async () => {
    request.mockResolvedValueOnce(phase()).mockResolvedValue(phase('ready'));
    render(<MemoryRouter><FunnelHint surface="progress" scope={{ currentBusinessId: 'point' }} /></MemoryRouter>);
    fireEvent.click(await screen.findByRole('button', { name: 'Посмотреть готовый прайс' }));
    expect(screen.getByText(/1 ₽ → от 2500 ₽/)).toBeVisible();
    expect(screen.queryByRole('button', { name: 'Поручить обновление' })).toBeNull();
    fireEvent.change(screen.getByRole('searchbox'), { target: { value: 'Стрижка рядом' } });
    expect(screen.getByText('Показано 1 из 2')).toBeVisible();
    fireEvent.click(screen.getByRole('button', { name: 'К согласованию' }));
    expect(screen.queryByRole('radio')).toBeNull();
    expect(request).toHaveBeenCalledTimes(1);
    fireEvent.click(screen.getByRole('button', { name: 'Поручить обновление' }));
    expect(await screen.findByText(/Прайс передан команде/)).toBeVisible();
    expect(request.mock.calls[1][1]?.body).toBe(JSON.stringify({ action: 'report_map_work', report_id: 'done',
      request: { action: 'accept', business_id: 'point', kind: offer.kind, version: offer.version } }));
    expect(screen.queryByText(/Прайс обновлён/)).toBeNull();
    expect(screen.queryByText(/Следующий шаг · Ответы/)).toBeNull();
  });

  it('retains all verified branch drafts while SEO is running without restarting the report in Chat', async () => {
    const replies = Array.from({ length: 35 }, (_, i) => ({ id: String(i), text: 'Оценка ' + i, reply: 'Ответ ' + i }));
    const check = { id: 'check', business_id: 'point', status: 'completed',
      result: { details_status: 'ready', services: 3, review_texts: 35, analysis: { working: true, drafts: 35,
        unanswered: 35, changes: 1, edits: [{ key: 'old' }], replies } } };
    request.mockImplementation(async path => path.includes('funnel-hints') ? phase('completed') : { registration_map_check: check });
    render(<MemoryRouter><FunnelHint registrationChat surface="progress" scope={{ currentBusinessId: 'point' }} /></MemoryRouter>);
    fireEvent.click(await screen.findByRole('button', { name: 'Все 35 ответов' }));
    expect(await screen.findByText('Ответ 34')).toBeVisible();
    expect(screen.queryByText(/Правки услуг/)).toBeNull();
    expect(screen.queryByText(/Готовим разбор/)).toBeNull();
  });

  it('presents replies after verified completion, even with edit counts still in the original report', async () => {
    request.mockResolvedValue(phase('completed'));
    render(<MemoryRouter><FunnelHint surface="today" scope={{ currentBusinessId: 'point' }} /></MemoryRouter>);
    expect(await screen.findByText('Прайс обновлён на Яндекс Картах')).toBeVisible();
    expect(screen.getByText(/Следующий шаг · Ответы/)).toBeVisible();
    expect(screen.queryByRole('button', { name: 'Поручить обновление' })).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Посмотреть ответы' }));
    expect(screen.getByText('Спасибо')).toBeVisible();
    expect(request).toHaveBeenCalledTimes(1);
  });
});

describe('Follow-up after verified review replies', () => {
  function submitted() {
    const body = request.mock.calls[1][1]?.body;
    if (typeof body !== 'string') throw new Error('Expected a JSON command');
    return JSON.parse(body);
  }
  const receipt = { ...ready, status: 'completed', offer: { ...review, publication: true, count: 10 } };
  const result = {
    branch: 'Оливер', address: 'Савушкина, 127', latest: receipt.id, order_ids: [receipt.id],
    confirmed: 10, remaining: 25, url: 'https://yandex.ru/maps/org/123456/',
  };
  const items = Array.from({ length: 25 }, (_, n) => ({
    id: 'r' + (n + 11), text: 'Отзыв ' + (n + 11), reply: 'Текст ответа ' + (n + 11), rating: 5,
  }));
  const batch = { state: 'ready', version: 'remaining', items };
  const base = { offer: null, orders: [receipt], can_manage: false };
  const scope = { currentBusinessId: 'point' };
  const all = { ...result, remaining: 0, confirmed: 35, monitoring: 'available', version: 'settings', estimated_credits: 10 };

  it('lets the owner review the exact remaining texts and approve only the selected ones in Chat', async () => {
    request.mockResolvedValueOnce({ ...base, review_followup: { ...result, batch } })
      .mockResolvedValueOnce({ ...base, orders: [receipt, {
        ...ready, id: 'next', verified_count: 0, offer: { ...receipt.offer, count: 1 },
      }] });
    render(<MemoryRouter><FunnelHint surface="progress" compact scope={scope} /></MemoryRouter>);
    fireEvent.click(await screen.findByRole('button', { name: 'Посмотреть остальные 25' }));
    expect(screen.getAllByRole('button', { name: 'Скопировать' })).toHaveLength(25);
    fireEvent.click(screen.getByRole('checkbox', { name: 'Опубликовать ответ 25' }));
    fireEvent.click(screen.getByRole('button', { name: 'Проверить выбранные ответы · 1' }));
    expect(screen.getByText('Текст ответа 35')).toBeVisible();
    expect(screen.queryByText('Текст ответа 11')).toBeNull();
    expect(request).toHaveBeenCalledTimes(1);
    fireEvent.click(screen.getByRole('button', { name: 'Поручить публикацию · 1' }));
    expect(await screen.findByText(/0 из 1/)).toBeVisible();
    expect(submitted()).toEqual({
      action: 'request_publication', kind: 'review_replies', selected: ['r35'], remaining: true,
      version: 'remaining', confirmation: 'arrange',
    });
    expect(screen.queryByText(/Возьмём новые отзывы/)).toBeNull();
  });

  it('does not offer another publication during partial verification', async () => {
    request.mockResolvedValueOnce({ ...base, orders: [{ ...receipt, status: 'ready', verified_count: 7 }] });
    render(<MemoryRouter><FunnelHint surface="today" scope={scope} /></MemoryRouter>);
    expect(await screen.findByText(/Проверили на Яндекс Картах · 7 из 10/)).toBeVisible();
    expect(screen.getByRole('progressbar')).toHaveAttribute('value', '7');
    expect(screen.queryByText(/Посмотреть остальные|Включить регулярное|Опубликовано/)).toBeNull();
  });

  it('shows the schedule before opting in, then replaces the offer with the saved status', async () => {
    request.mockResolvedValueOnce({ ...base, review_followup: all })
      .mockResolvedValueOnce({ ...base, review_followup: { ...all, monitoring: 'enabled' } });
    render(<MemoryRouter><FunnelHint surface="today" scope={scope} /></MemoryRouter>);
    fireEvent.click(await screen.findByRole('button', { name: 'Включить регулярное ведение' }));
    expect(screen.getByText(/10 кредитов/)).toBeVisible();
    expect(screen.getByText(/останутся в черновиках/)).toBeVisible();
    expect(request).toHaveBeenCalledTimes(1);
    fireEvent.click(screen.getByRole('button', { name: 'Подтвердить и включить' }));
    expect(await screen.findByText('Регулярное ведение включено')).toBeVisible();
    expect(screen.queryByText('Включить регулярное ведение')).toBeNull();
    expect(submitted()).toEqual({
      action: 'enable_monitoring', kind: 'review_monitoring', followup: true, confirmed: true, version: 'settings',
    });
  });

  it('keeps the receipt without an offer when suggestions are off', async () => {
    request.mockResolvedValueOnce({ ...base, review_followup: all, enabled: false });
    render(<MemoryRouter><FunnelHint surface="progress" scope={scope} /></MemoryRouter>);
    expect(await screen.findByText('Опубликовано · 35 ответов')).toBeVisible();
    expect(screen.queryByText('Включить регулярное ведение')).toBeNull();
    expect(screen.queryByText('Позже')).toBeNull();
  });

  const completed = { state: 'completed', at: '2026-12-17T08:00:00Z', new: 0 };
  const checked = { ...all, monitoring: 'enabled', checks: [completed] };
  function welcomeSeries(stage: 'draft_generated' | 'edited' | 'approved' | 'batch') {
    const approved = stage === 'approved' || stage === 'batch';
    const topics = ['Укладка', 'Массаж головы', 'Мужская стрижка'].map((theme, index) => ({
      id: 'topic-' + index, theme, date: '2026-12-' + (22 + index * 3),
      ...(stage === 'batch' ? { status: 'draft_generated', text: theme + '\n\nТекст для проверки.' } : {}),
    }));
    return { ...base, review_followup: checked, publication: {
      id: 'proof', status: 'completed', text: 'Первая новость', branch: 'Оливер', address: 'Савушкина, 127',
      verified_at: '2026-12-18T09:00:00Z', listing_url: result.url, timezone: 'Europe/Moscow',
      plan: { id: 'plan', version: stage, start: '2026-12-19', end: '2027-01-01',
        remaining: stage === 'approved' ? topics.map(item => item.id) : [],
        items: [{ id: 'second', date: '2026-12-19', theme: 'Педикюр', primary: true,
          status: approved ? 'approved' : stage,
          text: stage === 'draft_generated' ? 'Педикюр\n\nВариант' : 'Педикюр\n\nПравка владельца' }, ...topics] },
    } };
  }

  it.each(['today', 'progress'] satisfies Array<'today' | 'progress'>)('reviews only the saved second text and explicitly requests the remaining drafts on %s', async surface => {
    request.mockResolvedValueOnce(welcomeSeries('draft_generated')).mockResolvedValueOnce(welcomeSeries('edited'))
      .mockResolvedValueOnce(welcomeSeries('approved')).mockResolvedValueOnce(welcomeSeries('batch'));
    render(<MemoryRouter><FunnelHint surface={surface} scope={scope} /></MemoryRouter>);
    expect(await screen.findByText('Подготовили вторую новость')).toBeVisible();
    expect(screen.queryByRole('button', { name: /Подготовить ещё/ })).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Посмотреть новость' }));
    expect(screen.getByRole('dialog')).toHaveTextContent('Савушкина, 127');
    expect(screen.getByRole('dialog')).toHaveTextContent('Ничего не опубликуем');
    fireEvent.click(screen.getByRole('button', { name: 'Изменить' }));
    const editor = screen.getByRole('textbox', { name: 'Текст новости' });
    fireEvent.change(editor, { target: { value: ' ' } });
    expect(screen.getByRole('button', { name: 'Сохранить правки' })).toBeDisabled();
    const text = 'Педикюр\n\nПравка владельца';
    fireEvent.change(editor, { target: { value: text } });
    fireEvent.click(screen.getByRole('button', { name: 'Сохранить правки' }));
    expect(await screen.findByText('Правки сохранены.')).toBeVisible();
    expect(submitted()).toMatchObject({ action: 'save_draft', version: 'draft_generated', confirmed: false, text });
    expect(screen.queryByRole('button', { name: 'Поручить публикацию' })).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Согласовать текст' }));
    const prepare = await screen.findByRole('button', { name: 'Подготовить ещё 3 новости' });
    expect(screen.getByText(/Без списания кредитов/)).toBeVisible();
    const command = { kind: 'listing_plan', id: 'proof', followup: true, confirmed: true };
    const approval = request.mock.calls[2][1]?.body;
    if (typeof approval !== 'string') throw new Error('Missing text approval');
    expect(JSON.parse(approval)).toEqual({ ...command, version: 'edited', action: 'approve_draft', item_id: 'second', text });
    fireEvent.click(prepare);
    expect(await screen.findByText('3 новости готовы к проверке')).toBeVisible();
    const body = request.mock.calls[3][1]?.body;
    if (typeof body !== 'string') throw new Error('Missing draft request');
    expect(JSON.parse(body)).toEqual({ ...command, version: 'approved', action: 'prepare_remaining',
      items: ['topic-0', 'topic-1', 'topic-2'] });
    expect(screen.getAllByRole('button', { name: /Черновик/ })).toHaveLength(3);
    expect(screen.queryByRole('button', { name: /Подготовить ещё/ })).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: /Педикюр.*Согласовано/ }));
    expect(screen.getByRole('dialog')).toHaveTextContent('Правка владельца');
    expect(screen.queryByRole('button', { name: 'Согласовать текст' })).toBeNull();
    expect(request).toHaveBeenCalledTimes(4);
  });

  it('retains the approval and hides the proactive batch when suggestions are disabled', async () => {
    request.mockResolvedValueOnce({ ...welcomeSeries('approved'), enabled: false });
    render(<MemoryRouter><FunnelHint surface="today" scope={scope} /></MemoryRouter>);
    expect(await screen.findByRole('button', { name: /Педикюр.*Согласовано/ })).toBeVisible();
    expect(screen.queryByRole('button', { name: /Подготовить ещё/ })).toBeNull();
  });

  it('requires another preview when the other page has edited the same news', async () => {
    request.mockResolvedValueOnce(welcomeSeries('draft_generated'))
      .mockRejectedValueOnce(new HttpError('План изменился.', 409, 'conflict'))
      .mockResolvedValueOnce(welcomeSeries('edited'));
    render(<MemoryRouter><FunnelHint surface="progress" scope={scope} /></MemoryRouter>);
    fireEvent.click(await screen.findByRole('button', { name: 'Посмотреть новость' }));
    fireEvent.click(screen.getByRole('button', { name: 'Согласовать текст' }));
    expect(await screen.findByText(/Новость изменилась/)).toBeVisible();
    expect(screen.queryByRole('button', { name: 'Согласовать текст' })).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Вернуться к плану' }));
    fireEvent.click(await screen.findByRole('button', { name: 'Посмотреть новость' }));
    expect(screen.getByRole('dialog')).toHaveTextContent('Правка владельца');
    expect(screen.getByRole('button', { name: 'Согласовать текст' })).toBeEnabled();
    expect(request).toHaveBeenCalledTimes(3);
  });
  const news = { kind: 'prepare_publication', followup: true, draft_id: 'same-draft', platform: 'yandex_maps',
    preview: 'Детская стрижка\n\nЧто рассказать мастеру перед первым визитом', version: 'n'.repeat(64), count: 1 };

  it.each([
    { surface: 'progress', compact: false },
    { surface: 'progress', compact: true },
    { surface: 'today', compact: false },
  ] satisfies Array<{ surface: 'progress' | 'today'; compact: boolean }>)('opens the same draft on $surface (compact $compact) without publishing', async ({ surface, compact }) => {
    request.mockResolvedValueOnce({ ...base, review_followup: checked, offer: news });
    render(<MemoryRouter><FunnelHint surface={surface} compact={compact} scope={scope} /></MemoryRouter>);
    expect(await screen.findByRole('heading', { name: 'Опубликовали 35 ответов на отзывы' })).toBeVisible();
    expect(screen.getByText('Новых отзывов нет')).toBeVisible();
    expect(screen.getByRole('heading', { name: 'Детская стрижка' })).toBeVisible();
    const excerpt = screen.getByText('Что рассказать мастеру перед первым визитом');
    expect(excerpt).toBeVisible();
    expect(excerpt).toHaveClass(surface === 'progress' ? 'line-clamp-2' : 'line-clamp-3');
    const more = screen.getByRole('button', { name: 'Подробнее' });
    expect(more).toHaveAttribute('aria-expanded', 'false');
    const checkedAt = screen.getByText(/проверили Яндекс Карты/i);
    if (surface === 'progress') expect(checkedAt).not.toBeVisible();
    else expect(checkedAt).toBeVisible();
    fireEvent.click(more);
    expect(checkedAt).toBeVisible();
    expect(screen.getByText('Регулярное ведение включено')).toBeVisible();
    fireEvent.click(more);
    expect(screen.getByText('История работы')).toBeVisible();
    fireEvent.click(screen.getByRole('button', { name: 'Посмотреть новость' }));
    expect(screen.getByRole('dialog')).toHaveTextContent('Что рассказать мастеру перед первым визитом');
    expect(screen.getByRole('button', { name: 'Скопировать текст' })).toBeEnabled();
    expect(screen.queryByRole('button', { name: /Поручить|Опубликовать/ })).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Закрыть просмотр' }));
    expect(request).toHaveBeenCalledTimes(1);
  });

  it('edits locally in Chat and sends only the reviewed text and chosen access option', async () => {
    const draft = { ...news, branch: 'Оливер', address: 'Савушкина, 127', access: false };
    const text = 'Детская стрижка. Принесите фото любимой причёски.';
    request.mockResolvedValueOnce({ ...base, review_followup: checked, offer: draft })
      .mockResolvedValueOnce({ ...base, review_followup: checked, publication: { ...draft, text, status: 'ready', confirmation: 'self' } });
    render(<MemoryRouter><FunnelHint surface="progress" compact scope={scope} /></MemoryRouter>);
    fireEvent.click(await screen.findByRole('button', { name: 'Посмотреть новость' }));
    fireEvent.click(screen.getByRole('button', { name: 'Изменить' }));
    const editor = screen.getByRole('textbox', { name: 'Текст новости' });
    fireEvent.change(editor, { target: { value: ' ' } });
    expect(screen.getByRole('button', { name: 'Посмотреть результат' })).toBeDisabled();
    fireEvent.change(editor, { target: { value: text } });
    fireEvent.click(screen.getByRole('button', { name: 'Посмотреть результат' }));
    fireEvent.click(screen.getByRole('button', { name: 'Согласовать текст' }));
    expect(screen.getByRole('dialog')).toHaveTextContent('Савушкина, 127');
    fireEvent.click(screen.getByLabelText('Добавлю представителя сам'));
    expect(request).toHaveBeenCalledTimes(1);
    fireEvent.click(screen.getByRole('button', { name: 'Поручить публикацию' }));
    expect(await screen.findByText('Поручение принято. Ждём доступ к карточке')).toBeVisible();
    const body = request.mock.calls[1][1]?.body;
    if (typeof body !== 'string') throw new Error('Missing approval');
    expect(JSON.parse(body)).toEqual({ action: 'request_publication', confirmed: true,
      followup: true, version: news.version, kind: news.kind, text, confirmation: 'self' });
    expect(screen.queryByText(/контент-план на две недели/i)).toBeNull();
  });

  it.each(['today', 'progress'] satisfies Array<'today' | 'progress'>)('shares verified drafts and links to the exact plan on %s', async surface => {
    const publication = { text: news.preview, branch: 'Оливер', status: 'completed', verified_at: '2026-12-18T12:20:56.595181', timezone: 'Europe/Moscow',
      listing_url: 'https://yandex.ru/maps/org/123456/', plan: { start: '2026-12-19', end: '2027-01-01', id: 'new-plan',
        items: [{ id: 'first', date: '2026-12-19', theme: 'Как подготовиться' }, { id: 'second', date: '2026-12-23', theme: 'Как выбрать услугу' }] } };
    request.mockResolvedValueOnce({ ...base, enabled: false, publication, review_followup: checked });
    const paid = { ...scope, currentBusiness: { id: 'point', subscription_status: 'active', subscription_tier: 'starter' } };
    render(<MemoryRouter><FunnelHint surface={surface} scope={paid} /></MemoryRouter>);
    expect(await screen.findByText('Новость опубликована на Яндекс Картах')).toBeVisible();
    expect(screen.getByText(/18 декабря.*15:20/)).toBeVisible();
    expect(screen.queryByText('Как выбрать услугу')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Посмотреть темы' }));
    expect(screen.getByText('Как выбрать услугу')).toBeVisible();
    expect(screen.getByRole('link', { name: 'Открыть план в Контенте' })).toHaveAttribute('href', '/dashboard/content?section=calendar&plan_id=new-plan&business_id=point');
    expect(screen.queryByText('Посмотреть тарифы')).toBeNull();
    expect(request).toHaveBeenCalledTimes(1);
  });

  it.each(['today', 'progress'] satisfies Array<'today' | 'progress'>)('keeps topics free and distinguishes a missing plan from a role restriction on %s', async surface => {
    const publication = { text: news.preview, branch: 'Оливер', status: 'completed', verified_at: '2026-12-18T21:20:00+00:00', timezone: 'Asia/Kathmandu',
      plan: { id: 'new-plan', start: '2026-12-19', end: '2027-01-01',
        items: [{ id: 'one', date: '2026-12-19', theme: 'Бесплатная тема' }, { id: 'two', date: '2026-12-23', theme: 'Ещё одна тема' }] } };
    request.mockResolvedValueOnce({ ...base, publication, review_followup: { ...checked, timezone: 'Asia/Kathmandu' } });
    const page = (active: boolean, admin = false, id = 'point') => <MemoryRouter><FunnelHint surface={surface}
      scope={{ ...scope, user: { is_superadmin: admin }, currentBusiness: { id, subscription_access: {
        tier: 'starter', tier_name: 'Старт', status: active ? 'active' : 'inactive', active, capabilities: [],
      } } }} /></MemoryRouter>;
    const { rerender } = render(page(false));
    expect(await screen.findByText(/19 декабря.*03:05/)).toBeVisible();
    expect(screen.queryByText('Посмотреть тарифы')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Посмотреть темы' }));
    expect(screen.getByText('Ещё одна тема')).toBeVisible();
    expect(screen.getByText(/нужен активный тариф/)).toBeVisible();
    expect(screen.queryByText('Открыть план в Контенте')).toBeNull();
    const link = new URL(screen.getByRole('link', { name: 'Посмотреть тарифы' }).getAttribute('href') || '', 'https://localos.pro');
    expect(link.pathname + link.hash).toBe('/dashboard/profile#subscription');
    expect(link.searchParams.get('business_id')).toBe('point');
    expect(link.searchParams.get('return_to')).toBe('/dashboard/content?section=calendar&plan_id=new-plan&business_id=point');
    rerender(page(true));
    expect(screen.getByText(/попросите владельца/)).toBeVisible();
    expect(screen.queryByText('Посмотреть тарифы')).toBeNull();
    rerender(page(true, true));
    expect(screen.getByText('Открыть план в Контенте')).toBeVisible();
    rerender(page(false, false, 'another'));
    expect(screen.queryByText('Посмотреть тарифы')).toBeNull();
    expect(screen.queryByText('Открыть план в Контенте')).toBeNull();
    expect(request).toHaveBeenCalledTimes(1);
  });

  it('does not make an older total the headline when the check found new reviews', async () => {
    request.mockResolvedValueOnce({ ...base, review_followup: { ...checked, remaining: 2, checks: [{ ...completed, new: 2 }] } });
    render(<MemoryRouter><FunnelHint surface="today" scope={scope} /></MemoryRouter>);
    expect(await screen.findByRole('heading', { name: 'Нашли 2 новых отзыва' })).toBeVisible();
    expect(screen.queryByRole('heading', { name: /Опубликовали/ })).toBeNull();
    expect(screen.queryByText('Новых отзывов нет')).toBeNull();
  });

  it('keeps a failed check distinct from an empty successful check with hints off', async () => {
    request.mockResolvedValueOnce({ ...base, enabled: false, orders: [], review_followup: { ...checked,
      confirmed: 0, checks: [{ state: 'failed', at: '2026-12-18T08:00:00Z' }, completed] } });
    render(<MemoryRouter><FunnelHint surface="today" scope={scope} /></MemoryRouter>);
    expect(await screen.findByText('Не удалось проверить отзывы')).toBeVisible();
    expect(screen.getByText(/Последняя успешная проверка/)).toBeVisible();
    expect(screen.getByRole('link', { name: 'Открыть отзывы' })).toHaveAttribute('href', expect.stringContaining('business_id=point'));
    expect(screen.queryByRole('heading', { name: /Новых отзывов нет|Опубликовано/ })).toBeNull();
    expect(screen.queryByRole('button', { name: 'Посмотреть новость' })).toBeNull();
  });

  it('keeps the saved post accessible below an urgent Today task', async () => {
    request.mockResolvedValueOnce({ ...base, review_followup: checked, offer: news });
    render(<MemoryRouter><FunnelHint surface="today" attention suppressOffer scope={scope} /></MemoryRouter>);
    expect(await screen.findByText('Новых отзывов нет')).toBeVisible();
    fireEvent.click(screen.getByRole('button', { name: 'Посмотреть новость' }));
    expect(screen.getByRole('dialog')).toHaveTextContent('Что рассказать мастеру перед первым визитом');
    expect(request).toHaveBeenCalledTimes(1);
  });

  it('respects disabled suggestions when an urgent task and a draft coexist', async () => {
    request.mockResolvedValueOnce({ ...base, enabled: false, review_followup: checked, offer: news });
    render(<MemoryRouter><FunnelHint surface="today" attention suppressOffer scope={scope} /></MemoryRouter>);
    expect(await screen.findByText('Новых отзывов нет')).toBeVisible();
    expect(screen.queryByRole('button', { name: 'Посмотреть новость' })).toBeNull();
  });

  it('shows a new draft instead of selling an active service again', async () => {
    request.mockResolvedValueOnce({ ...base, review_followup: { ...result, confirmed: 35, remaining: 1,
      recurring: true, batch: { ...batch, items: items.slice(0, 1) } } });
    render(<MemoryRouter><FunnelHint surface="today" scope={scope} /></MemoryRouter>);
    expect(await screen.findByText('Подготовили ответ на новый отзыв')).toBeVisible();
    expect(screen.queryByText('Включить регулярное ведение')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Посмотреть ответ' }));
    expect(screen.getAllByRole('checkbox')).toHaveLength(1);
    expect(screen.getByRole('checkbox')).not.toBeChecked();
    expect(screen.getByRole('button', { name: 'Проверить ответ' })).toBeDisabled();
  });
});
