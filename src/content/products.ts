// The product catalogue (from the product mock-ups in Photos-Images/PRODUCT *.png). Every product has its own page at
// /products/<slug>, "Coming soon" until Remi's sales copy exists: give a product a `body` (paragraphs) and/or a `buyHref`
// and its page shows them instead. Prices and levels follow Remi's "Summary of sales pages" (round four edits,
// 30 Sept 2026), which overrides the prices drawn in the mock-ups.
import { ULTIMATE_SELF_CLUB_URL } from '@/content/site';
import type { RangeArt } from '@/content/product-ranges';

export type Tone = 'burgundy' | 'navy' | 'green' | 'black' | 'gold' | 'cream';
export type Level = 'Introduction' | 'Foundation' | 'Intermediate' | 'Advanced';

/** Each rabbit-hole page shows the range for its category; `segment` is the list a sign-up from that page joins. */
export const CATEGORIES = {
  personal: { name: 'Personal change & emotional work', tagline: 'For the patterns you understand perfectly … until emotion takes over.', segment: 'personal-development' },
  relationships: { name: 'Relationships & attachment', tagline: 'Why does loving someone bring all my shit to the surface?', segment: 'relationships' },
  truth: { name: 'Truth & alignment', tagline: 'Tell me the truth … what am I not seeing?', segment: 'personal-development' },
  leadership: { name: 'Leadership & performance', tagline: 'How do I lead without carrying everybody?', segment: 'leadership' },
  influence: { name: 'Influence & consultative sales', tagline: 'How do I sell without scripts, pressure or bullshit?', segment: 'consultative-sales' },
  business: { name: 'Business & enterprise', tagline: 'I’ve built myself a job. How do I build an asset?', segment: 'business' },
  further: { name: 'Go further', tagline: 'Some work needs more room. The fuller recorded programs.', segment: 'personal-development' },
} as const;
export type CategoryId = keyof typeof CATEGORIES;

/** The five lists a visitor can be added to from a page's sign-up (see SegmentCta and /api/lead). */
export const SEGMENTS = [
  { id: 'leadership', label: 'Leadership' },
  { id: 'business', label: 'Business' },
  { id: 'personal-development', label: 'Personal development' },
  { id: 'consultative-sales', label: 'Consultative sales' },
  { id: 'relationships', label: 'Relationships' },
] as const;
export type SegmentId = (typeof SEGMENTS)[number]['id'];

export type Product = {
  slug: string; title: string; text: string; category: CategoryId; tone: Tone;
  price?: string;                             // 'AUD $29', or FREE for the free introductions: what the buyer pays, as shown everywhere
  net?: string;                               // only for a price Checkout adds GST to (plusGst below): the figure before GST
  level?: Level;
  kicker?: string; bundle?: boolean; cta?: string; also?: CategoryId[];
  includes?: string[];                        // bundle: the slugs of the programs it contains
  body?: string[]; buyHref?: string;          // sales copy and checkout link, once they exist
};

export const FREE = 'Free';
/** A program priced before GST ("$79 + GST"): Stripe Checkout is given `net` and adds 10% GST on top (content/checkout.ts),
 *  and `price`, which every card, page and buy button shows, is the total the buyer pays, so the site and the
 *  checkout always agree (Remi, Dec 2026: the cards and the button had said $79 where Checkout charged $86.90). */
