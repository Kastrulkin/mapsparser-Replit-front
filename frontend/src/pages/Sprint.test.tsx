import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, expect, it, vi } from 'vitest';
import Sprint from './Sprint';

const openPlan = (path = '/sprint?business_id=example') => {
  render(<MemoryRouter initialEntries={[path]}><Sprint /></MemoryRouter>);
};

afterEach(() => {
  vi.unstubAllGlobals();
  localStorage.removeItem('selectedBusinessId');
});

it('waits for the user to request a plan and shows the returned tasks', async () => {
  const task = { id: 'one', title: 'Проверить фото', description: 'Сверить снимки входа', deadline: 'Пт', status: 'pending' };
  const fetcher = vi.fn()
    .mockResolvedValueOnce(Response.json({ success: true, sprint: null }))
    .mockResolvedValueOnce(Response.json({ success: true, sprint: { tasks: [task] } }));
  vi.stubGlobal('fetch', fetcher);
  openPlan();

  const create = await screen.findByRole('button', { name: 'Сформировать план' });
  expect(fetcher).toHaveBeenCalledTimes(1);
  expect(fetcher).toHaveBeenNthCalledWith(1, '/api/business/example/sprint', expect.objectContaining({ method: 'GET' }));
  fireEvent.click(create);

  expect(await screen.findByRole('heading', { name: 'Проверить фото' })).toBeVisible();
  expect(fetcher).toHaveBeenNthCalledWith(2, '/api/business/example/sprint', expect.objectContaining({ method: 'POST' }));
  const done = screen.getByRole('button', { name: 'Сделано' });
  fireEvent.click(done);
  expect(done).toHaveAttribute('aria-pressed', 'true');
  expect(fetcher).toHaveBeenCalledTimes(2);
});

it('keeps the page title and offers recovery without access to the selected company', async () => {
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(null, { status: 403 })));
  openPlan();

  expect(await screen.findByRole('heading', { name: 'План недоступен' })).toBeVisible();
  expect(screen.getByRole('heading', { name: 'План на неделю', level: 1 })).toBeVisible();
  expect(screen.getByRole('link', { name: 'Открыть кабинет' })).toHaveAttribute('href', '/dashboard/today');
  expect(screen.queryByRole('button', { name: 'Сформировать план' })).not.toBeInTheDocument();
});
