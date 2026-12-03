import '@testing-library/jest-dom/vitest';
import { render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, expect, it, vi } from 'vitest';
import { LanguageContext, type Language } from '@/i18n/LanguageContext.logic';
import { en } from '@/i18n/locales/en';
import { financeRecommendationMetric } from '@/i18n/financeRecommendationMetric';
import { financeRecommendationAdvice, financeRecommendationTitle } from '@/i18n/financeRecommendationTitles';
import FinanceFirstStep from './FinanceFirstStep';

const languages: Language[] = ['ru', 'en', 'fr', 'es', 'el', 'de', 'th', 'ar', 'ha', 'tr', 'hy', 'kk'];

afterEach(() => vi.unstubAllGlobals());

it.each(languages)('shows the actual localized priority and target in %s', async (language) => {
  const recommendation = {
    code: 'high_no_show',
    target_metric: 'no_show_rate',
    title: 'Неявки забирают деньги',
    text: 'Неявки: 12,5%, норма до 4%. Введите подтверждения.',
    severity: 'high',
  };
  const kpis = { revenue: 12500, no_show_rate: 12.5 };
  const thresholds = { no_show_rate: { unit: '%', green_max: 4 } };
  vi.stubGlobal('fetch', vi.fn(async () => ({
    json: async () => ({ success: true, kpis, thresholds, recommendations: [recommendation] }),
  })));

  const { container } = render(
    <LanguageContext.Provider value={{ language, setLanguage: vi.fn(), t: en }}>
      <MemoryRouter><FinanceFirstStep currentBusinessId="example" /></MemoryRouter>
    </LanguageContext.Provider>,
  );

  const title = financeRecommendationTitle(language, recommendation.code, recommendation.title);
  const text = financeRecommendationAdvice(language, recommendation.code, recommendation.text);
  await screen.findByText(text || '');
  const next = within(container.querySelector('#finance-next-action') ?? container);
  expect(next.getByText(title || '')).toBeVisible();
  expect(next.getByText(text || '')).toBeVisible();
  const target = financeRecommendationMetric(language, recommendation.target_metric, kpis, thresholds);
  if (target?.target) {
    expect(Array.from(container.querySelectorAll('#finance-next-action bdi'), node => node.textContent)).toEqual([target.value, target.target]);
  }
  expect(screen.getAllByText(title || '').length).toBeGreaterThanOrEqual(2);
});
