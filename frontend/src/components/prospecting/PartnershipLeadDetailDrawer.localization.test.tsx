import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { expect, it, vi } from 'vitest';

import { LanguageContext, type Language } from '@/i18n/LanguageContext.logic';
import { partnershipDetailProposalCopy } from '@/i18n/partnershipDetailProposalCopy';
import { en } from '@/i18n/locales/en';
import { localizedNumberFormat } from '@/i18n/localizedNumberFormat';
import { partnershipDetailSectionsCopy } from '@/i18n/partnershipDetailSectionsCopy';
import PartnershipLeadDetailDrawer from './PartnershipLeadDetailDrawer';

it.each<Language>(['ru', 'en', 'es', 'fr', 'de', 'el', 'tr', 'ar', 'th', 'hy', 'ha', 'kk'])(
  'localizes assessment and source fields in %s',
  language => {
    const [assessment, sources] = partnershipDetailSectionsCopy[language];
    const [[room, , , , , create, template], [firstMessage], [editor]] = partnershipDetailProposalCopy[language];
    const prepareRoom = vi.fn();
    const leadEdit = {
      name: 'Sample Partner', city: 'Kazan', category: 'Coffee', address: '', phone: '', email: '',
      website: '', telegram_url: '', whatsapp_url: '',
    };
    render(
      <LanguageContext.Provider value={{ language, t: en, setLanguage: vi.fn() }}>
        <MemoryRouter>
          <PartnershipLeadDetailDrawer
            selectedLead={{ id: 'sample', name: leadEdit.name, external_source_id: 'source-42' }}
            stagePresentation={{ label: '—' }}
            auditPresentation={{ label: '—', primary: '—' }}
            matchData={{ readiness_code: 'ready', match_score: 75, overlap: ['Espresso'] }}
            draftText="Original draft content" onPrepareSalesRoom={prepareRoom}
            onClose={vi.fn()} selectedLeadPhotos={[]} leadEdit={leadEdit} setLeadEdit={vi.fn()}
            onSaveLeadContacts={vi.fn()} pilotCohortOptions={[]} onPilotCohortChange={vi.fn()}
          />
        </MemoryRouter>
      </LanguageContext.Provider>,
    );
    expect(screen.getByText(assessment[1], { exact: true })).toBeInTheDocument();
    expect(screen.getByText(assessment[3], { exact: true })).toBeInTheDocument();
    expect(screen.getByText(sources[0], { exact: true })).toBeInTheDocument();
    expect(screen.getByText(sources[3], { exact: true })).toBeInTheDocument();
    expect(screen.getByText('source-42', { exact: true })).toBeInTheDocument();
    expect(screen.getByText('Espresso', { exact: true })).toBeInTheDocument();
    const percent = localizedNumberFormat(language, { style: 'percent' }).format(0.75);
    expect(screen.getByText((_, element) => element?.textContent === percent)).toBeInTheDocument();
    expect(screen.getByText(room, { exact: true })).toBeInTheDocument();
    expect(screen.getByRole('textbox', { name: firstMessage })).toHaveValue('Original draft content');
    expect(screen.getByText(editor, { exact: true })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: create, exact: true }));
    fireEvent.click(screen.getByRole('button', { name: template, exact: true }));
    expect(prepareRoom.mock.calls).toEqual([['audited'], ['template']]);
  },
);
