import '@testing-library/jest-dom/vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { AnimatePresence } from 'framer-motion';
import type { ReactElement } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { TodayMobileV2 } from './TodayMobileV2';

const locale = vi.hoisted(() => ({ value: 'ru' }));
vi.mock('@/i18n/LanguageContext.logic', () => ({ useLanguage: () => ({ language: locale.value }) }));

// Navigation and scope assertions use real final styles without a wall-clock entrance animation.
// Browser checks retain the normal animation; no visibility assertion is replaced here.
function renderToday(ui: ReactElement) {
  return render(<AnimatePresence initial={false}>{ui}</AnimatePresence>);
}

describe('TodayMobileV2', () => {
  it('renders structured network reasons with localized numbers and keeps the location name', () => {
    locale.value = 'fr';
    try {
      renderToday(<TodayMobileV2
        data={{
          scope: { kind: 'network', id: 'network-1' },
          focus_action: {
            title: 'Салон Север',
            reason: 'без ответа: 3, данные старше 8 дн., рейтинг 4.2',
            location_attention: { unanswered_reviews: 3, map_age_days: 8, rating: 4.2 },
          },
        }}
        loading={false} slowLoading={false} command="" setCommand={vi.fn()} ask={vi.fn()}
        openTarget={vi.fn()} openProgress={vi.fn()} track={vi.fn()} />);
      expect(screen.getByRole('heading', { name: 'Салон Север' })).toBeVisible();
      expect(screen.getByText('Avis sans réponse : 3 · Jours depuis la mise à jour : 8 · Note : 4,2')).toBeVisible();
      expect(screen.queryByText(/без ответа: 3/)).not.toBeInTheDocument();
    } finally {
      locale.value = 'ru';
    }
  });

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

  it('keeps urgent work above the preferred content plan', async () => {
    renderToday(<TodayMobileV2
      data={{ preference: { primary_flow: 'content', available_flows: ['content'] },
        work_sections: { needs_decision: [{ id: 'failed-1', title: 'Ошибка обновления', flow: 'maps', urgency: 'urgent' }] } }}
      loading={false} slowLoading={false} command="" setCommand={vi.fn()} ask={vi.fn()}
      openTarget={vi.fn()} openProgress={vi.fn()} track={vi.fn()} />);
    await waitFor(() => expect(screen.getByRole('heading', { name: 'Ошибка обновления' })).toBeVisible());
    expect(screen.getByRole('heading', { name: 'Контент-план', level: 2 })).toBeVisible();
  });

  it('keeps the ЛокалОС assignment field visible in Russian', () => {
    renderToday(
      <TodayMobileV2
        data={{ scope: { kind: 'business', id: 'business-1', name: 'Тестовый бизнес' } }}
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

    expect(screen.getByRole('heading', { name: 'Поручить ЛокалОС' })).toBeInTheDocument();
    expect(screen.getByPlaceholderText('Например: подготовь ответы')).toBeVisible();
    expect(screen.queryByRole('button', { name: 'Поручить ЛокалОС' })).not.toBeInTheDocument();
  });

  it('opens a network card problem directly in the card screen for that location', async () => {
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

    expect(screen.getByText('Что сделать сейчас')).toBeInTheDocument();
    expect(screen.getByText('Данные по точкам')).toBeVisible();
    await userEvent.click(screen.getByRole('button', { name: /Север/ }));
    expect(openTarget).toHaveBeenCalledWith('cards', { kind: 'business', id: 'business-2' });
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

  it('shows a useful business history reminder and opens the right business', async () => {
    const openTarget = vi.fn();
    renderToday(
      <TodayMobileV2
        data={{
          scope: { kind: 'business', id: 'business-1', name: 'Органика' },
          profile_reminders: [{
            id: 'business-history:business-1',
            title: 'Расскажите о бизнесе',
            description: 'ЛокалОС будет точнее готовить контент и предложения партнёрам.',
            screen: 'partnerships',
            target_scope: { kind: 'business', id: 'business-1' },
          }],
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

    expect(screen.getByRole('heading', { name: 'Сделайте ЛокалОС точнее' })).toBeVisible();
    await userEvent.click(screen.getByRole('button', { name: /Расскажите о бизнесе/ }));
    expect(openTarget).toHaveBeenCalledWith('partnerships', { kind: 'business', id: 'business-1' });
  });
});
