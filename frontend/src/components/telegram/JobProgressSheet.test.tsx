import { LanguageContext } from '@/i18n/LanguageContext.logic';
import { en } from '@/i18n/locales/en';
import '@testing-library/jest-dom/vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import JobProgressSheet from './JobProgressSheet';

describe('JobProgressSheet', () => {
  it('shows a real stage and lets the user close a running job', () => {
    const close = vi.fn();
    render(<JobProgressSheet job={{ id: 'job-1', kind: 'content_plan_generate', status: 'running', progress: 35, stage: 'Сверяем услуги и спрос', available_actions: ['cancel'] }} onClose={close} />);

    expect(screen.getByText('Сверяем услуги и спрос')).toBeInTheDocument();
    expect(screen.getByText(/^35\s*%$/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Закрыть' }));
    expect(close).toHaveBeenCalledOnce();
  });

  it('shows localized progress and a failure action despite Russian server text', () => {
    const retry = vi.fn();
    const sheet = (status: string, progress: number) => (
      <LanguageContext.Provider value={{ language: 'fr', setLanguage: vi.fn(), t: en }}>
        <JobProgressSheet job={{ id: 'draft', kind: 'content_draft_generate', status, progress, stage: 'Сверяем тему', error: status === 'failed' ? 'Сервис не ответил' : undefined, available_actions: status === 'failed' ? ['retry'] : [] }} onClose={vi.fn()} onRetry={retry} />
      </LanguageContext.Provider>
    );
    const view = render(sheet('running', 35));
    expect(screen.getByRole('progressbar', { name: 'Rédaction de la publication' })).toHaveAttribute('aria-valuenow', '35');
    expect(screen.queryByText('Сверяем тему')).not.toBeInTheDocument();
    view.rerender(sheet('failed', 100));
    expect(screen.getByRole('heading', { name: 'Impossible de terminer la tâche' })).toBeVisible();
    expect(screen.queryByText('Сервис не ответил')).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Réessayer' }));
    expect(retry).toHaveBeenCalledOnce();
  });

  it('offers retry only when the backend allows it', () => {
    const retry = vi.fn();
    render(<JobProgressSheet job={{ id: 'job-2', kind: 'content_draft_generate', status: 'failed', progress: 100, error: 'Сервис не ответил', available_actions: ['retry'] }} onClose={() => undefined} onRetry={retry} />);

    fireEvent.click(screen.getByRole('button', { name: 'Повторить' }));
    expect(retry).toHaveBeenCalledOnce();
  });
});
