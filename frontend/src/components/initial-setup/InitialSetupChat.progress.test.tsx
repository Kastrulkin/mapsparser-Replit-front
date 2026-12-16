import '@testing-library/jest-dom/vitest';
import { fireEvent, render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, expect, it, vi } from 'vitest';
import { newAuth } from '@/lib/auth_new';
import { api } from '@/services/api';
import { LanguageProvider } from '@/i18n/LanguageContext';
import { OperatorWorkspace } from '@/pages/dashboard/OperatorPage';
import { InitialSetupChat } from '@/components/initial-setup/InitialBusinessSetup';

type SetupProps = Parameters<typeof InitialSetupChat>[0]['setup'];
type State = NonNullable<SetupProps['state']>;

vi.mock('@/config/featureFlags', () => ({ featureFlags: { funnelHints: true } }));
vi.mock('@/lib/auth_new', async importOriginal => ({
  ...await importOriginal<typeof import('@/lib/auth_new')>(), newAuth: { makeRequest: vi.fn() },
}));
vi.mock('@/services/api', () => ({ api: { get: vi.fn(), post: vi.fn() } }));

const maps = { step: 'maps', can_edit: true, can_plan: true, viewer_is_owner: true, facts_version: 'v1', facts: [] };
beforeEach(() => {
  vi.resetAllMocks();
  vi.mocked(api.get).mockResolvedValue({ data: maps });
});

const card: State['sources'][number] = {
  key: 'map', kind: 'map', provider: 'yandex', status: 'ready', competitor: false,
  url: 'https://yandex.ru/maps/org/example/42', name: 'Проверочный кабинет', service_count: 60,
};
const term: State['services'][number]['keywords'][number] = {
  text: 'кузовной ремонт', source: 'Wordstat', views: 100, dated: '',
};
const base: State = {
  business_id: 'check', revision: 1, can_edit: true, origin: 'staff', provisional: false,
  profile: { name: 'Проверочный кабинет' }, sources: [card], services: [], seo_dirty: true, seo_prepared: false,
  saved: false, started: true, category_keywords: [], facts: [], profile_choices: [], comparisons: [], activity: [],
};

const pending = (state: State, send = vi.fn(async () => true)) => <MemoryRouter><InitialSetupChat isStaff={false} onExit={vi.fn()} setup={{
  state, available: true, canEdit: true, busy: false, loading: false, error: '', notice: '', reading: false,
  send, refresh: vi.fn(async () => {}),
}} /></MemoryRouter>;

