// Start-up (BR4.1, BR4.2, NFR2.1, NFR2.4, NFR6.3, NFR6.5, NFR8.1, NFR10.2).
import { createServer, type Server } from 'node:net';
import { join } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { PORT_RANGE_MESSAGE, portInUseMessage } from '../../../src/server/config.ts';
import { startServer, type RunningServer } from '../../../src/server/main.ts';
import { loadSnapshot } from '../../../src/server/snapshot/load.ts';
import { DEMO_ROOT } from './helpers/demo.ts';
import { freePort, memoryLogger } from './helpers/log.ts';
import { gitConfigWithOrigin, makeTmpDir, makeWorkspace, removeDir } from './helpers/workspace.ts';

const running: RunningServer[] = [];
const cleanups: Array<() => void> = [];
afterEach(async () => {
  for (const server of running.splice(0)) await server.close();
  for (const cleanup of cleanups.splice(0)) cleanup();
});

async function start(
  env: Record<string, string>,
  level = 'info',
  sources?: Parameters<typeof startServer>[0]['sources'],
) {
  const log = memoryLogger(level);
  // U2: start-up now opens the app data folder; tests always use their own temporary one.
  const dataParent = makeTmpDir();
  cleanups.push(() => removeDir(dataParent));
  const result = await startServer({
    env: { ATLAS_DEMO_SELF: 'off', ATLAS_DATA_DIR: join(dataParent, 'app-data'), ...env },
    logger: log.logger,
    ...(sources ? { sources } : {}),
  });
  if (result.ok) running.push(result.server);
  return { result, log };
}

describe('start-up', () => {
  it('refuses a port outside 1024-65535 with guidance and exit code 1 (BR4.1)', async () => {
    for (const port of ['abc', '80', '70000', '4780x']) {
      const { result, log } = await start({ ATLAS_PORT: port });
      expect(result, port).toEqual({ ok: false, exitCode: 1 });
      expect(log.messages()).toContain(PORT_RANGE_MESSAGE);
    }
  });

  it('refuses a port already in use with guidance and exit code 1 (BR4.2, NFR10.2)', async () => {
    const port = await freePort();
    const blocker: Server = createServer();
    await new Promise<void>((resolve) => blocker.listen(port, '127.0.0.1', resolve));
    cleanups.push(() => blocker.close());
    const { result, log } = await start({ ATLAS_PORT: String(port) });
    expect(result).toEqual({ ok: false, exitCode: 1 });
    expect(log.messages()).toContain(portInUseMessage(port));
  });

  it('binds only to 127.0.0.1 (NFR2.1)', async () => {
    const port = await freePort();
    const { result } = await start({ ATLAS_PORT: String(port) });
    if (!result.ok) throw new Error('server did not start');
    const addresses = result.server.app.addresses();
    expect(addresses.length).toBeGreaterThan(0);
    expect(
      addresses.every((a) => typeof a !== 'string' && a.address === '127.0.0.1' && a.port === port),
    ).toBe(true);
    expect(result.server.url).toBe(`http://127.0.0.1:${port}`);
    const res = await fetch(`http://127.0.0.1:${port}/api/v1/health`);
    expect(res.status).toBe(200);
  });

  it('logs one line per source, a totals line and the address (NFR6.3)', async () => {
    const port = await freePort();
    const sources = [
      {
        sourceId: 'demo:orders',
        kind: 'demo-fixture' as const,
        location: join(DEMO_ROOT, 'orders'),
      },
      {
        sourceId: 'demo:gone',
        kind: 'demo-fixture' as const,
        location: join(DEMO_ROOT, 'no-such-folder'),
      },
    ];
    const { result, log } = await start({ ATLAS_PORT: String(port) }, 'info', sources);
    expect(result.ok).toBe(true);
    const messages = log.messages();
    expect(messages).toContainEqual(
      expect.stringMatching(/^source=demo:orders status=ok spaces=2 intents=3 ms=\d+$/),
    );
    expect(messages).toContainEqual(
      expect.stringMatching(/^source=demo:gone status=failed reason=folder-missing ms=\d+$/),
    );
    // U15 (NFR6.155): the totals line ends with the plugin folder and plugin counts.
    expect(messages).toContainEqual(
      expect.stringMatching(
        /^workspaces=1 spaces=2 intents=3 issues=0 ms=\d+ pluginFolders=0 plugins=0$/,
      ),
    );
    expect(messages.at(-1)).toBe(`AIDLC Atlas: http://127.0.0.1:${port}`);
  });

  it('keeps tokens from remote addresses out of every log line and response (NFR2.4, NFR6.5)', async () => {
    const tmp = makeTmpDir();
    cleanups.push(() => removeDir(tmp));
    const token = 'ghp_TESTTOKEN0123456789';
    const root = makeWorkspace(tmp, 'secret-ws', {
      gitConfig: gitConfigWithOrigin(`https://someone:${token}@github.com/demo-team/secret.git`),
    });
    const port = await freePort();
    const { result, log } = await start({ ATLAS_PORT: String(port) }, 'debug', [
      { sourceId: 'demo:secret', kind: 'demo-fixture', location: root },
    ]);
    if (!result.ok) throw new Error('server did not start');
    const bodies = await Promise.all(
      ['/api/v1/orgs', '/api/v1/intents', '/api/v1/status'].map(async (path) =>
        (
          await fetch(`http://127.0.0.1:${port}${path}`, {
            headers: { authorization: `Bearer ${token}` },
          })
        ).text(),
      ),
    );
    expect(result.server.snapshot.projects[0]?.projectKey).toBe('github.com/demo-team/secret');
    expect(log.text()).not.toContain(token);
    for (const body of bodies) expect(body).not.toContain(token);
  });

  it('keeps the same UTC times whatever the TZ setting is (NFR8.1)', async () => {
    const original = process.env.TZ;
    cleanups.push(() => {
      if (original === undefined) delete process.env.TZ;
      else process.env.TZ = original;
    });
    const read = async (tz: string) => {
      process.env.TZ = tz;
      const sources = [
        {
          sourceId: 'demo:orders',
          kind: 'demo-fixture' as const,
          location: join(DEMO_ROOT, 'orders'),
        },
      ];
      return (await loadSnapshot(sources, { snapshotId: 'tz' })).snapshot.intents.map(
        (i) => i.startedAt,
      );
    };
    const seoul = await read('Asia/Seoul');
    const utc = await read('UTC');
    expect(seoul).toEqual(utc);
    expect(utc).toContain('2026-10-15T01:20:00.000Z');
    const instant = new Date('2026-10-15T01:20:00.000Z');
    const shown = (timeZone: string) =>
      new Intl.DateTimeFormat('en-GB', { timeZone, hour: '2-digit', minute: '2-digit' }).format(
        instant,
      );
    expect(shown('Asia/Seoul')).not.toBe(shown('UTC'));
  });
});