const plusGst = (net: number) => ({ net: `AUD $${net}`, price: `AUD $${(net * 1.1).toFixed(2)} including GST, one payment` });
const P = (p: Product) => p;
export const PRODUCTS: Product[] = [
  // Personal change & emotional work
  P({ slug: 'self-esteem-triad', title: 'The Self-Esteem Triad', text: 'Learn how to recognise what you feel, take your needs seriously and hold boundaries that let you stay connected without leaving yourself behind.', category: 'personal', tone: 'cream', price: 'AUD $29', level: 'Introduction', kicker: 'A powerful place to begin', cta: 'See what’s inside' }),
  P({ slug: 'why-do-i-keep-doing-this', title: 'Why Do I Keep Doing This?', text: 'EIT, trauma-informed emotional integration, protective patterns and IFS-informed parts work.', category: 'personal', tone: 'burgundy', price: FREE, level: 'Introduction', kicker: 'Free five-part video series', cta: 'Get the free video series' }),
  P({ slug: 'becoming-conscious', title: 'Becoming Conscious', text: 'See the patterns, stories and protective responses shaping your behaviour.', category: 'personal', tone: 'navy', price: 'AUD $29', level: 'Intermediate' }),
  P({ slug: 'self-regulation-when-it-matters', title: 'Self-Regulation When It Matters', text: 'Audio guidance for staying connected and capable under emotional pressure.', category: 'personal', tone: 'green', price: 'AUD $29', level: 'Intermediate' }),
  P({ slug: 'deep-state-repatterning', title: 'Deep State Repatterning', text: 'Why insight alone does not necessarily change an established pattern.', category: 'personal', tone: 'black', price: 'AUD $29', level: 'Advanced' }),
  P({ slug: 'emotion-integration-technique-foundations', title: 'Emotion Integration Technique Foundations', text: 'The foundations of Emotion Integration Technique (EIT).', category: 'personal', tone: 'gold', price: 'AUD $49', level: 'Advanced' }),
  P({ slug: 'come-back-to-yourself', title: 'Come Back to Yourself', text: 'Five interconnected programs.', category: 'personal', tone: 'burgundy', bundle: true, price: 'AUD $79', cta: 'Explore the bundle',
    includes: ['self-esteem-triad', 'why-do-i-keep-doing-this', 'self-regulation-when-it-matters', 'becoming-conscious', 'emotion-integration-technique-foundations'] }),
  // Relationships & attachment
  P({ slug: 'five-paths-to-a-healthy-relationship', title: 'The Five Paths to a Healthy Relationship', text: 'Five ways relationships become healthier, more honest and more capable of repair.', category: 'relationships', tone: 'burgundy', price: 'AUD $29', kicker: 'Begin here', cta: 'Explore the five paths' }),
  P({ slug: 'attachment-or-love', title: 'Attachment or Love?', text: 'Understand the difference between attachment activation and genuine connection.', category: 'relationships', tone: 'navy', price: FREE, level: 'Introduction' }),
  // Retitled from Conflict, Repair and Harmony (Oct 2026); the old address redirects
  P({ slug: 'finding-our-way-back', title: 'Finding Our Way Back', text: 'How to repair after conflict and reconnect with care.', category: 'relationships', tone: 'green', price: 'AUD $29', level: 'Advanced' }),
  P({ slug: 'holding-space-without-rescuing-or-disappearing', title: 'Holding Space Without Rescuing or Disappearing', text: 'Remain present without taking over, collapsing or abandoning yourself.', category: 'relationships', tone: 'black', price: 'AUD $29', level: 'Intermediate', also: ['personal'] }),
  P({ slug: 'obstacles-to-love', title: 'Obstacles to Love', text: 'What gets in the way of the love you want.', category: 'relationships', tone: 'gold', price: 'AUD $49', level: 'Intermediate' }),
  P({ slug: 'love-without-losing-yourself', title: 'Love Without Losing Yourself', text: 'The complete relationship pathway. Five programs.', category: 'relationships', tone: 'cream', bundle: true, price: 'AUD $97', cta: 'Explore the bundle',
    includes: ['five-paths-to-a-healthy-relationship', 'attachment-or-love', 'finding-our-way-back', 'holding-space-without-rescuing-or-disappearing', 'obstacles-to-love'] }),
  // Truth & alignment
  P({ slug: 'find-the-gap-in-your-own-life', title: 'Find the Gap in Your Own Life', text: 'Use Critical Alignment to identify what is actually preventing movement.', category: 'truth', tone: 'navy', price: 'AUD $29', level: 'Foundation', kicker: 'Start with the gap', cta: 'Find your gap' }),
  P({ slug: 'when-your-values-and-your-life-stop-matching', title: 'When Your Values and Your Life Stop Matching', text: 'Values alignment for individuals.', category: 'truth', tone: 'burgundy', price: 'AUD $29', level: 'Intermediate' }),
  P({ slug: 'safe-or-risky-problems', title: 'Safe or Risky Problems?', text: 'Stop solving the wrong problem.', category: 'truth', tone: 'black', price: FREE, level: 'Introduction' }),
  P({ slug: 'let-truth-lead', title: 'Let Truth Lead', text: 'Stop negotiating against what you already know.', category: 'truth', tone: 'gold', price: 'AUD $29' }),
  P({ slug: 'find-the-truth-of-the-situation', title: 'Find the Truth of the Situation', text: 'Four programs.', category: 'truth', tone: 'green', bundle: true, price: 'AUD $79', cta: 'Explore the bundle',
    includes: ['find-the-gap-in-your-own-life', 'when-your-values-and-your-life-stop-matching', 'safe-or-risky-problems', 'let-truth-lead'] }),
  // Leadership & performance
  P({ slug: 'disruptive-leadership', title: 'Disruptive Leadership', text: 'Leadership becomes different when we stop rewarding compliance and start expecting responsibility.', category: 'leadership', tone: 'black', price: FREE, level: 'Introduction', kicker: 'From the bestselling book', cta: 'Explore Disruptive Leadership' }),
  P({ slug: 'the-performance-management-blueprint', title: 'The Performance Management Blueprint', text: 'Performance conversations that create clarity and responsibility.', category: 'leadership', tone: 'navy', price: 'AUD $29', level: 'Introduction' }),
  P({ slug: 'your-first-90-days-as-a-leader', title: 'Your First 90 Days as a Leader', text: 'What to establish before habits and expectations harden.', category: 'leadership', tone: 'burgundy', price: 'AUD $29', level: 'Introduction' }),
  P({ slug: 'the-ground-rules-nobody-wrote-down', title: 'The Ground Rules Nobody Wrote Down', text: 'See the written and unwritten rules shaping the culture.', category: 'leadership', tone: 'green', price: 'AUD $29', level: 'Intermediate' }),
  P({ slug: 'the-90-day-review', title: 'The 90-Day Review', text: 'A practical process for honest reflection, recalibration and direction.', category: 'leadership', tone: 'cream', price: 'AUD $29', level: 'Intermediate' }),
  P({ slug: 'benchmarking-what-good-actually-looks-like', title: 'Benchmarking: What Good Actually Looks Like', text: 'Benchmarking in business and leadership.', category: 'leadership', tone: 'navy', price: 'AUD $29', level: 'Intermediate' }),
  P({ slug: 'lead-align-and-perform', title: 'Lead, Align and Perform', text: 'Five programs plus Critical Alignment Model for Leaders.', category: 'leadership', tone: 'gold', bundle: true, price: 'AUD $129', cta: 'Explore the bundle',
    includes: ['the-performance-management-blueprint', 'your-first-90-days-as-a-leader', 'the-ground-rules-nobody-wrote-down', 'the-90-day-review', 'benchmarking-what-good-actually-looks-like', 'critical-alignment-model-for-leaders'] }),
  // Influence & consultative sales
  P({ slug: 'ultimate-influence-foundations', title: 'Ultimate Influence Foundations', text: 'An accessible introduction to the psychology, eight-step process and persuasive language behind Ultimate Influence: understand what your buyer wants and ask them to begin with confidence.', category: 'influence', tone: 'burgundy', price: 'AUD $79', level: 'Introduction', kicker: 'Six self-paced lessons', cta: 'Explore Foundations' }),
  P({ slug: 'holding-space-for-magnetic-sales', title: 'Holding Space for Magnetic Sales', text: 'Create the conditions for an honest buying conversation.', category: 'influence', tone: 'green', price: FREE, level: 'Introduction' }),
  // Selling from Stage replaced Move the Room; Selling Something Intangible and Understand Before You Prescribe were removed (Remi, Oct 2026)
  P({ slug: 'selling-from-stage', title: 'Selling from Stage', text: 'Learn how to shape a compelling offer and communicate its value, on a live stage or a webinar.', category: 'influence', tone: 'gold', price: 'AUD $1,997 including GST', level: 'Introduction', kicker: 'Self-paced online program', cta: 'Explore Selling from Stage' }),
  P({ slug: 'selling-from-stage-fundamentals', title: 'Selling from Stage Fundamentals', text: 'The eight-step pitch structure that connects your teaching to an offer, explains its value and invites your audience to buy. Three focused videos.', category: 'influence', tone: 'green', price: 'AUD $79', level: 'Introduction', kicker: 'Three focused videos', cta: 'Explore Fundamentals' }),
  // Its two programs, at their combined price (Foundations $79 + Holding Space for Magnetic Sales, free), Nov 2026
  P({ slug: 'influence-without-pressure', title: 'Influence Without Pressure', text: 'Ultimate Influence Foundations and Holding Space for Magnetic Sales.', category: 'influence', tone: 'navy', bundle: true, price: 'AUD $79', cta: 'Explore the bundle',
    includes: ['ultimate-influence-foundations', 'holding-space-for-magnetic-sales'] }),
  // Business & enterprise
  P({ slug: 'from-practice-to-enterprise', title: 'From Practice to Enterprise', text: 'Turn expertise into intellectual property, systems and an asset that can operate beyond you.', category: 'business', tone: 'black', price: 'AUD $79', level: 'Intermediate', kicker: 'The Founder Pathway', cta: 'Build beyond yourself' }),
  P({ slug: 'core-improve-innovate', title: 'Core, Improve, Innovate', text: 'Know what to protect, what to strengthen and where genuine innovation belongs.', category: 'business', tone: 'navy', price: FREE, level: 'Introduction' }),
  P({ slug: 'trust-that-holds', title: 'Trust That Holds', text: 'The T.R.U.S.T.M.E. Model for building a business people can believe in and grow with.', category: 'business', tone: 'cream', price: 'AUD $49', level: 'Advanced' }),
  P({ slug: 'build-beyond-the-founder', title: 'Build Beyond the Founder', text: 'Three programs.', category: 'business', tone: 'burgundy', bundle: true, price: 'AUD $129', cta: 'Explore the bundle',
    includes: ['from-practice-to-enterprise', 'core-improve-innovate', 'trust-that-holds'] }),
  // Go further: the fuller recorded programs
  P({ slug: 'untriggerable', title: 'Untriggerable', text: 'Emotional integration, Points of Departure and applying the process to real situations.', category: 'further', tone: 'burgundy', price: 'AUD $197 or 4 payments of $59', kicker: 'The complete recorded training', cta: 'Explore Untriggerable' }),
  P({ slug: 'critical-alignment-model-for-leaders', title: 'Critical Alignment Model for Leaders', text: 'A practical framework for assessing what’s happening, comparing it with what excellence would look like, and deciding where to intervene.', category: 'further', tone: 'navy', ...plusGst(79), level: 'Advanced', cta: 'Explore CAM for leaders', also: ['leadership'] }),
];