it('retains the map result as the progress moves from SEO to partner search and completion', () => {
  const view = render(pending({ ...base, draft_status: 'running' }));
  expect(screen.getByText('Проверочный кабинет · 60 услуг')).toBeVisible();
  expect(screen.getByText(/Подбираем запросы для услуг/)).toBeVisible();

  const ready: State = {
    ...base, revision: 2, seo_dirty: false, seo_prepared: true, draft_ready: true,
    services: [{ key: 'service', original: 'Кузовной ремонт', description: '', proposed: 'Кузовной ремонт',
      proposed_description: 'Описание услуги', keywords: [term, { ...term, text: 'ремонт кузова', source: 'Тема из каталога', views: null }] }],
    opportunities: { status: 'running', phase: 'map', has_location: true, partner_count: 0, creator_count: 0,
      gap_reported: false, map_search_failed: false, map_search_started: true, map_search_budget_used: false },
  };
  view.rerender(pending(ready));
  expect(screen.getByText('Проверочный кабинет · 60 услуг')).toBeVisible();
  expect(screen.getByText('1 запрос')).toBeVisible();
  expect(screen.getByText(/Ещё 1 тема для проверки/)).toBeVisible();
  expect(screen.getByRole('button', { name: 'Показать варианты услуг' })).toBeVisible();
  expect(screen.getByText('Ищем партнёров на карте в радиусе 2 км…')).toBeVisible();

  view.rerender(pending({ ...ready, saved: true, opportunities: {
    status: 'ready', has_location: true, city: 'Ижевск', partner_count: 0, creator_count: 0,
    gap_reported: true, map_search_failed: false, map_search_started: false, map_search_budget_used: true,
  } }));
  expect(screen.getByText(/Резервный поиск на картах исчерпал лимит/)).toBeVisible();
  expect(screen.getByText('Начали подбор блогеров · Ижевск')).toBeVisible();
  expect(screen.getByText('Подбор может занять время. Часть работы делаем вручную.')).toBeVisible();
  expect(screen.queryByText(/Срочная задача для суперадмина/)).not.toBeInTheDocument();
  expect(screen.queryByRole('link', {name: 'Открыть задачу'})).not.toBeInTheDocument();

  view.rerender(pending({ ...ready, saved: true, opportunities: {
    status: 'ready', has_location: true, city: 'Ижевск', partner_count: 0, creator_count: 0,
    gap_reported: true, map_search_failed: false, map_search_started: false, map_search_budget_used: true,
    gap_task: {id: 'task-ij', business_id: 'assigned-workspace', status: 'ready', search_available: false},
  } }));
  expect(screen.getByText('Начали подбор блогеров · Ижевск')).toBeVisible();
  expect(screen.getByText('Подбор может занять время. Часть работы делаем вручную.')).toBeVisible();
  expect(screen.queryByText(/Срочная задача для суперадмина/)).not.toBeInTheDocument();
  expect(screen.queryByRole('link', {name: 'Открыть задачу'})).not.toBeInTheDocument();
  expect(screen.getByText('1 запрос')).toBeVisible();
  expect(screen.getByText('Кабинет сохранён.')).toBeVisible();
});

it('describes the current registration phase once, then shows a single service name', async () => {
  const view = render(<MemoryRouter><LanguageProvider><InitialSetupChat businessId="check" isStaff={false} onExit={vi.fn()} setup={{
    state: { ...base, sources: [{ ...card, review_import: { status: 'running' } }] },
    available: true, canEdit: true, busy: false, loading: false, error: '', notice: '', reading: true,
    send: vi.fn(async () => true), refresh: vi.fn(async () => {}),
    registrationCheck: {
      id: 'map-check', business_id: 'check', status: 'completed', updated_at: '2026-12-14T12:00:00Z',
      listing_url: card.url, result: { reviews: 74, review_texts: 74, details_status: 'running' },
    },
  }} /></LanguageProvider></MemoryRouter>);
  expect(await screen.findByText('Загружаем услуги с Яндекс Карт.')).toBeVisible();
  expect(screen.queryByText(/Загружаем отзывы с Яндекс/)).not.toBeInTheDocument();
  view.rerender(pending({ ...base, seo_dirty: false, seo_prepared: true, draft_ready: true,
    services: [{ key: 'hair', original: 'Стрижка', description: '', proposed: 'Стрижка',
      proposed_description: 'Стрижка — Оливер, Санкт-Петербург.', keywords: [term] }],
  }));
  expect(screen.getByText('Предлагаем · Стрижка — Оливер, Санкт-Петербург.')).toBeVisible();
});

it('shows imported texts separately from the public counter in chat', async () => {
  render(<MemoryRouter><LanguageProvider><InitialSetupChat businessId="check" isStaff={false} onExit={vi.fn()} setup={{
    state: null, available: true, canEdit: true, busy: false, loading: false, error: '', notice: '', reading: false,
    send: vi.fn(async () => true), refresh: vi.fn(async () => {}),
    registrationCheck: {
      id: 'map-check', business_id: 'check', status: 'completed', updated_at: '2026-12-14T12:00:00Z',
      listing_url: card.url, result: { reviews: 74, review_texts: 50, services: 63, details_status: 'partial' },
    },
  }} /></LanguageProvider></MemoryRouter>);
  expect(await screen.findByText('Тексты отзывов · 50 из 74 / Услуги · 63')).toBeVisible();
  expect(screen.getByText('Яндекс вернул только часть данных.')).toBeVisible();
  expect(screen.queryByText(/Загрузите тексты/)).not.toBeInTheDocument();
});

