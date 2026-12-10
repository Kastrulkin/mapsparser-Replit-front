import '@testing-library/jest-dom/vitest';
import { fireEvent, render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, expect, it, vi } from 'vitest';
import { LanguageContext, type Language } from '@/i18n/LanguageContext.logic';
import { financeDataQualityCopy, financeQualityLabels } from '@/i18n/financeDataQualityCopy';
import { financeExampleCopy } from '@/i18n/financeExampleCopy';
import { financeDesktopHistoryCopy, financeHistoryPeriods } from '@/i18n/financeDesktopHistoryCopy';
import { financeThresholdMetricLabel } from '@/i18n/financeThresholdCopy';
import { financeDesktopRecordsCopy } from '@/i18n/financeDesktopRecordsCopy';
import { financeRecordsCopy } from '@/i18n/miniAppFinanceRecordsCopy';
import { localizedNumberFormat } from '@/i18n/localizedNumberFormat';
import { financeDesktopManualCopy } from '@/i18n/financeDesktopManualCopy';
import { miniAppFinanceNavigationCopy } from '@/i18n/miniAppFinanceNavigationCopy';
import { getFinanceWorkspaceCopy, type FinanceWorkspaceCopy } from '@/i18n/financeWorkspaceCopy';
import { financeManualFieldLabels, financeManualFormCopy } from '@/i18n/miniAppFinanceManualCopy';
import { en } from '@/i18n/locales/en';
import { financeRecommendationMetric } from '@/i18n/financeRecommendationMetric';
import { financeRecommendationAdvice, financeRecommendationTitle } from '@/i18n/financeRecommendationTitles';
import FinanceFirstStep from './FinanceFirstStep';

const languages: Language[] = ['ru', 'en', 'fr', 'es', 'el', 'de', 'th', 'ar', 'ha', 'tr', 'hy', 'kk'];

afterEach(() => vi.unstubAllGlobals());

it.each(languages.filter((language) => language !== 'en'))('translates overview guidance and periods in %s', (language) => {
  const copy = getFinanceWorkspaceCopy(language);
  const english = getFinanceWorkspaceCopy('en');
  const keys: Array<keyof FinanceWorkspaceCopy> = ['quality', 'noUrgent', 'priorityTitle', 'occupancyImpact', 'rebookingImpact', 'noShowsImpact'];
  for (const key of keys) expect(copy[key]).not.toBe(english[key]);
  expect(copy.presets).not.toEqual(english.presets);
});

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


it.each(languages)('localizes finance manual entry and retains the numeric payload in %s', async (language) => {
  const ui = financeDesktopManualCopy[language];
  const fields = financeManualFieldLabels[language];
  const form = financeManualFormCopy[language];
  const fetchMock = vi.fn(async (_url: string, _request?: RequestInit) => ({
    json: async () => ({ success: true, kpis: { revenue: 50 }, services: [], recommendations: [] }),
  }));
  vi.stubGlobal('fetch', fetchMock);

  const { container } = render(
    <LanguageContext.Provider value={{ language, setLanguage: vi.fn(), t: en }}>
      <MemoryRouter><FinanceFirstStep currentBusinessId="example" /></MemoryRouter>
    </LanguageContext.Provider>,
  );

  const data = await screen.findByRole('tab', { name: getFinanceWorkspaceCopy(language).tabs[1] });
  fireEvent.mouseDown(data, { button: 0, ctrlKey: false });
  const panel = within(container.querySelector('#finance-quick-input') ?? container);
  fireEvent.click(await panel.findByRole('button', { name: ui[10] }));
  expect(panel.getByRole('combobox', { name: ui[12] })).toBeVisible();
  expect(panel.getByLabelText(ui[16])).toBeVisible();
  expect(panel.getByLabelText(ui[17])).toBeVisible();

  for (const [field, hint, input] of [[6, 6, 10], [12, 7, 17], [18, 8, 19]]) {
    fireEvent.click(panel.getByRole('button', { name: fields[field] + ' ' + ui[hint] }));
    expect(panel.getByRole('spinbutton', { name: fields[input] })).toBeVisible();
  }
  fireEvent.click(panel.getByRole('button', { name: ui[4] + ' ' + ui[5] }));
  fireEvent.change(panel.getByRole('spinbutton', { name: fields[0] }), { target: { value: '125' } });
  fireEvent.click(panel.getByRole('button', { name: form[18] }));
  expect(await screen.findByText(form[14])).toBeVisible();
  const request = fetchMock.mock.calls.find(([url]) => url === '/api/finance/manual-entry')?.[1];
  expect(JSON.parse(String(request?.body))).toMatchObject({
    business_id: 'example',
    entries: [{ type: 'revenue', category: 'sales', amount: 125 }],
  });
});


