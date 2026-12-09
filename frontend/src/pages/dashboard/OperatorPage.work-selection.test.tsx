import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Outlet, Route, Routes } from 'react-router-dom';
import { afterEach, expect, it, vi } from 'vitest';
import { LanguageProvider } from '@/i18n/LanguageContext';
import { api } from '@/services/api';
import { OperatorPage } from './OperatorPage';

vi.mock('@/services/api', () => ({ api: { get: vi.fn(), post: vi.fn() } }));
afterEach(() => { cleanup(); vi.clearAllMocks(); });

it.each([
  ['partnerships', 'cabinet', 'partner'],
  ['content', 'cabinet', 'content_item'],
  ['partnerships', 'another-cabinet', undefined],
])('passes the scoped selection for %s in %s', async (section, scope, type) => {
  const id = '01234567-89ab-cdef-0123-456789abcdef';
  const workRef = '/dashboard/' + section + '?' + new URLSearchParams({ business_id: scope, item_id: id });
  const query = new URLSearchParams({ business_id: 'cabinet', work_ref: workRef });
  vi.mocked(api.get).mockResolvedValue({ data: { messages: [], conversation: null } });
  vi.mocked(api.post).mockResolvedValue({ data: { operator_result: { status: 'completed' } } });
  render(<MemoryRouter initialEntries={['/dashboard/operator?' + query]}>
    <LanguageProvider><Routes><Route element={<Outlet context={{ currentBusinessId: 'cabinet' }} />}>
      <Route path="/dashboard/operator" element={<OperatorPage />} />
    </Route></Routes></LanguageProvider>
  </MemoryRouter>);
  const input = await screen.findByRole('textbox');
  fireEvent.change(input, { target: { value: 'Покажи карточку' } });
  fireEvent.keyDown(input, { key: 'Enter' });
  await waitFor(() => expect(api.post).toHaveBeenCalledWith('/operator/chat', expect.objectContaining({
    selected_object: type ? { type, id } : undefined,
  })));
});
