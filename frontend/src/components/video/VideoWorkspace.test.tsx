import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { VideoWorkspace } from './VideoWorkspace';

vi.mock('@/components/operator/OperatorVoice.logic', () => ({ voiceHeaders: () => ({}) }));
const listing = { enabled: true, paid_requests_enabled: false, available_credits: 100, orders: [], posts: [], services: [], selected: [], photos: [{id: 'photo', name: 'Фото бизнеса'}] };
const quote = { id: 'quote', status: 'draft', credits: 58, duration_sec: 30, task: 'Проверенное задание', payload_hash: 'hash', billing_status: 'none', review_status: 'not_ready' };
const response = (body: unknown, status = 200) => Promise.resolve(new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } }));
const fetcher = vi.fn();
beforeEach(() => { vi.stubGlobal('fetch', fetcher); fetcher.mockReset(); });
afterEach(() => { cleanup(); vi.unstubAllGlobals(); });
const view = (business = 'biz') => <MemoryRouter><VideoWorkspace key={business} businessId={business} /></MemoryRouter>;

describe('video task flow', () => {
  it('shows a reviewable quote and blocks paid start while the server switch is off', async () => {
    fetcher.mockImplementation((url: string) => response(url.endsWith('/quotes') ? quote : listing));
    render(view());
    await screen.findByText('Проверить задание и стоимость');
    fireEvent.change(screen.getByPlaceholderText('Например: как ухаживать за стрижкой между посещениями'), { target: { value: 'Совет по уходу за волосами' } });
    fireEvent.change(screen.getByLabelText('Текст озвучки сцены 1'), { target: { value: 'Полный текст сцены' } });
    fireEvent.change(screen.getByLabelText('Фото сцены 1'), { target: { value: 'photo' } });
    fireEvent.click(screen.getByText('Проверить задание и стоимость'));
    await screen.findByText('Проверенное задание');
    expect(screen.getByText('Создать за 58 кредитов')).toBeDisabled();
    expect(fetcher.mock.calls.some(call => String(call[0]).includes('/confirm'))).toBe(false);
    fireEvent.change(screen.getByPlaceholderText('Например: как ухаживать за стрижкой между посещениями'), { target: { value: 'Другая тема' } });
    expect(screen.queryByText('Проверенное задание')).not.toBeInTheDocument();
  });

  it('discards a late response after changing business', async () => {
    let resolveOld: (value: Response) => void = () => {};
    fetcher.mockImplementation((url: string) => url.includes('business_id=old')
      ? new Promise<Response>(resolve => { resolveOld = resolve; })
      : response({ ...listing, enabled: false }));
    const result = render(view('old'));
    result.rerender(view('new'));
    await screen.findByText('Видеогенерация пока не включена для этого бизнеса.');
    resolveOld(new Response(JSON.stringify({ ...listing, orders: [{ ...quote, id: 'private', created_at: '2026-12-11', scenario: 'advice', illustrations: 'stock' }] })));
    await waitFor(() => expect(screen.queryByText('Расчёт готов · 30 сек.')).not.toBeInTheDocument());
  });

  it('clears private history after loss of access', async () => {
    fetcher.mockResolvedValueOnce(new Response(JSON.stringify({ ...listing, orders: [{ ...quote, created_at: '2026-12-11', scenario: 'advice', illustrations: 'stock' }] })));
    fetcher.mockImplementation(() => response({ error: 'Нет доступа' }, 403));
    render(view());
    await screen.findByText('Расчёт готов · 30 сек.');
    fireEvent.change(screen.getByPlaceholderText('Например: как ухаживать за стрижкой между посещениями'), { target: { value: 'Достаточно длинная тема' } });
    fireEvent.change(screen.getByLabelText('Текст озвучки сцены 1'), { target: { value: 'Полный текст сцены' } });
    fireEvent.change(screen.getByLabelText('Фото сцены 1'), { target: { value: 'photo' } });
    fireEvent.click(screen.getByText('Проверить задание и стоимость'));
    await screen.findByText('Нет доступа');
    expect(screen.queryByText('Расчёт готов · 30 сек.')).not.toBeInTheDocument();
  });

  it('does not show an old quote when the task changes during calculation', async () => {
    let resolveQuote: (value: Response) => void = () => {};
    fetcher.mockImplementation((url: string) => url.endsWith('/quotes')
      ? new Promise<Response>(resolve => { resolveQuote = resolve; }) : response(listing));
    render(view());
    await screen.findByText('Проверить задание и стоимость');
    const task = screen.getByPlaceholderText('Например: как ухаживать за стрижкой между посещениями');
    fireEvent.change(task, { target: { value: 'Первое задание для видео' } });
    fireEvent.change(screen.getByLabelText('Текст озвучки сцены 1'), { target: { value: 'Полный текст сцены' } });
    fireEvent.change(screen.getByLabelText('Фото сцены 1'), { target: { value: 'photo' } });
    fireEvent.click(screen.getByText('Проверить задание и стоимость'));
    fireEvent.change(task, { target: { value: 'Изменённое задание для видео' } });
    resolveQuote(new Response(JSON.stringify(quote)));
    await waitFor(() => expect(screen.getByText('Проверить задание и стоимость')).not.toBeDisabled());
    expect(screen.queryByText('Проверенное задание')).not.toBeInTheDocument();
  });

  it('sends exact scenes and invalidates consent when the voice changes', async () => {
    fetcher.mockImplementation((url: string) => response(url.endsWith('/quotes') ? quote : listing));
    render(view());
    await screen.findByText('Проверить задание и стоимость');
    fireEvent.change(screen.getByLabelText('Текст озвучки сцены 1'), { target: { value: 'Имя и цена остаются точными.' } });
    fireEvent.change(screen.getByLabelText('Фото сцены 1'), { target: { value: 'photo' } });
    fireEvent.click(screen.getByText('Проверить задание и стоимость'));
    await screen.findByText('Проверенное задание');
    const sent = fetcher.mock.calls.find(call => String(call[0]).endsWith('/quotes'));
    expect(JSON.parse(sent?.[1].body || '{}')).toMatchObject({ scenes: [{ text: 'Имя и цена остаются точными.', photo_asset_id: 'photo' }], voice: 'marina' });
    fireEvent.change(screen.getByLabelText('Голос Яндекс SpeechKit'), { target: { value: 'filipp' } });
    expect(screen.queryByText('Проверенное задание')).not.toBeInTheDocument();
  });
});
