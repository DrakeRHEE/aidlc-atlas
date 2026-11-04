// `npm run dev`: the Fastify server from source (restarts on change) plus the Vite dev
// server with hot reload on http://127.0.0.1:5173. ATLAS_DEV=1 lets Fastify accept the
// Vite origin; `npm start` and `npm run serve` never set it.
import { spawn } from 'node:child_process';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
// Node 22.18+/23.6+ strip TypeScript types by default; older 22.x needs the flag.
const stripFlag = process.features.typescript ? [] : ['--experimental-strip-types'];

const children = [
  spawn(process.execPath, [...stripFlag, '--watch', join(ROOT, 'src/server/main.ts')], {
    cwd: ROOT,
    stdio: 'inherit',
    env: { ...process.env, ATLAS_DEV: '1', UV_THREADPOOL_SIZE: '16' },
  }),
  spawn(process.execPath, [join(ROOT, 'node_modules/vite/bin/vite.js')], {
    cwd: ROOT,
    stdio: 'inherit',
    env: process.env,
  }),
];

const stop = (code) => {
  for (const child of children) if (child.exitCode === null) child.kill('SIGTERM');
  process.exitCode = code;
};
for (const child of children) {
  child.on('exit', (code) => stop(code ?? 1));
  child.on('error', (err) => {
    console.error(`dev: ${err.message}`);
    stop(1);
  });
}
process.on('SIGINT', () => stop(0));
process.on('SIGTERM', () => stop(0));
