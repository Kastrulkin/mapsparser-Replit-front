import '@testing-library/jest-dom/vitest';
import { act, cleanup, fireEvent, waitFor, render, screen, within } from '@testing-library/react';
import { MemoryRouter, Outlet, Route, Routes } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { newAuth } from '@/lib/auth_new';
import { api } from '@/services/api';
import { TodayPage } from './TodayPage';

vi.mock('@/lib/auth_new', () => ({ newAuth: { makeRequest: vi.fn() } }));
vi.mock('@/services/api', () => ({ api: { get: vi.fn(), post: vi.fn() } }));
vi.mock(import('@/i18n/LanguageContext.logic'), async importOriginal => {
  const { en } = await import('@/i18n/locales/en');
  return { ...await importOriginal(), useLanguage: () => ({ language: 'ru', setLanguage: vi.fn(), t: en }) };
});
const ContextRoute = () => <Outlet context={{ currentBusinessId: 'new-business' }} />;
const renderPage = () => render(<MemoryRouter><Routes><Route element={<ContextRoute />}><Route index element={<TodayPage />} /></Route></Routes></MemoryRouter>);
const empty = { active_work: [], changes_24h: [], completed_results: [], work_sections: { needs_decision: [], continue_work: [], results: [] } };
const flags = vi.hoisted(() => ({ funnelHints: false, journeyPostAuthRedirect: false }));
vi.mock('@/config/featureFlags', () => ({ featureFlags: flags }));

beforeEach(() => { vi.stubEnv('VITE_LOCALOS_BRANCH_WORKSPACE_PILOT_ID', 'new-business'); window.localStorage.clear(); vi.mocked(newAuth.makeRequest).mockReset(); flags.funnelHints = false; });
afterEach(() => { vi.unstubAllEnvs(); cleanup(); vi.useRealTimers(); });

