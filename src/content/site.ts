// Site-wide content and settings. Edit copy, links and options here; components read from this file.
import { BOOKS } from './books';
import { GLANCE } from './ideas';

/** The live address, used for the sitemap and canonical links. Set NEXT_PUBLIC_SITE_URL in Vercel if it differs. */
export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL ?? 'https://www.remipearson.com').replace(/\/$/, '');

export const SITE = {
  name: 'Remi Pearson',
  tagline: 'Let truth lead',
  logoAlt: 'Remi — Let truth lead',
  copyright: '© 2026 Remi Pearson. All rights reserved.',
  vimeoId: '1221386697',
  // Speaker reel on /invite-remi#speaker-reel (linked from About Remi). Uses the featured talk until a dedicated reel exists.
  speakerReelVimeoId: '1221386697',
  // The site's Google tag (a Tag Manager container; Google Analytics 4 is connected to it). In <head> on the live site only: app/layout.tsx.
  gtmId: 'GTM-P7MR99DZ',
  // The GA4 property's measurement id, for sales sent from the server (lib/ga-purchase.ts). Never a second snippet in the page.
  ga4Id: 'G-J3TBBLSFNQ',
};

// ---------- Navigation (header, mobile menu and footer "Explore" column) ----------
// `children` open as a drop-down in the header and are listed under their parent in the mobile menu (the footer
// shows the top level only). Children with a `group` are shown under that group's label in the drop-down.
// `highlight` marks the one link (Newsletter) that also gets an envelope button beside the search button on phones and
// tablets; in the nav and the mobile menu it looks like every other link.
export type NavItem = { label: string; href: string; group?: string; external?: boolean; highlight?: boolean; children?: NavItem[] };

// Ideas & Models drop-down: the overview, then every card of the page's "at a glance" index (GLANCE in
// content/ideas.ts) that has its own page or a section of the overview page, in that order and those groups,
// so a new chapter added there appears here too.
const IDEAS_CHAPTERS: NavItem[] = GLANCE.flatMap(g => g.cards
  .filter(c => c.href.startsWith('/ideas-models') || c.href.startsWith('#'))
  .map(c => ({ label: c.title, href: c.href.startsWith('#') ? `/ideas-models${c.href}` : c.href, group: g.name })));

export const ULTIMATE_SELF_CLUB_URL = 'https://www.ultimateselfclub.com';

export const NAV: NavItem[] = [
  { label: 'Books', href: '/books', children: [
    { label: 'All books', href: '/books' },
    ...BOOKS.map(b => ({ label: b.title, href: `/books/${b.slug}` })),
  ] },
  { label: 'Newsletter', href: '/subscribe', highlight: true },
  { label: 'Articles', href: '/articles' },
  { label: 'Perspectives', href: '/perspectives' },
  { label: 'Ideas & Models', href: '/ideas-models', children: [
    { label: 'All ideas & models', href: '/ideas-models' },
    ...IDEAS_CHAPTERS,
  ] },
  { label: 'Programs', href: '/programs', children: [
    { label: 'All programs', href: '/programs' },
    { label: 'Self-paced programs', href: '/products' },
    { label: 'Critical Alignment Model for Leaders', href: '/products/critical-alignment-model-for-leaders' },
    { label: 'Selling from Stage', href: '/products/selling-from-stage' },
    { label: 'Rebel Yell', href: '/programs/rebel-yell' },
    { label: 'The Shift', href: '/programs/the-shift' },
    { label: 'Ultimate Self Club', href: ULTIMATE_SELF_CLUB_URL, external: true },
  ] },
  { label: 'About Remi', href: '/about-remi', children: [
    { label: 'About Remi', href: '/about-remi' },
    { label: 'Reviews', href: '/reviews' },
  ] },
  { label: 'Invite Remi', href: '/invite-remi' },
];

// ---------- Site search (header) ----------
// The index is built from the pages themselves at `npm run build` (scripts/search-index.mjs); nothing to list here.
// These are the starting points offered before anything is typed.
export const SEARCH_SUGGESTIONS = ['Self-Esteem Triad', 'T.R.U.S.T.M.E.', 'Boundaries', 'Keynote speaking', 'Rebel Yell', 'First 90 days', 'Relationships'];

