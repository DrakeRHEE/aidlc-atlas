// U35 real port (performance-design.md section 4; logical-components.md LC-2): the client module
// is loaded on the first generate only and once (a counting loader: 0 -> 1 -> 1), a failed load
// answers service-error with BriefingClientLoadError and is tried again on the next call, the
// recipient is answered without loading, and close() reaches the loaded port.
import { installNoNetwork } from '../fixtures/no-network.ts';
installNoNetwork();

import { describe, expect, it } from 'vitest';
import type {
  BriefingGenerateInput,
  BriefingModelPort,
} from '../../../src/server/u11-briefing/briefing/port.ts';
import { FAKE_MODEL_CONFIG } from '../../../src/server/u11-briefing/briefing/port.ts';
import {
  CLIENT_LOAD_ERROR,
  createRealBriefingPort,
  type BedrockClientModule,
} from '../../../src/server/u11-briefing/briefing/real-port.ts';
import { packOf } from '../../u33-briefing-thread/fixtures/packs.ts';

const input: BriefingGenerateInput = {
  ...FAKE_MODEL_CONFIG,
  instructions: 'x',
  pack: packOf([[1, 'count']]),
  outputSchema: {},
  lang: 'en',
  signal: new AbortController().signal,
};

function fakeModule(closed: { n: number }): BedrockClientModule {
  const port: BriefingModelPort = {
    generate: async () => ({ ok: false, code: 'refusal', errorName: null }),
    describeRecipient: async () => ({ crossRegion: false }),
    close: () => {
      closed.n += 1;
    },
  };
  return { createBedrockPort: () => port };
}

describe('U35 real port (LC-2)', () => {
  it('loads the client on the first generate only, and once', async () => {
    let loads = 0;
    const closed = { n: 0 };
    const port = createRealBriefingPort(async () => {
      loads += 1;
      return fakeModule(closed);
    });
    expect(loads).toBe(0);
    await port.generate(input);
    expect(loads).toBe(1);
    expect(await port.generate(input)).toEqual({ ok: false, code: 'refusal', errorName: null });
    expect(loads).toBe(1);
    port.close?.();
    expect(closed.n).toBe(1);
  });

  it('answers service-error for a failed load and tries again on the next call', async () => {
    let loads = 0;
    const port = createRealBriefingPort(async () => {
      loads += 1;
      if (loads === 1) throw new Error('module not found /secret/path');
      return fakeModule({ n: 0 });
    });
    const failed = await port.generate(input);
    expect(failed).toEqual({ ok: false, code: 'service-error', errorName: CLIENT_LOAD_ERROR });
    expect(JSON.stringify(failed)).not.toContain('/secret/path');
    expect(await port.generate(input)).toMatchObject({ code: 'refusal' });
    expect(loads).toBe(2);
  });

  it('answers the recipient without loading the client, and closes nothing before a load', async () => {
    let loads = 0;
    const port = createRealBriefingPort(async () => {
      loads += 1;
      return fakeModule({ n: 0 });
    });
    const base = { profileName: 'atlas-test', region: 'us-east-1' };
    const global = await port.describeRecipient({
      ...base,
      modelId: 'global.anthropic.claude-opus-5-5',
    });
    expect(global).toEqual({ crossRegion: true });
    const regional = await port.describeRecipient({
      ...base,
      modelId: 'us.anthropic.claude-opus-5-5',
    });
    expect(regional).toEqual({ crossRegion: false });
    expect(() => port.close?.()).not.toThrow();
    expect(loads).toBe(0);
  });
});