describe('Today for a newly registered business', () => {
  const check = { id: 'check', updated_at: '2026-12-11T10:00:00Z', listing_url: 'https://yandex.ru/maps/org/1234567890/' };

  it.each(['new-business', 'another-business'])('resumes only the server-selected pilot without a build flag (%s)', async id => {
    vi.stubEnv('VITE_LOCALOS_BRANCH_WORKSPACE_PILOT_ID', '');
    vi.mocked(newAuth.makeRequest).mockResolvedValue({ ...empty, branch_workspace_id: id, branch_setup: { status: 'needs_selection', name: 'Корица' } });
    renderPage();
    await screen.findByRole('heading', { name: 'Сегодня' });
    if (id === 'new-business') expect(await screen.findByRole('button', { name: 'Найти филиал' })).toBeVisible();
    else expect(screen.queryByRole('button', { name: 'Найти филиал' })).not.toBeInTheDocument();
  });

  it('keeps a quiet day quiet when the owner turns off suggestions', async () => {
    flags.funnelHints = true;
    vi.mocked(newAuth.makeRequest).mockImplementation(async path => path.includes('/funnel-hints')
      ? { enabled: false, offer: null, orders: [], can_manage: false }
      : { ...empty, preference: { primary_flow: 'content', available_flows: ['content'] } });
    renderPage();
    expect(await screen.findByText('Сегодня ничего не ждёт вашего решения.')).toBeVisible();
    expect(screen.queryByText('Подготовьте следующий материал')).not.toBeInTheDocument();
    expect(screen.queryByText('Требует внимания')).not.toBeInTheDocument();
  });

  it('continues polling after the overview until review texts and services are stored', async () => {
    vi.useFakeTimers();
    const listing = { ...check, status: 'completed' };
    const start = { ...listing, result: { reviews: 74, review_texts: 50, details_status: 'running' } };
    const ready = { ...listing, result: { reviews: 74, review_texts: 74, services: 63, details_status: 'ready' } };
    vi.mocked(newAuth.makeRequest)
      .mockResolvedValueOnce({ ...empty, registration_map_check: start })
      .mockResolvedValueOnce({ registration_map_check: ready })
      .mockResolvedValueOnce({ ...empty, registration_map_check: ready });
    await act(async () => { renderPage(); });
    expect(screen.getByText('Тексты отзывов · 50 из 74')).toBeVisible();
    expect(screen.getByText(/Загружаем отзывы и услуги/)).toBeVisible();
    await act(async () => { await vi.advanceTimersByTimeAsync(8000); });
    expect(screen.getByText(/Тексты отзывов · 74 из 74.*Услуги в карточке · 63/)).toBeVisible();
    expect(screen.queryByText(/Загружаем отзывы/)).not.toBeInTheDocument();
    await act(async () => { await vi.advanceTimersByTimeAsync(16000); });
    expect(newAuth.makeRequest).toHaveBeenCalledTimes(3);
  });

  it('polls a running first check and shows the saved public result without asking for the link', async () => {
    vi.useFakeTimers();
    const ready = { ...check, status: 'completed', result: { reviews: 7, services: 2 } };
    vi.mocked(newAuth.makeRequest)
      .mockResolvedValueOnce({ ...empty, registration_map_check: { ...check, status: 'running' } })
      .mockResolvedValueOnce({ registration_map_check: ready })
      .mockResolvedValueOnce({ ...empty, registration_map_check: ready });
    await act(async () => { renderPage(); });
    expect(screen.getByText('Проверяем карточку на Яндекс Картах')).toBeVisible();
    expect(screen.queryByText('За сутки новых результатов нет')).not.toBeInTheDocument();
    await act(async () => { await vi.advanceTimersByTimeAsync(8000); });
    expect(newAuth.makeRequest).toHaveBeenCalledWith(
      '/operator/today/registration-map-check?business_id=new-business',
      expect.objectContaining({ signal: expect.any(AbortSignal) }),
    );
    expect(screen.getByText('Собрали данные карточки на Яндекс Картах')).toBeVisible();
    expect(screen.getByText(/Отзывы на карте · 7/)).toBeVisible();
    expect(screen.getByRole('link', { name: 'Посмотреть разбор' })).toHaveAttribute('href', '/dashboard/operator?setup=1&business_id=new-business');
    expect(screen.getByRole('link', { name: 'Карточка и отзывы' })).toHaveAttribute('href', '/dashboard/card?business_id=new-business');
    await act(async () => { await vi.advanceTimersByTimeAsync(16000); });
    expect(newAuth.makeRequest).toHaveBeenCalledTimes(3);
  });

  it('retries a failed first check on the existing business with no new link', async () => {
    vi.mocked(newAuth.makeRequest)
      .mockResolvedValueOnce({ ...empty, registration_map_check: { ...check, status: 'failed' } })
      .mockResolvedValueOnce({ registration_map_check: { ...check, status: 'running' } });
    renderPage();
    fireEvent.click(await screen.findByRole('button', { name: 'Повторить проверку' }));
    expect(await screen.findByText('Проверяем карточку на Яндекс Картах')).toBeVisible();
    expect(newAuth.makeRequest).toHaveBeenLastCalledWith(
      '/operator/today/registration-map-check?business_id=new-business',
      expect.objectContaining({ method: 'POST' }),
    );
  });

  it('refreshes suggestions after the check and prioritizes the first result over generic starter work', async () => {
    flags.funnelHints = true;
    vi.useFakeTimers();
    let completed = false;
    const result = { ...check, status: 'completed', result: { reviews: 7, services: 2 } };
    const route = '/operator/funnel-hints?business_id=new-business&surface=today';
    vi.mocked(newAuth.makeRequest).mockImplementation(async path => {
      if (path === route) return { orders: [], can_manage: false,
        offer: completed ? { kind: 'review_first_results', count: 1, version: 'r'.repeat(64) } : null };
      if (path.startsWith('/operator/today/registration-map-check')) {
        completed = true;
        return { registration_map_check: result };
      }
      return { ...empty, registration_map_check: completed ? result : { ...check, status: 'running' } };
    });
    await act(async () => { renderPage(); });
    expect(screen.getByRole('heading', { name: 'Проверяем карточку на Яндекс Картах' })).toBeVisible();
    expect(screen.queryByRole('heading', { name: 'Разберём результаты проверки карточки' })).not.toBeInTheDocument();
    await act(async () => { await vi.advanceTimersByTimeAsync(8000); });
    expect(screen.getByRole('heading', { name: 'Разберём результаты проверки карточки' })).toBeVisible();
    expect(screen.queryByRole('heading', { name: 'Подготовьте следующий материал' })).not.toBeInTheDocument();
    expect(vi.mocked(newAuth.makeRequest).mock.calls.filter(([path]) => path === route)).toHaveLength(2);
  });

  it('replaces the profile detour with branch selection and starts the check on Today', async () => {
    const branch = { name: 'Оливер', city: 'Санкт-Петербург', address: 'Санкт-Петербург, улица Савушкина, 127', token: 'chosen' };
    const legacy = { id: 'growth:settings', title: 'Добавьте площадку для проверки', status: 'blocked',
      action: { url: '/dashboard/profile' } };
    vi.mocked(newAuth.makeRequest)
      .mockResolvedValueOnce({ ...empty, branch_setup: { status: 'needs_selection', ...branch },
        work_sections: { ...empty.work_sections, needs_decision: [legacy] } })
      .mockResolvedValueOnce({ branches: [branch] })
      .mockResolvedValueOnce({ registration_map_check: { ...check, status: 'running', branch } });

    renderPage();
    const find = await screen.findByRole('button', { name: 'Найти филиал' });
    expect(screen.queryByText(legacy.title)).not.toBeInTheDocument();
    fireEvent.click(find);
    const result = await screen.findByRole('button', { name: /Савушкина, 127/ });
    expect(result).toHaveTextContent('Санкт-Петербург, улица Савушкина, 127');
    expect(result).not.toHaveTextContent('Санкт-Петербург, Санкт-Петербург');
    fireEvent.click(result);
    expect(await screen.findByRole('heading', { name: 'Проверяем карточку на Яндекс Картах' })).toBeVisible();
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(screen.queryByRole('textbox')).not.toBeInTheDocument();
    expect(newAuth.makeRequest).toHaveBeenLastCalledWith('/operator/today/branch?business_id=new-business',
      expect.objectContaining({ method: 'POST', body: JSON.stringify({ action: 'select', token: branch.token }) }));
  });

  it('starts the check for a saved branch and retries launch with the same branch', async () => {
    const branch = { name: 'Оливер', city: 'Санкт-Петербург', address: 'улица Савушкина, 127' };
    vi.mocked(newAuth.makeRequest)
      .mockResolvedValueOnce({ ...empty, branch_setup: { status: 'selected', ...branch } })
      .mockRejectedValueOnce(new Error('request interrupted'))
      .mockResolvedValueOnce({ registration_map_check: { ...check, status: 'running', branch } });

    renderPage();
    const retry = await screen.findByRole('button', { name: 'Повторить проверку' });
    expect(screen.queryByRole('button', { name: 'Найти филиал' })).not.toBeInTheDocument();
    fireEvent.click(retry);
    expect(await screen.findByRole('heading', { name: 'Проверяем карточку на Яндекс Картах' })).toBeVisible();
    const launches = vi.mocked(newAuth.makeRequest).mock.calls.filter(([url]) => url === '/operator/today/branch?business_id=new-business');
    expect(launches.map(([, request]) => request?.body)).toEqual(['{"action":"resume"}', '{"action":"resume"}']);
  });

  it('does not present plan restrictions as temporary failures', async () => {
    vi.mocked(newAuth.makeRequest).mockResolvedValue({ ...empty,
      preference: { primary_flow: 'overview', available_flows: ['overview'] },
      work_source_states: { content: { status: 'unavailable' }, influencers: { status: 'unavailable' }, automation: { status: 'unavailable' } },
      focus_action: { title: 'Добавьте площадку для проверки', screen: 'settings', cta_label: 'Настроить источник данных' },
    });
    renderPage();
    await screen.findByRole('heading', { name: 'Добавьте площадку для проверки' });
    expect(screen.queryByText(/Часть рабочих данных временно недоступна/)).not.toBeInTheDocument();
    expect(screen.queryByText('Данные временно недоступны')).not.toBeInTheDocument();
    expect(screen.queryByText('За сутки новых результатов нет')).not.toBeInTheDocument();
    expect(screen.queryByRole('region', { name: 'Что сделали' })).not.toBeInTheDocument();
  });

  it('names the actual failed source even when it is absent from the priority choices', async () => {
    vi.mocked(newAuth.makeRequest).mockResolvedValue({ ...empty,
      preference: { primary_flow: 'overview', available_flows: ['overview', 'maps'] },
      work_source_states: { content: { status: 'error' } },
    });
    renderPage();
    expect(await screen.findByText(/Часть рабочих данных временно недоступна.*Контент/)).toBeVisible();
    expect(screen.queryByText(/Часть рабочих данных временно недоступна.*Обзор/)).not.toBeInTheDocument();
  });

  it.each(['error', 'unavailable'])('still reports an actual accessible source failure (%s)', async (status) => {
    vi.mocked(newAuth.makeRequest).mockResolvedValue({ ...empty,
      preference: { primary_flow: 'overview', available_flows: ['overview', 'content'] },
      work_source_states: { content: { status } },
    });
    renderPage();
    expect(await screen.findByText(/Часть рабочих данных временно недоступна.*Контент/)).toBeVisible();
  });
});

