// Sign-in for the team's private screens: /admin, /stats, /stats/consent and the team's files (/api/consent,
// /api/books/resend). One password (ADMIN_PASSWORD, or the older ADMIN_PIN) entered on the sign-in screen at /admin.
// Signed in for 7 days on that
// browser, in an http-only cookie holding an expiry time and its signature: a copied cookie stops working when it runs
// out, and changing the password (or STATS_KEY) signs everyone out. A connection gets 5 tries per 15 minutes
// (lib/guard.ts), then waits. The team is emailed on every sign-in and when a connection is locked out.
// The stats pages used to open with a key in their address (?key=<STATS_KEY>), which stays in browser history and
// logs: since Dec 2026 they need this sign-in instead, and the key opens nothing.
// Server only.
import { createHmac } from 'node:crypto';
import { cookies, headers } from 'next/headers';
import { Resend } from 'resend';
import { attempt, clearAttempts, ipOf, once, sameSecret } from '@/lib/guard';

const COOKIE = 'remi_team';
const OLD_COOKIE = 'remi_admin'; // before Dec 2026: sent to /admin only, and never ran out on the server
const DAYS = 7;
const MAX_TRIES = 5;
const WINDOW = 15 * 60;

const pin = () => (process.env.ADMIN_PASSWORD ?? process.env.ADMIN_PIN ?? '').trim();
export const adminReady = () => pin().length >= 4;
/** Shown as a warning on the admin screen: a short password is the weakest part of this sign-in. */
export const passwordIsShort = () => pin().length < 12;

// ---------- The session cookie: "<expiry in ms>.<signature>" ----------
const signature = (expires: number) => createHmac('sha256', `${process.env.STATS_KEY ?? ''}:${pin()}:team`).update(String(expires)).digest('hex');
const sessionFor = (expires: number) => `${expires}.${signature(expires)}`;

export async function isAdmin() {
  if (!adminReady()) return false;
  const value = (await cookies()).get(COOKIE)?.value ?? '';
  const expires = Number(value.split('.')[0]);
  return Number.isFinite(expires) && expires > Date.now() && sameSecret(value, sessionFor(expires));
}

// ---------- Telling the team ----------
async function alertTeam(subject: string, lines: string[]) {
  const { RESEND_API_KEY, RESEND_FROM, RESEND_TO } = process.env;
  if (!RESEND_API_KEY || !RESEND_FROM || !RESEND_TO) return;
  try {
    const when = new Date().toLocaleString('en-AU', { timeZone: 'Australia/Sydney', dateStyle: 'medium', timeStyle: 'short' });
    const { error } = await new Resend(RESEND_API_KEY).emails.send({
      from: RESEND_FROM, to: RESEND_TO.split(',').map(s => s.trim()).filter(Boolean), subject,
      text: [...lines, '', `When: ${when} (Sydney time)`].join('\n'),
    });
    if (error) console.error('Admin alert could not be sent', error);
  } catch (e) {
    console.error('Admin alert could not be sent', e);
  }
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
export async function signIn(password: string): Promise<SignInError | null> {
  if (!adminReady()) return 'setup';
  const ip = ipOf(await headers());
  if (!(await attempt('admin', ip, MAX_TRIES, WINDOW))) {
    if (await once('admin-locked', ip, WINDOW)) {
      await alertTeam('Website admin: sign-in locked after wrong tries', [
        `Someone tried the admin password ${MAX_TRIES} times without getting in, from the connection ${ip}. That connection is locked out for 15 minutes.`,
        'If this was one of the team mistyping, nothing needs doing. If not, consider changing ADMIN_PASSWORD in Vercel.',
      ]);
    }
    return 'locked';
  }
  if (!sameSecret(password, pin())) return 'wrong';
  await clearAttempts('admin', ip);
  const jar = await cookies();
  const expires = Date.now() + DAYS * 24 * 3600 * 1000;
  jar.set(COOKIE, sessionFor(expires), { httpOnly: true, secure: process.env.NODE_ENV === 'production', sameSite: 'lax', path: '/', maxAge: DAYS * 24 * 3600 });
  jar.delete({ name: OLD_COOKIE, path: '/admin' });
  await alertTeam('Website admin: someone signed in', [
    `Someone signed in to the website's admin screens from the connection ${ip}.`,
    'If this was not one of the team, change ADMIN_PASSWORD in Vercel straight away: that signs everyone out.',
  ]);
  return null;
}

export async function signOut() {
  const jar = await cookies();
  jar.delete({ name: COOKIE, path: '/' });
  jar.delete({ name: OLD_COOKIE, path: '/admin' });
}

/** The team's pages a sign-in may go on to (anything else goes to /admin). */
export const TEAM_PAGES = ['/stats', '/stats/consent'] as const;
export const teamPage = (path: string | null | undefined) => TEAM_PAGES.find(p => p === path) ?? '/admin';
