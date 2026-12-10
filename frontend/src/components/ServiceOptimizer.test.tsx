import { fireEvent, render, screen, within } from '@testing-library/react';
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
  const output = screen.getByRole('combobox', { name: 'Output language' });
  expect(output).toHaveValue('en');
  expect(within(output).getAllByRole('option')).toHaveLength(15);
  fireEvent.change(output, { target: { value: 'tr' } });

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

it('renders optimized services and their approval controls in English', async () => {
  const fetchMock = vi.fn()
    .mockResolvedValueOnce({ json: async () => ({ success: true, examples: [] }) })
    .mockResolvedValueOnce({
      ok: true,
      json: async () => ({ result: {
        services: [
          { original_name: 'Haircut', optimized_name: 'Haircut with styling', seo_description: 'Includes styling', keywords: ['haircut'] },
          { original_name: 'Coloring', original_description: 'Root touch-up', optimized_name: '', seo_description: '', keywords: [] },
        ],
      } }),
    });
  vi.stubGlobal('fetch', fetchMock);
  render(
    <LanguageContext.Provider value={{ language: 'en', t: en, setLanguage: vi.fn() }}>
      <ServiceOptimizer />
    </LanguageContext.Provider>,
  );
  fireEvent.change(screen.getByPlaceholderText('For example, haircut, blow-dry, hair coloring'), { target: { value: 'Haircut' } });
  fireEvent.click(screen.getByRole('button', { name: 'Optimize' }));
  const table = await screen.findByRole('table');
  expect(JSON.parse(fetchMock.mock.calls[1][1].body).language).toBe('en');
  expect(within(table).getByRole('columnheader', { name: 'Name status' })).toBeInTheDocument();
  const rejected = within(table).getByRole('row', { name: /Coloring/ });
  expect(within(rejected).getByText('Root touch-up')).toBeInTheDocument();
  expect(within(rejected).queryByRole('button', { name: '✓ Accept' })).not.toBeInTheDocument();
  fireEvent.click(within(table).getAllByRole('button', { name: '✓ Accept' })[0]);
  expect(within(table).getByText('✓ In use: Haircut with styling')).toBeInTheDocument();
});

it('uses the interface language when a file request fails', async () => {
  const fetchMock = vi.fn()
    .mockResolvedValueOnce({ json: async () => ({ success: true, examples: [] }) })
    .mockResolvedValueOnce({ ok: false, json: async () => ({ error: 'Ошибка оптимизации' }) });
  vi.stubGlobal('fetch', fetchMock);
  const view = render(
    <LanguageContext.Provider value={{ language: 'en', t: en, setLanguage: vi.fn() }}>
      <ServiceOptimizer hideTextInput />
    </LanguageContext.Provider>,
  );
  const fileInput = view.container.querySelector('input[type=file]');
  expect(fileInput).not.toBeNull();
  if (!fileInput) throw new Error('Expected file input');
  fireEvent.change(fileInput, { target: { files: [new File(['Haircut'], 'services.txt')] } });
  fireEvent.click(screen.getByRole('button', { name: 'Extract from file (no SEO)' }));
  expect(await screen.findByText('Could not optimize the services')).toBeInTheDocument();
  expect(screen.queryByText('Ошибка оптимизации')).not.toBeInTheDocument();
});
