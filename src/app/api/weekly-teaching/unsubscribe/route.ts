// Stops the weekly teaching emails for one address (lib/consent.ts). The waitlist place and every other list stay.
// POST JSON { email } from the unsubscribe page, or a one-click POST to ?email=<address> (List-Unsubscribe-Post).
import { recordOptOut, statusOf } from '@/lib/consent';
import { attempt, EMAIL, ipOf, sameOrigin } from '@/lib/guard';

export const runtime = 'nodejs';

// Anyone can stop the weekly emails for an address without signing in (the law asks for that), so the route itself
// keeps the request from being turned into a flood of records and calls to Resend and GoHighLevel:
//  - an address that has already unsubscribed is answered "done" and nothing more is written;
//  - an address that said yes always goes through (once: it is then unsubscribed);
//  - an address with no record still goes through, up to 20 an hour per connection.
// The answer is the same in every case, so it never tells anyone whether an address is on the list.
export async function POST(request: Request) {
  if (!sameOrigin(request)) return Response.json({ error: 'Invalid request.' }, { status: 403 });
  let email = new URL(request.url).searchParams.get('email') ?? '';
  if (!email && request.headers.get('content-type')?.includes('application/json')) {
    const body = (await request.json().catch(() => null)) as { email?: unknown; fax?: unknown } | null;
    if (body?.fax) return Response.json({ ok: true }); // bot honeypot
    if (typeof body?.email === 'string') email = body.email;
  }
  email = email.trim();
  if (!EMAIL.test(email) || email.length > 254) return Response.json({ error: 'Please enter a valid email address.' }, { status: 400 });
  const known = await statusOf(email).catch(() => null);
  if (known?.status === 'opted_out') return Response.json({ ok: true });
  if (!known && !(await attempt('unsubscribe', ipOf(request.headers), 20, 60 * 60))) {
    return Response.json({ error: 'That’s a lot of requests from one connection. Please try again in an hour, or reply to any weekly email and we’ll stop them for you.' }, { status: 429 });
  }
  try {
    await recordOptOut(email);
  } catch {
    return Response.json({ error: 'We could not save that just now. Please try again, or reply to any weekly email and we’ll stop them for you.' }, { status: 503 });
  }
  return Response.json({ ok: true });
}
