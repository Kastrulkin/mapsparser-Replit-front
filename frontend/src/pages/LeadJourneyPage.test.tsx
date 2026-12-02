import '@testing-library/jest-dom/vitest';
import { act, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createMemoryRouter, MemoryRouter, Route, RouterProvider, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { LEAD_JOURNEY_STORAGE_KEY, leadJourneyKeyForFlow } from '@/lib/leadJourney';
import LeadJourneyPage from './LeadJourneyPage';

vi.mock('@/components/SeoMeta', () => ({ default: () => null }));
vi.mock('@/i18n/LanguageContext.logic', () => ({
  useLanguage: () => ({ language: window.localStorage.getItem('language') || 'ru' }),
}));

describe('LeadJourneyPage', () => {
  beforeEach(() => {
    window.localStorage.clear();
    window.scrollTo = vi.fn();
    vi.unstubAllGlobals();
  });

  it('maps singular backend flow names to plural user-facing route keys', () => {
    expect(leadJourneyKeyForFlow('influencer')).toBe('influencers');
    expect(leadJourneyKeyForFlow('partnership')).toBe('partnerships');
    expect(leadJourneyKeyForFlow('maps')).toBe('maps');
    expect(leadJourneyKeyForFlow('content')).toBe('content');
    expect(leadJourneyKeyForFlow('automation')).toBe('automation');
    expect(leadJourneyKeyForFlow('average_ticket')).toBe('average_ticket');
  });

  it('replaces old public direction addresses while retaining campaign context', async () => {
    const router = createMemoryRouter([
      { path: '/growth', element: <LeadJourneyPage /> },
      { path: '/lokalnye-blogery', element: <h1>Локальные блогеры</h1> },
    ], { initialEntries: ['/growth?direction=influencers&step=detail&lang=ru&utm_source=test#examples'] });
    render(<RouterProvider router={router} />);
    expect(await screen.findByRole('heading', { name: 'Локальные блогеры' })).toBeInTheDocument();
    expect(router.state.location).toMatchObject({ pathname: '/lokalnye-blogery', search: '?lang=ru&utm_source=test', hash: '#examples' });
    expect(router.state.historyAction).toBe('REPLACE');
  });

  it('links to the three public landings and carries a work direction into registration', async () => {
    const user = userEvent.setup();
    const { container } = render(<MemoryRouter initialEntries={['/growth?utm_source=test']}><LeadJourneyPage /></MemoryRouter>);

    expect(container.querySelector('[data-brand-background="localos-grid"]')).toBeInTheDocument();
    expect(screen.getByRole('img', { name: 'LocalOS' })).toHaveAttribute('src', expect.stringContaining('logo.png'));
    expect(screen.getByText('6 направлений')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Инфлюенсеры рядом/ })).toHaveAttribute('href', '/lokalnye-blogery?utm_source=test');
    expect(screen.getByRole('link', { name: /Бизнесы рядом/ })).toHaveAttribute('href', '/lokalnye-partnery?utm_source=test');
    expect(screen.getByRole('link', { name: /Карты/ })).toHaveAttribute('href', '/prodvizhenie-na-yandex-kartah?utm_source=test');
    expect(screen.getByRole('button', { name: /Контент/ })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /ИИ-сотрудники/ })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Средний чек/ })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Клиенты' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Контент и автоматизация' })).toBeInTheDocument();
    expect(screen.getAllByRole('button', { name: /Посмотреть возможность/ })).toHaveLength(2);
    expect(screen.getByRole('button', { name: /Средний чек.*Посмотреть варианты/ })).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /Контент/ }));
    expect(await screen.findByRole('heading', { name: 'Тема с понятной целью и следующим шагом' })).toBeInTheDocument();

    expect(screen.getByRole('heading', { name: 'Как это работает' })).toBeInTheDocument();
    expect(screen.getByText('Выбираем площадку и задачу')).toBeInTheDocument();
    expect(screen.queryByText('Что произойдёт после нажатия')).not.toBeInTheDocument();

    const registrationLink = screen.getByRole('link', { name: /Продолжить в LocalOS/ });
    expect(registrationLink).toHaveAttribute('href', '/login?tab=register&source=lead_journey&lang=ru&journey=content');
    await user.click(registrationLink);
    expect(window.localStorage.getItem(LEAD_JOURNEY_STORAGE_KEY)).toBe('content');
  }, 15_000);

  it('keeps the Spanish landing language through direction choice and detail', async () => {
    window.localStorage.setItem('language', 'es');
    const user = userEvent.setup();
    render(<MemoryRouter initialEntries={['/growth']}><LeadJourneyPage /></MemoryRouter>);

    expect(screen.getByText('6 funciones')).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 1, name: 'Descubre las funciones de LocalOS' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Pon tus fichas al día/ })).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /Deja de pensar cada vez qué publicar/ }));

    expect(screen.getByRole('heading', { level: 1, name: 'Deja de pensar cada vez qué publicar' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Cómo funciona' })).toBeInTheDocument();
    expect(screen.getByText('Los mensajes, publicaciones y cambios externos esperan tu confirmación.')).toBeInTheDocument();
    expect(screen.queryByText('Как это работает')).not.toBeInTheDocument();
  });

  it('opens an operator-selected content journey without asking to choose again', async () => {
    vi.stubGlobal('fetch', vi.fn(async (input: RequestInfo | URL) => {
      const url = String(input);
      if (url.endsWith('/events')) return { ok: true, json: async () => ({ success: true }) };
      return {
        ok: true,
        json: async () => ({
          success: true,
          journey: {
            id: 'journey-content', status: 'preview', source: 'admin', selected_flow: 'content',
            business: { name: 'Студия' },
            opportunities: [
              { flow_type: 'content', entity_type: 'contentplanitem', entity_id: 'item-1', title: 'Как сохранить результат процедуры', summary: 'Полезная тема', reason: 'Подходит услугам студии', mechanic: 'Черновик и календарь', message_excerpt: 'После процедуры важно…' },
              { flow_type: 'maps', entity_type: 'card_audit', entity_id: 'audit-1', title: 'Карты', summary: 'Другой путь', reason: 'Позже' },
            ],
          },
        }),
      };
    }));

    render(<MemoryRouter initialEntries={['/start/content-token']}><Routes><Route path="/start/:token" element={<LeadJourneyPage />} /></Routes></MemoryRouter>);

    expect(await screen.findByRole('heading', { name: 'Как сохранить результат процедуры' })).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Выберите задачу для бизнеса' })).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Подготовить черновик' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Что ещё можно улучшить' })).toBeInTheDocument();
  });

  it('loads a tokenized preview without exposing contacts and keeps the token through registration', async () => {
    const fetchMock = vi.fn(async (input: RequestInfo | URL) => {
      const url = String(input);
      if (url.includes('/opportunities/')) {
        return { ok: true, json: async () => ({ success: true, preview: { partial_result: { mechanic: 'Бартер', message_excerpt: 'Здравствуйте!' } } }) };
      }
      if (url.endsWith('/events')) return { ok: true, json: async () => ({ success: true }) };
      return {
        ok: true,
        json: async () => ({
          success: true,
          journey: {
            id: 'journey-1', status: 'preview', source: 'outreach',
            business: { name: 'Студия', city: 'Казань', address: 'ул. Баумана, 1' },
            opportunities: [
              { flow_type: 'influencer', entity_type: 'creator_profile', entity_id: 'creator-1', title: 'Автор Анна', summary: 'Пишет о городе', reason: 'Подходит по географии', mechanic: 'Бартер', message_excerpt: 'Здравствуйте!' },
              { flow_type: 'partnership', entity_type: 'partner', entity_id: 'partner-1', title: 'Кофейня', summary: 'Бизнес рядом', reason: 'Общая аудитория' },
              { flow_type: 'maps', entity_type: 'card_audit', entity_id: 'audit-1', title: 'Добавить услугу', summary: 'Первый шаг', reason: 'Услуга не указана' },
            ],
          },
        }),
      };
    });
    vi.stubGlobal('fetch', fetchMock);
    const user = userEvent.setup();
    render(<MemoryRouter initialEntries={['/start/public-token']}><Routes><Route path="/start/:token" element={<LeadJourneyPage />} /></Routes></MemoryRouter>);

    await user.click(await screen.findByRole('button', { name: /Автор Анна/ }));
    await user.click(screen.getByRole('button', { name: 'Показать персональное превью' }));

    expect(await screen.findByText('Бартер')).toBeInTheDocument();
    const registrationLink = screen.getByRole('link', { name: /Продолжить в LocalOS/ });
    expect(registrationLink.getAttribute('href')).toContain('journey_token=public-token');
    expect(registrationLink.getAttribute('href')).toContain('business_name=%D0%A1%D1%82%D1%83%D0%B4%D0%B8%D1%8F');
    expect(screen.queryByText(/\+7999/)).not.toBeInTheDocument();
  }, 15_000);

  it('opens an operator-selected automation journey and keeps the preview non-technical', async () => {
    vi.stubGlobal('fetch', vi.fn(async (input: RequestInfo | URL) => {
      const url = String(input);
      if (url.endsWith('/events')) return { ok: true, json: async () => ({ success: true }) };
      return {
        ok: true,
        json: async () => ({
          success: true,
          journey: {
            id: 'journey-automation', status: 'preview', source: 'admin', selected_flow: 'automation',
            business: { name: 'Студия' },
            opportunities: [
              { flow_type: 'automation', entity_type: 'automation_use_case', entity_id: 'reviews_without_reply', title: 'Не пропускать отзывы без ответа', summary: 'LocalOS соберёт новые отзывы и подготовит черновики.', reason: 'Ответы сейчас приходится проверять вручную.', mechanic: 'Проверка каждый день; публикация только после подтверждения.', message_excerpt: 'Например: подготовить черновики ответов.' },
            ],
          },
        }),
      };
    }));

    render(<MemoryRouter initialEntries={['/start/automation-token']}><Routes><Route path="/start/:token" element={<LeadJourneyPage />} /></Routes></MemoryRouter>);

    expect(await screen.findByRole('heading', { name: 'Не пропускать отзывы без ответа' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Показать сценарий автоматизации' })).toBeInTheDocument();
    expect(screen.queryByText(/prompt|capability|credential/i)).not.toBeInTheDocument();
  });

  it('loads the selected journey once and lets registration navigation finish', async () => {
    let journeyLoads = 0;
    vi.stubGlobal('fetch', vi.fn(async (input: RequestInfo | URL) => {
      const url = String(input);
      if (url.endsWith('/events')) return { ok: true, json: async () => ({ success: true }) };
      if (url.includes('/opportunities/')) {
        return { ok: true, json: async () => ({ success: true, preview: { partial_result: {} } }) };
      }
      journeyLoads += 1;
      return { ok: true, json: async () => ({ success: true, journey: {
        id: 'journey-maps', status: 'preview', selected_flow: 'maps',
        business: { name: 'Синтетический бизнес' },
        opportunities: [{ flow_type: 'maps', entity_type: 'card_audit', entity_id: 'audit-1', title: 'Исправить часы', summary: 'Первый шаг', reason: 'Проверка' }],
      } }) };
    }));
    const router = createMemoryRouter([
      { path: '/start/:token', element: <LeadJourneyPage /> },
      { path: '/login', element: <h1>Регистрация владельца</h1> },
    ], { initialEntries: ['/start/maps-token'] });
    render(<RouterProvider router={router} />);

    await screen.findByRole('heading', { name: 'Исправить часы' });
    await userEvent.click(screen.getByRole('button', { name: /Показать|Подготовить/ }));
    await userEvent.click(await screen.findByRole('link', { name: 'Продолжить в LocalOS' }));

    await waitFor(() => expect(router.state.location.pathname).toBe('/login'));
    expect(screen.getByRole('heading', { name: 'Регистрация владельца' })).toBeVisible();
    expect(router.state.location.search).toContain('journey_token=maps-token');
    expect(journeyLoads).toBe(1);
  });

  it('ignores a late journey response after leaving its route', async () => {
    let resolveJourney: ((value: Response) => void) | undefined;
    const pending = new Promise<Response>((resolve) => { resolveJourney = resolve; });
    vi.stubGlobal('fetch', vi.fn((input: RequestInfo | URL) => {
      if (String(input).endsWith('/events')) return Promise.resolve(new Response(JSON.stringify({ success: true })));
      return pending;
    }));
    const router = createMemoryRouter([
      { path: '/start/:token', element: <LeadJourneyPage /> },
      { path: '/login', element: <h1>Регистрация владельца</h1> },
    ], { initialEntries: ['/start/old-token'] });
    render(<RouterProvider router={router} />);
    await act(async () => { await router.navigate('/login'); });

    await act(async () => {
      resolveJourney?.(new Response(JSON.stringify({ success: true, journey: {
        id: 'old-journey', status: 'preview', selected_flow: 'maps', opportunities: [], business: {},
      } })));
      await pending;
    });

    expect(router.state.location.pathname).toBe('/login');
    expect(router.state.location.search).toBe('');
    expect(screen.getByRole('heading', { name: 'Регистрация владельца' })).toBeVisible();
  });

  it('does not move a new route when a previous preparation finishes', async () => {
    let resolvePreparation: ((value: Response) => void) | undefined;
    const pending = new Promise<Response>((resolve) => { resolvePreparation = resolve; });
    vi.stubGlobal('fetch', vi.fn(async (input: RequestInfo | URL) => {
      const url = String(input);
      if (url.includes('/opportunities/')) return pending;
      if (url.endsWith('/events')) return new Response(JSON.stringify({ success: true }));
      return new Response(JSON.stringify({ success: true, journey: {
        id: 'journey-maps', status: 'preview', selected_flow: 'maps', business: {},
        opportunities: [{ flow_type: 'maps', entity_type: 'card_audit', entity_id: 'audit-1', title: 'Исправить часы', summary: 'Первый шаг', reason: 'Проверка' }],
      } }));
    }));
    const router = createMemoryRouter([
      { path: '/start/:token', element: <LeadJourneyPage /> },
      { path: '/login', element: <h1>Регистрация владельца</h1> },
    ], { initialEntries: ['/start/maps-token'] });
    render(<RouterProvider router={router} />);
    await screen.findByRole('heading', { name: 'Исправить часы' });
    await userEvent.click(screen.getByRole('button', { name: /Показать|Подготовить/ }));
    await act(async () => { await router.navigate('/login'); });

    await act(async () => {
      resolvePreparation?.(new Response(JSON.stringify({ success: true, preview: { partial_result: { mechanic: 'Старый результат' } } })));
      await pending;
    });

    expect(router.state.location.pathname).toBe('/login');
    expect(router.state.location.search).toBe('');
    expect(screen.getByRole('heading', { name: 'Регистрация владельца' })).toBeVisible();
  });

  it('ignores the previous token response after opening a different journey', async () => {
    let resolvePrevious: ((value: Response) => void) | undefined;
    const pending = new Promise<Response>((resolve) => { resolvePrevious = resolve; });
    vi.stubGlobal('fetch', vi.fn(async (input: RequestInfo | URL) => {
      const url = String(input);
      if (url.endsWith('/events')) return new Response(JSON.stringify({ success: true }));
      if (url.includes('previous-token')) return pending;
      return new Response(JSON.stringify({ success: true, journey: {
        id: 'new-journey', status: 'preview', selected_flow: 'content', business: {},
        opportunities: [{ flow_type: 'content', entity_type: 'contentplanitem', entity_id: 'item-1', title: 'Новая тема', summary: 'Первый шаг', reason: 'Проверка' }],
      } }));
    }));
    const router = createMemoryRouter([
      { path: '/start/:token', element: <LeadJourneyPage /> },
    ], { initialEntries: ['/start/previous-token'] });
    render(<RouterProvider router={router} />);
    await act(async () => { await router.navigate('/start/new-token'); });
    await screen.findByRole('heading', { name: 'Новая тема' });

    await act(async () => {
      resolvePrevious?.(new Response(JSON.stringify({ success: true, journey: {
        id: 'old-journey', status: 'preview', selected_flow: 'maps', opportunities: [], business: {},
      } })));
      await pending;
    });

    expect(router.state.location.pathname).toBe('/start/new-token');
    expect(router.state.location.search).toBe('?direction=content&step=detail');
    expect(screen.getByRole('heading', { name: 'Новая тема' })).toBeVisible();
  });
});
