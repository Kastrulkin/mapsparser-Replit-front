import '@testing-library/jest-dom/vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { LEAD_JOURNEY_STORAGE_KEY } from '@/lib/leadJourney';
import LeadJourneyOnboarding from './LeadJourneyOnboarding';

describe('LeadJourneyOnboarding', () => {
  beforeEach(() => window.localStorage.clear());

  it('opens the workspace without requiring a direction', async () => {
    const finish = vi.fn();
    render(<LeadJourneyOnboarding onFinish={finish} />);

    await userEvent.click(screen.getByRole('button', { name: 'Перейти к работе' }));
    expect(finish).toHaveBeenCalledWith();
    expect(window.localStorage.getItem(LEAD_JOURNEY_STORAGE_KEY)).toBeNull();
  });

  it('uses the same direction-detail-result flow in the Mini App', async () => {
    const user = userEvent.setup();
    const finish = vi.fn();
    render(<LeadJourneyOnboarding onFinish={finish} />);

    expect(screen.getByRole('heading', { name: 'С чего начнём?' })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /Бизнесы рядом/ }));
    expect(await screen.findByRole('heading', { name: 'Предложение, полезное обеим сторонам' })).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Подготовить предложение партнёру' }));
    expect(await screen.findByRole('heading', { name: 'Предложение партнёру подготовлено' })).toBeInTheDocument();
    expect(screen.getByText('Пример результата')).toBeVisible();

    await user.click(screen.getByRole('button', { name: 'Открыть рабочий шаг' }));
    expect(finish).toHaveBeenCalledWith('partnerships');
    expect(window.localStorage.getItem(LEAD_JOURNEY_STORAGE_KEY)).toBe('partnerships');
  }, 15_000);
});
