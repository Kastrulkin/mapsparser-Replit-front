import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { newAuth } from '@/lib/auth_new';
import { OutreachStatistics } from './OutreachStatistics';
afterEach(() => vi.restoreAllMocks());
const report = (sent = 12) => ({ summary: { sent, contacted: 10, human_replies: 3, replied: 2, reply_rate: 20, converted: 1, conversion_rate: 10, confirmed: 0, technical_replies: 1, unverified_sends: 0 }, by_role: [], by_channel: { email: sent }, by_origin: { gmail: sent }, reply_types: {}, queue: {}, daily: [], can_view_all: true, sync: [] });
it('uses existing authenticated JSON client and explicit period, role and scope filters', async () => {
  const request = vi.spyOn(newAuth, 'makeRequest').mockResolvedValue(report());
  render(<OutreachStatistics businessId="a" />);
  expect(await screen.findByText('12')).toBeVisible();
  expect(request).toHaveBeenLastCalledWith('/outreach/analytics/overview?scope_type=business&days=30&role=all&all_scopes=false&business_id=a');
  fireEvent.change(screen.getByLabelText('Кому пишем'), { target: { value: 'suppliers' } });
  await waitFor(() => expect(request).toHaveBeenLastCalledWith(expect.stringContaining('role=suppliers')));
  fireEvent.change(screen.getByLabelText('Охват'), { target: { value: 'true' } });
  await waitFor(() => expect(request).toHaveBeenLastCalledWith(expect.stringContaining('all_scopes=true')));
  expect(await screen.findByText('12')).toBeVisible();
});
it('clears old private results on scope switch and discards a late response', async () => {
  let finish: (value: unknown) => void = () => {};
  const request = vi.spyOn(newAuth, 'makeRequest').mockImplementationOnce(() => new Promise(resolve => { finish = resolve; })).mockResolvedValue(report(4));
  const view = render(<OutreachStatistics businessId="a" />);
  view.rerender(<OutreachStatistics businessId="b" />);
  expect(await screen.findByText('4')).toBeVisible();
  await act(async () => finish(report(999)));
  expect(screen.queryByText('999')).not.toBeInTheDocument();
  expect(request).toHaveBeenLastCalledWith(expect.stringContaining('business_id=b'));
});
it('shows error and allows retry without starting mail operations', async () => {
  const request = vi.spyOn(newAuth, 'makeRequest').mockRejectedValueOnce(new Error('Нет доступа')).mockResolvedValue(report(0));
  render(<OutreachStatistics platform />);
  expect(await screen.findByRole('alert')).toHaveTextContent('Нет доступа');
  fireEvent.click(screen.getByRole('button', { name: 'Обновить статистику' }));
  expect(await screen.findByText('0', { selector: '.text-2xl' })).toBeVisible();
  expect(request.mock.calls.every(([url]) => url.startsWith('/outreach/analytics/overview?'))).toBe(true);
});

it('asks to choose a business before requesting client statistics', () => {
  const request = vi.spyOn(newAuth, 'makeRequest');
  render(<OutreachStatistics />);
  expect(screen.getByText('Выберите кабинет клиента, чтобы увидеть его отправки и ответы.')).toBeVisible();
  expect(request).not.toHaveBeenCalled();
});

it('offers a separate control-message filter without making a write request', async () => {
  const request=vi.spyOn(newAuth,'makeRequest').mockResolvedValue(report());
  render(<OutreachStatistics platform />);
  await screen.findByText('12');
  fireEvent.change(screen.getByLabelText('Кому пишем'),{target:{value:'internal'}});
  await waitFor(()=>expect(request).toHaveBeenLastCalledWith(expect.stringContaining('role=internal')));
  expect(request.mock.calls.every(([url])=>url.startsWith('/outreach/analytics/overview?'))).toBe(true);
});

it('shows conversions and confirmed agreements by recipient and compares businesses only in the all scope view', async () => {
  const breakdown = { label: 'Поставщики', sent: 12, contacted: 10, replied: 2, reply_rate: 20, converted: 1, conversion_rate: 10, confirmed: 2, confirmed_rate: 20 };
  vi.spyOn(newAuth, 'makeRequest').mockResolvedValue({ ...report(), by_role: [{ ...breakdown, key: 'suppliers' }], by_scope: [{ ...breakdown, label: 'Riderra', address: 'Tallinn', business_id: 'riderra' }] });
  render(<OutreachStatistics platform />);
  expect(await screen.findByRole('cell', { name: '1 · 10%' })).toBeVisible();
  expect(screen.getByRole('cell', { name: '2 · 20%' })).toBeVisible();
  expect(screen.queryByRole('table', { name: 'По кабинетам · выбранный период и тип адресата' })).not.toBeInTheDocument();
  fireEvent.change(screen.getByLabelText('Охват'), { target: { value: 'true' } });
  expect(await screen.findByRole('table', { name: 'По кабинетам · выбранный период и тип адресата' })).toBeVisible();
  expect(screen.getByText('Tallinn')).toBeVisible();
});
