import { afterEach, expect, it, vi } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import CheckoutReturn from './CheckoutReturn';

afterEach(() => { cleanup(); vi.unstubAllGlobals(); });

function openReturn(status: string, session: string, returnTo: string) {
  vi.stubGlobal('fetch', vi.fn(async () => new Response(JSON.stringify({
    success: true, checkout: { status, business_id: 'pilot', session_id: session, return_to: returnTo },
  }))));
  render(<MemoryRouter initialEntries={['/checkout/return?session_id=expected']}><CheckoutReturn /></MemoryRouter>);
}

it('only returns to a task in the paying business', async () => {
  openReturn('completed', 'expected', '/dashboard/content?business_id=pilot');
  expect(await screen.findByRole('link', { name: 'Вернуться к задаче' })).toHaveAttribute('href', '/dashboard/content?business_id=pilot');
});

it('falls back to Today for a different business', async () => {
  openReturn('completed', 'expected', '/dashboard/content?business_id=foreign');
  expect(await screen.findByRole('link', { name: 'Открыть «Сегодня»' })).toHaveAttribute('href', '/dashboard/today?business_id=pilot');
});

it('rejects a different checkout session and offers a retry', async () => {
  openReturn('completed', 'different', '/dashboard/content');
  expect(await screen.findByRole('button', { name: 'Проверить статус' })).toBeEnabled();
  expect(screen.queryByText('Оплата подтверждена')).not.toBeInTheDocument();
});

it('returns to the same cabinet after a canceled payment without confirming a purchase', async () => {
  openReturn('failed', 'expected', '');
  expect(await screen.findByRole('link', {name:'Открыть «Сегодня»'})).toHaveAttribute('href','/dashboard/today?business_id=pilot');
  expect(screen.queryByText('Оплата подтверждена')).not.toBeInTheDocument();
});

it('never displays a checkout belonging to a different cabinet in an isolated shell', async () => {
  vi.stubEnv('VITE_LOCALOS_BRANCH_WORKSPACE_PILOT_ID', 'other');
  vi.stubEnv('VITE_LOCALOS_JOURNEY_SHELL', 'true');
  try {
    openReturn('completed','expected','');
    expect(await screen.findByRole('button', {name:'Проверить статус'})).toBeEnabled();
    expect(screen.queryByText('Оплата подтверждена')).not.toBeInTheDocument();
  } finally {
    vi.unstubAllEnvs();
  }
});
