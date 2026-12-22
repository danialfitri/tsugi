/**
 * Lists the licence of every package that ships inside the app (runtime dependencies of the
 * web app and its workspace packages, plus the Workbox code in the service worker), and fails
 * if any is not on the allowed list. Run with `npm run licences`.
 */
import { existsSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const ALLOWED = new Set(['MIT', 'Apache-2.0', 'ISC', 'BSD-2-Clause', 'BSD-3-Clause', '0BSD']);
const root = fileURLToPath(new URL('..', import.meta.url));

interface Manifest {
  name: string;
  version: string;
  license?: string;
  dependencies?: Record<string, string>;
  peerDependencies?: Record<string, string>;
}

const read = (path: string) => JSON.parse(readFileSync(path, 'utf8')) as Manifest;

function manifestOf(name: string): Manifest | undefined {
  for (const base of [`${root}node_modules/${name}`, `${root}apps/web/node_modules/${name}`]) {
    if (existsSync(`${base}/package.json`)) return read(`${base}/package.json`);
  }
  return undefined;
}

const seen = new Map<string, Manifest>();
function walk(name: string) {
  if (seen.has(name)) return;
  const manifest = manifestOf(name);
  if (!manifest) return;
  seen.set(name, manifest);
  for (const dep of Object.keys(manifest.dependencies ?? {})) walk(dep);
}

const web = read(`${root}apps/web/package.json`);
for (const dep of Object.keys(web.dependencies ?? {})) walk(dep);
// The service worker bundles these Workbox modules.
for (const dep of ['workbox-precaching', 'workbox-core', 'workbox-routing', 'workbox-strategies'])
  walk(dep);

const rows = [...seen.values()]
  .filter((m) => !m.name.startsWith('@tsugi/'))
  .sort((a, b) => a.name.localeCompare(b.name))
  .map((m) => ({ name: m.name, version: m.version, license: m.license ?? 'UNKNOWN' }));
const bad = rows.filter((r) => !ALLOWED.has(r.license));
for (const r of rows) process.stdout.write(`${r.license.padEnd(14)} ${r.name}@${r.version}\n`);
process.stdout.write(`\n${rows.length} shipped packages, ${bad.length} not on the allowed list.\n`);
process.exitCode = bad.length === 0 ? 0 : 1;
