'use client';

// Vercel Analytics, without the pages in UNTRACKED: it sends each page's full address, and theirs carry keys, order ids
// or email addresses.
import { Analytics } from '@vercel/analytics/next';
import { UNTRACKED } from '@/lib/analytics';

export default function SiteAnalytics() {
  return <Analytics beforeSend={e => (UNTRACKED.test(new URL(e.url, window.location.origin).pathname) ? null : e)} />;
}
