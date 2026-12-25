// Private: link each course in Remi's Thinkific school to its program page on the site, and put it on sale.
// Open /admin and enter the password (ADMIN_PASSWORD; lib/admin-auth.ts); signed in for 7 days on that browser. The same sign-in opens the team's other private
// pages (/stats, /stats/consent), linked from the top of this screen, and the form that re-sends a buyer's email.
// Not in the sitemap, not indexed, rendered on request. Saving writes to Redis (lib/program-links.ts) and refreshes the
// program's page, so its sign-up turns into a Buy button (Stripe Checkout → enrolment in the linked course) or back.
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound, redirect } from 'next/navigation';
import { revalidatePath, updateTag } from 'next/cache';
import { PRODUCTS, FREE, productBySlug, productHref } from '@/content/products';
import { amountOf } from '@/content/checkout';
import { LINKS_TAG, linkOf, linksReady, liveCoursesOf, liveFree, liveOnSale, recentChanges, saveLink } from '@/lib/program-links';
import { adminReady, isAdmin, passwordIsShort, signIn, signOut, SIGN_IN_ERRORS, teamPage, type SignInError } from '@/lib/admin-auth';
import { listCourses, thinkificReady, type SchoolCourse } from '@/lib/thinkific';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'Program links — Remi Pearson', robots: { index: false, follow: false } };

const STATUS: Record<string, string> = { published: 'Published', presell: 'Pre-order', draft: 'Draft' };
const squash = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, '');
const when = (iso: string) => new Date(iso).toLocaleString('en-AU', { timeZone: 'Australia/Sydney', dateStyle: 'medium', timeStyle: 'short' });

async function save(form: FormData) {
  'use server';
  if (!(await isAdmin())) redirect('/admin');
  const courseId = Number(form.get('courseId'));
  const course = String(form.get('course') ?? '');
  const slug = String(form.get('slug') ?? '');
  const onSale = form.get('onSale') === 'on';
  const product = slug ? productBySlug(slug) : undefined;
  if (!courseId || (slug && (!product || product.bundle))) notFound();

  // One page per course: unlink any other page that sold this course.
  const touched = new Set<string>();
  for (const p of PRODUCTS) {
    if (p.slug !== slug && (await linkOf(p.slug)).courseId === courseId) {
      await saveLink(p.slug, { courseId: null, onSale: false }, course);
      touched.add(p.slug);
    }
  }
  if (product) {
    // A free program is never sold: "On sale" opens its free registration, which enrols people in the linked course.
    await saveLink(slug, { courseId, onSale }, course);
    touched.add(slug);
  }
  updateTag(LINKS_TAG);
  // A bundle's page depends on its programs' links too.
  for (const b of PRODUCTS) if (b.bundle && b.includes?.some(s => touched.has(s))) touched.add(b.slug);
  for (const s of touched) revalidatePath(productHref(s));
  redirect(`/admin?saved=${courseId}`);
}

/** Puts a bundle on sale or takes it off. It can go on sale only once every included program is linked to a course. */
async function saveBundle(form: FormData) {
  'use server';
  if (!(await isAdmin())) redirect('/admin');
  const slug = String(form.get('slug') ?? '');
  const bundle = productBySlug(slug);
  if (!bundle?.bundle) notFound();
  const onSale = form.get('onSale') === 'on' && !!(await liveCoursesOf(slug));
  await saveLink(slug, { courseId: null, onSale }, 'Bundle');
  updateTag(LINKS_TAG);
  revalidatePath(productHref(slug));
  redirect(`/admin?saved=${slug}`);
}

