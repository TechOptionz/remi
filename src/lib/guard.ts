// Shared protections for the server routes (security review, Dec 2026). Server only.
//  - attempt / clearAttempts: a small per-connection limit, counted in the same Upstash Redis store as lib/helpful.ts.
//    Without Redis, or when it cannot be reached, nothing is limited: a lead or a sale is never lost to a counter.
//  - sameSecret: compares a key or password without leaking, through timing, how much of it was right.
//  - sameOrigin: refuses a browser request sent from another website.
//  - EMAIL, own: stricter input checks for what a visitor typed; maskEmail: addresses in the logs.
import { createHash, timingSafeEqual } from 'node:crypto';
import { Redis } from '@upstash/redis';

let client: Redis | null | undefined;
function redis() {
  if (client !== undefined) return client;
  const url = process.env.KV_REST_API_URL ?? process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.KV_REST_API_TOKEN ?? process.env.UPSTASH_REDIS_REST_TOKEN;
  client = url && token ? new Redis({ url, token }) : null;
  return client;
}

/** The visitor's address. Vercel sets x-forwarded-for itself, so a visitor cannot make one up. */
export const ipOf = (h: Headers) => h.get('x-forwarded-for')?.split(',')[0]?.trim() || h.get('x-real-ip')?.trim() || 'unknown';

// The address is hashed, so the store never holds a visitor's IP
const keyOf = (name: string, ip: string) => `rate:${name}:${createHash('sha256').update(ip).digest('hex').slice(0, 24)}`;

/** Counts one try against `name` for this connection; false once it has had `max` in the last `seconds`. The count
 *  and its expiry are set together, so a counter can never be left behind without an end. */
export async function attempt(name: string, ip: string, max: number, seconds: number) {
  const r = redis();
  if (!r) return true;
  const key = keyOf(name, ip);
  try {
    const [, n] = await r.multi().set(key, 0, { nx: true, ex: seconds }).incr(key).exec<[unknown, number]>();
    // An answer that is not a count is treated like an unreachable store: nobody is turned away because of it
    return typeof n !== 'number' || n <= max;
  } catch (e) {
    console.error('Rate limit could not be read', name, e);
    return true;
  }
}

/** True the first time it is asked about `name` for this connection within `seconds`, false after that (and false
 *  without Redis): for telling the team about something once, not on every repeat. */
export async function once(name: string, ip: string, seconds: number) {
  try { return (await redis()?.set(keyOf(name, ip), 1, { nx: true, ex: seconds })) === 'OK'; } catch { return false; }
}

export async function clearAttempts(name: string, ip: string) {
  try { await redis()?.del(keyOf(name, ip)); } catch { /* it runs out by itself */ }
}

/** Constant-time comparison of a supplied key or password with the real one. False when either is missing. */
export function sameSecret(given: string | null | undefined, secret: string | null | undefined) {
  if (!given || !secret) return false;
  const digest = (s: string) => createHash('sha256').update(s).digest();
  return timingSafeEqual(digest(given), digest(secret));
}

/** False only when a browser says the request comes from another website. Browsers state this themselves in
 *  Sec-Fetch-Site, which a page cannot change; older ones are judged by the host in their Origin. Requests with
 *  neither (mail providers' one-click unsubscribe, server-to-server calls) pass: this stops other websites from
 *  submitting our forms through a visitor's browser, not robots, which Turnstile and the limits above deal with. */
export function sameOrigin(request: Request) {
  const site = request.headers.get('sec-fetch-site');
  if (site) return site !== 'cross-site';
  const origin = request.headers.get('origin');
  if (!origin) return true;
  // A page cannot set Host or X-Forwarded-Host on a request it sends elsewhere, so any of the three naming the
  // Origin's host means the form was on this site
  try {
    const from = new URL(origin).host;
    return [new URL(request.url).host, request.headers.get('host'), request.headers.get('x-forwarded-host')].includes(from);
  } catch { return false; }
}

/** One address, with none of the characters that could add a second recipient or a display name to an email. */
export const EMAIL = /^[^\s@,;:<>()[\]"\\]+@[^\s@,;:<>()[\]"\\]+\.[^\s@,;:<>()[\]"\\]+$/;

/** An address as it may appear in the server logs: enough to recognise, not enough to read (j***@example.com). */
export const maskEmail = (email: string) => email.replace(/^(.)[^@]*/, '$1***');

/** A table's own entry for a key a visitor supplied: never something inherited, such as "constructor". */
export const own = <T>(table: Record<string, T>, key: string | undefined): T | undefined =>
  key !== undefined && Object.hasOwn(table, key) ? table[key] : undefined;
