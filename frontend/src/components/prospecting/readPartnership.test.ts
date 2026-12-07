import { afterEach, expect, it, vi } from 'vitest';
import { newAuth } from '@/lib/auth_new';
import { readPartnership } from './readPartnership';

vi.mock('@/lib/auth_new', () => ({ newAuth: { makeRequest: vi.fn() } }));
afterEach(() => { vi.useRealTimers(); vi.restoreAllMocks(); });

it('bounds a stuck read, aborts its transport, and allows a fresh retry', async () => {
  vi.useFakeTimers();
  const request = vi.spyOn(newAuth, 'makeRequest').mockImplementation(() => new Promise(() => {}));
  const pending = readPartnership('/partnership/drafts?business_id=test');
  const failure = expect(pending).rejects.toThrow('Сервер не ответил вовремя');
  await vi.advanceTimersByTimeAsync(20000);
  await failure;
  expect(request.mock.calls[0][1]?.signal?.aborted).toBe(true);
  request.mockResolvedValue({ drafts: [] });
  await expect(readPartnership('/partnership/drafts?business_id=test')).resolves.toEqual({ drafts: [] });
  expect(vi.getTimerCount()).toBe(0);
});

it('preserves a failed read instead of replacing it with empty data', async () => {
  vi.spyOn(newAuth, 'makeRequest').mockRejectedValue(new Error('Access denied'));
  await expect(readPartnership('/partnership/send-batches?business_id=test')).rejects.toThrow('Access denied');
});
