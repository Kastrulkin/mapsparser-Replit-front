import { fireEvent, render, screen, within } from '@testing-library/react';
import { MemoryRouter, Outlet, Route, Routes } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import { LanguageContext } from '@/i18n/LanguageContext.logic';
import { en } from '@/i18n/locales/en';

import { AgentBlueprintsPage } from './AgentBlueprintsPage';

vi.mock('./agents/RiderraAcquisitionAutomation', () => ({ RiderraAcquisitionAutomation: () => null }));
vi.mock('./agents/GoogleContentAutomation', () => ({ GoogleContentAutomation: () => null }));
vi.mock('./ChatsPage', () => ({ EmployeeChatTest: () => null }));
vi.mock('./AgentBlueprintsWorkspace', () => ({ AgentBlueprintsWorkspace: () => <div>Task workspace</div> }));
vi.mock('./agents/ClientCommunicationWorkspace', () => ({ ClientCommunicationWorkspace: () => <div>Client workspace</div> }));

describe('automation navigation', () => {
  it('updates the navigation language without losing the selected workspace', async () => {
    const router = (
      <MemoryRouter initialEntries={['/dashboard/agents']}>
        <Routes>
          <Route element={<Outlet context={{ demoMode: false }} />}>
            <Route path="/dashboard/agents" element={<AgentBlueprintsPage />} />
          </Route>
        </Routes>
      </MemoryRouter>
    );
    const context = { setLanguage: vi.fn(), t: en };
    const { rerender } = render(<LanguageContext.Provider value={{ ...context, language: 'en' }}>{router}</LanguageContext.Provider>);
    expect(await screen.findByText('Task workspace')).toBeVisible();
    const navigation = screen.getByRole('navigation', { name: 'Automation sections' });
    fireEvent.click(within(navigation).getByRole('button', { name: 'Client communication' }));
    expect(screen.getByText('Client workspace')).toBeVisible();

    rerender(<LanguageContext.Provider value={{ ...context, language: 'kk' }}>{router}</LanguageContext.Provider>);
    const kazakhNavigation = screen.getByRole('navigation', { name: 'Автоматтандыру бөлімдері' });
    expect(within(kazakhNavigation).getByRole('button', { name: 'Клиенттермен байланыс', pressed: true })).toBeVisible();
    expect(screen.getByText('Client workspace')).toBeVisible();
  });
});
