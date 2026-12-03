import '@testing-library/jest-dom/vitest';
import { fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import type { Language } from '@/i18n/LanguageContext.logic';
import { financeDesktopThresholdCopy } from '@/i18n/financeDesktopThresholdCopy';
import { financeThresholdCopy, financeThresholdMetricLabel } from '@/i18n/financeThresholdCopy';
import FinanceThresholdsPanel from './FinanceThresholdsPanel';

const languages: Language[] = ['ru', 'en', 'es', 'fr', 'de', 'el', 'tr', 'ar', 'th', 'hy', 'ha', 'kk'];

afterEach(() => vi.unstubAllGlobals());

it.each(languages)('localizes threshold editing and saving in %s', async (language) => {
  const workspace = financeDesktopThresholdCopy[language];
  const copy = financeThresholdCopy[language];
  const threshold = {
    metric_key: 'operating_margin',
    label: 'Операционная маржа',
    unit: '%',
    source: 'default',
    green_min: 20,
  };
  const fetchMock = vi.fn(async (_url: string, request?: RequestInit) => ({
    json: async () => ({ success: true, thresholds: { operating_margin: {
      ...threshold,
      green_min: request?.method === 'PUT' ? 25 : 20,
    } } }),
  }));
  vi.stubGlobal('fetch', fetchMock);

  render(<FinanceThresholdsPanel currentBusinessId="example" language={language} />);
  fireEvent.click(screen.getByRole('button', { name: workspace[1] }));
  const dialog = within(screen.getByRole('dialog', { name: copy[0] }));
  expect(await dialog.findByText(financeThresholdMetricLabel(language, threshold.metric_key, threshold.label))).toBeVisible();
  const minimum = dialog.getByRole('spinbutton', { name: copy[5] + ' · %' });
  expect(minimum).toHaveValue(20);
  fireEvent.change(minimum, { target: { value: '25' } });
  fireEvent.click(dialog.getByRole('button', { name: copy[12] }));
  expect(await dialog.findByText(copy[13])).toBeVisible();
  const request = fetchMock.mock.calls.find(([, options]) => options?.method === 'PUT')?.[1];
  expect(JSON.parse(String(request?.body))).toMatchObject({
    business_id: 'example',
    thresholds: [{ metric_key: threshold.metric_key, green_min: 25 }],
  });

  fireEvent.click(dialog.getByRole('button', { name: copy[10] }));
  expect(await dialog.findByText(copy[14])).toBeVisible();
  expect(minimum).toHaveValue(20);
});