it.each(languages)('localizes finance tables, classification and chart messages in %s', async (language) => {
  vi.stubGlobal('ResizeObserver', class {
    observe() {}
    unobserve() {}
    disconnect() {}
  });
  const ui = financeDesktopRecordsCopy[language];
  const copy = getFinanceWorkspaceCopy(language);
  const fields = financeManualFieldLabels[language];
  const records = financeRecordsCopy[language];
  vi.stubGlobal('fetch', vi.fn(async () => ({
    json: async () => ({
      success: true, kpis: { revenue: 50 }, recommendations: [],
      services: [{ service_name: 'Haircut', status: 'busy_without_profit', gross_margin: 12.5, visits_count: 7 }],
      staff: [{ staff_name: 'Sam', occupancy: 0.5 }],
      workplaces: [],
    }),
  })));

  render(
    <LanguageContext.Provider value={{ language, setLanguage: vi.fn(), t: en }}>
      <MemoryRouter><FinanceFirstStep currentBusinessId="example" /></MemoryRouter>
    </LanguageContext.Provider>,
  );

  const selectTab = (name: string) => fireEvent.mouseDown(screen.getByRole('tab', { name }), { button: 0, ctrlKey: false });
  selectTab(copy.tabs[2]);
  const services = within(await screen.findByRole('table'));
  expect(services.getByRole('columnheader', { name: records[5] })).toBeVisible();
  expect(services.getByRole('cell', { name: ui[8] })).toBeVisible();
  const percent = localizedNumberFormat(language, { style: 'percent', maximumFractionDigits: 1 });
  expect(services.getAllByRole('cell').map(cell => cell.textContent)).toContain(percent.format(0.125));

  selectTab(copy.tabs[3]);
  const staff = within(await screen.findByRole('table'));
  expect(staff.getByRole('columnheader', { name: fields[12] })).toBeVisible();
  expect(staff.getAllByRole('cell').map(cell => cell.textContent)).toContain(percent.format(0.005));

  selectTab(copy.tabs[4]);
  expect(screen.getByText(ui[5])).toBeVisible();
  expect(screen.getByText(ui[14])).toBeVisible();
  expect(screen.getByText(ui[16])).toBeVisible();
});


it.each(languages)('localizes financial data quality from server labels in %s', async (language) => {
  const ui = financeDataQualityCopy[language];
  const copy = getFinanceWorkspaceCopy(language);
  const label = financeQualityLabels(language);
  const quality = {
    score: 60,
    missing: ['расходы', 'себестоимость материалов'],
    can_analyze: ['выручка', 'средний чек'],
    approximate: ['валовая маржа услуг'],
  };
  vi.stubGlobal('fetch', vi.fn(async () => ({
    json: async () => ({ success: true, kpis: { revenue: 50 }, recommendations: [], data_quality: quality }),
  })));
  render(
    <LanguageContext.Provider value={{ language, setLanguage: vi.fn(), t: en }}>
      <MemoryRouter><FinanceFirstStep currentBusinessId="example" /></MemoryRouter>
    </LanguageContext.Provider>,
  );

  expect(screen.getByRole('tablist', { name: miniAppFinanceNavigationCopy[language][0] })).toBeVisible();
  expect(await screen.findByText(ui[0] + ' · ' + label('расходы'))).toBeVisible();
  expect(screen.queryByText(copy.ready)).not.toBeInTheDocument();
  fireEvent.mouseDown(screen.getByRole('tab', { name: copy.tabs[1] }), { button: 0, ctrlKey: false });
  expect(screen.getByRole('progressbar', { name: copy.quality })).toHaveAttribute('aria-valuenow', '60');
  expect(screen.getByText(label('себестоимость материалов'))).toBeVisible();
  expect(screen.getByText(quality.can_analyze.map(label).join(' · '))).toBeVisible();
  expect(screen.getByText(label('валовая маржа услуг'))).toBeVisible();
});


