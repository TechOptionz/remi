// Confirmed sales in Google Analytics (GA4 `purchase`), sent from the server by Stripe's webhook once per paid order, because
// the thank-you pages carry the order id and so never load the Google tag (UNTRACKED in lib/analytics.ts).
//  1. The checkout routes copy the visitor's GA cookie ids (random numbers, not who they are) into the Stripe session's
//     metadata (gaIds), so the sale joins the visit, and the traffic source, that led to it.
//  2. After delivery the webhook calls sendPurchase: product, amount paid (GST included, the same figure as the Stripe
//     payment), currency and the Stripe payment id (pi_…). Never a name or email, nor the cs_… id, which opens downloads.
// A buyer with no GA cookie (blocked or opted out) is not sent, so Stripe stays the record of revenue. Stripe test-mode
// orders go to Google's validation server only: checked and logged, never in the reports.
// Env: GA4_API_SECRET (GA4 → Admin → Data streams → the web stream → Measurement Protocol API secrets). Off until set.
import type Stripe from 'stripe';
import { SITE } from '@/content/site';

/** The visitor's GA client and session ids from their cookies, as Stripe metadata; empty when there are none. */
export function gaIds(request: Request): Record<string, string> {
  const cookies = request.headers.get('cookie') ?? '';
  const read = (name: string) => cookies.split(/;\s*/).find(c => c.startsWith(`${name}=`))?.slice(name.length + 1) ?? '';
  const client = read('_ga').match(/^GA\d\.\d+\.(\d+\.\d+)$/)?.[1];
  // GS1.1.<session>.… (older) or GS2.1.s<session>$o… (current)
  const session = read(`_ga_${SITE.ga4Id.slice(2)}`).match(/^GS\d\.\d+\.s?(\d+)/)?.[1];
  return client ? { ga_client: client, ...(session ? { ga_session: session } : {}) } : {};
}

/** Reports a paid order to GA4. Best effort: it never throws, so analytics cannot hold up or repeat a delivery. */
export async function sendPurchase(session: Stripe.Checkout.Session, item: { id: string; name: string; category: 'Book' | 'Program' }) {
  const secret = process.env.GA4_API_SECRET;
  const client = session.metadata?.ga_client;
  if (!secret || !client || session.amount_total == null) return;
  const payment = typeof session.payment_intent === 'string' ? session.payment_intent : session.payment_intent?.id;
  if (!payment) return;
  const value = session.amount_total / 100;
  const body = {
    client_id: client,
    events: [{
      name: 'purchase',
      params: {
        transaction_id: payment, value, currency: (session.currency ?? 'aud').toUpperCase(),
        tax: (session.total_details?.amount_tax ?? 0) / 100,
        ...(session.metadata?.ga_session ? { session_id: session.metadata.ga_session } : {}),
        engagement_time_msec: 1,
        items: [{ item_id: item.id, item_name: item.name, item_category: item.category, price: value, quantity: 1 }],
      },
    }],
  };
  const query = new URLSearchParams({ measurement_id: SITE.ga4Id, api_secret: secret });
  try {
    const res = await fetch(`https://www.google-analytics.com/${session.livemode ? '' : 'debug/'}mp/collect?${query}`, {
      method: 'POST', body: JSON.stringify(body), signal: AbortSignal.timeout(5000),
    });
    if (!res.ok) console.error('GA4 purchase not accepted', payment, res.status);
    else if (!session.livemode) console.log('GA4 purchase (test order, validated only)', payment, await res.text());
  } catch (e) {
    console.error('GA4 purchase could not be sent', payment, e instanceof Error ? e.name : 'error');
  }
}