it('shows the saved branch check in chat without asking the owner for a link', async () => {
  const send = vi.fn(async () => true);
  render(<MemoryRouter><LanguageProvider><InitialSetupChat businessId="check" isStaff={false} onExit={vi.fn()} setup={{
    state: null, available: true, canEdit: true, busy: false, loading: false, error: '', notice: '', reading: false,
    send, refresh: vi.fn(async () => {}),
    registrationCheck: {
      id: 'map-check', business_id: 'check', status: 'completed', updated_at: '2026-12-13T12:00:00Z',
      listing_url: card.url, branch: { name: 'Оливер', city: 'Санкт-Петербург', address: 'улица Савушкина, 127' },
      result: { reviews: 27, services: 2 },
    },
  }} /></LanguageProvider></MemoryRouter>);
  expect(await screen.findByText('Проверили карточку на Яндекс Картах.', {}, { timeout: 6000 })).toBeVisible();
  expect(screen.getByText('Оливер · Санкт-Петербург, улица Савушкина, 127')).toBeVisible();
  expect(screen.getByText('Отзывы · 27 / Услуги · 2')).toBeVisible();
  expect(screen.getByRole('link', { name: 'К результату на «Сегодня»' })).toHaveAttribute('href', '/dashboard/today?business_id=check');
  expect(screen.queryByText(/Пришлите ссылку/)).not.toBeInTheDocument();
  expect(send).not.toHaveBeenCalled();
});

it('shows recognized photos in chat and lets an editor correct a category', () => {
  const send = vi.fn(async () => true);
  const state: State = {
    ...base,
    photo_report: {
      status: 'ready',
      recognized_count: 1,
      shortlist: [{key: 'hall', image_url: 'https://example.com/hall.jpg', label: 'Интерьер', category: 'interior'}],
      review: [{key: 'unknown', image_url: 'https://example.com/unknown.jpg'}],
    },
  };
  render(pending(state, send));
  expect(screen.getByText('Распознали фото · 1 в подборке')).toBeVisible();
  fireEvent.click(screen.getByRole('button', {name: 'Посмотреть фото'}));
  const dialog = within(screen.getByRole('dialog', {name: 'Фото компании'}));
  expect(dialog.getByRole('img', {name: 'Интерьер'})).toBeVisible();
  expect(dialog.getByRole('button', {name: 'Добавить в подборку'})).toBeDisabled();
  fireEvent.click(dialog.getByRole('button', {name: 'Изменить категорию'}));
  const fields = dialog.getAllByRole('combobox', {name: 'Категория'});
  expect(fields[0]).toHaveValue('interior');
  fireEvent.change(fields[0], {target: {value: 'process'}});
  fireEvent.click(dialog.getByRole('button', {name: 'Сохранить категорию'}));
  expect(send).toHaveBeenCalledWith({action: 'photo_pick', key: 'hall', category: 'process'});
});

it('opens the actual nearby partner candidates from the chat result', () => {
  render(pending({
    ...base,
    opportunities: {
      status: 'ready', has_location: true, city: 'Ижевск', partner_count: 1, creator_count: 0,
      gap_reported: false, map_search_failed: false, map_search_started: true, map_search_budget_used: false,
      partners: [{id: 'partner-1', name: 'Фитнес рядом', category: 'Фитнес-клуб', distance_m: 540,
        url: 'https://yandex.ru/maps/org/12345/'}],
    },
  }));
  fireEvent.click(screen.getByRole('button', {name: 'Посмотреть партнёров'}));
  const result = within(screen.getByRole('dialog', {name: 'Партнёры рядом'}));
  expect(result.getByRole('link', {name: 'Фитнес рядом'})).toHaveAttribute('href', 'https://yandex.ru/maps/org/12345/');
  expect(result.getByText('Фитнес-клуб · 540 м')).toBeVisible();
});

