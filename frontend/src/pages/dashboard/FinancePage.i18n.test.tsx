import { useEffect, type ReactNode } from 'react';
import { render, screen } from '@testing-library/react';
import { MemoryRouter, Outlet, Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { LanguageProvider } from '@/i18n/LanguageContext';
import { newAuth } from '@/lib/auth_new';
import { FinancePage } from './FinancePage';

vi.mock('@/lib/auth_new', () => ({
  newAuth: {
    makeRequest: vi.fn(),
  },
}));

const { financeState } = vi.hoisted(() => ({ financeState: { dailyActive: false } }));

vi.mock('@/components/FinanceDailyPanel', () => ({
  FinanceDailyPanel: ({ onActive }: { onActive: (active: boolean) => void }) => {
    useEffect(() => onActive(financeState.dailyActive), [onActive]);
    return null;
  },
}));

vi.mock('@/components/FinanceFirstStep', () => ({
  default: ({ setupTools }: { setupTools: ReactNode }) => <div data-testid="finance-setup">{setupTools}</div>,
}));

vi.mock('@/components/FinanceImportPanel', () => ({
  default: ({ language }: { language?: string }) => <div data-testid="import-language">{language}</div>,
}));
vi.mock('@/components/FinanceThresholdsPanel', () => ({
  default: ({ language }: { language?: string }) => <div data-testid="thresholds-language">{language}</div>,
}));
vi.mock('@/components/FinancialMetrics', () => ({ default: () => null }));
vi.mock('@/components/ROICalculator', () => ({ default: () => null }));
vi.mock('@/components/TransactionTable', () => ({ default: () => null }));

const ContextRoute = () => <Outlet context={{ currentBusinessId: 'demo-business' }} />;

describe('FinancePage localization', () => {
  beforeEach(() => {
    window.localStorage.clear();
    window.localStorage.setItem('language', 'de');
    vi.mocked(newAuth.makeRequest).mockResolvedValue({ requests: [], data_health: null });
  });

  it.each([false, true])('passes German to finance import when daily mode is %s', async (dailyActive) => {
    financeState.dailyActive = dailyActive;
    render(
      <MemoryRouter initialEntries={['/dashboard/finance?tab=import']}>
        <LanguageProvider>
          <Routes>
            <Route element={<ContextRoute />}>
              <Route path="/dashboard/finance" element={<FinancePage />} />
            </Route>
          </Routes>
        </LanguageProvider>
      </MemoryRouter>,
    );

    expect(await screen.findByRole('heading', { name: 'Finanzen' })).toBeInTheDocument();
    expect(screen.getByTestId('import-language')).toHaveTextContent(/^de$/);
    expect(Boolean(screen.queryByTestId('finance-setup'))).toBe(!dailyActive);
    if (!dailyActive) expect(screen.getByTestId('thresholds-language')).toHaveTextContent(/^de$/);
  });
});
