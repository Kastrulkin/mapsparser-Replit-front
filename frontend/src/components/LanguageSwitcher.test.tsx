import '@testing-library/jest-dom/vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, expect, it } from 'vitest';
import { LanguageProvider } from '@/i18n/LanguageContext';
import { LanguageSwitcher } from './LanguageSwitcher';

afterEach(() => {
  window.localStorage.clear();
  window.history.replaceState({}, '', '/');
});

it('announces the active language and preserves the cabinet location when switching by keyboard', async () => {
  window.history.replaceState({}, '', '/dashboard/finance?tab=import&lang=es#preview');
  const user = userEvent.setup();
  render(<LanguageProvider><LanguageSwitcher /></LanguageProvider>);
  await screen.findByRole('button', { name: 'Idioma · Español' });
  await user.tab();
  await user.keyboard('{Enter}');
  expect(screen.getAllByRole('menuitemradio')).toHaveLength(12);
  expect(screen.getByRole('menuitemradio', { name: 'Español' })).toHaveAttribute('aria-checked', 'true');
  const kazakh = screen.getByRole('menuitemradio', { name: 'Қазақша' });
  kazakh.focus();
  await user.keyboard('{Enter}');
  expect(await screen.findByRole('button', { name: 'Тіл · Қазақша' })).toBeVisible();
  expect(window.localStorage.getItem('language')).toBe('kk');
  expect(window.location.pathname + window.location.search + window.location.hash)
    .toBe('/dashboard/finance?tab=import&lang=kk#preview');
});
