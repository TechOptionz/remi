// For the team: sends a buyer a fresh download link (valid another 7 days) when theirs has run out, or a program buyer
// their welcome / access email again.
// Open /api/books/resend?key=<STATS_KEY>&order=<Stripe Checkout session id, cs_…> (shown in the sale notification).
import { deliver, paidOrder } from '@/lib/book-sales';
import { deliverProduct, paidProductOrder } from '@/lib/product-sales';
import { statsAccess } from '@/lib/admin-auth';

export const runtime = 'nodejs';

export async function GET(request: Request) {
  const url = new URL(request.url);
  if (!(await statsAccess(url.searchParams.get('key')))) return new Response('Not found', { status: 404 });
  const id = url.searchParams.get('order') ?? '';
  const sale = id.startsWith('cs_') ? await paidProductOrder(id).catch(() => null) : null;
  if (sale) {
    try {
      await deliverProduct(sale.session, sale.product, true);
    } catch (e) {
      console.error('Program resend failed', e);
      return new Response('The email could not be sent. Please try again.', { status: 502 });
    }
    return new Response(`The access email for ${sale.product.title} has been sent again to ${sale.session.customer_details?.email}.`, { headers: { 'Cache-Control': 'no-store' } });
  }
  const order = id.startsWith('cs_') ? await paidOrder(id).catch(() => null) : null;
  if (!order) return new Response('No paid order with that id.', { status: 404 });
  try {
    await deliver(url.origin, order.session, order.book, true);
  } catch (e) {
    console.error('Book resend failed', e);
    return new Response('The email could not be sent. Please try again.', { status: 502 });
  }
  return new Response(`A new download link for ${order.book.title} has been sent to ${order.session.customer_details?.email}.`, { headers: { 'Cache-Control': 'no-store' } });
}
