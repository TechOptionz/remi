// ---------- Browser security headers (Dec 2026), sent with every response: see `headers()` below ----------
// The Content-Security-Policy names every outside service a page may load. A new one (a tag added in Tag Manager, a
// video host, a form or payment provider) must be added here too, or browsers will block it without a visible error:
// check the browser console on a preview first. Pages are prerendered, so scripts cannot carry a per-request nonce;
// 'unsafe-inline' stays for Next's own inline scripts, and the policy limits where scripts, frames, forms and
// connections may come from or go to.
const dev = process.env.NODE_ENV !== 'production';
const preview = process.env.VERCEL_ENV === 'preview'; // Vercel's preview toolbar and comments (vercel.live)
const GOOGLE = ['https://*.google-analytics.com', 'https://*.analytics.google.com', 'https://*.googletagmanager.com', 'https://*.g.doubleclick.net', 'https://*.google.com', 'https://*.google.com.au'];
const policy = (img = []) => Object.entries({
  'default-src': ["'self'"],
  // Google tag (Tag Manager + GA4, and Tag Manager's preview mode), Cloudflare Turnstile on the forms
  'script-src': ["'self'", "'unsafe-inline'", 'https://*.googletagmanager.com', 'https://tagmanager.google.com', 'https://challenges.cloudflare.com',
    dev && "'unsafe-eval'", dev && 'https://va.vercel-scripts.com', preview && 'https://vercel.live'],
  'style-src': ["'self'", "'unsafe-inline'", 'https://fonts.googleapis.com', 'https://tagmanager.google.com', preview && 'https://vercel.live'],
  'font-src': ["'self'", 'data:', 'https://fonts.gstatic.com', preview && 'https://vercel.live', preview && 'https://assets.vercel.com'],
  'img-src': ["'self'", 'data:', 'blob:', ...GOOGLE, 'https://ssl.gstatic.com', 'https://www.gstatic.com', preview && 'https://vercel.live', preview && 'https://vercel.com', ...img],
  'connect-src': ["'self'", ...GOOGLE, 'https://pagead2.googlesyndication.com', dev && 'ws:', dev && 'https://va.vercel-scripts.com', preview && 'https://vercel.live', preview && 'wss://ws-us3.pusher.com'],
  // Vimeo and YouTube players, Turnstile's check, the hidden frame that saves a book file from private Blob storage
  // (components/books/DownloadButton.tsx), Google's own tag frames
  'frame-src': ["'self'", 'https://player.vimeo.com', 'https://www.youtube-nocookie.com', 'https://www.youtube.com', 'https://challenges.cloudflare.com',
    'https://*.blob.vercel-storage.com', 'https://td.doubleclick.net', 'https://www.googletagmanager.com', preview && 'https://vercel.live'],
  'media-src': ["'self'"],
  'worker-src': ["'self'", 'blob:'],
  'manifest-src': ["'self'"],
  'object-src': ["'none'"],
  'base-uri': ["'self'"],
  // The book Buy button is a form that the server redirects to Stripe Checkout
  'form-action': ["'self'", 'https://checkout.stripe.com'],
  'frame-ancestors': ["'self'"], // no other site may show these pages in a frame (clickjacking)
  ...(process.env.VERCEL ? { 'upgrade-insecure-requests': [] } : {}),
  // Anything the policy blocks is reported to src/app/api/csp-report/route.ts, which writes it to the server logs
  'report-uri': ['/api/csp-report'],
  'report-to': ['csp'],
}).map(([k, v]) => [k, ...v.filter(Boolean)].join(' ')).join('; ');

const SECURITY_HEADERS = [
  { key: 'Content-Security-Policy', value: policy() },
  { key: 'Reporting-Endpoints', value: 'csp="/api/csp-report"' },
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'X-Frame-Options', value: 'SAMEORIGIN' },
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  // Device features no page here uses, switched off for the site and anything it embeds
  { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=(), payment=(), usb=(), serial=(), bluetooth=(), hid=(), midi=(), display-capture=(), browsing-topics=()' },
  { key: 'X-Permitted-Cross-Domain-Policies', value: 'none' },
];
// The private pages: their address carries an order id, key or email (UNTRACKED in src/lib/analytics.ts)
const PRIVATE_PAGES = ['/stats/:path*', '/admin/:path*', '/weekly-teaching/:path*', '/books/thank-you', '/products/thank-you'];

