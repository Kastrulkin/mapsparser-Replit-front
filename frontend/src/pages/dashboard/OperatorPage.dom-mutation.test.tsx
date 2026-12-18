import '@testing-library/jest-dom/vitest';
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter, Outlet, Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { ErrorBoundary } from '@/components/ErrorBoundary';
import { LanguageProvider } from '@/i18n/LanguageContext';
import { api } from '@/services/api';
import { newAuth } from '@/lib/auth_new';
import { OperatorPage } from './OperatorPage';

vi.mock('@/services/api', () => ({
  api: {
    get: vi.fn(),
    post: vi.fn(),
  },
}));

const ContextRoute = () => (
  <Outlet context={{
    currentBusinessId: 'demo-business',
    currentBusiness: { id: 'demo-business', name: 'Тестовый бизнес' },
  }} />
);

const PlatformContextRoute = () => (
  <Outlet context={{
    currentBusinessId: null,
    currentBusiness: null,
    controlScope: { kind: 'platform', id: 'platform', name: 'LocalOS' },
    user: { is_superadmin: true },
  }} />
);

const deferredResponse = <T,>() => {
  let resolve!: (value: T) => void;
  const promise = new Promise<T>((nextResolve) => {
    resolve = nextResolve;
  });
  return { promise, resolve };
};

