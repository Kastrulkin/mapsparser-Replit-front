import { render, screen } from '@testing-library/react';
import { expect, it, vi } from 'vitest';
import { PartnershipReadOnlyContext } from './PartnershipReadOnly';
import { PartnershipDraftsSection } from './PartnershipOperationalSections';

it('lets an observer read and refresh a draft while disabling edits and approvals', () => {
  render(<PartnershipReadOnlyContext.Provider value={true}><PartnershipDraftsSection
    drafts={[{ id: 'draft', lead_id: 'lead', lead_name: 'QA Partner', generated_text: 'Saved reply draft', status: 'generated' }]}
    selectedDraftIds={[]} draftView="all" draftViewOptions={[{ value: 'all', label: 'Все письма' }]} loading={false}
    onDraftViewChange={vi.fn()} onRefresh={vi.fn()} onBulkApprove={vi.fn()} onBulkDelete={vi.fn()}
    onToggleAll={vi.fn()} onToggleDraft={vi.fn()} onDraftTextChange={vi.fn()} onApproveDraft={vi.fn()} onSaveDraft={vi.fn()}
  /></PartnershipReadOnlyContext.Provider>);
  expect(screen.getByRole('textbox')).toHaveValue('Saved reply draft');
  expect(screen.getByRole('textbox')).toHaveAttribute('readonly');
  expect(screen.getByRole('button', { name: 'Утвердить для отправки' })).toBeDisabled();
  expect(screen.getByRole('button', { name: 'Сохранить черновик' })).toBeDisabled();
  expect(screen.getByRole('button', { name: 'Обновить' })).toBeEnabled();
});