it('offers the next action inline after saving and advances without opening the report', async () => {
  vi.mocked(api.post).mockResolvedValue({
    data: { ...maps, step: 'facts', facts: [{ id: 'a', text: 'УЗИ в клинике' }] },
  });
  render(pending({ ...base, seo_dirty: false, saved: true, draft_ready: true, report_ready: true }));
  expect(await screen.findByRole('link', { name: 'Открыть карты и отзывы' })).toHaveAttribute(
    'href', '/dashboard/card?business_id=check',
  );
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: 'Перейти к контент-плану' }));
  expect(await screen.findByRole('button', { name: 'Подтвердить факты' })).toBeVisible();
  expect(api.post).toHaveBeenCalledWith('/operator/initial-setup/check/next-steps', { action: 'maps_done' });
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
});

it('offers a read-only report and omits the action when the viewer cannot change the setup', async () => {
  vi.mocked(api.get).mockResolvedValue({ data: { ...maps, can_edit: false } });
  render(pending({ ...base, can_edit: false, seo_dirty: false, saved: true, draft_ready: true, report_ready: true }));
  await screen.findByRole('link', { name: 'Открыть карты и отзывы' });
  expect(screen.queryByRole('button', { name: 'Перейти к контент-плану' })).not.toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: 'Открыть отчёт' }));
  const report = within(screen.getByRole('dialog', { name: 'Результаты настройки' }));
  expect(report.getByText('Источники прочитаны')).toBeVisible();
  expect(report.getByText('1')).toBeVisible();
  expect(report.getByRole('button', { name: 'Скачать PDF' })).toBeEnabled();
});

it('corrects a fact before confirming the new version of the list', async () => {
  const facts = { ...maps, step: 'facts', can_edit_facts: true, facts: [{ id: 'a', text: 'Исходный факт' }] };
  vi.mocked(api.get).mockResolvedValue({ data: facts });
  vi.mocked(api.post).mockResolvedValueOnce({
    data: { ...facts, facts_version: 'v2', facts: [{ id: 'a', text: 'Уточнённый факт' }] },
  }).mockResolvedValueOnce({ data: { ...facts, step: 'plan' } });
  render(pending({ ...base, seo_dirty: false, saved: true, draft_ready: true }));
  fireEvent.click(await screen.findByText('Посмотреть и исправить факты · 1'));
  fireEvent.click(screen.getByRole('button', { name: 'Изменить факт 1' }));
  const input = screen.getByRole('textbox', { name: 'Изменить факт' });
  expect(input).toHaveValue('Исходный факт');
  expect(screen.getByRole('button', { name: 'Подтвердить факты' })).toBeDisabled();
  fireEvent.change(input, { target: { value: 'Уточнённый факт' } });
  fireEvent.click(screen.getByRole('button', { name: 'Сохранить факт' }));
  expect(await screen.findByText('Уточнённый факт', { selector: 'p' })).toBeVisible();
  expect(api.post).toHaveBeenNthCalledWith(1, '/operator/initial-setup/check/next-steps', {
    action: 'edit_fact', fact_id: 'a', text: 'Уточнённый факт', version: 'v1',
  });
  fireEvent.click(screen.getByRole('button', { name: 'Подтвердить факты' }));
  expect(await screen.findByRole('button', { name: 'Подготовить контент-план' })).toBeVisible();
  expect(api.post).toHaveBeenNthCalledWith(2, '/operator/initial-setup/check/next-steps', {
    action: 'confirm_facts', version: 'v2',
  });
});

