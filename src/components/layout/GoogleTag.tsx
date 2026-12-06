'use client';

// The script file of the site's Google tag, exactly as Google's snippet writes it. Rendered at the top of <head> by
// app/layout.tsx on every page except those in UNTRACKED, whose addresses carry keys, order ids or email addresses.
// Page views on moving between pages come from GA4's own "page changes based on browser history events" setting.
import { usePathname } from 'next/navigation';
import { UNTRACKED } from '@/lib/analytics';

export default function GoogleTag({ id }: { id: string }) {
  const pathname = usePathname();
  if (UNTRACKED.test(pathname)) return null;
  return <script async src={`https://www.googletagmanager.com/gtm.js?id=${id}`} />;
}