describe('pilot work arriving from the production workspace', () => {
  const now = new Date().toISOString();
  const overview = {
    ...empty, as_of: now,
    focus_action: {id:'growth:cards',screen:'cards',title:'Обновите данные Яндекс',priority:125},
    work_sections: {
      needs_decision: [{id:'attention:growth:cards',entity_id:'growth:cards',entity_type:'attention',flow:'maps',title:'Обновите данные Яндекс',status:'needs_review'}],
      continue_work: [{id:'canonical_work:parse:queue-1',entity_id:'parse:queue-1',kind:'map_refresh',status:'queued',title:'Обновляет данные карточки'}],
      results:[]
    }
  };
  it.each(['running','completed'])('replaces duplicate prompts with the %s registration check', async status => {
    vi.mocked(newAuth.makeRequest).mockResolvedValue({...overview, registration_map_check:{
      id:'queue-1', status, updated_at:now, listing_url:'https://yandex.ru/maps/org/1234567890/',result:{reviews:74}
    }});
    renderPage();
    expect(await screen.findByText(status==='running' ? 'Проверяем карточку на Яндекс Картах' : 'Собрали данные карточки на Яндекс Картах')).toBeVisible();
    expect(screen.queryByText('Обновите данные Яндекс')).not.toBeInTheDocument();
    expect(screen.queryByText('Обновляет данные карточки')).not.toBeInTheDocument();
  });

  it('keeps other jobs and approvals visible during the check', async () => {
    vi.mocked(newAuth.makeRequest).mockResolvedValue({...overview, registration_map_check:{
      id:'another', status:'running',updated_at:now,listing_url:'https://yandex.ru/maps/org/1234567890/'
    }, work_sections: {...overview.work_sections,needs_decision:[{id:'journey_action:approval',flow:'maps',title:'Согласуйте публикацию',status:'needs_review'}]}});
    renderPage();
    expect(await screen.findByText('Согласуйте публикацию')).toBeVisible();
    expect(screen.getByText('Обновляет данные карточки')).toBeVisible();
  });
});

