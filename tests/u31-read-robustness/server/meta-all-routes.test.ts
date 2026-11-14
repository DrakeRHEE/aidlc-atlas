// U31 shared meta (BR317.1, AC7.1.1; C57) over the real server on the demo records: after one
// source fails a re-read (its last good data stays), every GET route that answers with a meta
// carries the same staleSources; before that, no route has the field at all. The routes are
// listed from the server's own route files, so a new route is checked too.
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { startServer, type RunningServer } from '../../../src/server/main.ts';
import type { SafeFs } from '../../../src/server/record-reader/index.ts';
import { DEMO_ROOT } from '../../u1-walking-skeleton/server/helpers/demo.ts';
import { freePort, memoryLogger } from '../../u1-walking-skeleton/server/helpers/log.ts';
import {
  makeTmpDir,
  removeDir,
  syncFs,
} from '../../u1-walking-skeleton/server/helpers/workspace.ts';

const running: RunningServer[] = [];
const cleanups: Array<() => void> = [];
afterEach(async () => {
  for (const s of running.splice(0)) await s.close();
  for (const c of cleanups.splice(0)) c();
});

/** Every GET path of the server's route files (`app.get(... '/path'`). */
function getPaths(): string[] {
  const root = new URL('../../../src/server/', import.meta.url);
  const paths = new Set<string>();
  const walk = (dir: URL): void => {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      const child = new URL(`${entry.name}${entry.isDirectory() ? '/' : ''}`, dir);
      if (entry.isDirectory()) walk(child);
      else if (entry.name.endsWith('.ts')) {
        const text = readFileSync(child, 'utf8');
        for (const m of text.matchAll(/app\.get(?:<[\s\S]*?>)?\(\s*'(\/[^']*)'/g)) paths.add(m[1]!);
      }
    }
  };
  walk(root);
  return [...paths].sort();
}

/** A failing fs for one source once `failing` is on (its readdir throws). */
function fsFor(failing: { on: boolean }) {
  const base = syncFs();
  const broken: SafeFs = {
    ...base,
    readdir: async () => {
      throw Object.assign(new Error('disk gone (simulated)'), { code: 'EIO' });
    },
  };
  return (source: { sourceId: string }): SafeFs =>
    failing.on && source.sourceId === 'demo:insights' ? broken : base;
}

describe('U31 meta on every GET route (BR317.1)', () => {
  it('carries the same staleSources on every route with a meta, and none before a failure', async () => {
    const dataParent = makeTmpDir();
    cleanups.push(() => removeDir(dataParent));
    const failing = { on: false };
    const port = await freePort();
    const result = await startServer({
      env: {
        ATLAS_DEMO_SELF: 'off',
        ATLAS_DATA_DIR: join(dataParent, 'app-data'),
        ATLAS_PORT: String(port),
      },
      logger: memoryLogger('warn').logger,
      sources: ['orders', 'insights'].map((n) => ({
        sourceId: `demo:${n}`,
        kind: 'demo-fixture' as const,
        location: join(DEMO_ROOT, n),
      })),
      readOptions: { fsFor: fsFor(failing), claudeHome: join(dataParent, 'no-claude') },
    });
    if (!result.ok) throw new Error('server did not start');
    running.push(result.server);
    const snapshot = result.server.manager.get();
    const keys: Record<string, string> = {
      intentKey: snapshot.intents[0]!.intentKey,
      orgKey: snapshot.orgs[0]!.orgKey,
      projectKey: snapshot.projects[0]!.projectKey,
      spaceKey: snapshot.spaces[0]!.spaceKey,
      kind: 'bottleneck',
    };
    const metas = async () => {
      const out: Array<{ path: string; meta: Record<string, unknown> }> = [];
      for (const path of getPaths()) {
        const url = path.replace(/:(\w+)/g, (_, name: string) =>
          encodeURIComponent(keys[name] ?? 'x'),
        );
        const res = await fetch(`http://127.0.0.1:${port}/api/v1${url}`);
        if (res.status !== 200 || !res.headers.get('content-type')?.includes('json')) continue;
        const body = (await res.json()) as { meta?: Record<string, unknown> };
        if (body.meta && typeof body.meta === 'object') out.push({ path, meta: body.meta });
      }
      return out;
    };
    const before = await metas();
    expect(before.length).toBeGreaterThanOrEqual(25);
    expect(before.filter((m) => 'staleSources' in m.meta).map((m) => m.path)).toEqual([]);
    failing.on = true;
    result.server.manager.request('button');
    await result.server.manager.idle();
    const stale = result.server.manager.get().staleSources;
    expect(stale).toEqual([
      { sourceId: 'demo:insights', lastGoodAt: expect.any(String), cause: 'failed' },
    ]);
    const after = await metas();
    expect(after.map((m) => m.path)).toEqual(before.map((m) => m.path));
    for (const { path, meta } of after) {
      expect(meta.staleSources, path).toEqual(stale);
      expect(meta.partial, path).toBe(true);
    }
  });
});
