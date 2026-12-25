// "Talk to Remi" chat widget content. Speaking, facilitation, media and coaching questions get a scripted reply
// (matched on keywords below) that leads to the enquiry form; anything else is looked up in the site search index
// (`suggest` in lib/search.ts) and answered with up to three matching articles, programs or pages, falling back to
// the scripted reply when nothing matches. Selling from Stage and CAM for Leaders (CHAT_FEATURED) are recommended
// by name under those pages whenever the question touches their subject.

export type ChatReply = { text: string; cta: string; interest: string };

export const CHAT = {
  title: 'Talk to Remi',
  avatar: '/assets/photos/story.webp',
  teaser: 'Have a question? Talk to Remi',
  greeting: "Hi, thanks for stopping by. Ask about anything you're working through and I'll point you to Remi's articles, models and programs, or ask about keynotes, strategy days and media. Pick a topic or type a question.",
  placeholder: 'Ask a question or name a topic…',
  formLink: 'Prefer a form? Send a full enquiry',
  quickReplies: ['Relationships', 'Leadership', 'Self-esteem', 'Selling from Stage', 'Critical Alignment Model', 'Keynote speaking', 'Strategy day', 'Podcast / media', 'Books & programs'],
  /** Shown above the pages the chat found on the site */
  foundText: 'Here’s what I found on the site that might help:',
  /** Closes the latest answer, above all the quick replies again; `ask` links to the enquiry form */
  again: { ask: 'Ask the team', rest: ' or dive into more of Remi’s world…' },
  /** Label over the featured programs (CHAT_FEATURED), and the opening line when they are all the chat found */
  featuredLabel: 'Remi’s program on this',
  featuredLabelMany: 'Remi’s programs on this',
  featuredText: 'Remi has a program built for exactly this:',
  replyDelayMs: 1100,
};

export const CHAT_REPLIES: Record<string, ChatReply> = {
  Speaking: { text: 'Remi speaks at conferences and leadership events on truth, leadership and decision-making. Share your date, location and audience size and the team will come back to you.', cta: 'Send a speaking enquiry', interest: 'Speaking' },
  Facilitation: { text: "Remi facilitates strategy days, offsites and board sessions. Tell us a little about the team and what's on the table, and we'll be in touch.", cta: 'Send a facilitation enquiry', interest: 'Facilitation' },
  Media: { text: 'Thanks for thinking of Remi. Send the show or publication, the topic and your timing, and the team will reply.', cta: 'Send a media request', interest: 'Media' },
  Products: { text: "Remi's books and self-paced programs are built on her frames. Leave your details and we'll point you to what fits.", cta: 'Ask about books & programs', interest: 'Products' },
  Coaching: { text: "Remi doesn't take on individual coaching, but her books and programs work through the same frames. Would one of those help?", cta: 'See books & programs', interest: 'Products' },
  Other: { text: "Good question. I can help with keynotes, strategy days, media and Remi's books and programs. For anything else, send the details through the enquiry form and Remi's team will pick it up.", cta: 'Open the enquiry form', interest: 'Other' },
};

/** Offered for a books / programs question that names nothing more specific */
export const CHAT_BROWSE = [
  { href: '/programs', title: 'Programs', heading: 'Where shall we begin?' },
  { href: '/products', title: 'Self-paced programs', heading: 'Every program, by topic, with its price' },
  { href: '/books', title: 'Books', heading: 'Remi’s books' },
];

/** Programs the chat recommends by name whenever a question touches their subject (`match`, tested on the lower-cased
 *  question), under the pages it found; a books / programs question gets both. Copy is the products' own line. */
export const CHAT_FEATURED: { href: string; title: string; heading: string; match: RegExp }[] = [
  { href: '/products/selling-from-stage', title: 'Selling from Stage',
    heading: 'Learn how to shape a compelling offer and communicate its value, on a live stage or a webinar.',
    match: /\bsell|\bsales|\bpitch|\bstage|\bwebinar|\boffer|\binfluenc|\bpersua|\bclients?\b|\baudience|\bpresent|\bmarketing|\blaunch|\benrol/ },
  { href: '/products/critical-alignment-model-for-leaders', title: 'Critical Alignment Model for Leaders',
    heading: 'A practical framework for assessing what’s happening, comparing it with what excellence would look like, and deciding where to intervene.',
    match: /\blead|\bteams?\b|\bmanag|\balign|\bcam\b|\bcritical alignment|\bdecision|\bculture|\bstaff|\bemployee|\bperformance|\borgani[sz]|\bexecutive|\bceo\b|\bfounder|\bboss/ },
];

/** Topics answered with the scripted reply only; every other question is looked up on the site first */
export const CHAT_SCRIPTED = new Set(['Speaking', 'Facilitation', 'Media', 'Coaching']);

// First match wins, top to bottom; anything else falls through to "Other"
export const CHAT_TOPICS: [RegExp, string][] = [
  [/coach/, 'Coaching'],
  // Selling from Stage is a program, not a speaking enquiry: look it up on the site
  [/\bsell|\bsales|\bpitch/, 'Other'],
  [/keynote|speak|stage|conference|event/, 'Speaking'],
  [/strateg|facilitat|offsite|board|workshop/, 'Facilitation'],
  [/podcast|media|interview|press|\btv\b|television|radio/, 'Media'],
  [/book|program|course|product|audit/, 'Products'],
];