it.each(languages)('localizes finance comparisons, percentages and period history in %s', async (language) => {
  vi.stubGlobal('ResizeObserver', class {
    observe() {}
    unobserve() {}
    disconnect() {}
  });
  const ui = financeDesktopHistoryCopy[language];
  const copy = getFinanceWorkspaceCopy(language);
  vi.stubGlobal('fetch', vi.fn(async () => ({
    json: async () => ({
      success: true, kpis: { revenue: 12500, rebooking_rate: 0.5 }, recommendations: [],
      period_history: [{ period_start: '2026-11-01', period_end: '2026-11-30', label: '2026-11', revenue: 12500 }],
      action_impact: {
        completed_actions_count: 1,
        deltas: [
          { metric: 'revenue', current: 12500, previous: 10000, delta: 2500, direction: 'up' },
          { metric: 'rebooking_rate', current: 0.5, previous: 0, delta: 0.5, direction: 'up' },
        ],
      },
    }),
  })));
  render(
    <LanguageContext.Provider value={{ language, setLanguage: vi.fn(), t: en }}>
      <MemoryRouter><FinanceFirstStep currentBusinessId="example" /></MemoryRouter>
    </LanguageContext.Provider>,
  );

  const currency = localizedNumberFormat(language, { style: 'currency', currency: 'RUB', maximumFractionDigits: 0, signDisplay: 'exceptZero' });
  const normalize = (text: string) => text.replace(/\s+/g, ' ');
  expect(await screen.findByText(normalize(ui[3].replace('{amount}', currency.format(2500))))).toBeVisible();
  fireEvent.click(screen.getByRole('button', { name: ui[5], exact: true }));
  expect(screen.getByText(financeThresholdMetricLabel(language, 'rebooking_rate'))).toBeVisible();
  const number = localizedNumberFormat(language, { maximumFractionDigits: 1, signDisplay: 'exceptZero' });
  expect(screen.getByText(normalize(ui[4].replace('{amount}', number.format(0.5))))).toBeVisible();

  fireEvent.mouseDown(screen.getByRole('tab', { name: copy.tabs[5] }), { button: 0, ctrlKey: false });
  expect(screen.getByText(ui[0])).toBeVisible();
  const month = new Intl.DateTimeFormat(language, { month: 'short', year: 'numeric', calendar: 'gregory', timeZone: 'UTC' });
  expect(screen.getByRole('cell', { name: normalize(month.format(Date.parse('2026-11-01'))) })).toBeVisible();
});

it.each(languages)('localizes manual examples and history failures in %s', async (language) => {
  const ui = getFinanceWorkspaceCopy(language);
  const fields = financeManualFieldLabels[language];
  const [, category, staff, role, workstation] = financeExampleCopy[language];
  vi.stubGlobal('fetch', vi.fn(async (url: string) => ({
    json: async () => url.startsWith('/api/finance/history')
      ? { success: false }
      : { success: true, kpis: {}, services: [], staff: [], workplaces: [] },
  })));
  render(
    <LanguageContext.Provider value={{ language, setLanguage: vi.fn(), t: en }}>
      <MemoryRouter><FinanceFirstStep currentBusinessId="example" /></MemoryRouter>
    </LanguageContext.Provider>,
  );

  fireEvent.click(screen.getByRole('button', { name: financeHistoryPeriods[language][1], exact: true }));
  expect(await screen.findByText(financeDesktopHistoryCopy[language][8])).toBeVisible();

  fireEvent.mouseDown(screen.getByRole('tab', { name: ui.tabs[1] }), { button: 0, ctrlKey: false });
  fireEvent.click(screen.getByRole('button', { name: financeDesktopManualCopy[language][1] }));
  fireEvent.click(screen.getByRole('button', { name: name => name.startsWith(fields[6]) }));
  expect(screen.getByRole('textbox', { name: fields[7], exact: true })).toHaveValue(category);
  fireEvent.click(screen.getByRole('button', { name: name => name.startsWith(fields[12]) }));
  expect(screen.getByRole('textbox', { name: fields[12], exact: true })).toHaveValue(staff);
  expect(screen.getByRole('textbox', { name: fields[13], exact: true })).toHaveValue(role);
  fireEvent.click(screen.getByRole('button', { name: name => name.startsWith(fields[18]) }));
  expect(screen.getByRole('textbox', { name: fields[18], exact: true })).toHaveValue(workstation);
});
