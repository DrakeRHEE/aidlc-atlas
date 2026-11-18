// U36 what counts (BR366.3, BR367.2; security-design.md SD-2; NFR10.362, NFR10.363): in the
// simulation every result of a call that went out counts once - success, refusal, timeout, invalid
// output, a thrown error and a credentials answer with a server error name; in real mode over the
// real SDK with an injected request handler (no socket, made-up AWS files) a success and a server
// rejection (UnrecognizedClientException) count and the body carries max_tokens 16,000, while a
// profile that gives no credentials (BriefingCredentialsError, no request made) and a client that
// does not load (BriefingClientLoadError) leave the ledger as it was. Every value is made up.
import { installNoNetwork } from '../../u35-bedrock-client/fixtures/no-network.ts';
installNoNetwork();

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { BriefingLang } from '../../../src/shared/contracts/index.ts';
import { createBedrockPort } from '../../../src/server/u11-briefing/briefing/bedrock-client.ts';
import { createRealBriefingPort } from '../../../src/server/u11-briefing/briefing/real-port.ts';
import type { BriefingScopeQuery } from '../../../src/server/u11-briefing/briefing/service.ts';
import {
  DONE,
  intentScope,
  settle,
  spaceScope,
  testPort,
} from '../../u33-briefing-thread/fixtures/briefing-doors.ts';
import { FAKE, setUpAwsEnv, type AwsEnv } from '../../u35-bedrock-client/fixtures/aws-env.ts';
import { captureHandler, modelAnswer } from '../../u35-bedrock-client/fixtures/capture-handler.ts';
import { consentOf, controlledSetup, type ControlledSetup } from '../fixtures/controls-setup.ts';

const KEYS: Array<[BriefingScopeQuery, BriefingLang]> = [
  [spaceScope, 'ko'],
  [spaceScope, 'en'],
  [intentScope, 'ko'],
  [intentScope, 'en'],
  [{ kind: 'intent', key: DONE }, 'ko'],
  [{ kind: 'intent', key: DONE }, 'en'],
];

async function once(s: ControlledSetup, [scope, lang]: [BriefingScopeQuery, BriefingLang]) {
  const { packHash } = (await s.service.state(scope, lang)).data;
  const answer = await s.service.generate({ scope, lang, packHash, regenerate: false });
  await settle(15);
  // The real SDK reads the made-up AWS files: wait for the job's end and the ledger's write.
  await vi.waitFor(async () => {
    expect(s.service.runningJobs).toBe(0);
  });
  await settle(15);
  return { answer, state: (await s.service.state(scope, lang)).data };
}

describe('U36 sent calls count once (BR366.3 (a))', () => {
  it('counts success, refusal, timeout, invalid output, a thrown error and a server credentials name', async () => {
    const port = testPort([
      { kind: 'output' },
      { kind: 'fail', code: 'refusal' },
      { kind: 'fail', code: 'timeout' },
      { kind: 'output', output: { leaked: 'x' } },
      { kind: 'throw' },
      { kind: 'fail', code: 'credentials' },
    ]);
    const s = await controlledSetup({ port });
    const codes: Array<string | null> = [];
    for (const [i, key] of KEYS.entries()) {
      const { answer, state } = await once(s, key);
      expect([answer.status, s.ledger.size]).toEqual([202, i + 1]);
      codes.push(state.outcome?.code ?? state.state);
    }
    expect(codes).toEqual([
      'done',
      'refusal',
      'timeout',
      'invalid-output',
      'service-error',
      'credentials',
    ]);
  });
});

describe('U36 real SDK with an injected handler (SD-2, BR367.2)', () => {
  let env: AwsEnv;
  beforeEach(() => {
    env = setUpAwsEnv();
  });
  afterEach(() => env.restore());

  const settings = { profileName: FAKE.profile, region: 'eu-west-3' };

  it('counts a success and a server rejection, with max_tokens 16,000 in the body', async () => {
    const capture = captureHandler([
      { kind: 'answer', body: modelAnswer({ summary: { text: 'x', factIds: ['f-1'] } }) },
      { kind: 'error', status: 403, type: 'UnrecognizedClientException', message: 'made up no' },
    ]);
    const realPort = createRealBriefingPort(async () => ({
      createBedrockPort: () => createBedrockPort({ requestHandler: capture.handler }),
    }));
    const s = await controlledSetup({ mode: 'real', settings, realPort });
    await once(s, KEYS[0]!);
    expect([capture.requests.length, s.ledger.size]).toEqual([1, 1]);
    const body = JSON.parse(capture.requests[0]!.body) as { max_tokens: number };
    expect(body.max_tokens).toBe(16_000);
    const rejected = await once(s, KEYS[1]!);
    expect([rejected.state.outcome?.code, capture.requests.length, s.ledger.size]).toEqual([
      'credentials',
      2,
      2,
    ]);
    realPort.close?.();
  });

  it('takes back a profile without credentials and a client that did not load (not sent)', async () => {
    const capture = captureHandler([{ kind: 'answer', body: modelAnswer({}) }]);
    const realPort = createRealBriefingPort(async () => ({
      createBedrockPort: () => createBedrockPort({ requestHandler: capture.handler }),
    }));
    const missing = { ...settings, profileName: 'atlas-missing-profile' };
    const s = await controlledSetup({ mode: 'real', settings: missing, realPort });
    s.setControls({ consent: consentOf(s.settings()) });
    const noCredentials = await once(s, KEYS[0]!);
    expect([noCredentials.state.outcome?.code, capture.requests.length, s.ledger.size]).toEqual([
      'credentials',
      0,
      0,
    ]);
    const broken = createRealBriefingPort(async () => {
      throw new Error('made-up load failure');
    });
    const t = await controlledSetup({ mode: 'real', settings, realPort: broken });
    const notLoaded = await once(t, KEYS[0]!);
    expect([notLoaded.state.outcome?.code, t.ledger.size]).toEqual(['service-error', 0]);
    expect(t.sections.raws.get('briefing-usage')?.sentAt).toEqual([]);
    realPort.close?.();
  });
});
