// U33 ports (BR337.1, BR335.8; security-design.md S4): the e2e fake's output passes every check of
// the verifier for packs of both scopes and both languages and names the model `fake`; the port
// receives exactly the C54 fields (+ signal), the same fixed instructions for two different
// packs, the pack itself and the configured modelId, and the key's modelId is fixed before the
// call. Made-up values.
import { describe, expect, it } from 'vitest';
import { buildFactPack } from '../../../src/server/u11-briefing/briefing/fact-pack.ts';
import {
  createFakeBriefingPort,
  fakeOutputOf,
} from '../../../src/server/u11-briefing/briefing/fake-port.ts';
import { FAKE_MODEL_CONFIG } from '../../../src/server/u11-briefing/briefing/port.ts';
import {
  BRIEFING_INSTRUCTIONS,
  OUTPUT_SCHEMA,
} from '../../../src/server/u11-briefing/briefing/prompt.ts';
import { verifyBriefing } from '../../../src/server/u11-briefing/briefing/verify.ts';
import { briefingSetup, intentScope, settle, spaceScope } from '../fixtures/briefing-doors.ts';
import { anomalyInput, intentPackInput, spacePackInput } from '../fixtures/packs.ts';

const base = {
  ...FAKE_MODEL_CONFIG,
  instructions: BRIEFING_INSTRUCTIONS,
  outputSchema: OUTPUT_SCHEMA,
};

describe('U33 e2e fake port (BR337.1)', () => {
  it('answers outputs the verifier keeps whole, in both languages and scopes', async () => {
    const port = createFakeBriefingPort();
    for (const input of [intentPackInput(), spacePackInput({ anomalies: [anomalyInput(2)] })]) {
      const { pack } = buildFactPack(input);
      for (const lang of ['ko', 'en'] as const) {
        const answer = await port.generate({
          ...base,
          pack,
          lang,
          signal: new AbortController().signal,
        });
        if (!answer.ok) throw new Error('fake failed');
        const verified = verifyBriefing(pack, answer.output);
        expect(verified.ok && verified.briefing.droppedCount).toBe(0);
        expect(verified.ok && verified.briefing.allDropped).toBe(false);
      }
    }
    const risky = buildFactPack(spacePackInput({ anomalies: [anomalyInput(2)] })).pack;
    expect(fakeOutputOf(risky, 'ko').verdict).toBe('at-risk');
    const calm = buildFactPack(spacePackInput({ anomalies: [] })).pack;
    expect(fakeOutputOf(calm, 'en').verdict).toBe('on-track');
    const recipient = await port.describeRecipient({
      profileName: '',
      region: '',
      modelId: 'fake',
    });
    expect(recipient).toEqual({ crossRegion: false });
  });

  it('stops on an aborted signal and on an empty pack', async () => {
    const port = createFakeBriefingPort();
    const pack = { ...buildFactPack(intentPackInput()).pack, facts: [] };
    const aborted = new AbortController();
    aborted.abort();
    const stopped = await port.generate({ ...base, lang: 'ko', pack, signal: aborted.signal });
    expect(stopped).toMatchObject({ ok: false, code: 'timeout' });
    const empty = await port.generate({
      ...base,
      lang: 'ko',
      pack,
      signal: new AbortController().signal,
    });
    expect(empty).toMatchObject({ ok: false, code: 'invalid-output' });
  });
});

describe('U33 port input (S4, BR335.8)', () => {
  it('passes the C54 fields, fixed instructions, the pack and the configured model id', async () => {
    const setup = briefingSetup({ model: { ...FAKE_MODEL_CONFIG, modelId: 'configured-model' } });
    const space = await setup.service.state(spaceScope, 'ko');
    const intent = await setup.service.state(intentScope, 'en');
    await setup.service.generate({
      scope: spaceScope,
      lang: 'ko',
      packHash: space.data.packHash,
      regenerate: false,
    });
    await setup.service.generate({
      scope: intentScope,
      lang: 'en',
      packHash: intent.data.packHash,
      regenerate: false,
    });
    await settle();
    const [a, b] = setup.port.calls;
    expect(Object.keys(a!).sort()).toEqual(
      [
        'modelId',
        'region',
        'profileName',
        'instructions',
        'pack',
        'outputSchema',
        'lang',
        'effort',
        'maxInputTokens',
        'maxOutputTokens',
        'timeoutMs',
        'signal',
      ].sort(),
    );
    expect(a!.instructions).toBe(b!.instructions);
    expect(a!.instructions).toBe(BRIEFING_INSTRUCTIONS);
    expect(a!.instructions.includes(a!.pack.scope.label)).toBe(false);
    expect(a!.pack.scope.kind).toBe('space');
    expect(b!.pack.scope.kind).toBe('intent');
    expect(a!.modelId).toBe('configured-model');
    const done = await setup.service.state(spaceScope, 'ko');
    expect(done.data.briefing?.model).toBe('configured-model');
  });
});
