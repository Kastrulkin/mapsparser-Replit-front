import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, expect, it, vi } from 'vitest';
import { LanguageContext } from '@/i18n/LanguageContext.logic';
import { en } from '@/i18n/locales/en';
import DiagnosticsMobileModule from './DiagnosticsMobileModule';

afterEach(() => vi.unstubAllGlobals());

it('shows localized diagnostics and an explicit retry preview without altering the source error', async () => {
  const fetcher = vi.fn().mockResolvedValue(new Response(JSON.stringify({
    success: true,
    preview: {
      action_id: 'retry-one', capability: 'diagnostics.retry', external_effects: true, estimated_credits: 10,
      target_businesses: [{ id: 'b', name: 'Salon' }],
      changes: [{ label: 'Повторить сбор данных карточки' }],
    },
  }), { status: 200 }));
  vi.stubGlobal('fetch', fetcher);
  const user = userEvent.setup();
  render(<LanguageContext.Provider value={{ language: 'fr', setLanguage: vi.fn(), t: en }}>
    <DiagnosticsMobileModule scope={{ kind: 'platform', id: 'platform' }} items={[
      { id: 'failed-job', kind: 'diagnostic_job', business_id: 'b', title: 'Сбор карточки', subtitle: 'Сервис не ответил' },
    ]} reload={vi.fn()} />
  </LanguageContext.Provider>);
  expect(screen.getByRole('heading', { name: 'La collecte de données a échoué' })).toBeVisible();
  expect(screen.getByText('Problèmes : 1')).toBeVisible();
  await user.click(screen.getByText('Détails techniques'));
  expect(screen.getByText('Сервис не ответил')).toBeVisible();
  await user.click(screen.getByRole('button', { name: 'Vérifier et réessayer' }));
  const dialog = await screen.findByRole('dialog', { name: 'Relancer la collecte de données ?' });
  expect(within(dialog).getByText('10', { selector: 'b' })).toBeInTheDocument();
  expect(within(dialog).getByText('Salon')).toBeInTheDocument();
  await user.click(within(dialog).getByRole('button', { name: 'Annuler' }));
  expect(fetcher).toHaveBeenCalledTimes(1);
});