/** @type {import('next').NextConfig} */
const nextConfig = {
  // Deployed on Vercel. Pages are prerendered at build time; only /api/lead (the forms → Resend) runs on the server.
  images: { unoptimized: true },
  poweredByHeader: false, // no "X-Powered-By: Next.js"
  // The old hand-written site used .html addresses (and /programs was Rebel Yell, now /programs/rebel-yell). Google and
  // other sites may still link to them: send each to its current page with one permanent (308) redirect.
  async redirects() {
    return [
      { source: '/index.html', destination: '/', permanent: true },
      // The Self-Esteem Triad product was 'Self-Esteem from the Inside Out' until its sales page arrived (Oct 2026)
      { source: '/products/self-esteem-from-the-inside-out', destination: '/products/self-esteem-triad', permanent: true },
      { source: '/products/move-the-room', destination: '/products/selling-from-stage', permanent: true }, // replaced by Selling from Stage
      { source: '/products/selling-something-intangible', destination: '/products#influence', permanent: true }, // removed
      { source: '/products/understand-before-you-prescribe', destination: '/products#influence', permanent: true }, // removed
      { source: '/products/ultimate-influence-consultative-sales-introduction', destination: '/products/ultimate-influence-foundations', permanent: true }, // removed (Nov 2026): Foundations is the one Ultimate Influence program
      { source: '/attachment-style-quiz', destination: '/products/attachment-or-love', permanent: true }, // assessment page removed (Oct 2026); two articles still link here
      { source: '/products/conflict-repair-and-harmony', destination: '/products/finding-our-way-back', permanent: true }, // retitled Finding Our Way Back
      { source: '/about-remi.html', destination: '/about-remi', permanent: true },
      { source: '/invite-remi.html', destination: '/invite-remi', permanent: true },
      { source: '/ideas-models.html', destination: '/ideas-models', permanent: true },
      { source: '/trustme-model.html', destination: '/ideas-models/trustme-model', permanent: true },
      // Any other old .html address drops the extension (/anything.html -> /anything)
      { source: '/:page((?!assets/)[^/]+)\\.html', destination: '/:page', permanent: true },
      // Addresses people and Google are likely to try that never existed here, sent to the closest page
      { source: '/about', destination: '/about-remi', permanent: true },
      { source: '/about-us', destination: '/about-remi', permanent: true },
      { source: '/home', destination: '/', permanent: true },
      { source: '/contact', destination: '/invite-remi', permanent: true },
      { source: '/invite', destination: '/invite-remi', permanent: true },
      { source: '/speaking', destination: '/invite-remi', permanent: true },
      { source: '/speaker', destination: '/invite-remi', permanent: true },
      { source: '/ideas', destination: '/ideas-models', permanent: true },
      { source: '/models', destination: '/ideas-models', permanent: true },
      { source: '/podcast', destination: '/perspectives', permanent: true },
      { source: '/blog', destination: '/articles', permanent: true },
      { source: '/book', destination: '/books', permanent: true },
      { source: '/program', destination: '/programs', permanent: true },
      // The previous Wix site at this domain (addresses Google still crawls). Podcast show-notes posts go to the
      // Perspectives archive: searched for the guest when their episode is in CONVERSATIONS, else filtered by topic
      // (topics as slugs: Next decodes %26, so "Ideas & meaning" would split the query; the archive matches either form).
      ...Object.entries({
        'an-exploration-of-internal-family-systems-therapy-with-dr-richard-schwartz': 'q=Schwartz',
        'how-to-be-an-adult-in-relationships-with-psychotherapist-david-richo': 'q=Richo',
        'how-are-you-choosing-to-spend-your-4-thousand-weeks-with-oliver-burkeman': 'q=Burkeman',
        'the-importance-of-looking-outward-my-conversation-with-the-emyth-legend-michael-e-gerber': 'q=Gerber',
        'perspectives-when-coaching-meets-therapy': 'topic=human-change',
        'changing-the-self-with-matt-lavars-perspectives-podcast-with-sharon-pearson': 'topic=human-change',
        'mother-load-part-iii-live-coaching-session-perspectives-podcast-with-sharon-pearson': 'topic=live-human-change',
        'breaking-the-parental-hierarchy-with-dr-shefali-tsabury': 'q=Tsabary',
        'why-strongertogether-is-so-much-more-than-a-hashtag': 'topic=ideas-meaning',
        'new-frontiers-of-psychedelics': 'q=Tania',
        'brave-new-post-corona-world-with-bernard-salt-perspectives-podcast-with-sharon-pearson': 'q=Salt',
        'how-to-embrace-ambiguity-with-srini-pillay': 'q=Pillay',
        'how-many-nights-until-an-overnight-success-with-dorie-clark': 'q=Dorie',
        'don-t-waste-a-good-crisis-with-kristina-karlsson': 'q=Karlsson',
        'your-time-starts-now-with-kate-christie-perspectives-with-sharon-pearson': 'q=Christie',
        'lessons-from-successful-entrepreneurs-the-one-thing-you-never-change-with-karen-beattie': 'topic=founders-business',
      }).map(([slug, query]) => ({ source: `/post/${slug}`, destination: `/perspectives?${query}#archive`, permanent: true })),
      { source: '/post/:slug*', destination: '/perspectives#archive', permanent: true },
      { source: '/blog/:path*', destination: '/perspectives#archive', permanent: true },
      { source: '/copy-of-speaking-v2', destination: '/invite-remi', permanent: true },
      { source: '/admin/programs', destination: '/admin', permanent: false },
      { source: '/workwithremi', destination: '/invite-remi', permanent: true },
      { source: '/ambassador-program', destination: '/programs', permanent: true },
      { source: '/plans-pricing', destination: '/programs', permanent: true },
      { source: '/event-details/emotional-intimacy-breakthrough', destination: '/loving-someone', permanent: true },
      { source: '/event-details/:slug*', destination: '/programs', permanent: true },
    ];
  },
  async headers() {
    // The pages in UNTRACKED (src/lib/analytics.ts) carry an order id, key or email in their address: the next page (and
    // so Google Analytics) may be told only that the visitor came from this site, never the full address
    // They are also kept out of search results and away from any window that opened them. Where two entries set the same
    // header, the later one wins: keep these after the site-wide entry.
    const privatePage = [
      { key: 'Referrer-Policy', value: 'strict-origin' },
      { key: 'X-Robots-Tag', value: 'noindex, nofollow' },
      { key: 'Cross-Origin-Opener-Policy', value: 'same-origin' },
    ];
    return [
      { source: '/:path*', headers: SECURITY_HEADERS },
      { source: '/assets/:path*', headers: [{ key: 'Cache-Control', value: 'public, max-age=604800' }] },
      { source: '/api/:path*', headers: [{ key: 'X-Robots-Tag', value: 'noindex, nofollow' }] },
      ...PRIVATE_PAGES.map(source => ({ source, headers: privatePage })),
      // The admin screen shows each course's picture from Thinkific's image hosts
      { source: '/admin/:path*', headers: [{ key: 'Content-Security-Policy', value: policy(['https:']) }] },
    ];
  },
};
export default nextConfig;
