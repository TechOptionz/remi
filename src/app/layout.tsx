// Root layout: fonts, global styles and the chrome shared by every page (header, footer, chat).
import type { Metadata } from 'next';
import SiteAnalytics from '@/components/layout/SiteAnalytics';
import 'lenis/dist/lenis.css';
import '@/styles/index.css';
import { DEFAULT_PALETTE, SITE, SITE_URL } from '@/content/site';
import { GTAG_INIT } from '@/lib/analytics';
import { PALETTE_BOOT_SCRIPT, SiteStateProvider } from '@/lib/site-state';
import Header from '@/components/layout/Header';
import ScrollToTop from '@/components/layout/ScrollToTop';
import SmoothScroll from '@/components/layout/SmoothScroll';
import Footer from '@/components/layout/Footer';
import GoogleTag from '@/components/layout/GoogleTag';
import CheckoutClicks from '@/components/layout/CheckoutClicks';
import ChatWidget from '@/components/shared/ChatWidget';
import NewsletterPrompt from '@/components/shared/NewsletterPrompt';

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  alternates: { canonical: './' }, // each page names itself as the address to index
  title: 'Remi Pearson — Let truth lead',
  description: "I'm Remi. I'm fascinated by why intelligent, self-aware humans get stuck — and how truth can set us free.",
};

// Instrument Serif + Manrope site-wide; Noto Serif Display + Caveat for the hand-drawn Ideas & Models page;
// League Gothic (condensed width) for the Perspectives rabbit-hole sheet
const FONTS = 'https://fonts.googleapis.com/css2?family=Instrument+Serif:ital@0;1&family=Manrope:wght@400;500;600;700&family=Noto+Serif+Display:ital,wdth,wght@0,62.5,600;0,62.5,700;0,100,500;0,100,600;1,100,500;1,100,600&family=Caveat:wght@500;600&family=League+Gothic:wdth@75..100&display=swap';

// The Google tag runs on the live site only, so previews and local work stay out of the reports.
// NEXT_PUBLIC_GTM_ID loads it anywhere else (e.g. in .env.local to test a tag), or swaps in another container.
const GTM_ID = process.env.NEXT_PUBLIC_GTM_ID || (process.env.VERCEL_ENV === 'production' ? SITE.gtmId : undefined);

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" data-palette={DEFAULT_PALETTE} suppressHydrationWarning>
      <head>
        {/* The Google tag, first in <head> as its install instructions ask. One tag only: add nothing beside it. */}
        {GTM_ID && <GoogleTag id={GTM_ID} />}
        {GTM_ID && <script dangerouslySetInnerHTML={{ __html: GTAG_INIT }} />}
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        <link href={FONTS} rel="stylesheet" />
        <script dangerouslySetInnerHTML={{ __html: PALETTE_BOOT_SCRIPT }} />
      </head>
      <body>
        <SiteStateProvider>
          <SmoothScroll />
          <ScrollToTop />
          <div className="wrap" id="top">
            <Header />
            {children}
            <Footer />
          </div>
          <ChatWidget />
          <NewsletterPrompt />
        </SiteStateProvider>
        {GTM_ID && <CheckoutClicks />}
        <SiteAnalytics />
      </body>
    </html>
  );
}
