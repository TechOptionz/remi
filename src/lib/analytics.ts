// The site's Google tag (container SITE.gtmId; Google Analytics 4 is connected to it in Google's own screens, so there
// is no second snippet here). app/layout.tsx puts it at the top of <head>, as Google's install instructions ask:
// components/layout/GoogleTag.tsx is the snippet's script file and GTAG_INIT its inline half.

// Pages whose address carries something Google must not be sent: the stats key, a reader's email on the unsubscribe
// link, a buyer's order id (which opens the downloads), and the admin screens. The tag is not loaded on these,
// and Vercel Analytics skips them (components/layout/SiteAnalytics.tsx).
export const UNTRACKED = /^\/(stats|admin|weekly-teaching)(\/|$)|^\/(books|products)\/thank-you$/;

// The inline half of Google's snippet, word for word
export const GTAG_INIT = "window.dataLayer = window.dataLayer || [];function gtag(){dataLayer.push(arguments);}gtag('js', new Date());";

/**
 * Send the Google tag an event (e.g. `generate_lead` with `lead_kind`). Does nothing where the tag is not installed.
 * Never pass names, email addresses or anything a visitor typed.
 */
export function track(event: string, params: Record<string, string | undefined> = {}) {
  if (typeof window === 'undefined') return;
  (window as unknown as { gtag?: (...args: unknown[]) => void }).gtag?.('event', event, params);
}
