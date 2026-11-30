export interface Limit {
  perMinute: number;
  perDay: number;
}

export const LIMITS = {
  chat: { perMinute: 12, perDay: 120 },
  speak: { perMinute: 40, perDay: 400 },
  describe: { perMinute: 5, perDay: 40 },
  live: { perMinute: 3, perDay: 12 },
} satisfies Record<string, Limit>;

const MINUTE = 60_000;
const DAY = 24 * 60 * MINUTE;
const hits = new Map<string, number[]>();
let lastSweep = 0;

function sweep(now: number) {
  if (now - lastSweep < MINUTE) return;
  lastSweep = now;
  for (const [key, times] of hits) if (!times.length || now - times[times.length - 1] > DAY) hits.delete(key);
}

export function clientIp(request: Request): string {
  const forwarded = request.headers.get('x-forwarded-for')?.split(',')[0]?.trim();
  return forwarded || request.headers.get('x-real-ip') || 'unknown';
}

export function checkLimit(name: string, ip: string, limit: Limit, now = Date.now()): { ok: true } | { ok: false; retryAfter: number } {
  sweep(now);
  const key = `${name}:${ip}`;
  const times = (hits.get(key) ?? []).filter((t) => now - t < DAY);
  const lastMinute = times.filter((t) => now - t < MINUTE);
  if (lastMinute.length >= limit.perMinute) return { ok: false, retryAfter: Math.ceil((lastMinute[0] + MINUTE - now) / 1000) };
  if (times.length >= limit.perDay) return { ok: false, retryAfter: Math.ceil((times[0] + DAY - now) / 1000) };
  times.push(now);
  hits.set(key, times);
  return { ok: true };
}

export function waitPhrase(seconds: number): string {
  if (seconds < 90) return `about ${Math.max(5, Math.ceil(seconds / 5) * 5)} seconds`;
  if (seconds < 7200) return `about ${Math.ceil(seconds / 60)} minutes`;
  return 'a few hours';
}

export async function quotaWait(res: Response): Promise<number> {
  const data = (await res.clone().json().catch(() => null)) as { error?: { details?: { retryDelay?: string }[] } } | null;
  const delay = data?.error?.details?.find((d) => typeof d.retryDelay === 'string')?.retryDelay;
  const seconds = delay ? Number.parseFloat(delay) : Number(res.headers.get('retry-after'));
  return Number.isFinite(seconds) && seconds > 0 ? Math.ceil(seconds) : 60;
}

export function tooMany(what: string, seconds: number): Response {
  return new Response(JSON.stringify({ error: `${what} has reached its limit for now. Try again in ${waitPhrase(seconds)}.`, retryAfter: seconds }), {
    status: 429,
    headers: { 'content-type': 'application/json', 'retry-after': String(seconds), 'cache-control': 'no-store' },
  });
}

export function limited(name: keyof typeof LIMITS, request: Request): Response | null {
  if (request.method !== 'POST') return null;
  const result = checkLimit(name, clientIp(request), LIMITS[name]);
  if (result.ok) return null;
  return new Response(JSON.stringify({ error: `That’s a lot of requests. Try again in ${waitPhrase(result.retryAfter)}.`, retryAfter: result.retryAfter }), {
    status: 429,
    headers: { 'content-type': 'application/json', 'retry-after': String(result.retryAfter), 'cache-control': 'no-store' },
  });
}
