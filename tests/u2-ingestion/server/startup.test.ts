// Start-up (W6, BR6.2, BR6.4, BR11.1, NFR1.1, NFR4.2, NFR6.10, NFR6.15, NFR10.4).
import { createServer, type Server, type Socket } from 'node:net';
import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { MESSAGES } from '../../../src/server/app-settings/data-dir.ts';
import { startServer, type RunningServer } from '../../../src/server/main.ts';
import { APP_ROOT } from '../../u1-walking-skeleton/server/helpers/demo.ts';
import { freePort, memoryLogger } from '../../u1-walking-skeleton/server/helpers/log.ts';
import { makeTmpDataDir, type TmpDataDir } from '../fixtures/tmp-data-dir.ts';
import { buildWorkspace } from '../fixtures/workspace-builder.ts';

let tmp: TmpDataDir;
const running: RunningServer[] = [];
const cleanups: Array<() => Promise<void> | void> = [];
beforeEach(() => {
  tmp = makeTmpDataDir();
});
afterEach(async () => {
  for (const s of running.splice(0)) await s.close();
  for (const c of cleanups.splice(0)) await c();
  tmp.cleanup();
});

async function start(env: Record<string, string> = {}) {
  const log = memoryLogger();
  const port = await freePort();
  const result = await startServer({
    env: { ...tmp.env, ATLAS_PORT: String(port), ...env },
    logger: log.logger,
  });
  if (result.ok) running.push(result.server);
  return { result, log, port };
}

describe('start-up', () => {
  it('refuses a data folder inside the repository with exit code 1, creating nothing (BR6.2)', async () => {
    const inside = join(APP_ROOT, 'tmp-atlas-data-should-not-exist');
    const { result, log } = await start({ ATLAS_DATA_DIR: inside });
    expect(result).toEqual({ ok: false, exitCode: 1 });
    expect(log.messages()).toContain(MESSAGES.insideRepo);
    expect(existsSync(inside)).toBe(false);
  });

  it('starts in demo mode without any settings (NFR10.4)', async () => {
    const { result, port } = await start();
    if (!result.ok) throw new Error('did not start');
    expect(existsSync(join(tmp.dataDir))).toBe(true);
    const status = (await (await fetch(`http://127.0.0.1:${port}/api/v1/status`)).json()) as {
      data: { settingsDataMode: string; state: string };
      meta: { dataMode: string };
    };
    expect(status.data).toMatchObject({ settingsDataMode: 'demo', state: 'idle' });
    expect(status.meta.dataMode).toBe('demo');
    expect(result.server.snapshot.intents.length).toBeGreaterThan(0);
  });

  it('answers /health within 3 s although a registered Git host never answers (NFR1.1, NFR6.10)', async () => {
    const sockets: Socket[] = [];
    let connections = 0;
    const silent: Server = createServer((s) => {
      connections += 1;
      sockets.push(s);
    });
    await new Promise<void>((r) => silent.listen(0, '127.0.0.1', r));
    cleanups.push(
      () =>
        new Promise<void>((r) => {
          for (const s of sockets) s.destroy();
          silent.close(() => r());
        }),
    );
    const port = (silent.address() as { port: number }).port;
    mkdirSync(tmp.dataDir, { recursive: true, mode: 0o700 });
    const local = buildWorkspace(tmp.base, 'local-ws', [{ slug: 'one', dirName: '261001-one' }]);
    writeFileSync(
      join(tmp.dataDir, 'settings.json'),
      JSON.stringify({ schemaVersion: 1, dataMode: 'real' }),
    );
    writeFileSync(
      join(tmp.dataDir, 'sources.json'),
      JSON.stringify({
        schemaVersion: 1,
        sources: [
          {
            sourceId: 'git-0000000000d1',
            kind: 'git-hosting',
            location: `https://127.0.0.1:${port}/demo/records`,
            tokenEnvVar: null,
            registeredAt: '2026-01-01T00:00:00Z',
          },
          {
            sourceId: 'local-0000000000d2',
            kind: 'local',
            location: local,
            tokenEnvVar: null,
            registeredAt: '2026-01-02T00:00:00Z',
          },
        ],
      }),
    );
    const started = performance.now();
    const { result, port: appPort } = await start();
    expect(connections).toBe(0);
    const health = await fetch(`http://127.0.0.1:${appPort}/api/v1/health`);
    expect(health.status).toBe(200);
    expect(performance.now() - started).toBeLessThan(3_000);
    if (!result.ok) throw new Error('did not start');
    expect(result.server.snapshot.intents.map((i) => i.label)).toEqual(['one']);
  });

  it('starts with a broken sources.json and reports the recovery (BR6.4, NFR6.15)', async () => {
    mkdirSync(tmp.dataDir, { recursive: true, mode: 0o700 });
    writeFileSync(join(tmp.dataDir, 'sources.json'), 'not json at all');
    const { result, port } = await start();
    expect(result.ok).toBe(true);
    const settings = (await (await fetch(`http://127.0.0.1:${port}/api/v1/settings`)).json()) as {
      data: { recoveredSections: string[] };
    };
    expect(settings.data.recoveredSections).toEqual(['sources']);
  });
});
