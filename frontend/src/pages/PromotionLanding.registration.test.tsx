import '@testing-library/jest-dom/vitest';
import { cleanup, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, expect, it, vi } from 'vitest';
import PromotionLanding from './PromotionLanding';

vi.mock('@/components/Footer', () => ({ default: () => null }));
vi.mock('@/content/useLocalizedCollections', () => ({ useLocalizedCases: () => ({ cases: [], isLoading: false }) }));
vi.mock('@/i18n/LanguageContext.logic', () => ({ useLanguage: () => ({ language: 'ru' }) }));

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  cleanup();
});

it.each(['true', 'false'])('keeps one registration entry on the home page with branch flag %s', flag => {
  vi.stubGlobal('scrollTo', vi.fn());
  vi.stubEnv('VITE_REGISTRATION_BRANCH_SEARCH', flag);
  render(<MemoryRouter initialEntries={['/?lang=ru&utm_source=maps&tab=login&business_id=other']}>
    <PromotionLanding />
  </MemoryRouter>);
  const find = screen.getByRole('link', { name: 'Найти мой бизнес' });
  expect(find).toHaveAttribute('href', '/login?lang=ru&utm_source=maps&tab=register');
  expect(screen.queryByText('Начните с аудита карт')).not.toBeInTheDocument();
  expect(screen.queryByLabelText('Ссылка на карточку на картах')).not.toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Хочу клиентов' })).toBeVisible();
});
