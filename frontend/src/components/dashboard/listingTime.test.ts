import { afterEach, describe, expect, it, vi } from 'vitest';
import { isBranchToday, listingTime } from './listingTime';

describe('Listing checks in branch time', () => {
  afterEach(() => { vi.useRealTimers(); });

  it('interprets legacy UTC and offset timestamps as the same instant', () => {
    const zone = 'Europe/Moscow';
    const expected = listingTime('2026-12-18T12:20:56Z', true, zone);
    expect(expected).toMatch(/18 декабря.*15:20/);
    expect(listingTime('2026-12-18T12:20:56.595181', true, zone)).toBe(expected);
    expect(listingTime('2026-12-18T17:20:56+05:00', true, zone)).toBe(expected);
  });

  it('uses the local date for “today”, including midnight and daylight saving', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-12-18T21:01:00Z'));
    const earlier = '2026-12-18T20:59:00Z';
    expect(isBranchToday(earlier, 'Europe/Moscow')).toBe(false);
    expect(isBranchToday(earlier, 'Asia/Vladivostok')).toBe(true);
    expect(listingTime('2026-03-29T00:59:00Z', true, 'Europe/Berlin')).toContain('01:59');
    expect(listingTime('2026-03-29T01:00:00Z', true, 'Europe/Berlin')).toContain('03:00');
  });

  it('labels UTC when the branch zone is missing or invalid', () => {
    expect(listingTime('2026-12-18T12:20:56Z', true)).toContain('12:20 UTC');
    expect(listingTime('2026-12-18T12:20:56Z', true, 'Unknown/City')).toContain('12:20 UTC');
  });
});
