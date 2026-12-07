import { render, screen } from '@testing-library/react';
import { MemoryRouter, Outlet, Route, Routes } from 'react-router-dom';
import { afterEach, expect, it, vi } from 'vitest';
import { newAuth } from '@/lib/auth_new';
import { PartnershipActivityBoundary } from './BusinessActivityPage';

vi.mock('@/lib/auth_new', () => ({ HttpError: class extends Error {}, newAuth: { makeRequest: vi.fn() } }));
afterEach(() => vi.restoreAllMocks());
function open() {
  return render(<MemoryRouter><Routes><Route element={<Outlet context={{ currentBusinessId: 'qa' }} />}>
    <Route index element={<PartnershipActivityBoundary><h1>Список лидов и черновиков</h1></PartnershipActivityBoundary>} />
  </Route></Routes></MemoryRouter>);
}
it('lets an authorized observer open the workspace without requesting write access', async () => {
  const request = vi.spyOn(newAuth, 'makeRequest').mockResolvedValue({ can_operate: false });
  open();
  expect(await screen.findByRole('heading', { name: 'Список лидов и черновиков' })).toBeVisible();
  expect(screen.getByText(/Режим наблюдения/)).toBeVisible();
  expect(request).toHaveBeenCalledTimes(1);
  expect(request.mock.calls[0][0]).toBe('/operator/activity?business_id=qa&access_only=1');
});
it('keeps failed authorization closed and shows a retry', async () => {
  vi.spyOn(newAuth, 'makeRequest').mockRejectedValue(new Error('Forbidden'));
  open();
  expect(await screen.findByRole('alert')).toHaveTextContent('Не удалось проверить доступ');
  expect(screen.queryByRole('heading')).not.toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Повторить' })).toBeVisible();
});
