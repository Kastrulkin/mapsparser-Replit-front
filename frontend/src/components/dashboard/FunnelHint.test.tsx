import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Outlet, Route, Routes } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { FunnelHint } from './FunnelHint';
import { AccountMapHintSettings } from './DashboardHintPreferences';
import { HttpError, newAuth } from '@/lib/auth_new';

vi.mock('@/config/featureFlags', () => ({ featureFlags: { funnelHints: true } }));
vi.mock('@/i18n/LanguageContext.logic', () => ({ useLanguage: () => ({ language: 'ru' }) }));
vi.mock('@/lib/auth_new', async importOriginal => {
  const original = await importOriginal<typeof import('@/lib/auth_new')>();
  return { ...original, newAuth: { makeRequest: vi.fn() } };
});

const request = vi.mocked(newAuth.makeRequest);
const review = {
  kind: 'review_replies', stage: 'first_assignment', count: 2, version: 'r'.repeat(64),
};
const ready = { id: 'accepted', status: 'ready', revision: 1, offer: review };

function workspace(context: { currentBusinessId: string; demoMode?: boolean; controlScope?: { kind: string; id: string } }) {
  return <MemoryRouter initialEntries={['/reviews']}>
    <Routes>
      <Route element={<Outlet context={context} />}>
        <Route path="reviews" element={<FunnelHint surface="reviews" />} />
      </Route>
    </Routes>
  </MemoryRouter>;
}

beforeEach(() => request.mockReset());
afterEach(cleanup);

describe('Contextual requests', () => {
  it('opens a preview and saves the approved work only after confirmation', async () => {
    request.mockResolvedValueOnce({ offer: review, orders: [], can_manage: false });
    request.mockResolvedValueOnce({ offer: null, orders: [ready], can_manage: false });
    render(workspace({ currentBusinessId: 'point' }));
    fireEvent.click(await screen.findByRole('button', { name: 'Посмотреть и поручить' }));
    expect(screen.getByRole('dialog')).toBeVisible();
    expect(screen.getByText('Отзывов к разбору · 2')).toBeVisible();
    expect(request).toHaveBeenCalledTimes(1);
    fireEvent.click(screen.getByRole('button', { name: 'Поручить LocalOS' }));
    expect(await screen.findByText('Поручение принято')).toBeVisible();
    expect(request).toHaveBeenLastCalledWith(
      '/operator/funnel-hints?business_id=point&surface=reviews',
      expect.objectContaining({ method: 'POST', body: JSON.stringify({ action: 'accept', kind: review.kind, version: review.version }) }),
    );
  });

  it('keeps an accepted request when profile suggestions are off', async () => {
    request.mockResolvedValue({ offer: null, orders: [ready], can_manage: false });
    render(workspace({ currentBusinessId: 'point' }));
    expect(await screen.findByText('Поручение принято')).toBeVisible();
    expect(screen.queryByRole('button', { name: 'Посмотреть и поручить' })).not.toBeInTheDocument();
  });

  it('clears the obsolete preview when the approved evidence changes', async () => {
    request.mockResolvedValueOnce({ offer: review, orders: [], can_manage: false });
    request.mockRejectedValueOnce(new HttpError('Данные изменились. Откройте предложение ещё раз.', 409, 'conflict'));
    request.mockResolvedValueOnce({ offer: { ...review, count: 1 }, orders: [], can_manage: false });
    render(workspace({ currentBusinessId: 'point' }));
    fireEvent.click(await screen.findByRole('button', { name: 'Посмотреть и поручить' }));
    fireEvent.click(screen.getByRole('button', { name: 'Поручить LocalOS' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect(screen.getByRole('alert')).toHaveTextContent('Данные изменились');
  });

  it('does not fetch or show prompts outside a selected real business', () => {
    const { rerender } = render(workspace({ currentBusinessId: 'point', demoMode: true }));
    rerender(workspace({ currentBusinessId: 'point', controlScope: { kind: 'network', id: 'network' } }));
    expect(request).not.toHaveBeenCalled();
  });

  it('uses the account setting to disable all funnel suggestions', async () => {
    request.mockResolvedValueOnce({ preferences: { enabled: true, maps_enabled: true } });
    request.mockResolvedValueOnce({ preferences: { enabled: false, maps_enabled: true } });
    render(<AccountMapHintSettings ru jump={false} businessId="point" />);
    fireEvent.click(await screen.findByRole('checkbox', { name: 'Показывать подсказки LocalOS' }));
    await waitFor(() => expect(request).toHaveBeenLastCalledWith(
      '/operator/funnel-hints/preferences?business_id=point',
      expect.objectContaining({ method: 'POST', body: JSON.stringify({ enabled: false }) }),
    ));
    expect(screen.getByRole('checkbox', { name: 'Показывать подсказки LocalOS' })).not.toBeChecked();
    expect(screen.getByRole('checkbox', { name: 'Показывать подсказки в Картах' })).toBeDisabled();
  });
});
