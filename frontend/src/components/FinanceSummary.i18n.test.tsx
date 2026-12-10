import '@testing-library/jest-dom/vitest';
import { render, screen } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';

import { LanguageProvider } from '@/i18n/LanguageContext';
import type { Language } from '@/i18n/LanguageContext.logic';
import { getFinanceWorkspaceCopy } from '@/i18n/financeWorkspaceCopy';
import { localizedNumberFormat } from '@/i18n/localizedNumberFormat';

import FinancialMetrics from './FinancialMetrics';
import ROICalculator from './ROICalculator';

const languages: Language[] = ['ru', 'en', 'es', 'fr', 'de', 'el', 'tr', 'ar', 'th', 'hy', 'ha', 'kk'];

afterEach(() => {
  vi.unstubAllGlobals();
  window.localStorage.removeItem('language');
});

it.each(languages)('formats financial results in %s', async (language) => {
  window.localStorage.setItem('language', language);
  vi.stubGlobal('fetch', vi.fn(async (url: string) => ({
    json: async () => {
      if (url.includes('/finance/roi')) return {
        success: true,
        roi: { investment_amount: 4000, returns_amount: 5500, roi_percentage: 37.5, period_start: '2026-12-01', period_end: '2026-12-10' },
      };
      if (url.includes('/finance/breakdown')) return { success: false };
      return {
        success: true,
        period: { start_date: '2026-12-01', end_date: '2026-12-10' },
        growth: { revenue_growth: 12.5, orders_growth: 1 },
        metrics: { total_revenue: 12345, total_orders: 1500, average_check: 100, new_clients: 12, returning_clients: 66, retention_rate: 60 },
      };
    },
  })));

  render(<LanguageProvider><FinancialMetrics currentBusinessId="example" /><ROICalculator /></LanguageProvider>);

  const percent = { style: 'percent', minimumFractionDigits: 1, maximumFractionDigits: 1 };
  const growth = localizedNumberFormat(language, { ...percent, signDisplay: 'always' }).format(0.125);
  const roi = localizedNumberFormat(language, percent).format(0.375);
  const money = localizedNumberFormat(language, { style: 'currency', currency: 'RUB', maximumFractionDigits: 0 }).format(12345);
  const calendar = new Intl.DateTimeFormat(language, { calendar: 'gregory', dateStyle: 'medium', timeZone: 'UTC' });
  const period = calendar.format(new Date('2026-12-01')) + ' — ' + calendar.format(new Date('2026-12-10'));
  expect(await screen.findByText((_, element) => Array.from(element?.childNodes ?? []).some((node) => node.nodeType === Node.TEXT_NODE && node.textContent === growth))).toBeVisible();
  expect(await screen.findByText((_, element) => Array.from(element?.childNodes ?? []).some((node) => node.nodeType === Node.TEXT_NODE && node.textContent === roi))).toBeVisible();
  expect(screen.getByText((_, element) => Array.from(element?.childNodes ?? []).some((node) => node.nodeType === Node.TEXT_NODE && node.textContent === money))).toBeVisible();
  expect(screen.getAllByText((text) => text.includes(period.replace(/\s/g, ' ')))).toHaveLength(2);
  expect(screen.getByRole('button', { name: getFinanceWorkspaceCopy(language).refresh })).toBeVisible();
});
