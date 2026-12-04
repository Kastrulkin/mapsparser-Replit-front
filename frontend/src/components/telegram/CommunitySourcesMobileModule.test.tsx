import '@testing-library/jest-dom/vitest';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { CommunitySourcesMobileModule } from './CommunitySourcesMobileModule';

const response = (payload: unknown, status = 200) => Promise.resolve(new Response(JSON.stringify(payload), {
  status,
  headers: { 'Content-Type': 'application/json' },
}));

const source = {
  id: 'source-1',
  title: 'Beauty Owners',
  canonical_url: 'https://t.me/beauty_owners',
  last_collected_at: '2026-12-04T08:00:00Z',
  topics_json: ['Маркетинг'],
  schedule_json: { interval_hours: 24 },
};

const sourcesUrl = '/api/business/business-1/community-sources';
const label = 'Ссылка на открытый Telegram-канал или группу';

describe('CommunitySourcesMobileModule', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('opens with the source list and puts topics and schedule inside the selected source', async () => {
    const user = userEvent.setup();
    render(<CommunitySourcesMobileModule businessId="preview" />);

    const row = await screen.findByRole('button', { name: /Beauty Business Club/ });
    expect(row).toHaveAttribute('aria-expanded', 'false');
    expect(screen.getByText('Отраслевые каналы · 18')).toBeVisible();
    expect(screen.queryByRole('textbox', { name: label })).not.toBeInTheDocument();
    expect(screen.queryByRole('textbox', { name: 'Темы' })).not.toBeInTheDocument();

    await user.click(row);
    expect(row).toHaveAttribute('aria-expanded', 'true');
    expect(screen.getByRole('link', { name: 'Открыть источник' })).toHaveAttribute('href', 'https://t.me/beauty_business');
    expect(screen.getByRole('textbox', { name: 'Темы' })).toBeVisible();
    expect(screen.getByRole('combobox', { name: 'График обновления' })).toBeVisible();

    await user.click(await screen.findByRole('button', { name: /Предприниматели Батуми/ }));
    expect(row).toHaveAttribute('aria-expanded', 'false');
    expect(screen.getAllByRole('textbox', { name: 'Темы' })).toHaveLength(1);
  });

  it('connects a channel through the link-only dialog', async () => {
    let connected = false;
    const fetchMock = vi.fn((input: RequestInfo | URL, init?: RequestInit) => {
      if (String(input) === sourcesUrl && init?.method === 'POST') {
        connected = true;
        return response({ success: true, message: 'Длинное серверное пояснение.' });
      }
      return response({ items: connected ? [source] : [] });
    });
    vi.stubGlobal('fetch', fetchMock);
    const user = userEvent.setup();
    render(<CommunitySourcesMobileModule businessId="business-1" />);

    await user.click(screen.getByRole('button', { name: 'Добавить', exact: true }));
    const form = screen.getByRole('dialog', { name: 'Добавить источник' });
    expect(within(form).getAllByRole('textbox')).toHaveLength(1);
    expect(within(form).queryByRole('combobox')).not.toBeInTheDocument();
    await user.type(within(form).getByRole('textbox', { name: label }), source.canonical_url);
    await user.click(within(form).getByRole('button', { name: 'Подключить' }));

    expect(await screen.findByText('Источник подключён.')).toBeVisible();
    expect(await screen.findByRole('button', { name: /Beauty Owners/ })).toBeVisible();
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    const post = fetchMock.mock.calls.find(([, init]) => init?.method === 'POST');
    expect(JSON.parse(String(post?.[1]?.body))).toEqual({ url: source.canonical_url });
  });

  it('keeps an unrecognized link in the dialog for correction', async () => {
    vi.stubGlobal('fetch', vi.fn((_: RequestInfo | URL, init?: RequestInit) => init?.method === 'POST'
      ? response({ success: false, error: 'Канал недоступен.' }, 400)
      : response({ items: [source] })));
    const user = userEvent.setup();
    render(<CommunitySourcesMobileModule businessId="business-1" />);

    await user.click(screen.getByRole('button', { name: 'Добавить', exact: true }));
    const form = screen.getByRole('dialog', { name: 'Добавить источник' });
    const field = within(form).getByRole('textbox', { name: label });
    await user.type(field, 'https://t.me/missing');
    await user.click(within(form).getByRole('button', { name: 'Подключить' }));

    expect(await within(form).findByRole('alert')).toHaveTextContent('Канал недоступен.');
    expect(field).toHaveValue('https://t.me/missing');
  });

  it('saves topics and schedule on the selected channel', async () => {
    const fetchMock = vi.fn((_: RequestInfo | URL, init?: RequestInit) => init?.method === 'PATCH' ? response({ success: true }) : response({ items: [source] }));
    vi.stubGlobal('fetch', fetchMock);
    const user = userEvent.setup();
    render(<CommunitySourcesMobileModule businessId="business-1" />);

    const row = await screen.findByRole('button', { name: /Beauty Owners/ });
    await user.click(row);
    const topics = screen.getByRole('textbox', { name: 'Темы' });
    await user.clear(topics);
    await user.type(topics, 'Карты, отзывы');
    await user.selectOptions(screen.getByRole('combobox', { name: 'График обновления' }), '72');
    await user.click(screen.getByRole('button', { name: 'Сохранить', exact: true }));

    expect(await screen.findByText('Настройки сохранены.')).toBeVisible();
    expect(row).toHaveAttribute('aria-expanded', 'true');
    const request = fetchMock.mock.calls.find(([, init]) => init?.method === 'PATCH');
    expect(request?.[0]).toBe(`${sourcesUrl}/source-1`);
    expect(JSON.parse(String(request?.[1]?.body))).toEqual({ topics: ['Карты', 'отзывы'], interval_hours: 72 });
  });

  it('requires confirmation before disconnecting a source', async () => {
    const fetchMock = vi.fn((input: RequestInfo | URL) => {
      const url = String(input);
      if (url === sourcesUrl) return response({ items: [source] });
      if (url === '/api/operator/mobile/actions/preview') {
        return response({ success: true, preview: { action_id: 'action-1', capability: 'community_sources.unsubscribe', objects: [{ id: source.id }] } });
      }
      return response({ success: true });
    });
    vi.stubGlobal('fetch', fetchMock);
    const user = userEvent.setup();
    render(<CommunitySourcesMobileModule businessId="business-1" />);

    await user.click(await screen.findByRole('button', { name: /Beauty Owners/ }));
    await user.click(screen.getByRole('button', { name: 'Отключить', exact: true }));
    const preview = await screen.findByRole('dialog', { name: 'Отключить источник?' });
    await waitFor(() => expect(within(preview).getByText('Beauty Owners')).toBeVisible());
    expect(fetchMock.mock.calls.some(([request]) => String(request).endsWith('/confirm'))).toBe(false);

    await user.click(within(preview).getByRole('button', { name: 'Отключить', exact: true }));
    expect(await screen.findByText('Источник отключён.')).toBeVisible();
    expect(fetchMock.mock.calls.some(([request]) => String(request) === '/api/operator/mobile/actions/action-1/confirm')).toBe(true);
  });
});
