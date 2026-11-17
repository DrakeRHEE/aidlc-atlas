// U35 service with the real-mode settings (BR352.1, BR354, BR358.1; reliability-design.md RD-6;
// observability-design.md OD-1; AC3.5.2-AC3.5.4, AC4.3.5, AC4.5.1, AC4.5.2): the key's model comes
// from the settings copy per request, the same settings give the same key, a job keeps its start
// settings, the cost is stored once and comes back from the cache, an unknown model has no cost,
// the job-done line has exactly its fields (also for a failure with usage), a record-like sample in
// an error reaches no log, and sample mode keeps the fake port. Made-up values.
import { installNoNetwork } from '../fixtures/no-network.ts';
installNoNetwork();

import { describe, expect, it } from 'vitest';
import type { BriefingState } from '../../../src/shared/contracts/index.ts';
import { modelConfigOf } from '../../../src/server/u11-briefing/briefing/service.ts';
import { settle, spaceScope } from '../../u33-briefing-thread/fixtures/briefing-doors.ts';
import { realSetup, SAMPLE, type RealScript } from '../fixtures/real-setup.ts';

const OPUS = 'global.anthropic.claude-opus-5-5';
const SONNET = 'global.anthropic.claude-sonnet-5';
const DONE_FIELDS = [
  'event',
  'scopeKind',
  'lang',
  'key',
  'result',
  'code',
  'dropped',
  'ms',
  'inputTokens',
  'outputTokens',
  'estimatedCostCents',
].sort();
const PINO = new Set(['level', 'time', 'pid', 'hostname', 'msg']);

type Setup = ReturnType<typeof realSetup>;

async function make(setup: Setup): Promise<BriefingState> {
  const ready = await setup.service.state(spaceScope, 'ko');
  await setup.service.generate({
    scope: spaceScope,
    lang: 'ko',
    packHash: ready.data.packHash,
    regenerate: false,
  });
  await settle();
  return (await setup.service.state(spaceScope, 'ko')).data;
}

const doneLines = (setup: Setup) =>
  setup.log.lines().filter((l) => l.event === 'briefing-job-done');

describe('U35 model settings per request (BR352.1, RD-6)', () => {
  it('builds the real call from the settings copy and the fixed real values', async () => {
    const setup = realSetup({ settings: { region: 'eu-west-3' } });
    await make(setup);
    expect(setup.real.calls).toHaveLength(1);
    expect(setup.sample.calls).toHaveLength(0);
    expect(setup.real.calls[0]).toMatchObject({
      ...modelConfigOf({ profileName: 'atlas-test', region: 'eu-west-3', modelId: OPUS }),
      effort: 'medium',
      maxOutputTokens: 16_000,
    });
  });

  it('gives the same key for the same settings and a new key after the model changes', async () => {
    const setup = realSetup();
    const first = await make(setup);
    expect(first.state).toBe('done');
    const again = await setup.service.generate({
      scope: spaceScope,
      lang: 'ko',
      packHash: first.packHash,
      regenerate: false,
    });
    expect(again.status).toBe(200);
    expect(setup.real.calls).toHaveLength(1);
    setup.setSettings({ modelId: SONNET });
    const changed = await setup.service.state(spaceScope, 'ko');
    expect(changed.data).toMatchObject({ state: 'done', dataChanged: true });
    await make(setup);
    expect(setup.real.calls.map((c) => c.modelId)).toEqual([OPUS, SONNET]);
  });

  it('keeps the start model and its cost when the settings change during the job', async () => {
    let release: () => void = () => undefined;
    const until = new Promise<void>((resolve) => {
      release = resolve;
    });
    const setup = realSetup({ script: [{ kind: 'wait', until }] });
    const ready = await setup.service.state(spaceScope, 'ko');
    await setup.service.generate({
      scope: spaceScope,
      lang: 'ko',
      packHash: ready.data.packHash,
      regenerate: false,
    });
    await settle();
    setup.setSettings({ modelId: SONNET });
    release();
    await settle();
    setup.setSettings({ modelId: OPUS });
    const done = (await setup.service.state(spaceScope, 'ko')).data;
    expect(done.state).toBe('done');
    expect(done.briefing?.model).toBe(OPUS);
    // 8,000 x $4 + 5,000 x $20 per million = 13.2 cents -> 14 (Sonnet 5 would be 7).
    expect(done.briefing?.estimatedCostCents).toBe(14);
  });
});

describe('U35 cost and log line (BR354, BR358.1, OD-1)', () => {
  it('stores the cost once and answers the same value from the cache (AC3.5.3)', async () => {
    const setup = realSetup();
    const done = await make(setup);
    expect(done.briefing?.estimatedCostCents).toBe(14);
    const cached = (await setup.service.state(spaceScope, 'ko')).data;
    expect(cached.briefing?.estimatedCostCents).toBe(14);
    expect(cached.briefing?.generatedAt).toBe(done.briefing?.generatedAt);
    expect(setup.real.calls).toHaveLength(1);
  });

  it('answers a null cost for a model without a price (AC3.5.4)', async () => {
    const setup = realSetup({ settings: { modelId: 'global.anthropic.claude-opus-9-9' } });
    const done = await make(setup);
    expect(done.briefing).toMatchObject({
      model: 'global.anthropic.claude-opus-9-9',
      estimatedCostCents: null,
    });
  });

  it('writes exactly the job-done fields, with numbers for a failure with usage too', async () => {
    const scripts: RealScript[][] = [
      [{ kind: 'ok' }],
      [{ kind: 'fail', usage: { inputTokens: 8_000, outputTokens: 5_000 } }],
      [{ kind: 'fail' }],
    ];
    const lines: Array<Record<string, unknown>> = [];
    for (const script of scripts) {
      const setup = realSetup({ script });
      await make(setup);
      lines.push(...doneLines(setup));
    }
    for (const line of lines) {
      const own = Object.keys(line).filter((k) => !PINO.has(k));
      expect(own.sort()).toEqual(DONE_FIELDS);
    }
    const numbers = lines.map((l) => [
      l.result,
      l.inputTokens,
      l.outputTokens,
      l.estimatedCostCents,
    ]);
    expect(numbers).toEqual([
      ['done', 8_000, 5_000, 14],
      ['failed', 8_000, 5_000, 14],
      ['failed', null, null, null],
    ]);
  });

  it('logs no sample, error name, profile, Region or model id (AC4.5.2)', async () => {
    const setup = realSetup({ script: [{ kind: 'throw' }], settings: { region: 'eu-west-3' } });
    const failed = await make(setup);
    expect(failed).toMatchObject({ state: 'failed', outcome: { code: 'service-error' } });
    const logged = JSON.stringify(setup.log.lines());
    for (const text of [SAMPLE, 'atlas-test', 'eu-west-3', OPUS, 'Bad ']) {
      expect(logged).not.toContain(text);
    }
    const refused = realSetup({ script: [{ kind: 'fail' }] });
    await make(refused);
    expect(JSON.stringify(refused.log.lines())).not.toContain('Refused');
  });

  it('keeps the fake port and settings in sample mode, and closes both ports', async () => {
    const setup = realSetup({ dataMode: 'demo' });
    const done = await make(setup);
    expect(done.briefing).toMatchObject({ model: 'fake', estimatedCostCents: null });
    expect(setup.real.calls).toHaveLength(0);
    expect(setup.sample.calls).toHaveLength(1);
    await setup.service.close();
    expect(setup.real.closed).toBe(1);
  });
});