export default async function ProgramLinksPage({ searchParams }: { searchParams: Promise<{ saved?: string; error?: string; next?: string }> }) {
  const { saved, error, next } = await searchParams;
  if (!(await isAdmin())) return <SignIn error={error} ready={adminReady()} next={teamPage(next)} />;

  let courses: SchoolCourse[] = [];
  let thinkificError: string | null = null;
  if (thinkificReady()) {
    try { courses = await listCourses(); } catch (e) { thinkificError = e instanceof Error ? e.message : String(e); }
  }
  // Which page each course is linked to now (saved on this screen, or the code default).
  const links = await Promise.all(PRODUCTS.map(async p => ({ p, link: await linkOf(p.slug), live: await liveOnSale(p.slug), open: await liveFree(p.slug) })));
  const pageOf = (courseId: number) => links.find(l => l.link.courseId === courseId);
  const changes = await recentChanges();
  const stripeOn = !!process.env.STRIPE_SECRET_KEY;
  // Bundles are not linked to a course: they have their own section, below the courses.
  const options = PRODUCTS.filter(p => !p.bundle).sort((a, b) => a.title.localeCompare(b.title));
  const courseById = new Map(courses.map(c => [c.id, c]));
  const bundles = links.filter(l => l.p.bundle).map(l => ({
    ...l,
    programs: (l.p.includes ?? []).map(s => {
      const inc = links.find(x => x.p.slug === s);
      const id = inc?.link.courseId ?? null;
      return { slug: s, title: inc?.p.title ?? s, id, course: id ? courseById.get(id) : undefined };
    }),
  }));

  return (
    <main className="pr-page pr-page--cream">
      <section className="pr-hero adm">
        <p className="pr-eyebrow">Private · for the team</p>
        <h1 className="pr-title">Program links</h1>
        <p className="pr-lede">Every course in Remi’s Thinkific school. Link a course to its page on the website and tick <strong>On sale</strong>: the page’s sign-up becomes a Buy button, buyers pay through Stripe on the website at the page’s price, and they are enrolled in the linked course automatically. Untick it and the page goes back to its waitlist. A free program has no checkout: ticked, its page takes a first name and email and enrols the person straight away. Bundles are further down: a bundle buyer is enrolled in the course of every program it includes.</p>

        <ul className="adm-checks">
          <li className={thinkificReady() && !thinkificError ? 'ok' : 'bad'}>Thinkific: {thinkificError ? `could not load the courses (${thinkificError})` : thinkificReady() ? `${courses.length} courses found` : 'not set up on this server'}</li>
          <li className={linksReady() ? 'ok' : 'bad'}>Saving: {linksReady() ? 'ready' : 'Redis is not set up on this server, so links cannot be saved'}</li>
          <li className={passwordIsShort() ? 'bad' : 'ok'}>Password: {passwordIsShort() ? 'short. Set a longer ADMIN_PASSWORD (12 characters or more) in Vercel' : 'long enough'}</li>
        </ul>

        <nav className="adm-team" aria-label="Team pages">
          <Link href="/stats">Reader stats</Link>
          <Link href="/stats/consent">Weekly teaching consent records</Link>
          {/* A plain link to a route that answers in text: re-sends a buyer their download or access email */}
          <form action="/api/books/resend" method="get" className="adm-resend">
            <label htmlFor="adm-order">Re-send a buyer’s email</label>
            <input id="adm-order" name="order" placeholder="Stripe order (cs_…)" pattern="cs_.+" required autoComplete="off" />
            <button type="submit">Send</button>
          </form>
        </nav>

        <div className="adm-list">
          {courses.map(c => {
            const current = pageOf(c.id);
            const suggested = current ? undefined : options.find(p => p.slug === c.slug || squash(p.title) === squash(c.name));
            const open = !c.hidden && !c.private && c.status !== 'draft';
            return (
              <form key={c.id} action={save} className={`adm-row${String(c.id) === saved ? ' adm-row--saved' : ''}`}>
                <input type="hidden" name="courseId" value={c.id} />
                <input type="hidden" name="course" value={c.name} />
                <div className="adm-course">
                  {c.image ? <img src={c.image} alt="" width={96} height={54} /> : <span className="adm-noimg" aria-hidden="true" />}
                  <div>
                    <h2>{c.name}</h2>
                    <p className="adm-meta">
                      <span className={`adm-tag adm-tag--${c.status}`}>{STATUS[c.status] ?? c.status}</span>
                      Course {c.id}
                    </p>
                    {open && <p className="adm-warn">Visible in the Thinkific catalog{c.price === 0 ? ': it is free there, so anyone can enrol without paying. Hide it in Thinkific.' : ', with its own Thinkific price.'}</p>}
                    {c.status === 'draft' && <p className="adm-warn">Draft in Thinkific: set it to Pre-order or Published before selling it.</p>}
                    {c.status === 'presell' && (current?.live || current?.open) && <p className="adm-warn">Pre-order in Thinkific while open on the website: check that an enrolled student can open the lessons, or set it to Published.</p>}
                  </div>
                </div>

                <label className="adm-field">
                  <span>Page on the website</span>
                  <select name="slug" defaultValue={current?.p.slug ?? ''}>
                    <option value="">— Not linked —</option>
                    {options.map(p => {
                      const free = amountOf(p) === 0;
                      return <option key={p.slug} value={p.slug}>{p.title} · {p.price === FREE ? 'Free' : p.price}{free ? ' (free registration)' : ''}</option>;
                    })}
                  </select>
                  {suggested && <small>Suggested: {suggested.title}</small>}
                </label>

                <label className="adm-check">
                  <input type="checkbox" name="onSale" defaultChecked={current?.link.onSale ?? false} />
                  <span>On sale</span>
                </label>

                <div className="adm-actions">
                  <button type="submit" className="pr-btn">Save</button>
                  <p className="adm-state">
                    {!current ? 'Not linked.'
                      : current.live ? <>Selling on <Link href={productHref(current.p.slug)}>{productHref(current.p.slug)}</Link></>
                      : current.open ? <>Open, free: registering on <Link href={productHref(current.p.slug)}>{productHref(current.p.slug)}</Link> enrols straight away.</>
                      : amountOf(current.p) === 0 ? <>Linked to <Link href={productHref(current.p.slug)}>{current.p.title}</Link>. Free: tick On sale to open its registration; bundles enrol buyers in it either way.</>
                      : current.link.onSale ? <>Linked to <Link href={productHref(current.p.slug)}>{current.p.title}</Link>, but not selling{stripeOn ? '' : ': Stripe is not set up'}.</>
                      : <>Linked to <Link href={productHref(current.p.slug)}>{current.p.title}</Link>. Page shows its waitlist.</>}
                  </p>
                </div>
              </form>
            );
          })}
          {!courses.length && !thinkificError && <p>No courses to show.</p>}
        </div>

        <h2 className="pr-h2 adm-h2">Bundles</h2>
        <div className="adm-list">
          {bundles.map(({ p, link, live, programs }) => {
            const missing = programs.filter(x => !x.id);
            const drafts = programs.filter(x => x.course?.status === 'draft');
            return (
              <form key={p.slug} action={saveBundle} className={`adm-row${p.slug === saved ? ' adm-row--saved' : ''}`}>
                <input type="hidden" name="slug" value={p.slug} />
                <div>
                  <h2 className="adm-bundle-title">{p.title}</h2>
                  <p className="adm-meta">{p.price}</p>
                  {drafts.length > 0 && <p className="adm-warn">Still a draft in Thinkific: {drafts.map(x => x.title).join(', ')}. Set to Pre-order or Published before selling.</p>}
                </div>
                <ul className="adm-bundle-list">
                  {programs.map(x => (
                    <li key={x.slug} className={x.id ? 'ok' : 'bad'}>{x.title}{x.id ? '' : ': no course linked'}</li>
                  ))}
                </ul>
                <label className="adm-check">
                  <input type="checkbox" name="onSale" defaultChecked={link.onSale && !missing.length} disabled={missing.length > 0} />
                  <span>On sale</span>
                </label>
                <div className="adm-actions">
                  <button type="submit" className="pr-btn">Save</button>
                  <p className="adm-state">
                    {missing.length ? `Cannot go on sale: link ${missing.length === 1 ? 'the missing program' : `the ${missing.length} missing programs`} above first.`
                      : live ? <>Selling on <Link href={productHref(p.slug)}>{productHref(p.slug)}</Link></>
                      : link.onSale ? `Ticked, but not selling${stripeOn ? '' : ': Stripe is not set up'}.`
                      : 'Ready to sell. Page shows its waitlist.'}
                  </p>
                </div>
              </form>
            );
          })}
        </div>

        {changes.length > 0 && (
          <>
            <h2 className="pr-h2 adm-h2">Recent changes</h2>
            <ul className="adm-log">
              {changes.map((ch, i) => (
                <li key={i}>{when(ch.at)} · {ch.course ? `${ch.course} → ` : ''}{productBySlug(ch.slug)?.title ?? ch.slug}: {productBySlug(ch.slug)?.bundle ? (ch.onSale ? 'on sale' : 'not on sale') : ch.courseId ? (ch.onSale ? 'linked, on sale' : 'linked, not on sale') : 'unlinked'}</li>
              ))}
            </ul>
          </>
        )}

        <form action={leave} className="adm-signout">
          <button type="submit">Sign out</button>
        </form>
      </section>
    </main>
  );
}

