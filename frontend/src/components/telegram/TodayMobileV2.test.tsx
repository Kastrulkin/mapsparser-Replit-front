import '@testing-library/jest-dom/vitest';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { AnimatePresence } from 'framer-motion';
import type { ReactElement } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { TodayMobileV2 } from './TodayMobileV2';

// Navigation and scope assertions use real final styles without a wall-clock entrance animation.
// Browser checks retain the normal animation; no visibility assertion is replaced here.
function renderToday(ui: ReactElement) {
  return render(<AnimatePresence initial={false}>{ui}</AnimatePresence>);
}

describe('TodayMobileV2', () => {
  it('opens the preferred content plan in its own location', async () => {
    const openTarget = vi.fn();
    renderToday(<TodayMobileV2
      data={{ scope: { kind: 'network', id: 'network-1' },
        preference: { primary_flow: 'content', available_flows: ['overview', 'content'] },
        focus_action: { title: 'Обычная задача', priority: 20 },
        work_sections: { continue_work: [{ id: 'post-1', flow: 'content', title: 'Пост на неделю', business_id: 'business-2' }] } }}
      loading={false} slowLoading={false} command="" setCommand={vi.fn()} ask={vi.fn()}
      openTarget={openTarget} openProgress={vi.fn()} track={vi.fn()} />);
    await waitFor(() => expect(screen.getByRole('heading', { name: 'Контент-план' })).toBeVisible());
    await userEvent.click(screen.getByRole('button', { name: 'Открыть контент-план' }));
    expect(openTarget).toHaveBeenCalledWith('content', { kind: 'business', id: 'business-2' });
  });

  it('identifies an approved post and opens that exact item instead of showing an empty-state message', async () => {
    const openTarget = vi.fn();
    renderToday(<TodayMobileV2
      data={{ scope: { kind: 'business', id: 'tpp' }, work_sections: { needs_decision: [{
        id: 'content_item:post-1', entity_type: 'content_item', entity_id: 'post-1',
        title: 'Мастер-класс по новогоднему стилю', business_id: 'tpp', status: 'approved', urgency: 'urgent',
      }] } }}
      loading={false} slowLoading={false} command="" setCommand={vi.fn()} ask={vi.fn()}
      openTarget={openTarget} openProgress={vi.fn()} track={vi.fn()} />);
    expect(screen.getByRole('region', { name: 'Требуют внимания' })).toBeVisible();
    expect(screen.getByText(/Пост согласован/)).toBeVisible();
    expect(screen.queryByText(/нет задач|ничего не требуется/i)).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Открыть пост', exact: true }));
    expect(openTarget).toHaveBeenCalledWith('content', { kind: 'business', id: 'tpp', itemId: 'post-1' });
  });

  it('keeps urgent work above the preferred content plan', async () => {
    renderToday(<TodayMobileV2
      data={{ preference: { primary_flow: 'content', available_flows: ['content'] },
        work_sections: { needs_decision: [{ id: 'failed-1', title: 'Ошибка обновления', flow: 'maps', urgency: 'urgent' }] } }}
      loading={false} slowLoading={false} command="" setCommand={vi.fn()} ask={vi.fn()}
      openTarget={vi.fn()} openProgress={vi.fn()} track={vi.fn()} />);
    await waitFor(() => expect(screen.getByRole('heading', { name: 'Ошибка обновления' })).toBeVisible());
    expect(screen.getByRole('button', { name: 'Открыть контент-план' })).toBeVisible();
  });

  it('links the quick composer on Today to the same chat', async () => {
    const openTarget = vi.fn();
    renderToday(
      <TodayMobileV2
        data={{ scope: { kind: 'business', id: 'business-1', name: 'Тестовый бизнес' } }}
        loading={false}
        slowLoading={false}
        command=""
        setCommand={vi.fn()}
        ask={vi.fn()}
        openTarget={openTarget}
        openProgress={vi.fn()}
        track={vi.fn()}
      />,
    );

    expect(screen.getByRole('heading', { name: 'Чат с ЛокалОС' })).toBeVisible();
    expect(screen.getByRole('textbox', { name: 'Сообщение в чат' })).toBeVisible();
    expect(screen.queryByLabelText('Рабочий цикл LocalOS')).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Открыть чат' }));
    expect(openTarget).toHaveBeenCalledWith('operator');
  });

  it('opens network metric details from a compact summary', async () => {
    const openTarget = vi.fn();
    renderToday(
      <TodayMobileV2
        data={{
          scope: { kind: 'network', id: 'network-1', name: 'Сеть салонов' },
          focus_action: { title: 'Обновить данные сети', reason: 'Одна точка отстаёт', screen: 'finance' },
          data_health: { status: 'stale' },
          network_summary: { locations_count: 2, healthy_locations_count: 1, problem_locations_count: 1, finance: { total: 2, fresh: 1, stale: 1, due: 0, missing: 0 } },
          problem_locations: [{ business_id: 'business-2', business_name: 'Север', data_health_status: 'stale', problem_areas: ['maps'], focus_action: { cta_url: '/dashboard/card' }, target_scope: { kind: 'business', id: 'business-2' } }],
          location_breakdown: [{ business_id: 'business-2', business_name: 'Север', data_health: { status: 'stale' }, rhythm: { label: 'Ритм формируется' }, analytics_level: { label: 'Нужны данные', next_unlock: 'Загрузите свежую сводку.' } }],
          analytics_modules: [{ key: 'sales', label: 'Продажи и средний чек', status: 'locked', next_unlock: 'Добавьте данные: продажи и средний чек.' }],
        }}
        loading={false}
        slowLoading={false}
        command=""
        setCommand={vi.fn()}
        ask={vi.fn()}
        openTarget={openTarget}
        openProgress={vi.fn()}
        track={vi.fn()}
      />,
    );

    expect(screen.getByText('Следующий шаг')).toBeInTheDocument();
    expect(screen.getByText(/Актуальные данные по .* точек/)).toBeVisible();
    await userEvent.click(screen.getByRole('button', { name: 'Показатели по точкам' }));
    expect(openTarget).toHaveBeenCalledWith('progress');
  });

  it('uses natural Russian declension for community message counts', () => {
    renderToday(
      <TodayMobileV2
        data={{
          scope: { kind: 'business', id: 'business-1', name: 'Салон' },
          community_pulse: [{ id: 'topic-1', title: 'Рост цен', source_name: 'Beauty Owners', message_count: 21 }],
        }}
        loading={false}
        slowLoading={false}
        command=""
        setCommand={vi.fn()}
        ask={vi.fn()}
        openTarget={vi.fn()}
        openProgress={vi.fn()}
        track={vi.fn()}
      />,
    );

    expect(screen.getByText(/21 сообщение/)).toBeInTheDocument();
    expect(screen.queryByText(/21 сообщений/)).not.toBeInTheDocument();
  });

  it('keeps quiet days compact and omits optional setup when there is no data', () => {
    renderToday(<TodayMobileV2
      data={{ scope: { kind: 'business', id: 'business-1' }, data_health: { status: 'missing' } }}
      loading={false} slowLoading={false} command="" setCommand={vi.fn()} ask={vi.fn()}
      openTarget={vi.fn()} openProgress={vi.fn()} track={vi.fn()} />);

    expect(screen.getByText('Сегодня ничего не ждёт вашего решения')).toBeVisible();
    expect(screen.getByText('За сутки новых результатов нет')).toBeVisible();
    expect(screen.queryByRole('region', { name: 'Требуют внимания' })).not.toBeInTheDocument();
    expect(screen.queryByText('Показатели бизнеса')).not.toBeInTheDocument();
    expect(screen.getByRole('region', { name: 'Пульс сообщества' })).toBeVisible();
    expect(screen.getByRole('textbox', { name: 'Сообщение в чат' })).toBeVisible();
  });

  it('shows prepared posts and one partner update while keeping missing business facts in attention', () => {
    const partner = { id: 'partners:shop', business_id: 'shop', title: 'Подобрали потенциальных партнёров', screen: 'partnerships' };
    const post = { id: 'content_item:post', entity_type: 'content_item', entity_id: 'post', business_id: 'shop', title: 'Готовый черновик', status: 'draft_generated' };
    renderToday(<TodayMobileV2
      data={{ scope: { kind: 'business', id: 'shop' }, completed_results: [partner, post, {
        id: 'partner_found', kind: 'growth_achievement', title: 'Найден потенциальный партнёр',
      }], work_sections: { results: [{ ...partner, id: 'canonical_work:partners:shop' }], needs_decision: [post] },
      profile_reminders: [{ id: 'facts', title: 'Расскажите о бизнесе', screen: 'partnerships', business_id: 'shop' }] }}
      loading={false} slowLoading={false} command="" setCommand={vi.fn()} ask={vi.fn()}
      openTarget={vi.fn()} openProgress={vi.fn()} track={vi.fn()} />);
    const updates = within(screen.getByRole('region', { name: 'Что сделали' }));
    expect(updates.getAllByText('Подобрали потенциальных партнёров')).toHaveLength(1);
    expect(updates.queryByText('Найден потенциальный партнёр')).not.toBeInTheDocument();
    expect(updates.getByText('Готовый черновик')).toBeVisible();
    const attention = within(screen.getByRole('region', { name: 'Требуют внимания' }));
    expect(attention.getByRole('button', { name: /Добавьте факты о бизнесе/ })).toBeVisible();
    expect(attention.queryByText('Готовый черновик')).not.toBeInTheDocument();
  });

  it('keeps the quantified results visible before individual posts and opens the actual plan', async () => {
    const openTarget = vi.fn();
    const occurred_at = '2026-12-02T10:00:00Z';
    const business_id = 'shop';
    const posts = Array.from({ length: 5 }, (_, index) => ({
      id: `content_item:post-${index}`, kind: 'post_result', title: `Черновик ${index}`, occurred_at: '2026-12-02T11:00:00Z', business_id,
    }));
    renderToday(<TodayMobileV2 data={{ as_of: '2026-12-02T12:00:00Z', scope: { kind: 'business', id: business_id }, completed_results: [...posts,
      { id: 'partners:shop', kind: 'partners_found', screen: 'partnerships', title: 'Подобрали 11 потенциальных партнёров', occurred_at, business_id },
      { id: 'content_plan:plan', kind: 'content_plan_prepared', entity_type: 'content_plan', entity_id: 'plan', title: 'Собрали контент-план на 30 дней', description: '13 публикаций', occurred_at, business_id },
      { id: 'search-queries:shop', kind: 'search_queries_collected', title: 'Собрали 25 поисковых запросов', description: 'Кузовной ремонт', occurred_at, business_id },
    ] }} loading={false} slowLoading={false} command="" setCommand={vi.fn()} ask={vi.fn()} openTarget={openTarget} openProgress={vi.fn()} track={vi.fn()} />);
    expect(screen.getByText('Подобрали 11 потенциальных партнёров')).toBeVisible();
    expect(screen.getByText('13 публикаций')).toBeVisible();
    expect(screen.getByRole('link', { name: /Собрали 25 поисковых запросов/ })).toHaveAttribute('href', '/dashboard/card?tab=keywords&business_id=shop');
    await userEvent.click(screen.getByRole('button', { name: /Собрали контент-план/ }));
    expect(openTarget).toHaveBeenCalledWith('content', { kind: 'business', id: business_id, itemId: 'plan' });
  });

  it('labels older work with its date when there is no new result', () => {
    renderToday(<TodayMobileV2 data={{ as_of: '2026-12-02T12:00:00Z', recent_completed_results: [
      { id: 'services-prepared:shop', kind: 'services_prepared', title: 'Добавили в каталог 4 услуги', occurred_at: '2026-11-25T10:00:00Z' },
    ] }} loading={false} slowLoading={false} command="" setCommand={vi.fn()} ask={vi.fn()} openTarget={vi.fn()} openProgress={vi.fn()} track={vi.fn()} />);
    expect(screen.getByText('Недавние результаты')).toBeVisible();
    expect(screen.getByText('Добавили в каталог 4 услуги')).toBeVisible();
    expect(screen.getByText(/25 нояб/)).toBeVisible();
  });

  it('opens an exact post and clears only its unread marker', async () => {
    const openTarget = vi.fn();
    const user = userEvent.setup();
    renderToday(<TodayMobileV2
      data={{ work_sections: { results: [
        { id: 'content_item:first', entity_type: 'content_item', entity_id: 'first', business_id: 'location', title: 'Первый пост' },
        { id: 'content_item:next', entity_type: 'content_item', entity_id: 'next', business_id: 'location', title: 'Второй пост' },
      ], continue_work: [{ id: 'maps', screen: 'cards', title: 'Карты обновляются' }] } }}
      loading={false} slowLoading={false} command="" setCommand={vi.fn()} ask={vi.fn()}
      openTarget={openTarget} openProgress={vi.fn()} track={vi.fn()} />);
    const summary = screen.getByRole('region', { name: 'Что сделали' });
    expect(within(summary).getAllByText('Не просмотрено')).toHaveLength(2);
    await user.click(within(summary).getByRole('button', { name: /Второй пост/ }));
    expect(within(summary).getAllByText('Не просмотрено')).toHaveLength(1);
    expect(within(summary).getByRole('button', { name: /Второй пост/ })).toHaveAccessibleDescription('Просмотрено');
    expect(within(summary).getByRole('button', { name: /Первый пост/ })).toHaveAccessibleDescription('Не просмотрено');
    expect(openTarget).toHaveBeenCalledWith('content', { kind: 'business', id: 'location', itemId: 'next' });
  });
});
