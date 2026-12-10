import '@testing-library/jest-dom/vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, expect, it, vi } from 'vitest';
import { LanguageContext, type Language } from '@/i18n/LanguageContext.logic';
import { en } from '@/i18n/locales/en';
import { FinanceDailyPanel } from './FinanceDailyPanel';
const request = vi.hoisted(() => vi.fn());
vi.mock('@/lib/auth_new', () => ({ newAuth: { makeRequest: request } }));
afterEach(() => { cleanup(); request.mockReset(); });
const report = { enabled: true, settings: { currency: 'EUR', timezone: 'Europe/Tallinn' }, days: [], currencies: { EUR: { revenue: 350, refunds: 20, net_revenue: 330, checks: 10, upsell_checks: 2, average_check: 35, upsell_share: 20, expenses: null } } };
const renderPanel = (businessId: string, onActive = vi.fn(), language: Language = 'ru') => (
  <LanguageContext.Provider value={{ language, t: en, setLanguage: vi.fn() }}>
    <MemoryRouter><FinanceDailyPanel businessId={businessId} onActive={onActive} /></MemoryRouter>
  </LanguageContext.Provider>
);

it('shows gross, refunds and average separately without inventing missing expenses', async () => {
  request.mockResolvedValue(report);
  render(renderPanel("b", vi.fn()));
  expect(await screen.findByText('330')).toBeVisible();
  expect(screen.getByText('35')).toBeVisible();
  expect(screen.getByText('Не указано')).toBeVisible();
  expect(screen.queryByText(/₽/)).not.toBeInTheDocument();
});
it('ignores a late result from the previous business', async () => {
  let resolveOld: (value: unknown) => void = () => {};
  request.mockImplementationOnce(() => new Promise((resolve) => { resolveOld = resolve; })).mockResolvedValue({ ...report, currencies: { USD: { revenue: 700 } } });
  const active = vi.fn();
  const view = render(renderPanel("old", active));
  await waitFor(() => expect(request).toHaveBeenCalled());
  view.rerender(renderPanel("new", active));
  expect(await screen.findByText('700')).toBeVisible();
  resolveOld(report);
  await waitFor(() => expect(screen.queryByText('350')).not.toBeInTheDocument());
});
it('shows a reported month separately from daily totals and exposes its history', async () => {
  request.mockResolvedValue({...report,reported_period_totals:[{id:'period',period_start:'2026-09-01',period_end:'2026-09-30',currency:'EUR',version:1,values_json:{revenue:'50000',checks:'200'}}]});
  render(renderPanel("b", vi.fn()));
  fireEvent.click(await screen.findByText('1 сент. 2026 г. — 30 сент. 2026 г. · EUR'));
  expect(screen.getByText(/Дневные данные считаются отдельно/)).toBeVisible();
  expect(screen.getByRole('button',{name:'История итога за период'})).toBeInTheDocument();
  expect(screen.getByText('330')).toBeVisible();
});
it('keeps saved period totals visible after input is disabled', async () => {
  request.mockResolvedValue({enabled:false,settings:{currency:'EUR'},days:[],currencies:{},reported_period_totals:[{id:'period',period_start:'2026-09-01',period_end:'2026-09-30',currency:'EUR',version:1,values_json:{revenue:'50000'}}]});
  const active=vi.fn();
  render(renderPanel("b", active));
  expect(await screen.findByRole('region',{name:'Финансовые итоги'})).toBeInTheDocument();
  expect(active).toHaveBeenCalledWith(true);
});


it('formats a saved period and its history in Spanish while retaining EUR', async () => {
  request.mockResolvedValueOnce({ ...report, reported_period_totals: [{
    id: 'period', period_start: '2026-09-01', period_end: '2026-09-30', currency: 'EUR',
    version: 1, values_json: { revenue: '12345.67' },
  }] }).mockResolvedValueOnce({ items: [{
    created_at: '2026-09-01T23:30:00Z', channel: 'web', after_json: { values_json: { revenue: '12345.67' } },
  }] });
  render(renderPanel('b', vi.fn(), 'es'));

  fireEvent.click(await screen.findByText('1 sept 2026 — 30 sept 2026 · EUR'));
  const historyButton = await screen.findByRole('button', { name: /historial/i });
  fireEvent.click(historyButton);
  const history = await screen.findByText(/2 sept 2026.*2:30/);
  expect(history).toHaveTextContent('12.345,67');
});
