import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Outlet, Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { newAuth } from '@/lib/auth_new';
import { CommunityFeedPage } from './CommunityFeedPage';

vi.mock('@/lib/auth_new', () => ({ newAuth: { makeRequest: vi.fn() } }));

const renderPage = (businessId: string | null = 'business-1') => render(
  <MemoryRouter initialEntries={['/dashboard/feed']}>
    <Routes>
      <Route element={<Outlet context={{
        currentBusinessId: businessId,
        controlScope: businessId ? { kind: 'business', id: businessId, name: 'Тестовый бизнес' } : null,
      }} />}>
        <Route element={<CommunityFeedPage />} path="/dashboard/feed" />
        <Route element={<h1>Сегодня</h1>} path="/dashboard/today" />
      </Route>
    </Routes>
  </MemoryRouter>,
);

describe('CommunityFeedPage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(newAuth.makeRequest).mockResolvedValue({
      topics: [{ id: 'topic-1', title: 'Продвижение через локальных авторов', description: 'Бизнесы обсуждают микроинфлюенсеров.' }],
      topic_trends: [],
      items: [{ id: 'item-1', platform: 'telegram', source_name: 'Beauty Business', title: 'Beauty Business', text: 'Новое сообщение из отраслевого канала.', url: 'https://t.me/example/1' }],
      cursor: null,
      as_of: new Date().toISOString(),
    });
  });

  it('loads the canonical feed for the selected business', async () => {
    renderPage();

    expect(await screen.findByRole('heading', { name: 'Сообщения и новости вашей индустрии' })).toBeInTheDocument();
    expect(await screen.findByText('Продвижение через локальных авторов')).toBeInTheDocument();
    expect(screen.getByText('Новое сообщение из отраслевого канала.')).toHaveClass('line-clamp-4');
    expect(screen.getAllByText('Beauty Business')).toHaveLength(1);
    expect(screen.getByRole('link', { name: /Beauty Business.*Новое сообщение из отраслевого канала/i })).toHaveAttribute('href', 'https://t.me/example/1');
    expect(screen.queryByText('Открыть сообщение')).not.toBeInTheDocument();
    await waitFor(() => expect(newAuth.makeRequest).toHaveBeenCalledWith(expect.stringContaining('/operator/feed?')));
  });

  it.each(['business-1', null])('returns to Today from a directly opened feed with business %s', async (businessId) => {
    const user = userEvent.setup();
    renderPage(businessId);

    const navigation = screen.getByRole('navigation', { name: 'Расположение в кабинете' });
    expect(within(navigation).getByText('Лента')).toHaveAttribute('aria-current', 'page');
    const back = within(navigation).getByRole('link', { name: 'Сегодня', exact: true });
    await user.tab();
    expect(back).toHaveFocus();
    await user.keyboard('{Enter}');
    expect(await screen.findByRole('heading', { name: 'Сегодня' })).toBeVisible();
  });
});