async function enter(form: FormData) {
  'use server';
  const next = teamPage(String(form.get('next') ?? ''));
  const err = await signIn(String(form.get('pin') ?? '').slice(0, 200));
  redirect(err ? `/admin?error=${err}${next === '/admin' ? '' : `&next=${next}`}` : next);
}

async function leave() {
  'use server';
  await signOut();
  redirect('/admin');
}

/** The sign-in screen: one password. `next`: the team page that sent the visitor here, opened once they are in. */
function SignIn({ error, ready, next }: { error?: string; ready: boolean; next: string }) {
  return (
    <main className="pr-page pr-page--cream">
      <section className="pr-hero adm adm-signin">
        <p className="pr-eyebrow">Private · for the team</p>
        <h1 className="pr-title">Program links</h1>
        {ready ? (
          <form action={enter} className="adm-pin">
            <label htmlFor="adm-password">Enter your password</label>
            <input type="hidden" name="next" value={next} />
            <input id="adm-password" name="pin" type="password" autoComplete="current-password" required autoFocus />
            <button type="submit" className="pr-btn">Sign in</button>
            {error && Object.hasOwn(SIGN_IN_ERRORS, error) && <p className="form-error" role="alert">{SIGN_IN_ERRORS[error as SignInError]}</p>}
          </form>
        ) : <p className="form-error">Sign-in is not set up: add ADMIN_PASSWORD to this server’s settings.</p>}
      </section>
    </main>
  );
}
