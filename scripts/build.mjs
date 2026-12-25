// `npm run build`: builds the site, then the two files made from the built pages (public/search-index.json and
// public/llms.txt).
//
// On Vercel, since Next 16.4, the build runs through a deployment adapter (NEXT_ADAPTER_PATH), which copies the
// public/ folder into the deployment at the end of `next build` — before the two files exist. So there the site is
// built a second time, with the files now in public/, and the build stops if they still did not reach the deployment:
// a site search and chat that find nothing must never go live unnoticed. Locally (no adapter) it is one build.
import { spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { join } from 'node:path';

function run(command) {
  const { status } = spawnSync(command, { stdio: 'inherit', shell: true });
  if (status !== 0) process.exit(status ?? 1);
}

run('next build');
run('node scripts/search-index.mjs');
run('node scripts/llms-txt.mjs');

const adapter = Boolean(process.env.NEXT_ADAPTER_PATH) || existsSync(join('.next', 'server', 'route-cache'));
if (adapter) {
  console.log('\nDeployment adapter in use: building once more so the search index and llms.txt are part of the deployment.\n');
  run('next build');
  // The Vercel adapter's copy of public/ (the folder name is its own: when it is not there, nothing is checked)
  const deployed = join('.next', 'output', 'static');
  if (existsSync(deployed)) {
    const missing = ['search-index.json', 'llms.txt'].filter(name => !existsSync(join(deployed, name)));
    if (missing.length) {
      console.error(`Build stopped: ${missing.join(' and ')} did not reach the deployment (${deployed}). See scripts/build.mjs.`);
      process.exit(1);
    }
    console.log('search-index.json and llms.txt are in the deployment.');
  }
}
