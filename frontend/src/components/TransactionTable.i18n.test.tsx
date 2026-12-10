import '@testing-library/jest-dom/vitest';
import { render, screen } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';

import { LanguageProvider } from '@/i18n/LanguageContext';
import type { Language } from '@/i18n/LanguageContext.logic';
import { localizedNumberFormat } from '@/i18n/localizedNumberFormat';

import TransactionTable from './TransactionTable';

const languages: Language[] = ['ru', 'en', 'es', 'fr', 'de', 'el', 'tr', 'ar', 'th', 'hy', 'ha', 'kk'];

afterEach(() => {
  vi.unstubAllGlobals();
  window.localStorage.removeItem('language');
});

it.each(languages)('formats transaction dates and ruble amounts in %s', async (language) => {
  window.localStorage.setItem('language', language);
  vi.stubGlobal('fetch', vi.fn(async () => ({
    ok: true,
    json: async () => ({
      success: true,
      transactions: [{ id: 'payment', transaction_date: '2026-12-01', amount: 1234.5 }],
    }),
  })));

  render(<LanguageProvider><TransactionTable currentBusinessId="example" /></LanguageProvider>);

  const date = new Intl.DateTimeFormat(language, { calendar: 'gregory', timeZone: 'UTC' });
  const money = localizedNumberFormat(language, { style: 'currency', currency: 'RUB', minimumFractionDigits: 0 });
  expect(await screen.findByRole('cell', { name: date.format(new Date('2026-12-01')) })).toBeVisible();
  const matches = await screen.findAllByText((_, element) =>
    element?.tagName === 'TD' && element.textContent === money.format(1234.5),
  );
  expect(matches[0]).toBeVisible();
});
