import { describe, expect, it } from 'vitest';
import { checkLimit, limited } from '../server/limit.ts';

describe('API rate limit', () => {
  it('allows a burst up to the minute limit, then asks to wait, per visitor', () => {
    const limit = { perMinute: 3, perDay: 10 };
    const t = 1_000_000;
    for (let i = 0; i < 3; i++) expect(checkLimit('t1', 'a', limit, t + i).ok).toBe(true);
    const blocked = checkLimit('t1', 'a', limit, t + 5);
    expect(blocked.ok).toBe(false);
    expect(checkLimit('t1', 'b', limit, t + 5).ok).toBe(true);
    expect(checkLimit('t1', 'a', limit, t + 61_000).ok).toBe(true);
  });

  it('caps a visitor for the day', () => {
    const limit = { perMinute: 100, perDay: 4 };
    for (let i = 0; i < 4; i++) expect(checkLimit('t2', 'a', limit, i * 1000).ok).toBe(true);
    expect(checkLimit('t2', 'a', limit, 10 * 60_000).ok).toBe(false);
    expect(checkLimit('t2', 'a', limit, 25 * 3_600_000).ok).toBe(true);
  });

  it('answers 429 with a readable message, and never limits the status check', async () => {
    const post = () => new Request('http://x/api/describe', { method: 'POST', headers: { 'x-forwarded-for': '9.9.9.9' } });
    for (let i = 0; i < 5; i++) expect(limited('describe', post())).toBeNull();
    const res = limited('describe', post())!;
    expect(res.status).toBe(429);
    expect(res.headers.get('retry-after')).toMatch(/^\d+$/);
    expect((await res.json()).error).toMatch(/Try again/);
    expect(limited('describe', new Request('http://x/api/describe', { headers: { 'x-forwarded-for': '9.9.9.9' } }))).toBeNull();
  });
});