export const productBySlug = (slug: string) => PRODUCTS.find(p => p.slug === slug);
export const productHref = (slug: string) => `/products/${slug}`;
/** Products with their own designed sales page (LANDINGS in app/products/[slug]/page.tsx); the sitemap ranks them higher. */
export const LANDING_SLUGS = ['self-esteem-triad', 'critical-alignment-model-for-leaders', 'selling-from-stage', 'why-do-i-keep-doing-this',
  'emotion-integration-technique-foundations', 'self-regulation-when-it-matters', 'becoming-conscious',
  'deep-state-repatterning', 'holding-space-without-rescuing-or-disappearing', 'obstacles-to-love',
  'five-paths-to-a-healthy-relationship', 'attachment-or-love', 'finding-our-way-back', 'the-90-day-review',
  'benchmarking-what-good-actually-looks-like', 'build-beyond-the-founder',
  'come-back-to-yourself', 'core-improve-innovate', 'disruptive-leadership',
  'holding-space-for-magnetic-sales', 'the-performance-management-blueprint',
  'from-practice-to-enterprise', 'trust-that-holds',
  'ultimate-influence-foundations', 'selling-from-stage-fundamentals'] as const;
/** A product's price as shown on the page ('AUD $29', 'Free'), for the rabbit-hole and homepage blocks that feature one. */
export const priceOf = (slug: string) => productBySlug(slug)?.price ?? '';
// The bundle always comes last, so it closes the grid whichever products are borrowed from another category.
export const productsIn = (category: CategoryId) => PRODUCTS.filter(p => p.category === category || p.also?.includes(category))
  .sort((a, b) => Number(!!a.bundle) - Number(!!b.bundle));