// ---------- Variants menu (design review tool: home hero layout + colour palette) ----------
export const HEROES = [
  { id: 'E', label: 'E · Let truth lead', shortLabel: 'E · Let truth lead' },
  { id: 'A', label: 'A · Statement', shortLabel: 'A · Statement' },
  { id: 'B', label: 'B · Video first, text below', shortLabel: 'B · Video first' },
  { id: 'C', label: 'C · Split', shortLabel: 'C · Split' },
  { id: 'C1', label: 'C1 · Portrait, text & video', shortLabel: 'C1 · Portrait, text & video' },
  { id: 'C2', label: 'C2 · Picture-in-picture video', shortLabel: 'C2 · Picture-in-picture video' },
  { id: 'C3', label: 'Full screen C3', shortLabel: 'Full screen C3' },
  { id: 'D', label: 'D · Full-screen video', shortLabel: 'D · Full-screen video' },
] as const;
export type HeroId = (typeof HEROES)[number]['id'];
export const DEFAULT_HERO: HeroId = 'C2';

// Menu order differs from the default: palettes are defined in styles/tokens.css
export const PALETTES = [
  { id: 'oxblood-parchment', label: 'Oxblood & parchment' },
  { id: 'parchment-rust', label: 'Parchment & rust' },
  { id: 'midnight-gold', label: 'Midnight & gold' },
] as const;
export type PaletteId = (typeof PALETTES)[number]['id'];
export const DEFAULT_PALETTE: PaletteId = 'parchment-rust';

// ---------- Home hero copy (shared by every hero variant) ----------
export const HERO_COPY = {
  eyebrow: 'Strategist · Speaker · Author',
  titleStart: 'Let truth',
  titleEm: 'lead.',
  lede: "I'm Remi. I'm fascinated by why intelligent, self-aware humans get stuck — and how truth can set us free.",
  primaryCta: { label: 'Show me where to start', href: '#rabbit-holes' },
  videoCta: { label: 'Watch perspectives', href: '/perspectives' },
  portrait: { src: '/assets/photos/cta-remi.webp', alt: 'Remi Pearson speaking' },
  photo: { src: '/assets/photos/remi-pink-jacket.webp', alt: 'Remi Pearson smiling' },
};

// ---------- Social links ----------
export type SocialId = 'linkedin' | 'instagram' | 'youtube' | 'facebook' | 'x' | 'podcast';
export const SOCIAL: { id: SocialId; label: string; href: string }[] = [
  { id: 'linkedin', label: 'LinkedIn', href: 'https://www.linkedin.com/in/remi-sharon-pearson/' },
  { id: 'instagram', label: 'Instagram', href: 'https://www.instagram.com/remi.sharon.pearson/' },
  { id: 'youtube', label: 'YouTube', href: 'https://www.youtube.com/channel/UC7zP_SmBHzsZG8lmInQBgHQ' },
  { id: 'facebook', label: 'Facebook', href: 'https://www.facebook.com/Remi.Sharon.Pearson' },
  { id: 'x', label: 'X', href: 'https://twitter.com/remi_pearson' }, // shown in hero D only
  { id: 'podcast', label: 'Podcast', href: 'https://podcasts.apple.com/us/podcast/braveheart-with-remi-pearson-formerly-perspectives/id1458461238' },
];

// ---------- Footer ----------
export const FOOTER = {
  statementStart: 'Fancy a proper',
  statementEm: 'conversation?',
  inviteCta: { label: 'Invite Remi →', href: '/invite-remi#invite-form' },
  newsHead: "I'll write when I have something worth saying",
  newsCopy: 'Thoughtful ideas, new conversations and the occasional invitation.',
  newsButton: 'Keep me in the conversation',
  newsThanks: "Thank you, you're in the conversation.",
  enquire: [
    { label: 'Strategy facilitation', interest: 'Facilitation' },
    { label: 'Keynote speaking', interest: 'Speaking' },
    { label: 'Media requests', interest: 'Media' },
    { label: 'Books & programs', interest: 'Products' },
  ],
  note: 'Let truth lead.',
  legal: [
    { label: 'Privacy', href: '/privacy-policy' },
    // { label: 'Terms', href: '/terms' }, // no terms page yet: add it back once one exists
  ],
};