describe('First listing request on Today', () => {
  const order = { id: 'review', offer: { kind: 'review_first_results', count: 1, version: 'v' },
    status: 'in_progress', revision: 2, requires_report: true };
  const report = { title: 'Оливер', address: 'Савушкина, 127', texts: 74, unanswered: 34, priority: 3,
    services: 63, changes: 63, example: { name: 'Стрижка', before: '', proposed: 'Стрижка', after: 'Стрижка с укладкой' } };
  const confirmed = { ...order, revision: 3, status: 'completed', result: { ...report, confirmed_at: '2026-12-14T10:00:00Z' } };
  const batch = { state: 'ready', version: 'texts', access: false, items: Array.from({ length: 10 }, (_, n) =>
    ({ id: 'review-' + n, rating: 2, text: 'Отзыв клиента ' + n, reply: 'Текст ответа ' + n })) };
  const ready = { ...confirmed, replies: batch };
  const today = { ...empty, registration_map_check: { id: 'check', status: 'completed', branch: { name: 'Оливер', city: 'Санкт-Петербург', address: 'Савушкина, 127' },
    result: { details_status: 'ready', services: 63, review_texts: 74 } } };

  const proposal = { key: 'cut', original: 'Стрижка', description: '', proposed: 'Стрижка',
    proposed_description: 'Стрижка с укладкой', seo_revision: 1, reason: 'Уточнили состав услуги.', keywords: [] };
  const setup = { business_id: 'new-business', revision: 17, can_edit: true, sources: [], seo_dirty: false,
    services: [proposal, { ...proposal, key: 'old', accepted: true }, { ...proposal, key: 'same', reason: undefined }] };
  const result = { ...ready, result: { ...confirmed.result, automatic: true, changes: 1 } };

  it('opens only pending changes beside the unanswered reviews, saves explicitly and refreshes Today', async () => {
    flags.funnelHints = true;
    const request = vi.mocked(newAuth.makeRequest);
    request.mockResolvedValueOnce(today).mockResolvedValueOnce({ orders: [result], offer: null })
      .mockResolvedValueOnce({ orders: [{ ...result, result: { ...result.result, changes: 0, example: null } }], offer: null });
    vi.mocked(api.get).mockResolvedValueOnce({ data: { available: true, setup } });
    vi.mocked(api.post).mockResolvedValueOnce({ data: { available: true, setup: { ...setup, services: [{ ...proposal, accepted: true }] } } });
    renderPage();
    const open = await screen.findByRole('button', { name: 'Посмотреть все изменения' });
    expect(api.get).not.toHaveBeenCalled();
    expect(screen.getByRole('link', { name: 'Открыть отзывы без ответа' })).toBeVisible();
    fireEvent.click(open);
    const dialog = within(screen.getByRole('dialog', { name: 'Изменения в услугах' }));
    expect(await dialog.findAllByRole('button', { name: /Стрижка На проверке/ })).toHaveLength(1);
    expect(api.get).toHaveBeenCalledWith('/operator/initial-setup/new-business', expect.anything());
    fireEvent.click(dialog.getByRole('button', { name: /Стрижка На проверке/ }));
    expect(dialog.getByText(proposal.proposed_description)).toBeVisible();
    expect(api.post).not.toHaveBeenCalled();
    fireEvent.click(dialog.getByRole('button', { name: 'Добавить в услуги' }));
    expect(await dialog.findByText('Новых правок нет.')).toBeVisible();
    expect(api.post).toHaveBeenCalledTimes(1);
    expect(api.post).toHaveBeenCalledWith('/operator/initial-setup/new-business', {
      action: 'service', revision: 17, key: 'cut', name: proposal.proposed, description: proposal.proposed_description,
    });
    fireEvent.click(dialog.getByRole('button', { name: 'Закрыть' }));
    await waitFor(() => expect(screen.queryByRole('button', { name: 'Посмотреть все изменения' })).toBeNull());
    expect(screen.getByText(/Проверили 63 услуги. Новых правок нет/)).toBeVisible();
  });

  it('rejects another business’s setup and allows retry in read-only mode', async () => {
    flags.funnelHints = true;
    vi.mocked(newAuth.makeRequest).mockResolvedValueOnce(today).mockResolvedValueOnce({ orders: [result], offer: null });
    vi.mocked(api.get).mockResolvedValueOnce({ data: { available: true, setup: { ...setup, business_id: 'other' } } })
      .mockResolvedValueOnce({ data: { available: true, setup: { ...setup, can_edit: false } } });
    renderPage();
    fireEvent.click(await screen.findByRole('button', { name: 'Посмотреть все изменения' }));
    const dialog = within(screen.getByRole('dialog'));
    expect(await dialog.findByRole('link', { name: 'Открыть услуги' })).toHaveAttribute('href', '/dashboard/card?tab=services&business_id=new-business');
    expect(dialog.queryByRole('button', { name: /Стрижка/ })).toBeNull();
    fireEvent.click(dialog.getByRole('button', { name: 'Повторить' }));
    fireEvent.click(await dialog.findByRole('button', { name: /Стрижка На проверке/ }));
    expect(dialog.getByText(proposal.proposed_description)).toBeVisible();
    expect(dialog.queryByRole('button', { name: 'Добавить в услуги' })).toBeNull();
  });

  it('switches to the confirmed report without reloading and stops polling at completion', async () => {
    flags.funnelHints = true;
    vi.useFakeTimers();
    const api = vi.mocked(newAuth.makeRequest);
    api.mockResolvedValueOnce(today)
      .mockResolvedValueOnce({ orders: [order], can_manage: false, offer: null })
      .mockResolvedValueOnce({ orders: [ready], can_manage: false, offer: null });
    await act(async () => { renderPage(); });
    expect(screen.getByText('В работе у LocalOS')).toBeVisible();
    expect(screen.getByText('Оливер · Санкт-Петербург, Савушкина, 127')).toBeVisible();
    expect(screen.queryByText('Разбор подтверждён')).toBeNull();
    expect(screen.queryByText(/Подготовим .*ответ.* на отзывы/)).toBeNull();
    await act(async () => { await vi.advanceTimersByTimeAsync(12000); });
    expect(screen.getByText('Разбор подтверждён')).toBeVisible();
    expect(screen.getByRole('heading', { name: /Разобрали карточку «Оливер»/ })).toBeVisible();
    expect(screen.getByRole('link', { name: 'Открыть отзывы без ответа' }))
      .toHaveAttribute('href', '/dashboard/card?tab=reviews&review_filter=needs_reply&business_id=new-business');
    fireEvent.click(screen.getByText('Пример правки · Стрижка'));
    expect(screen.getByText(/Стрижка с укладкой/)).toBeVisible();
    expect(screen.queryByRole('button', { name: 'Поручить ответы' })).toBeNull();
    expect(screen.getByText('Подготовили 10 ответов на отзывы')).toBeVisible();
    expect(screen.queryByRole('button', { name: /Подтвердить разбор/ })).toBeNull();
    await act(async () => { await vi.advanceTimersByTimeAsync(24000); });
    expect(api).toHaveBeenCalledTimes(3);
  });

  it('loads an automatic result when returning to an already open Today, without a staff action', async () => {
    flags.funnelHints = true;
    const api = vi.mocked(newAuth.makeRequest);
    api.mockResolvedValueOnce(today)
      .mockResolvedValueOnce({ orders: [], can_manage: false, offer: order.offer })
      .mockResolvedValueOnce({ orders: [{ ...ready, result: { ...confirmed.result, automatic: true } }],
        can_manage: false, offer: null });
    renderPage();
    expect(await screen.findByRole('button', { name: 'Посмотреть и поручить' })).toBeVisible();
    fireEvent(document, new Event('visibilitychange'));
    expect(await screen.findByText('Разбор готов')).toBeVisible();
    expect(screen.getByRole('heading', { name: 'Подготовили 10 ответов на отзывы' })).toBeVisible();
    expect(screen.queryByText('Разбор подтверждён')).toBeNull();
    expect(screen.queryByRole('button', { name: 'Взять в работу' })).toBeNull();
    expect(api.mock.calls.every(([, options]) => !options?.method || options.method === 'GET')).toBe(true);
  });

  it('only allows staff to confirm the reviewed version, never a generic completed status', async () => {
    flags.funnelHints = true;
    const api = vi.mocked(newAuth.makeRequest);
    api.mockResolvedValueOnce(today)
      .mockResolvedValueOnce({ orders: [{ ...order, preview: { report, proof: 'snapshot' } }], can_manage: true, offer: null })
      .mockResolvedValueOnce({ orders: [ready], can_manage: true, offer: null });
    renderPage();
    const button = await screen.findByRole('button', { name: 'Подтвердить разбор для клиента' });
    expect(screen.queryByRole('option', { name: 'Готово' })).toBeNull();
    expect(screen.getByText(/Стрижка с укладкой/)).toBeVisible();
    fireEvent.click(button);
    expect(await screen.findByText('Разбор подтверждён')).toBeVisible();
    expect(api).toHaveBeenLastCalledWith('/operator/funnel-hints?business_id=new-business&surface=today',
      expect.objectContaining({ method: 'POST', body: JSON.stringify({ action: 'set_status', kind: 'review_first_results',
        id: 'review', revision: 2, status: 'completed', proof: 'snapshot' }) }));
  });

  it('removes the empty day message for an existing business with a confirmed report', async () => {
    vi.stubEnv('VITE_LOCALOS_BRANCH_WORKSPACE_PILOT_ID', 'unrelated');
    flags.funnelHints = true;
    vi.mocked(newAuth.makeRequest).mockResolvedValueOnce(empty)
      .mockResolvedValueOnce({ orders: [ready], can_manage: false, offer: null });
    renderPage();
    expect(await screen.findByText('Разбор подтверждён')).toBeVisible();
    expect(screen.queryByText(/За сутки новых результатов нет/)).toBeNull();
    expect(screen.getByRole('button', { name: 'Посмотреть ответы' })).toBeVisible();
  });

  it('keeps the report follow-up available next to an unrelated decision without starting it', async () => {
    vi.stubEnv('VITE_LOCALOS_BRANCH_WORKSPACE_PILOT_ID', 'unrelated');
    flags.funnelHints = true;
    const api = vi.mocked(newAuth.makeRequest);
    const decision = { id: 'attention:growth:cards', entity_id: 'growth:cards', entity_type: 'attention',
      flow: 'maps', title: 'Обновите данные 2ГИС', status: 'needs_review' };
    api.mockResolvedValueOnce({ ...empty, work_sections: { ...empty.work_sections, needs_decision: [decision] } })
      .mockResolvedValueOnce({ orders: [ready], can_manage: false, offer: null });
    renderPage();
    expect(await screen.findByText('Разбор подтверждён')).toBeVisible();
    expect(screen.getByText('Обновите данные 2ГИС')).toBeVisible();
    fireEvent.click(screen.getByRole('button', { name: 'Посмотреть ответы' }));
    expect(await screen.findByRole('dialog', { name: 'Подготовили 10 ответов на отзывы' })).toBeVisible();
    expect(screen.getAllByRole('button', { name: 'Скопировать' })).toHaveLength(10);
    expect(screen.getByRole('button', { name: /Дать доступ/ })).toBeDisabled();
    fireEvent.click(screen.getByRole('checkbox', { name: 'Опубликовать ответ 2' }));
    fireEvent.click(screen.getByRole('button', { name: /Дать доступ/ }));
    expect(screen.getByText('Текст ответа 1')).toBeVisible();
    expect(screen.queryByText('Текст ответа 2')).toBeNull();
    expect(screen.getByText(/Не отправляйте код/)).toBeVisible();
    fireEvent.click(screen.getByRole('button', { name: 'Назад' }));
    expect(api).toHaveBeenCalledTimes(2);
  });

  it('copies just the reply, supports clipboard denial and asks only to publish selected replies', async () => {
    flags.funnelHints = true;
    const original = Object.getOwnPropertyDescriptor(navigator, 'clipboard');
    const writeText = vi.fn().mockResolvedValueOnce(undefined).mockRejectedValueOnce(new Error('denied'));
    Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText } });
    try {
      const api = vi.mocked(newAuth.makeRequest);
      const available = { orders: [{ ...ready, replies: { ...batch, access: true } }], can_manage: false, offer: null };
      api.mockResolvedValueOnce(today).mockResolvedValueOnce(available).mockResolvedValueOnce(available);
      renderPage();
      fireEvent.click(await screen.findByRole('button', { name: 'Посмотреть ответы' }));
      fireEvent.click(screen.getAllByRole('button', { name: 'Скопировать' })[2]);
      expect(await screen.findByRole('button', { name: 'Скопировано' })).toBeVisible();
      expect(writeText).toHaveBeenCalledWith('Текст ответа 2');
      fireEvent.click(screen.getAllByRole('button', { name: 'Скопировать' })[0]);
      expect(await screen.findByRole('textbox')).toHaveValue('Текст ответа 0');
      fireEvent.click(screen.getByRole('checkbox', { name: 'Опубликовать ответ 3' }));
      fireEvent.click(screen.getByRole('button', { name: 'Поручить публикацию · 1' }));
      expect(screen.getByText(/По последней проверке доступ есть/)).toBeVisible();
      expect(screen.queryByText(/по СМС/)).toBeNull();
      expect(api).toHaveBeenCalledTimes(2);
      fireEvent.click(screen.getByRole('button', { name: 'Поручить публикацию · 1' }));
      expect(api).toHaveBeenLastCalledWith('/operator/funnel-hints?business_id=new-business&surface=today',
        expect.objectContaining({ method: 'POST', body: JSON.stringify({ action: 'request_publication',
          kind: 'review_replies', version: 'texts', selected: ['review-2'] }) }));
      await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    } finally {
      if (original) Object.defineProperty(navigator, 'clipboard', original);
      else Reflect.deleteProperty(navigator, 'clipboard');
    }
  });

  it('refreshes pending drafts and stops after the replies arrive', async () => {
    flags.funnelHints = true;
    vi.useFakeTimers();
    const api = vi.mocked(newAuth.makeRequest);
    api.mockResolvedValueOnce(today)
      .mockResolvedValueOnce({ orders: [{ ...confirmed, replies: { state: 'preparing', items: [] } }], offer: null })
      .mockResolvedValueOnce({ orders: [{ ...confirmed, replies: { state: 'pending', items: batch.items.slice(0, 9) } }], offer: null })
      .mockResolvedValueOnce({ orders: [ready], offer: null });
    await act(async () => { renderPage(); });
    expect(screen.getByText(/Пишем ответы/)).toBeVisible();
    await act(async () => { await vi.advanceTimersByTimeAsync(12000); });
    expect(screen.getByText(/Эти ответы уже можно копировать/)).toBeVisible();
    fireEvent.click(screen.getByRole('button', { name: 'Посмотреть ответы' }));
    expect(screen.getAllByRole('button', { name: 'Скопировать' })).toHaveLength(9);
    expect(screen.queryByRole('checkbox')).toBeNull();
    await act(async () => { await vi.advanceTimersByTimeAsync(12000); });
    expect(screen.getAllByRole('button', { name: 'Скопировать' })).toHaveLength(10);
    await act(async () => { await vi.advanceTimersByTimeAsync(24000); });
    expect(api).toHaveBeenCalledTimes(4);
  });

  it('reports publication only after the synchronized status arrives', async () => {
    flags.funnelHints = true;
    vi.useFakeTimers();
    const publication = { id: 'publish', revision: 1, status: 'ready', approved_replies: [batch.items[0]],
      offer: { kind: 'review_replies', branch: 'Оливер', count: 1, publication: true } };
    const api = vi.mocked(newAuth.makeRequest);
    api.mockResolvedValueOnce(today)
      .mockResolvedValueOnce({ orders: [ready, publication], offer: null })
      .mockResolvedValueOnce({ orders: [confirmed, { ...publication, status: 'completed' }], offer: null });
    await act(async () => { renderPage(); });
    expect(screen.getByText(/Если нужен доступ/)).toBeVisible();
    expect(screen.queryByText(/Опубликовано · проверили/)).toBeNull();
    await act(async () => { await vi.advanceTimersByTimeAsync(60000); });
    expect(screen.getByText(/Опубликовано · проверили/)).toBeVisible();
    await act(async () => { await vi.advanceTimersByTimeAsync(60000); });
    expect(api).toHaveBeenCalledTimes(3);
  });

  it('keeps the result visible with suggestions off', async () => {
    flags.funnelHints = true;
    vi.mocked(newAuth.makeRequest).mockResolvedValueOnce(today)
      .mockResolvedValueOnce({ orders: [ready], can_manage: false, enabled: false, offer: null });
    renderPage();
    expect(await screen.findByText('Разбор подтверждён')).toBeVisible();
    expect(screen.getByRole('button', { name: 'Посмотреть ответы' })).toBeVisible();
    expect(screen.queryByRole('link', { name: /Разобрать в Чате/i })).toBeNull();
  });
});

