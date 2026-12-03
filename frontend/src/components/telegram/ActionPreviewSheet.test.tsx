import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import ActionPreviewSheet from './ActionPreviewSheet';

describe('ActionPreviewSheet', () => {
  it('shows targets, cost and performs one explicit confirmation', async () => {
    const confirm = vi.fn();
    const cancel = vi.fn();
    const user = userEvent.setup();
    render(<ActionPreviewSheet preview={{ action_id: 'action-1', target_businesses: [{ id: 'business-1', name: 'Intellectum' }], objects: [{ id: 'review-1' }, { id: 'review-2' }], changes: [{ object_id: 'review-1', label: 'Подготовить ответы' }], estimated_credits: 2 }} busy={false} confirmLabel="Подготовить" onCancel={cancel} onConfirm={confirm} />);

    expect(screen.getByRole('dialog', { name: 'Проверьте действие' })).toBeInTheDocument();
    expect(screen.getByText('Intellectum')).toBeInTheDocument();
    expect(screen.getByText('2', { selector: 'b' })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Подготовить' }));

    expect(confirm).toHaveBeenCalledTimes(1);
    expect(cancel).not.toHaveBeenCalled();
  });

  it('shows the server-reviewed plan period and frequency in Kazakh', async () => {
    const confirm = vi.fn();
    const user = userEvent.setup();
    render(<ActionPreviewSheet preview={{
      action_id: 'plan-action', capability: 'content.plan.generate',
      objects: [{ id: 'business-1', period_days: 14, density: 'active' }],
      changes: [{ label: 'Собрать контент-план на 14 дней' }],
    }} busy={false} planLanguage="kk" onCancel={vi.fn()} onConfirm={confirm} />);
    expect(screen.getByRole('dialog', { name: 'Жоспар параметрлерін тексеріңіз' })).toBeVisible();
    expect(screen.getByText(/14 күн.*Аптасына 3 рет/)).toBeVisible();
    expect(screen.queryByText('Собрать контент-план на 14 дней')).not.toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Жоспар құру' }));
    expect(confirm).toHaveBeenCalledTimes(1);
  });

  it('localizes a plan deletion and keeps cancellation separate from confirmation', async () => {
    const confirm = vi.fn();
    const cancel = vi.fn();
    const user = userEvent.setup();
    render(<ActionPreviewSheet preview={{
      action_id: 'delete-plan', capability: 'content.plan.delete',
      objects: [{ id: 'plan', title: 'Printemps', items_count: 2 }],
      changes: [{ label: 'Удалить контент-план' }],
    }} busy={false} deleteLanguage="fr" onCancel={cancel} onConfirm={confirm} />);
    expect(screen.getByRole('dialog', { name: 'Supprimer le calendrier éditorial ?' })).toBeVisible();
    expect(screen.getByText(/Printemps.*resteront sur leurs plateformes/)).toBeVisible();
    expect(screen.getByText('Publications : 2')).toBeVisible();
    expect(screen.queryByText('Удалить контент-план')).not.toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Annuler' }));
    expect(cancel).toHaveBeenCalledTimes(1);
    expect(confirm).not.toHaveBeenCalled();
  });

  it('shows the saved topic and explicit draft confirmation in French', async () => {
    const confirm = vi.fn();
    const user = userEvent.setup();
    render(<ActionPreviewSheet preview={{
      action_id: 'draft', capability: 'content.item.generate',
      objects: [{ id: 'post', theme: 'Летний уход' }],
      changes: [{ label: 'Создать текст публикации' }], estimated_credits: 1,
    }} busy={false} draftLanguage="fr" confirmLabel="Rédiger un brouillon" onCancel={vi.fn()} onConfirm={confirm} />);
    expect(screen.getByRole('dialog', { name: 'Préparer un brouillon ?' })).toBeVisible();
    expect(screen.getByText('Летний уход')).toBeVisible();
    expect(screen.getByText('1', { selector: 'b' })).toBeVisible();
    expect(screen.queryByText('Создать текст публикации')).not.toBeInTheDocument();
    expect(confirm).not.toHaveBeenCalled();
    await user.click(screen.getByRole('button', { name: 'Rédiger un brouillon' }));
    expect(confirm).toHaveBeenCalledTimes(1);
  });

  it('shows the selected service and localized archive consequences before confirmation', () => {
    const confirm = vi.fn();
    render(<ActionPreviewSheet preview={{
      action_id: 'archive', capability: 'services.archive',
      objects: [{ id: 'service', name: 'Маникюр' }], changes: [{ label: 'Убрать услугу в архив' }],
    }} busy={false} serviceLanguage="fr" onCancel={vi.fn()} onConfirm={confirm} />);
    expect(screen.getByRole('dialog', { name: 'Archiver cette prestation ?' })).toBeVisible();
    expect(screen.getByText('Маникюр')).toBeVisible();
    expect(screen.getByText(/quittera la liste active/)).toBeVisible();
    expect(screen.getByRole('button', { name: 'Archiver' })).toBeVisible();
    expect(confirm).not.toHaveBeenCalled();
  });

  it('blocks dismissal while confirmation is running', async () => {
    const cancel = vi.fn();
    const user = userEvent.setup();
    render(<ActionPreviewSheet preview={{ action_id: 'action-1' }} busy onCancel={cancel} onConfirm={() => undefined} />);

    await user.click(screen.getByRole('button', { name: 'Закрыть проверку' }));
    expect(cancel).not.toHaveBeenCalled();
  });

  it('uses the correct Russian form for two publications', () => {
    render(<ActionPreviewSheet preview={{ action_id: 'action-1', changes: [{ object_id: 'plan-1', label: 'Удалить план', items_count: 2 }] }} busy={false} onCancel={() => undefined} onConfirm={() => undefined} />);

    expect(screen.getByText(/2 публикации/)).toBeInTheDocument();
    expect(screen.queryByText(/2 публикаций/)).not.toBeInTheDocument();
  });
});