export const priceLine = (p: Product) => p.bundle
  ? (p.price ? `Bundle investment ${p.price}` : 'Bundle pricing to come')
  : (p.price ?? '');
export const levelLine = (p: Product) => p.level ? `${p.level} level` : '';

// ---------- The programs (the "Where shall we begin?" page, /programs) ----------
// Drawn as the /products photo bands (ProgramBands in components/products/DesignedRange); `photo` is each band's picture.
export type Program = { title: string; kicker: string; text: string; price: string; href: string; cta: string; tone: Tone; external?: boolean; photo: RangeArt };
const photo = (path: string, width: number, height: number, alt = '') => ({ src: `/assets/${path}.webp`, width, height, alt });
export const PROGRAMS: Program[] = [
  { title: 'Ultimate Self Club', kicker: 'Membership', text: 'One place for all the questions you can’t leave alone.', price: 'AUD $149 per month', href: ULTIMATE_SELF_CLUB_URL, cta: 'Visit ultimateselfclub.com', tone: 'black', external: true,
    photo: photo('photos/about-community', 1400, 1050, 'Remi Pearson taking a selfie with a cheering room of workshop participants') },
  { title: 'Rebel Yell', kicker: 'Private waitlist', text: 'A private diagnostic and intervention for founders, owners, CEOs and senior leadership teams who have reached an impasse.', price: 'AUD $10,000 per month', href: '/programs/rebel-yell', cta: 'Explore Rebel Yell', tone: 'burgundy',
    photo: photo('photos/rebel-hero', 1800, 1090, 'Remi Pearson speaking, hands raised mid-thought') },
  { title: 'The Shift', kicker: 'Waitlist', text: 'A mentoring group for 20 women with businesses generating $500,000+ in annual revenue who want to grow, develop confident leaders around them, and have room for themselves in the life they’re building.', price: 'AUD $1,497 per month', href: '/programs/the-shift', cta: 'Join the waitlist', tone: 'navy',
    photo: photo('photos/remi-pink-jacket', 1600, 1067, 'Remi Pearson smiling, in a pink brocade jacket') },
  { title: 'Selling from Stage', kicker: 'Self-paced online program', text: 'Learn how to shape a compelling offer and communicate its value, on a live stage or a webinar.', price: 'AUD $1,997 including GST', href: '/products/selling-from-stage', cta: 'Explore Selling from Stage', tone: 'gold',
    photo: photo('product-ranges/pb-inf-room', 1004, 542) },
];
