import '@testing-library/jest-dom/vitest';
import { fireEvent, render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, expect, it, vi } from 'vitest';
import { api } from '@/services/api';
import { InitialSetupChat } from '@/components/initial-setup/InitialBusinessSetup';

type SetupProps = Parameters<typeof InitialSetupChat>[0]['setup'];
type State = NonNullable<SetupProps['state']>;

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

const pending = (state: State, send = vi.fn(async () => true), isStaff = false) => <MemoryRouter><InitialSetupChat isStaff={isStaff} onExit={vi.fn()} setup={{
  state, available: true, canEdit: true, busy: false, loading: false, error: '', notice: '', reading: false,
  send, refresh: vi.fn(async () => {}),
}} /></MemoryRouter>;

it('keeps network point intake after earlier cabinet results in the chat', async () => {
  vi.mocked(api.get).mockResolvedValue({ data: { network: {
    name: 'Проверочная сеть', can_manage: true, working: false, points: [], partners: [],
  } } });
  render(<MemoryRouter><InitialSetupChat isStaff onExit={vi.fn()} setup={{
    state: { ...base, saved: true }, networkBusinessId: 'check',
    available: true, canEdit: true, busy: false, loading: false, error: '', notice: '', reading: false,
    send: vi.fn(async () => true), refresh: vi.fn(async () => {}),
  }} /></MemoryRouter>);

  const points = await screen.findByRole('heading', { name: 'Точки сети' });
  const saved = screen.getByText('Кабинет сохранён.');
  expect(saved.compareDocumentPosition(points) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
});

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

it('loads reviews for an already read map card and shows the saved count', () => {
  const send = vi.fn(async () => true);
  const view = render(pending({ ...base, saved: true }, send));
  fireEvent.click(screen.getByRole('button', { name: 'Загрузить отзывы' }));
  expect(send).toHaveBeenCalledWith({ action: 'reviews_retry', key: card.key });

  view.rerender(pending({ ...base, sources: [{ ...card, review_import: { status: 'running' } }] }));
  expect(screen.getByText('Загружаем отзывы с Яндекс Карт…')).toBeVisible();

  view.rerender(pending({ ...base, sources: [{ ...card, review_import: { status: 'ready', count: 38 } }] }));
  expect(screen.getByText('Загрузили 38 отзывов.')).toBeVisible();
  expect(screen.getByRole('link', { name: 'Открыть отзывы' })).toHaveAttribute('href', '/dashboard/card?tab=reviews&business_id=check');
});

it('offers the owner access to both mini-apps and copies their entry links together', async () => {
  const descriptor = Object.getOwnPropertyDescriptor(navigator, 'clipboard');
  const writeText = vi.fn(async () => {});
  Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText } });
  try {
    const state = { ...base, seo_dirty: false, draft_ready: true, viewer_is_owner: true, owner_bot_links: {
      telegram: 'https://t.me/LocalOspro_bot', max: 'https://max.ru/example_bot',
    } };
    const view = render(pending(state));
    expect(screen.queryByText('Вход в мини-приложение')).not.toBeInTheDocument();

    view.rerender(pending({ ...state, saved: true }, undefined, true));
    expect(screen.getByText('Ваш кабинет готов.')).toBeVisible();
    expect(screen.getByText('Вход в мини-приложение')).toBeVisible();
    expect(screen.queryByRole('button', { name: 'Подготовить доступ по почте' })).not.toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Через бота в Telegram' })).toHaveAttribute('href', state.owner_bot_links.telegram);
    expect(screen.getByText('В боте Telegram нажмите «LocalOS».')).toBeVisible();
    expect(screen.getByRole('link', { name: 'Открыть в MAX' })).toHaveAttribute('href', `${state.owner_bot_links.max}?startapp`);
    fireEvent.click(screen.getByRole('button', { name: 'Скопировать ссылки' }));
    expect(await screen.findByText('Ссылки скопированы.')).toBeVisible();
    expect(writeText).toHaveBeenCalledWith('Telegram — https://t.me/LocalOspro_bot (в боте нажмите «LocalOS»)\nMAX — https://max.ru/example_bot?startapp');
  } finally {
    if (descriptor) Object.defineProperty(navigator, 'clipboard', descriptor);
    else Reflect.deleteProperty(navigator, 'clipboard');
  }
});


it.each([
  { viewer_is_owner: false, provisional: false },
  { viewer_is_owner: true, provisional: true },
])('keeps the email handoff when a staff member is preparing a client cabinet (%o)', (role) => {
  render(pending({
    ...base, ...role, saved: true, seo_dirty: false,
    owner_bot_links: { telegram: 'https://t.me/LocalOspro_bot' },
  }, undefined, true));
  expect(screen.getByText('Кабинет сохранён.')).toBeVisible();
  expect(screen.getByRole('button', { name: 'Подготовить доступ по почте' })).toBeVisible();
  expect(screen.getByRole('button', { name: 'Скопировать ссылки для клиента' })).toBeVisible();
  expect(screen.queryByRole('link', { name: 'Открыть в MAX' })).not.toBeInTheDocument();
});