it('keeps public signup live through the separate analysis stage without a paid progress link', async () => {
  vi.useFakeTimers();
  vi.stubEnv('VITE_LOCALOS_BRANCH_WORKSPACE_PILOT_ID', '');
  const check = { business_id: 'new-business', id: 'check', status: 'completed', result:{
    reviews:74, review_texts:74, services:63, details_status:'ready',
    analysis:{ working:true, unanswered:34, drafts:0, changes:0 } } };
  const final = { ...check, result:{...check.result, analysis:{working:false,unanswered:34,drafts:34,checked:63,changes:36}} };
  vi.mocked(newAuth.makeRequest).mockResolvedValueOnce({ ...empty, registration_map_check:check })
    .mockResolvedValueOnce({ registration_map_check:final }).mockResolvedValueOnce({ ...empty, registration_map_check:final });
  await act(async () => { renderPage(); });
  expect(screen.getByText(/Готовим разбор/)).toBeVisible();
  expect(screen.queryByText('Открыть прогресс')).toBeNull();
  await act(async () => { await vi.advanceTimersByTimeAsync(8000); });
  expect(screen.getByRole('button',{ name:'Посмотреть результат' })).toBeVisible();
  expect(screen.getByText(/Предложили правки · 36/)).toBeVisible();
  expect(screen.getByRole('link',{ name:'Обсудить в Чате' })).toHaveAttribute('href','/dashboard/operator?business_id=new-business');
  await act(async () => { await vi.advanceTimersByTimeAsync(16000); });
  expect(newAuth.makeRequest).toHaveBeenCalledTimes(3);
});
