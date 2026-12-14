import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';

import { SubscriptionManagement } from '@/components/SubscriptionManagement';
import { LanguageProvider } from '@/i18n/LanguageContext';
import About from './About';


const jsonResponse = (payload: unknown, status = 200) => new Response(JSON.stringify(payload), {
  status,
  headers: { 'Content-Type': 'application/json' },
});


describe('payment provider follows the selected interface language', () => {
  beforeEach(() => {
    window.localStorage.clear();
    window.sessionStorage.clear();
    window.localStorage.setItem('language', 'en');
    window.localStorage.setItem('auth_token', 'test-token');
    window.localStorage.setItem('selectedBusinessId', 'business-1');
    window.history.replaceState({}, '', '/');
    vi.restoreAllMocks();
    vi.stubEnv('VITE_BROWSER_COOKIE_AUTH_ENABLED', 'false');
    vi.stubGlobal('alert', vi.fn());
  });

  it.each([
    ['pending', 'business-1', 'Awaiting payment confirmation. Do not pay again.'],
    ['completed', 'business-2', 'Could not confirm payment for this business. Check the selected account.'],
    ['cancelled', 'business-1', 'Payment not completed. Review your plan before paying again.'],
    ['completed', 'business-1', 'Payment confirmed.'],
  ])('checks the returning session (%s, %s) independently of the old plan', async (status, businessId, message) => {
    const request = vi.fn(async (url: RequestInfo | URL) => String(url).includes('session/status')
      ? jsonResponse({ success: true, checkout: { status, business_id: businessId, session_id: 'returning' } })
      : jsonResponse({ success: true, subscription: { status: 'active', tier: 'starter' } }));
    vi.stubGlobal('fetch', request);
    render(<MemoryRouter initialEntries={['/dashboard/profile?yookassa_return=1&checkout_session=returning']}>
      <LanguageProvider><SubscriptionManagement businessId="business-1" business={{ subscription_tier: 'starter', subscription_status: 'active' }} /></LanguageProvider>
    </MemoryRouter>);
    expect(await screen.findByText(message)).toBeVisible();
    if (status === 'cancelled') {
      expect(screen.getByRole('link', { name: 'Back to Today' })).toHaveAttribute('href', '/dashboard/today?business_id=business-1');
    } else {
      expect(screen.queryByRole('link', { name: 'Back to Today' })).not.toBeInTheDocument();
    }
    expect(request.mock.calls.some(([url]) => String(url).includes('session/start'))).toBe(false);
  });

  it('shows a legacy automatic payment link for review without creating a checkout', async () => {
    const request = vi.fn(async (_url: RequestInfo | URL) => jsonResponse({ success: true, subscription: null }));
    vi.stubGlobal('fetch', request);
    render(<MemoryRouter initialEntries={['/dashboard/profile?payment=required&source=pricing&autostart=1&tier=professional']}>
      <LanguageProvider><SubscriptionManagement businessId="business-1" business={{ name: 'Cinnamon', subscription_tier: 'trial', subscription_status: 'inactive' }} /></LanguageProvider>
    </MemoryRouter>);
    expect(await screen.findByRole('dialog')).toHaveTextContent('Cinnamon');
    expect(screen.getByRole('dialog')).toHaveTextContent('55');
    expect(request.mock.calls.some(([url]) => String(url).includes('session/start'))).toBe(false);
  });

  it('uses Stripe in subscription management even when geo detection says Russia', async () => {
    const checkoutPayloads: Array<Record<string, unknown>> = [];
    const fetchMock = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input);
      if (url.startsWith('/api/billing/status')) {
        return jsonResponse({ success: true, subscription: null });
      }
      if (url === '/api/geo/payment-provider') {
        return jsonResponse({ success: true, country: 'RU', payment_provider: 'russia' });
      }
      if (url === '/api/billing/checkout/session/start') {
        checkoutPayloads.push(JSON.parse(String(init?.body || '{}')));
        return jsonResponse({ error: 'test stop' }, 400);
      }
      return jsonResponse({});
    });
    vi.stubGlobal('fetch', fetchMock);

    render(
      <MemoryRouter>
        <LanguageProvider>
          <SubscriptionManagement
            businessId="business-1"
            business={{ subscription_tier: 'trial', subscription_status: 'inactive' }}
          />
        </LanguageProvider>
      </MemoryRouter>,
    );

    const selectButtons = await screen.findAllByRole('button', { name: 'Select' });
    fireEvent.click(selectButtons[0]);
    expect(checkoutPayloads).toHaveLength(0);
    fireEvent.click(await screen.findByRole('button', { name: 'Continue to subscription payment' }));

    await waitFor(() => expect(checkoutPayloads).toHaveLength(1));
    expect(checkoutPayloads[0]?.provider).toBe('stripe');
  });

  it('opens the selected business for review before any payment request', async () => {
    const checkoutPayloads: Array<Record<string, unknown>> = [];
    const fetchMock = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input);
      if (url === '/api/geo/payment-provider') {
        return jsonResponse({ success: true, country: 'RU', payment_provider: 'russia' });
      }
      if (url === '/api/billing/checkout/session/start') {
        checkoutPayloads.push(JSON.parse(String(init?.body || '{}')));
        return jsonResponse({ error: 'test stop' }, 400);
      }
      return jsonResponse({});
    });
    vi.stubGlobal('fetch', fetchMock);

    render(
      <MemoryRouter>
        <LanguageProvider>
          <Routes>
            <Route path="/" element={<About />} />
            <Route path="/dashboard/profile" element={<div>Review chosen plan</div>} />
          </Routes>
        </LanguageProvider>
      </MemoryRouter>,
    );

    fireEvent.click(await screen.findByRole('button', { name: 'Start' }));
    expect(await screen.findByText('Review chosen plan')).toBeTruthy();
    expect(checkoutPayloads).toHaveLength(0);
  });
});
