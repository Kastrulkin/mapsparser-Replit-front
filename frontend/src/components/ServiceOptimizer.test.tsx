import { fireEvent, render, screen } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { LanguageContext } from '@/i18n/LanguageContext.logic';
import { en } from '@/i18n/locales/en';
import { serviceOptimizerSettingsCopy } from '@/i18n/serviceOptimizerSettingsCopy';
import ServiceOptimizer from './ServiceOptimizer';

afterEach(() => vi.unstubAllGlobals());

it('uses the current interface language without resetting the selected output language', () => {
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ json: async () => ({ success: true, examples: [] }) }));
  const setLanguage = vi.fn();
  const view = render(
    <LanguageContext.Provider value={{ language: 'en', t: en, setLanguage }}>
      <ServiceOptimizer />
    </LanguageContext.Provider>,
  );
  fireEvent.change(screen.getByRole('combobox', { name: 'Output language' }), { target: { value: 'tr' } });

  view.rerender(
    <LanguageContext.Provider value={{ language: 'kk', t: en, setLanguage }}>
      <ServiceOptimizer />
    </LanguageContext.Provider>,
  );
  expect(screen.getByRole('heading', { name: 'Картадағы карточкаға арналған қызмет сипаттамалары' })).toBeInTheDocument();
  expect(screen.getByRole('combobox', { name: 'Нәтиже тілі' })).toHaveValue('tr');
});

it('provides all settings labels in each project language', () => {
  expect(Object.keys(serviceOptimizerSettingsCopy)).toHaveLength(12);
  for (const strings of Object.values(serviceOptimizerSettingsCopy)) {
    expect(strings).toHaveLength(21);
    expect(strings.every((label) => label.trim().length > 0)).toBe(true);
  }
});