// ---------- Homepage enquiry form: "I'm interested in" options ----------
export const INTERESTS = [
  { value: 'Facilitation', label: 'Strategy facilitation' },
  { value: 'Speaking', label: 'Keynote speaking' },
  { value: 'Media', label: 'Podcast / Media' },
  { value: 'Products', label: 'Books & programs' },
  { value: 'Other', label: 'Other' },
];

// ---------- Invite Remi form: "What are you inviting me to?" options ----------
export const INVITATIONS = [
  { value: 'Conversation', label: 'A proper conversation — podcast, interview, fireside chat' },
  { value: 'Broadcast', label: 'A TV or radio interview' },
  { value: 'Room', label: 'An interesting room — panel, roundtable, salon, festival' },
  { value: 'Speaking', label: 'A stage — keynote or public lecture' },
  { value: 'Facilitation', label: 'Senior team facilitation' },
  { value: 'Consulting', label: 'High-level strategic consulting' },
  { value: 'Media', label: 'Books, editorial, documentary or media' },
  { value: 'Other', label: 'Something else' },
];

// ---------- T.R.U.S.T.M.E. levels, top (7) to bottom (1). Shown on the homepage and the model page ----------
export const TRUSTME_LEVELS: { num: number; name: string; question: string; tone?: 'dark' | 'accent' }[] = [
  { num: 7, name: 'Evolution', question: 'What serves the whole now?' },
  { num: 6, name: 'Meaning', question: 'What are we contributing beyond ourselves?', tone: 'dark' },
  { num: 5, name: 'Tenacity', question: 'How do we improve and achieve?', tone: 'accent' },
  { num: 4, name: 'Systems', question: 'How do we make this stable and repeatable?' },
  { num: 3, name: 'Uniqueness', question: 'Who am I when I stop conforming?', tone: 'dark' },
  { num: 2, name: 'Relatability', question: 'Where do I belong and whose truth do I trust?' },
  { num: 1, name: 'Trust', question: 'Can I survive and am I enough?', tone: 'accent' },
];
export const TRUSTME_INTRO = {
  body: 'People do not all make sense of the world from the same place. T.R.U.S.T.M.E. reveals the level of thinking shaping what a person, group or organisation notices, values, fears and can take responsibility for.',
  note: 'Under pressure, our natural level becomes easier to see.',
};

// Award badges in the marquee under the About Remi hero (components/about/Awards.tsx). Images come from
// The Coaching Institute's site and live in public/assets/awards/; `h` is the display height in px, matching the desktop size on thecoachinginstitute.com.au.
export const AWARDS: { src: string; alt: string; width: number; height: number; h: number }[] = [
  { src: '/assets/awards/telstra-business-awards-2008-winner.webp', alt: 'Telstra Business Awards — 2008 Victorian Australian Government Micro Business Award Winner', width: 261, height: 73, h: 73 },
  { src: '/assets/awards/telstra-business-womens-awards-2010-winner.webp', alt: "Telstra Business Women's Awards — 2010 Victorian Winner", width: 248, height: 68, h: 68 },
  { src: '/assets/awards/telstra-business-womens-awards-2007-finalist.webp', alt: "Telstra Business Women's Awards — 2007 Victorian Australian Government Business Innovation Award Finalist", width: 220, height: 70, h: 75 },
  { src: '/assets/awards/telstra-business-womens-awards-2008-finalist.webp', alt: "Telstra Business Women's Awards — 2008 Victorian Finalist, Yellow™ Business Owner Award", width: 220, height: 70, h: 73 },
  { src: '/assets/awards/jobadvisor-coolest-companies-diversity-2016.webp', alt: 'JobAdvisor Coolest Companies for Diversity — Top 10 2016', width: 105, height: 100, h: 100 },
  { src: '/assets/awards/word-of-mouth-service-award-2016.webp', alt: 'Word of Mouth 2016 Service Award', width: 105, height: 105, h: 105 },
  { src: '/assets/awards/great-place-to-work-certified.webp', alt: 'Great Place to Work Certified, Australia', width: 63, height: 107, h: 107 },
];
