// Sign-in for the private admin screens (/admin/…): a password (ADMIN_PASSWORD, or the older ADMIN_PIN) entered on a
// sign-in screen, remembered for 7 days in an http-only cookie that holds a signature of the password (so changing it
// signs everyone out). A connection gets 5 tries per 15 minutes (lib/guard.ts), then waits.
// Also the key check for the team's key-in-the-address pages and files (/stats, /stats/consent, /api/consent,
// /api/books/resend): statsAccess.
// Server only.
import { createHmac } from 'node:crypto';
import { cookies, headers } from 'next/headers';
import { attempt, clearAttempts, ipOf, sameSecret, underLimit } from '@/lib/guard';

const COOKIE = 'remi_admin';
const MAX_TRIES = 5;
const WINDOW = 15 * 60;

const pin = () => (process.env.ADMIN_PASSWORD ?? process.env.ADMIN_PIN ?? '').trim();
export const adminReady = () => pin().length >= 4;

const sign = () => createHmac('sha256', `${process.env.STATS_KEY ?? ''}:admin`).update(pin()).digest('hex');

export async function isAdmin() {
  if (!adminReady()) return false;
  return sameSecret((await cookies()).get(COOKIE)?.value, sign());
}

/** Why a sign-in failed, as the code the sign-in screen is sent back with (its wording: SIGN_IN_ERRORS). */
export type SignInError = 'wrong' | 'locked' | 'setup';
export const SIGN_IN_ERRORS: Record<SignInError, string> = {
  wrong: 'That password is not right.',
  locked: 'Too many wrong tries. Please wait 15 minutes.',
  setup: 'Sign-in is not set up on this server (ADMIN_PASSWORD).',
};

/** Checks the password; on success sets the cookie. Returns null or why it failed. Every try is counted before the
 *  password is looked at, so many guesses sent at once still get only MAX_TRIES between them. */
export async function signIn(code: string): Promise<SignInError | null> {
  if (!adminReady()) return 'setup';
  const ip = ipOf(await headers());
  if (!(await attempt('admin', ip, MAX_TRIES, WINDOW))) return 'locked';
  if (!sameSecret(code, pin())) return 'wrong';
  await clearAttempts('admin', ip);
  (await cookies()).set(COOKIE, sign(), { httpOnly: true, secure: process.env.NODE_ENV === 'production', sameSite: 'lax', path: '/admin', maxAge: 7 * 24 * 3600 });
  return null;
}

export async function signOut() {
  (await cookies()).delete({ name: COOKIE, path: '/admin' });
}

/** True when `key` is the team's STATS_KEY. A connection that sends 10 wrong keys in 15 minutes is refused (as if the
 *  page did not exist) until they run out, so the key cannot be found by trying. */
export async function statsAccess(key: string | null | undefined) {
  const secret = process.env.STATS_KEY;
  if (!secret || !key) return false;
  const ip = ipOf(await headers());
  if (!(await underLimit('stats-key', ip, 10))) return false;
  if (sameSecret(key, secret)) return true;
  await attempt('stats-key', ip, 10, WINDOW);
  return false;
}
