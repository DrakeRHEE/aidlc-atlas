// `npm run check:bundle` (U4, cicd-pipeline.md item 5, NFR9.11): reads the Vite manifest of the
// web build (dist/web/.vite/manifest.json) and checks that
//   (a) the chunk named `markdown` (react-markdown, remark-gfm and their packages) is at most
//       150 KB gzipped, and
//   (b) no entry chunk reaches it through static imports - it is loaded only by the viewer's
//       dynamic import(), so the first screen does not grow with it.
// Run after a build (`npm run verify` runs it last, after the end-to-end tests built the app).
import { existsSync, readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { gzipSync } from 'node:zlib';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const WEB = join(ROOT, 'dist', 'web');
const MANIFEST = join(WEB, '.vite', 'manifest.json');
const CHUNK_NAME = 'markdown';
const LIMIT_BYTES = 150 * 1024;

function fail(message) {
  console.error(`check:bundle: ${message}`);
  process.exit(1);
}

if (!existsSync(MANIFEST)) fail('no build manifest; run `npm run build` first');
const manifest = JSON.parse(readFileSync(MANIFEST, 'utf8'));
const entries = Object.entries(manifest);

const markdown = entries.filter(([, chunk]) => chunk.name === CHUNK_NAME);
if (markdown.length !== 1)
  fail(`expected one chunk named "${CHUNK_NAME}", found ${markdown.length}`);
const [markdownKey, markdownChunk] = markdown[0];

const bytes = readFileSync(join(WEB, markdownChunk.file));
const gzipped = gzipSync(bytes, { level: 9 }).length;
const kb = (n) => `${(n / 1024).toFixed(1)} KB`;
console.log(
  `check:bundle: ${markdownChunk.file} ${kb(bytes.length)} raw, ${kb(gzipped)} gzip (limit ${kb(LIMIT_BYTES)})`,
);
if (gzipped > LIMIT_BYTES)
  fail(`the markdown chunk is ${kb(gzipped)} gzipped, over ${kb(LIMIT_BYTES)}`);

/** Every chunk a chunk reaches through static imports only. */
function staticReach(start) {
  const seen = new Set();
  const queue = [start];
  while (queue.length > 0) {
    const key = queue.pop();
    if (seen.has(key)) continue;
    seen.add(key);
    for (const next of manifest[key]?.imports ?? []) queue.push(next);
  }
  return seen;
}

const starts = entries.filter(([, chunk]) => chunk.isEntry).map(([key]) => key);
if (starts.length === 0) fail('no entry chunk in the manifest');
for (const key of starts) {
  if (staticReach(key).has(markdownKey)) {
    fail(`entry ${key} imports the markdown chunk statically; it must load only through import()`);
  }
}
const dynamic = entries.some(([, chunk]) => (chunk.dynamicImports ?? []).length > 0);
if (!dynamic) fail('no dynamic import found; the markdown viewer must be loaded with import()');
console.log(`check:bundle: ok - not reached statically from ${starts.join(', ')}`);