it.each([false, true])('accepts the first assignment inside chat only after confirmation (automatic %s)', async automatic => {
  window.localStorage.setItem('language', 'ru');
  const request = vi.mocked(newAuth.makeRequest);
  const offer = { kind: 'review_first_results', count: 1, version: 'a'.repeat(64) };
  const analysis = { state: 'ready', assessed: 60, reviews: 74 };
  request.mockResolvedValueOnce({ offer, orders: [] }).mockResolvedValue({
    offer: null, orders: [automatic ? {
      id: 'first', status: 'completed', revision: 3, offer, requires_report: true,
      result: { title: 'Оливер', address: 'Савушкина, 127', texts: 74, unanswered: 34, priority: 3,
        services: 63, changes: 1, automatic: true, service_ai: analysis, confirmed_at: '2026-12-15T10:00:00Z' },
    } : { id: 'first', status: 'ready', revision: 1, offer }],
  });
  let phase = 'running';
  vi.mocked(api.get).mockImplementation(async path => {
    if (path === '/operator/initial-setup/check') return { data: {
      available: true,
      setup: { ...base, service_ai: automatic ? analysis : undefined, seo_dirty: false, seo_prepared: true, draft_ready: true,
        services: [{ key: 'hair', original: 'Стрижка', description: '', proposed: 'Стрижка',
          proposed_description: 'Стрижка в салоне Оливер', keywords: [term] }] },
      registration_map_check: { id: 'map', business_id: 'check', status: 'completed', updated_at: '2026-12-14',
        listing_url: card.url, result: { reviews: 74, review_texts: 74, services: 63, details_status: phase } },
    } };
    return { data: { ...maps, messages: [] } };
  });
  // DashboardLayout mounts the chat panel next to the router outlet.
  const chat = () => <MemoryRouter initialEntries={['/dashboard/operator?setup=1&business_id=check']}>
    <LanguageProvider><OperatorWorkspace context={{ currentBusinessId: 'check' }} /></LanguageProvider>
  </MemoryRouter>;
  const pendingView = render(chat());
  expect(await screen.findByText('Проверили карточку на Яндекс Картах.')).toBeVisible();
  expect(request).not.toHaveBeenCalledWith(expect.stringContaining('/funnel-hints'), expect.anything());
  pendingView.unmount();
  phase = 'ready';
  const view = render(chat());
  expect(await screen.findByText(/Подготовили 1 правку/)).toBeVisible();
  const open = await screen.findByRole('button', { name: 'Посмотреть и поручить' });
  expect(screen.queryByRole('link', { name: /К результату/ })).not.toBeInTheDocument();
  fireEvent.click(open);
  fireEvent.click(within(screen.getByRole('dialog')).getByText('Отмена'));
  expect(request).toHaveBeenCalledTimes(1);
  fireEvent.click(open);
  fireEvent.click(within(screen.getByRole('dialog')).getByText('Поручить LocalOS'));
  expect(await screen.findByText(automatic ? 'Разбор готов' : 'Поручение принято')).toBeVisible();
  expect(request).toHaveBeenCalledWith('/operator/funnel-hints?business_id=check&surface=progress', expect.objectContaining({
    method: 'POST', body: JSON.stringify({ action: 'accept', kind: offer.kind, version: offer.version }),
  }));
  if (automatic) {
    expect(screen.getAllByText('Что учли при проверке услуг')).toHaveLength(1);
    expect(screen.getByText(/Из 74 отзывов без ответа — 34/)).toBeVisible();
    expect(screen.getByRole('link', { name: 'Перейти на «Сегодня»' })).toHaveAttribute('href', '/dashboard/today?business_id=check');
    expect(screen.queryByText('Поручение принято')).toBeNull();
    expect(request).toHaveBeenCalledTimes(2);
  }
  view.unmount();
  const restored = render(chat());
  expect(await screen.findByText(automatic ? 'Разбор готов' : 'Поручение принято')).toBeVisible();
  expect(screen.queryByRole('button', { name: 'Посмотреть и поручить' })).not.toBeInTheDocument();
  expect(request.mock.calls.filter(([, options]) => options?.method === 'POST')).toHaveLength(1);
  restored.unmount();
  request.mockResolvedValue({ offer: null, orders: [{
    id: 'first', status: 'completed', revision: 3, offer, requires_report: true,
    result: { title: 'Оливер', address: 'Савушкина, 127', texts: 74, unanswered: 34, priority: 3,
      services: 63, changes: 1, confirmed_at: '2026-12-14T10:00:00Z' },
  }] });
  render(chat());
  expect(await screen.findByText('Разбор подтверждён')).toBeVisible();
  expect(screen.queryByText('Проверили карточку на Яндекс Картах.')).not.toBeInTheDocument();
  expect(screen.queryByRole('button', { name: 'Посмотреть и поручить' })).not.toBeInTheDocument();
  expect(screen.getByRole('link', { name: 'Перейти на «Сегодня»' })).toHaveAttribute('href', '/dashboard/today?business_id=check');
});