describe('OperatorPage DOM ownership', () => {
  it('explains read-only demo chat and never submits a new assignment', async () => {
    vi.mocked(api.post).mockClear();
    window.localStorage.setItem('localos_operator_conversation_demo-business', 'old-private-conversation');
    vi.mocked(api.get).mockResolvedValue({ data: { messages: [], conversation: null } });
    const DemoContext = () => <Outlet context={{currentBusinessId:'demo-business', currentBusiness:{id:'demo-business',name:'Demo'}, user:{demo_mode:true}}} />;
    render(<MemoryRouter initialEntries={['/dashboard/operator']}><LanguageProvider><Routes>
      <Route element={<DemoContext />}><Route path="/dashboard/operator" element={<OperatorPage />} /></Route>
    </Routes></LanguageProvider></MemoryRouter>);
    const input = await screen.findByRole('textbox');
    expect(input).toBeDisabled();
    expect(screen.getByText(/В демо можно посмотреть диалог/)).toBeInTheDocument();
    expect(screen.getByRole('button', {name:/Отправить|Send/})).toBeDisabled();
    fireEvent.change(input, {target:{value:'Подготовь новость'}});
    fireEvent.keyDown(input, {key:'Enter'});
    await waitFor(() => expect(api.get).toHaveBeenCalled());
    expect(api.get).toHaveBeenCalledWith('/operator/conversations/current', expect.objectContaining({ params: expect.objectContaining({business_id: 'demo-business'}) }));
    expect(vi.mocked(api.get).mock.calls.some(([path]) => path.includes('old-private-conversation'))).toBe(false);
    expect(window.localStorage.getItem('localos_operator_conversation_demo-business')).toBe('old-private-conversation');
    expect(api.post).not.toHaveBeenCalled();
  });

  beforeEach(() => {
    window.localStorage.clear();
    window.localStorage.setItem('language', 'ru');
  });

  it('allows a LocalOS-wide publication search without selecting a client business', async () => {
    vi.mocked(api.get).mockImplementation(async (url) => {
      if (url === '/operator/content/today') return { data: { businesses: [{
        id: 'business-a', name: 'Клиент А', address: 'Улица, 1', posts: [{
          id: 'post-a', title: 'Актуальная публикация', channel: 'telegram', status: 'needs_review',
          local_date: '2026-10-07', handoff_status: 'delivered',
        }],
      }] } };
      return { data: { messages: [], conversation: null } };
    });
    render(<MemoryRouter initialEntries={['/dashboard/operator']}><LanguageProvider><ErrorBoundary><Routes>
      <Route element={<PlatformContextRoute />}><Route path="/dashboard/operator" element={<OperatorPage />} /></Route>
    </Routes></ErrorBoundary></LanguageProvider></MemoryRouter>);

    const input = await screen.findByRole('textbox');
    fireEvent.change(input, { target: { value: 'Покажи публикации сегодня по всем клиентам' } });
    fireEvent.click(screen.getByRole('button', { name: /Отправить|Send/ }));

    await waitFor(() => expect(api.get).toHaveBeenCalledWith('/operator/content/today', expect.objectContaining({
      params: expect.objectContaining({ scope_type: 'platform' }),
    })));
    expect((await screen.findAllByText(/Клиент А — Улица, 1/)).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/публикация: needs_review · передача: передано сотруднику/).length).toBeGreaterThan(0);
    expect(api.post).not.toHaveBeenCalled();
  });

  it('opens the welcome result at the top and follows the last reply in an existing conversation', async () => {
    const check = vi.spyOn(newAuth, 'makeRequest').mockResolvedValue({ registration_map_check: null, orders: [], offer: null });
    const history = deferredResponse<{ data: { messages: Array<{id: string; role: string; content: string}> } }>();
    vi.mocked(api.get).mockReturnValue(history.promise);
    try {
      render(<MemoryRouter initialEntries={['/dashboard/operator']}><LanguageProvider><Routes>
        <Route element={<ContextRoute />}><Route path="/dashboard/operator" element={<OperatorPage />} /></Route>
      </Routes></LanguageProvider></MemoryRouter>);
      const list = await screen.findByTestId('operator-message-list');
      Object.defineProperty(list, 'scrollHeight', { value: 1024 });
      await act(async () => { list.append(document.createTextNode('')); });
      expect(list.scrollTop).toBe(0);
      await act(async () => {
        history.resolve({ data: { messages: [{ id: 'previous', role: 'operator', content: 'Проверили отзывы' }] } });
        await history.promise;
      });
      expect(await screen.findByText('Проверили отзывы')).toBeVisible();
      expect(list.scrollTop).toBe(1024);
    } finally {
      check.mockRestore();
    }
  });

  it('stays usable when a browser translator moves the loading label', async () => {
    const check = vi.spyOn(newAuth, 'makeRequest').mockResolvedValue({ registration_map_check: null, orders: [], offer: null });
    const historyResponse = deferredResponse<{ data: { messages: never[]; conversation: null } }>();
    vi.mocked(api.get).mockReturnValue(historyResponse.promise);
    const consoleError = vi.spyOn(console, 'error').mockImplementation(() => undefined);

    render(
      <MemoryRouter initialEntries={['/dashboard/operator']}>
        <LanguageProvider>
          <ErrorBoundary>
            <Routes>
              <Route element={<ContextRoute />}>
                <Route path="/dashboard/operator" element={<OperatorPage />} />
              </Route>
            </Routes>
          </ErrorBoundary>
        </LanguageProvider>
      </MemoryRouter>,
    );

    const loadingLabel = await screen.findByText('Загружаем историю…');
    const textNode = Array.from(loadingLabel.childNodes).find((node) => (
      node.nodeType === Node.TEXT_NODE && node.textContent?.includes('Загружаем историю')
    ));
    const translatedWrapper = document.createElement('font');

    expect(textNode).toBeDefined();
    translatedWrapper.setAttribute('data-external-translation', 'true');
    loadingLabel.insertBefore(translatedWrapper, textNode!);
    translatedWrapper.appendChild(textNode!);

    await act(async () => {
      historyResponse.resolve({ data: { messages: [], conversation: null } });
      await historyResponse.promise;
    });

    expect(screen.queryByText('Что-то пошло не так')).not.toBeInTheDocument();
    expect(await screen.findByRole('heading', { name: 'Напишите задачу' })).toBeInTheDocument();
    check.mockRestore();
    consoleError.mockRestore();
  });

  it('keeps the chat page compact and highlights real business-setting blockers', async () => {
    vi.mocked(api.get).mockResolvedValue({ data: { conversation: null, messages: [{
      id: 'blocked-settings', role: 'operator', content: 'Для команды не хватает валюты бизнеса.',
      result_json: { status: 'clarification_required', chat_response: 'Для команды не хватает валюты бизнеса.', result_ref: {href: '/dashboard/profile', label: 'Проверить данные бизнеса'} },
    }] } });

    render(
      <MemoryRouter initialEntries={['/dashboard/operator']}>
        <LanguageProvider>
          <Routes><Route element={<ContextRoute />}>
            <Route path="/dashboard/operator" element={<OperatorPage />} />
          </Route></Routes>
        </LanguageProvider>
      </MemoryRouter>,
    );

    expect(await screen.findByText('Нужно уточнение')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Проверить данные бизнеса' })).toHaveAttribute('href', '/dashboard/profile?business_id=demo-business');
    expect(screen.queryByText('Управление через чат — бета')).not.toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Город и валюта — в «Профиль и бизнес»' })).not.toBeInTheDocument();
  });

  it('shows a search preview as conditions, without a false result link', async () => {
    vi.mocked(api.get).mockResolvedValue({ data: { conversation: null, messages: [{
      id: 'preview-1', role: 'operator', content: 'Поиск не запущен.',
      result_json: { status: 'completed', capability: 'partnerships.prepare_message',
        search_started: false, result_ref: { href: '/dashboard/partnerships', label: 'Открыть поиск партнёров' } },
    }] } });

    render(
      <MemoryRouter initialEntries={['/dashboard/operator']}>
        <LanguageProvider>
          <ErrorBoundary>
            <Routes><Route element={<ContextRoute />}>
              <Route path="/dashboard/operator" element={<OperatorPage />} />
            </Route></Routes>
          </ErrorBoundary>
        </LanguageProvider>
      </MemoryRouter>,
    );

    expect(await screen.findByText('Ожидает запуска')).toBeInTheDocument();
    expect(screen.getByText('Поиск ещё не начался')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Начать поиск' })).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Открыть поиск партнёров' })).not.toBeInTheDocument();
  });

  it('creates the reviewed search through chat and shows the confirmation state', async () => {
    const task = { id: 'search-task', status: 'waiting_for_review', stage: 'Ожидает запуска',
      config: { target_count: 10, max_search_calls: 3 }, state: { search_calls: 1 }, report: { eligible: 2 } };
    vi.mocked(api.get).mockImplementation(async (url) => url === '/partnership/continuations'
      ? { data: { items: [task] } }
      : { data: { conversation: { id: 'conversation-1' }, messages: [{ id: 'preview-1', role: 'operator',
        content: 'Условия показаны.', result_json: { status: 'completed', capability: 'partnerships.prepare_message', search_started: false } }] } });
    vi.mocked(api.post).mockResolvedValue({ data: { conversation_id: 'conversation-1', operator_result: {
      status: 'approval_required', chat_response: 'Подтвердите запуск.', capability: 'partnerships.continue_outreach',
      task, credit_quote: { total_max: 62 }, approval: { status: 'pending', action_id: 'approval-1', capability: 'partnerships.continue_outreach' },
    } } });
    render(
      <MemoryRouter initialEntries={['/dashboard/operator']}>
        <LanguageProvider><ErrorBoundary><Routes><Route element={<ContextRoute />}>
          <Route path="/dashboard/operator" element={<OperatorPage />} />
        </Route></Routes></ErrorBoundary></LanguageProvider>
      </MemoryRouter>,
    );
    fireEvent.click(await screen.findByRole('button', { name: 'Начать поиск' }));
    await waitFor(() => expect(api.post).toHaveBeenCalledWith('/operator/chat', expect.objectContaining({
      message: 'Начни поиск по показанным условиям', conversation_id: 'conversation-1',
    })));
    expect(await screen.findByText('Ожидает подтверждения запуска')).toBeInTheDocument();
    expect(api.post).not.toHaveBeenCalledWith(expect.stringContaining('/approve'), expect.anything());
    expect(screen.getByRole('button', { name: 'Подтвердить' })).toBeInTheDocument();
  });

  it('hides confirmation for an old outreach approval with dollar pricing', async () => {
    vi.mocked(api.get).mockResolvedValue({ data: { conversation: null, messages: [{
      id: 'old-approval', role: 'operator', content: 'Бюджет поиска до 1.00 USD',
      result_json: { status: 'approval_required', capability: 'partnerships.continue_outreach',
        approval: { status: 'pending', action_id: 'old-action', capability: 'partnerships.continue_outreach' } },
    }] } });
    render(<MemoryRouter initialEntries={['/dashboard/operator']}><LanguageProvider><ErrorBoundary><Routes>
      <Route element={<ContextRoute />}><Route path="/dashboard/operator" element={<OperatorPage />} /></Route>
    </Routes></ErrorBoundary></LanguageProvider></MemoryRouter>);
    expect(await screen.findByText(/Условия этого подтверждения устарели/)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Показать актуальные условия' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Подтвердить' })).not.toBeInTheDocument();
  });

  it('shows an active search indicator from a saved task', async () => {
    const task = { id: 'search-task', business_id: 'demo-business', display_name: 'Поиск компаний', status: 'running', stage: 'Проверка контактов', presentation: {
      phase: 'companies', status: 'running', label: 'Поиск идёт', active: true,
      metrics: { found: 3, eligible: 2, target: 10, needs_decision: 0, prepared: 0, queued: 0, sent: 0, replies: 0 },
      expenses: { charged: 0 }, next_action: { kind: 'link', label: 'Результаты', href: '/dashboard/partnerships' },
    },
      config: { target_count: 10, max_search_calls: 3 }, state: { search_calls: 1 }, report: { eligible: 2 } };
    vi.mocked(api.get).mockImplementation(async (url) => url === '/partnership/continuations'
      ? { data: { items: [task] } }
      : { data: { conversation: null, messages: [{ id: 'search-1', role: 'operator', content: 'Поиск запущен.',
        result_json: { status: 'completed', capability: 'partnerships.continue_outreach', task } }] } });
    render(
      <MemoryRouter initialEntries={['/dashboard/operator?search_task_id=search-task']}>
        <LanguageProvider><ErrorBoundary><Routes><Route element={<ContextRoute />}>
          <Route path="/dashboard/operator" element={<OperatorPage />} />
        </Route></Routes></ErrorBoundary></LanguageProvider>
      </MemoryRouter>,
    );
    const summary = await screen.findByRole('region', { name: 'Текущая задача: Поиск компаний' });
    expect(within(summary).getByRole('status')).toHaveTextContent('Поиск идёт');
    expect(within(summary).getByText('Подходят').nextElementSibling).toHaveTextContent('2 / 10');
  });
});
