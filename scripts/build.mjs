// `npm run build`: web UI (Vite) + server (tsc). Skipped when the build stamp in
// dist/.atlas-build-stamp matches a hash of every build input and the outputs exist (NFR1.9).
// The elapsed time is printed for information only.
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const DIST = join(ROOT, 'dist');
const STAMP = join(DIST, '.atlas-build-stamp');
const INPUTS = [
  'src',
  'package.json',
  'package-lock.json',
  'tsconfig.json',
  'tsconfig.server.json',
  'tsconfig.web.json',
  'vite.config.ts',
];
const OUTPUTS = [join(DIST, 'server', 'main.js'), join(DIST, 'web', 'index.html')];

function listFiles(path) {
  if (!existsSync(path)) return [];
  const entries = readdirSync(path, { withFileTypes: true, recursive: true });
  return entries.filter((e) => e.isFile()).map((e) => join(e.parentPath, e.name));
}

function sourceHash() {
  const hash = createHash('sha256');
  const files = INPUTS.flatMap((input) => {
    const full = join(ROOT, input);
    return existsSync(full) && !full.endsWith('.json') && !full.endsWith('.ts')
      ? listFiles(full)
      : [full];
  })
    .filter((file) => existsSync(file))
    .map((file) => relative(ROOT, file))
    .sort();
  for (const file of files) {
    hash
      .update(file)
      .update('\0')
      .update(readFileSync(join(ROOT, file)))
      .update('\0');
  }
  return hash.digest('hex');
}

function run(label, script, args) {
  const result = spawnSync(process.execPath, [join(ROOT, script), ...args], {
    cwd: ROOT,
    stdio: 'inherit',
  });
  if (result.status !== 0) {
    console.error(`build: ${label} failed (exit ${result.status ?? result.signal})`);
    process.exit(result.status ?? 1);
  }
}

const started = Date.now();
const hash = sourceHash();
const upToDate =
  existsSync(STAMP) &&
  readFileSync(STAMP, 'utf8').trim() === hash &&
  OUTPUTS.every((file) => existsSync(file));

if (upToDate) {
  console.log(`build: up to date, skipped (${Date.now() - started} ms)`);
} else {
  rmSync(STAMP, { force: true });
  run('web UI (vite build)', 'node_modules/vite/bin/vite.js', ['build', '--logLevel', 'warn']);
  for (const dir of ['server', 'shared']) rmSync(join(DIST, dir), { recursive: true, force: true });
  run('server (tsc)', 'node_modules/typescript/bin/tsc', ['-p', 'tsconfig.server.json']);
  mkdirSync(DIST, { recursive: true });
  writeFileSync(STAMP, `${hash}\n`);
  console.log(`build: done in ${Date.now() - started} ms`);
}
