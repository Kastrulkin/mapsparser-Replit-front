import { act, render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import MobileShell from './MobileShell';
import { readMobileJson } from '@/lib/mobileDataClient';

describe('MobileShell', () => {
  it('scopes dark theme tokens to the dark mini app, including overlays and navigation', () => {
    render(<MobileShell offlineLabel="You’re offline" header={<div>Header</div>} overlay={<div>Overlay</div>} navigation={<nav>Navigation</nav>}><button>Action</button></MobileShell>);

    const shell = screen.getByRole('main');
    expect(shell).toHaveClass('dark');
    expect(shell).toContainElement(screen.getByRole('button'));
    expect(shell).toContainElement(screen.getByText('Overlay'));
    expect(shell).toContainElement(screen.getByRole('navigation'));
    expect(document.documentElement).not.toHaveClass('dark');
  });

  it('shows a recoverable offline state without hiding loaded content', () => {
    render(<MobileShell offlineLabel="You’re offline" header={<div>ЛокалОС</div>}><div>Загруженные задачи</div></MobileShell>);

    act(() => window.dispatchEvent(new Event('offline')));

    expect(screen.getByRole('status')).toHaveTextContent('You’re offline');
    expect(screen.getByText('Загруженные задачи')).toBeInTheDocument();
  });

  it('clears a stale device-offline warning after the server responds', async () => {
    render(<MobileShell offlineLabel="You’re offline" header={<div>ЛокалОС</div>}><div>Карточки</div></MobileShell>);
    act(() => window.dispatchEvent(new Event('offline')));
    expect(screen.getByRole('status')).toHaveTextContent('You’re offline');
    await act(async () => { await readMobileJson(new Response(JSON.stringify({success:true}),{status:200})); });
    expect(screen.queryByRole('status')).not.toBeInTheDocument();
  });

  it('announces request errors', () => {
    render(<MobileShell offlineLabel="You’re offline" header={<div>ЛокалОС</div>} error="Не удалось обновить данные"><div>Экран</div></MobileShell>);
    expect(screen.getByRole('alert')).toHaveTextContent('Не удалось обновить данные');
  });
});
