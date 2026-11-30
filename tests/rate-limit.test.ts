import { describe, expect, it } from 'vitest';
import { checkLimit, limited, quotaWait, tooMany, waitPhrase } from '../server/limit.ts';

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

describe('provider quota', () => {
  it('reads the retry delay Google sends with a quota error', async () => {
    const google = new Response(JSON.stringify({ error: { code: 429, status: 'RESOURCE_EXHAUSTED', details: [{ '@type': 'type.googleapis.com/google.rpc.RetryInfo', retryDelay: '37.2s' }] } }), { status: 429 });
    expect(await quotaWait(google)).toBe(38);
    expect(await quotaWait(new Response('{}', { status: 429 }))).toBe(60);
  });

  it('tells people how long to wait, in plain words', async () => {
    expect(waitPhrase(38)).toBe('about 40 seconds');
    expect(waitPhrase(600)).toBe('about 10 minutes');
    const res = tooMany('The voice', 38);
    expect(res.status).toBe(429);
    expect(res.headers.get('retry-after')).toBe('38');
    const body = await res.json();
    expect(body.error).toBe('The voice has reached its limit for now. Try again in about 40 seconds.');
    expect(body.retryAfter).toBe(38);
  });
});
