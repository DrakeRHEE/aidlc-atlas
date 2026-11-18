// U35 start-up wiring (BR352.3, BR355.2 (3); logical-components.md LC-11; performance-design.md
// section 4) over the real server: in real mode with saved briefing settings the settings route
// answers them, a token value of the start-up environment is refused as secret-like, briefings stay
// off and the Bedrock client is never loaded (a counting loader); sample mode and the test-only
// fake switch of U33 work as before, again without loading the client. Made-up values in a
// temporary app data folder; every request goes to the loopback.
import { installNoNetwork } from '../fixtures/no-network.ts';
installNoNetwork();

import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { startServer, type RunningServer } from '../../../src/server/main.ts';
import type { BedrockClientLoader } from '../../../src/server/u11-briefing/index.ts';
import { freePort, memoryLogger } from '../../u1-walking-skeleton/server/helpers/log.ts';
import { makeTmpDataDir, type TmpDataDir } from '../../u2-ingestion/fixtures/tmp-data-dir.ts';
import { buildWorkspace } from '../../u2-ingestion/fixtures/workspace-builder.ts';

const OPUS = 'global.anthropic.claude-opus-5-5';
// A made-up Bedrock API key that fits the profile name shape: only the start-up token list (BR355.2
// (3)) can refuse it.
const FAKE_TOKEN = ['ABSK', '-atlas-made-up-bearer-', 'EXAMPLE'].join('');

let tmp: TmpDataDir;
const running: RunningServer[] = [];
beforeEach(() => {
  tmp = makeTmpDataDir('atlas-u35-start-');
});
afterEach(async () => {
  for (const s of running.splice(0)) await s.close();
  tmp.cleanup();
});

function countingLoader() {
  const counter = { loads: 0 };
  const load: BedrockClientLoader = async () => {
    counter.loads += 1;
    throw new Error('the client must not load in U35');
  };
  return { counter, load };
}

async function start(env: Record<string, string>, load: BedrockClientLoader) {
  const port = await freePort();
  const result = await startServer({
    env: { ...tmp.env, ATLAS_PORT: String(port), ...env },
    logger: memoryLogger('debug').logger,
    loadBedrockClient: load,
  });
  if (!result.ok) throw new Error('server did not start');
  running.push(result.server);
  return { server: result.server, base: `http://127.0.0.1:${port}/api/v1` };
}

const json = async (res: Response) =>
  (await res.json()) as { data: Record<string, unknown> & { state?: string } };

describe('U35 start-up (BR352.3, LC-11)', () => {
  it('reads saved settings in real mode, keeps briefings off and never loads the client', async () => {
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
            sourceId: 'local-0000000000e1',
            kind: 'local',
            location: local,
            tokenEnvVar: null,
            registeredAt: '2026-11-17T00:00:00Z',
          },
        ],
      }),
    );
    const saved = { profileName: 'atlas-test', region: 'eu-west-3', modelId: OPUS };
    writeFileSync(
      join(tmp.dataDir, 'briefing.json'),
      JSON.stringify({ schemaVersion: 1, ...saved }),
    );
    const { counter, load } = countingLoader();
    const { server, base } = await start({ AWS_BEARER_TOKEN_BEDROCK: FAKE_TOKEN }, load);
    // U36 (BR361.4): briefings are off with the default settings (no briefing-controls file); the
    // view adds the U36 fields around the three saved ones.
    expect((await json(await fetch(`${base}/briefings/settings`))).data).toMatchObject({
      sampleMode: false,
      ...saved,
      enabled: false,
    });
    const space = server.manager.get().spaces[0]!.spaceKey;
    const state = await json(
      await fetch(`${base}/briefings?spaceKey=${encodeURIComponent(space)}&lang=ko`),
    );
    expect(state.data.state).toBe('off');
    const origin = new URL(base).origin;
    const posted = await fetch(`${base}/briefings`, {
      method: 'POST',
      headers: { origin, 'content-type': 'application/json' },
      body: JSON.stringify({ spaceKey: space, lang: 'ko', packHash: 'a'.repeat(64) }),
    });
    expect((await json(posted)).data.state).toBe('off');
    const refused = await fetch(`${base}/briefings/settings`, {
      method: 'PUT',
      headers: { origin, 'content-type': 'application/json' },
      body: JSON.stringify({ profileName: FAKE_TOKEN }),
    });
    expect(refused.status).toBe(400);
    const text = await refused.text();
    expect(text).toContain('secret-like');
    expect(text).not.toContain(FAKE_TOKEN);
    expect(counter.loads).toBe(0);
  });

  it('answers sampleMode in sample mode without loading the client', async () => {
    const { counter, load } = countingLoader();
    const { base } = await start({}, load);
    expect((await json(await fetch(`${base}/briefings/settings`))).data).toEqual({
      sampleMode: true,
    });
    expect(counter.loads).toBe(0);
  });

  // U36 (BR368.8): the switch with sample data now runs the real-mode controls over the fake port,
  // so the default answer is off (the switch is off until a consent) instead of U33's ready.
  it('keeps the U33 fake switch path in sample mode (off by default), still without the client', async () => {
    const { counter, load } = countingLoader();
    const { server, base } = await start({ ATLAS_E2E_FAKE_BRIEFING: '1' }, load);
    const space = server.manager.get().spaces[0]!.spaceKey;
    const state = await json(
      await fetch(`${base}/briefings?spaceKey=${encodeURIComponent(space)}&lang=ko`),
    );
    expect(state.data.state).toBe('off');
    expect(counter.loads).toBe(0);
  });
});