it('shows only substantive edits with dated evidence and keeps unchanged services outside the queue', () => {
  const original = { key: 'plain', original: 'Полировка', description: 'Цена от 500 ₽.', proposed: 'Полировка',
    proposed_description: 'Цена от 500 ₽.', seo_revision: 1, keywords: [] };
  const ready = { ...base, seo_dirty: false, seo_prepared: true, draft_ready: true };
  const view = render(pending({ ...ready, services: [original] }));
  expect(screen.getByText(/Новых правок нет/)).toBeVisible();
  expect(screen.queryByRole('button', { name: 'Показать варианты услуг' })).not.toBeInTheDocument();
  const changed = { ...original, key: 'changed', original: 'Ремонт', proposed: 'Кузовной ремонт',
    description: 'Кузовной ремонт. Смета после осмотра.', proposed_description: 'Смета после осмотра.',
    reason: 'Вынесли тип ремонта в название.', search_query: { text: 'кузовной ремонт', views: 23, dated: '2026-07-08', region: 'Ереван' } };
  view.rerender(pending({ ...ready, service_ai: {
    state: 'ready', assessed: 2, reviews: 12, city: 'Ереван', regional: 1, regional_variants: 1, regional_related: 1, regional_checked: 2, total: 2, sites: 0,
  }, services: [{ ...original, related_query: { text: 'полировка авто', source: 'Wordstat', views: 103,
    region: 'Ереван', region_id: '10262', dated: '2026-07-08' } }, changed] }));
  expect(screen.getByText(/К согласованию — 1 правка/)).toBeVisible();
  expect(screen.getByText('Вынесли тип ремонта в название.')).toBeVisible();
  expect(screen.getByText('08.07.2026')).toBeVisible();
  fireEvent.click(screen.getByText('Что учли при проверке услуг'));
  expect(screen.getByText('ИИ проверил 2 услуги.')).toBeVisible();
  expect(screen.getByText('Wordstat · Ереван · проверено 2 из 2 услуг.')).toBeVisible();
  expect(screen.getByText('Услуг с подходящими запросами — 1.')).toBeVisible();
  expect(screen.getByText(/Из них нашли по другой формулировке — 1/)).toBeVisible();
  expect(screen.getByText(/Услуг только с общим запросом — 1/)).toBeVisible();
  fireEvent.click(screen.getByRole('button', { name: 'Показать запросы' }));
  const keywords = within(screen.getByRole('dialog'));
  fireEvent.click(keywords.getByText('Полировка'));
  expect(keywords.getByText(/«полировка авто»/)).toBeVisible();
  fireEvent.click(keywords.getByRole('button', { name: 'Закрыть' }));
  expect(screen.getByText('Подтверждённых данных с сайта нет.')).toBeVisible();
  fireEvent.click(screen.getByRole('button', { name: 'Показать варианты услуг' }));
  const dialog = within(screen.getByRole('dialog'));
  expect(dialog.queryByText('Полировка')).not.toBeInTheDocument();
  fireEvent.click(dialog.getByRole('button', { name: /Ремонт На проверке/ }));
  expect(dialog.getByText(/23 показа/)).toBeVisible();
  const add = dialog.getByRole('button', { name: 'Добавить в услуги' });
  for (const text of [changed.proposed, changed.proposed_description, changed.reason]) {
    expect(dialog.getByText(text).compareDocumentPosition(add) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  }
  fireEvent.click(dialog.getByRole('button', { name: 'Изменить' }));
  expect(dialog.getByRole('textbox', { name: 'Описание' })).toHaveValue(changed.proposed_description);
  fireEvent.click(dialog.getByRole('button', { name: 'Отменить правки' }));
  expect(dialog.getByRole('button', { name: 'Оставить исходную' })).toBeVisible();
});
