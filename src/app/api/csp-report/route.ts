// Browsers post here when the Content-Security-Policy (next.config.mjs) blocks something on a page, so a blocked
// script, frame or connection shows up in the server logs (Vercel → Logs, search "CSP blocked") instead of failing
// where nobody sees it — for example a new vendor's tag added in Tag Manager but not yet in the policy.
// Only what was blocked, by which rule, on which page is logged: no address parameters, nothing about the visitor.
import { attempt, ipOf } from '@/lib/guard';

export const runtime = 'nodejs';

type Report = { directive: string; blocked: string; page: string };

// Things a visitor's own browser adds to a page (extensions, built-in translators): not ours to fix
const NOISE = /^(chrome|moz|safari|safari-web|ms-browser)-extension:|^(about|blob|data|chrome|resource|webkit-masked-url):|^(eval|inline|wasm-eval)$/i;

const pathOf = (address: unknown) => { try { return new URL(String(address)).pathname; } catch { return ''; } };
const originOf = (address: unknown) => { const s = String(address ?? ''); try { return new URL(s).origin; } catch { return s.slice(0, 60); } };

function read(body: unknown): Report[] {
  const out: Report[] = [];
  const add = (r: Record<string, unknown> | undefined) => {
    if (!r) return;
    const directive = String(r['effective-directive'] ?? r.effectiveDirective ?? r['violated-directive'] ?? '').slice(0, 40);
    const blocked = String(r['blocked-uri'] ?? r.blockedURL ?? '');
    if (!directive || NOISE.test(blocked)) return;
    out.push({ directive, blocked: originOf(blocked), page: pathOf(r['document-uri'] ?? r.documentURL).slice(0, 120) });
  };
  if (Array.isArray(body)) for (const item of body.slice(0, 10)) add((item as { body?: Record<string, unknown> })?.body); // Reporting API
  else add((body as { 'csp-report'?: Record<string, unknown> })?.['csp-report']); // report-uri
  return out;
}

export async function POST(request: Request) {
  const none = new Response(null, { status: 204 });
  // A page's reports are few; a flood from one connection is dropped, so the logs cannot be filled this way
  if (!(await attempt('csp-report', ipOf(request.headers), 30, 10 * 60))) return none;
  let body: unknown;
  try {
    const text = await request.text();
    if (text.length > 20_000) return none;
    body = JSON.parse(text);
  } catch { return none; }
  for (const r of read(body)) console.warn(`CSP blocked: ${r.directive} ${r.blocked} on ${r.page}`);
  return none;
}
