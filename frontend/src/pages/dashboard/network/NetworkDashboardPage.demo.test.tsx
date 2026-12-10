import { render, waitFor } from '@testing-library/react';
import { MemoryRouter, Outlet, Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { NetworkDashboardPage } from './NetworkDashboardPage';

vi.mock('@/lib/browserSessionFetch', () => ({ browserBearerToken: () => 'demo-token' }));
vi.mock('./components/DashboardHeader', () => ({ DashboardHeader: () => null }));
vi.mock('./components/KPIGrid', () => ({ KPIGrid: () => null }));
vi.mock('./components/AnalyticsTimeline', () => ({ AnalyticsTimeline: () => null }));
vi.mock('./components/NetworkMap', () => ({ NetworkMap: () => <div>Demo map</div> }));
vi.mock('./components/SalonTable', () => ({ SalonTable: () => null }));

const jsonResponse = (payload: object) => new Response(JSON.stringify(payload), {
  status: 200,
  headers: { 'Content-Type': 'application/json' },
});

describe('NetworkDashboardPage demo reads', () => {
  beforeEach(() => {
    vi.stubGlobal('fetch', vi.fn(async (input: RequestInfo | URL) => {
      const url = String(input);
      if (url.includes('/network-locations')) {
        return jsonResponse({
          success: true,
          network_id: 'demo-network',
          locations: [
            { id: 'one', name: 'One', geo_lat: '59.9', geo_lon: '30.3', rating: 4.8, reviews_count: 10 },
            { id: 'two', name: 'Two', geo_lat: '59.8', geo_lon: '30.2', rating: 4.5, reviews_count: 8 },
          ],
        });
      }
      if (url.includes('/metrics-history')) return jsonResponse({ history: [] });
      return jsonResponse({ success: false });
    }));
  });

  const renderDashboard = (demoMode: boolean) => {
    const ContextRoute = () => (
      <Outlet context={{ currentBusinessId: 'demo-business', user: { demo_mode: demoMode } }} />
    );

    return render(
      <MemoryRouter initialEntries={['/dashboard/network']}>
        <Routes>
          <Route path="/dashboard" element={<ContextRoute />}>
            <Route path="network" element={<NetworkDashboardPage />} />
          </Route>
        </Routes>
      </MemoryRouter>,
    );
  };

  it('uses permitted demo data without requesting restricted health endpoints', async () => {
    renderDashboard(true);

    await waitFor(() => expect(fetch).toHaveBeenCalled());
    const urls = vi.mocked(fetch).mock.calls.map(([input]) => String(input));
    expect(urls.some((url) => url.includes('/network-locations'))).toBe(true);
    expect(urls.some((url) => url.includes('/metrics-history'))).toBe(true);
    expect(urls.some((url) => url.includes('/network/health'))).toBe(false);
    expect(urls.some((url) => url.includes('/network/locations-alerts'))).toBe(false);
  });

  it('keeps health and alert reads for normal authenticated workspaces', async () => {
    renderDashboard(false);

    await waitFor(() => expect(fetch).toHaveBeenCalledTimes(4));
    const urls = vi.mocked(fetch).mock.calls.map(([input]) => String(input));
    expect(urls.some((url) => url.includes('/network/health'))).toBe(true);
    expect(urls.some((url) => url.includes('/network/locations-alerts'))).toBe(true);
  });
});
