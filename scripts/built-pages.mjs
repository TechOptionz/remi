// Where `next build` left the prerendered pages, for the scripts that run after it (search-index.mjs, llms-txt.mjs).
// Next writes them in one of two layouts:
//   .next/server/app/<route>.html                           a plain build (local, `next start`)
//   .next/server/route-cache/<kind>/<hash>/$/<route>.html   a build through a deployment adapter, which is how Vercel
//                                                           builds since Next 16.4 (it sets NEXT_ADAPTER_PATH)
// The second one broke the Vercel build in Dec 2026, when the scripts knew only the first. Both are read here, so the
// scripts ask for a file by its route ("about-remi.html", "sitemap.xml.body") and never by its folder.
import { readdir } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { join } from 'node:path';

const SERVER = join('.next', 'server');

async function walk(dir, rel, out) {
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name);
    const name = rel ? `${rel}/${entry.name}` : entry.name;
    if (entry.isDirectory()) await walk(path, name, out);
    else if (!out.has(name)) out.set(name, path);
  }
}

/** Every file the build prerendered, by its route-relative name with forward slashes ("articles/<slug>.html"). */
export async function builtFiles() {
  const out = new Map();
  const cache = join(SERVER, 'route-cache');
  if (existsSync(cache)) {
    for (const kind of await readdir(cache, { withFileTypes: true })) {
      if (!kind.isDirectory()) continue;
      for (const hash of await readdir(join(cache, kind.name), { withFileTypes: true })) {
        const root = join(cache, kind.name, hash.name, '$');
        if (hash.isDirectory() && existsSync(root)) await walk(root, '', out);
      }
    }
  }
  const app = join(SERVER, 'app');
  if (existsSync(app)) await walk(app, '', out);
  return out;
}
