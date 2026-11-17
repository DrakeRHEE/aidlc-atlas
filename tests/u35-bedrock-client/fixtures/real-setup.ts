// U35 service setup over the U33 test doors in real mode (reliability-design.md RD-6, OD-1): the
// briefing service with a `real` part - a scripted real-mode port that answers a usage of the
// design's usual call (8,000 in, 5,000 out) and records every call, and a settings copy a test can
// change - beside the U33 sample-mode test port. Every value is made up.
import type { BriefingGenerateResult } from '../../../src/server/u11-briefing/briefing/port.ts';
import { fakeOutputOf } from '../../../src/server/u11-briefing/briefing/fake-port.ts';
import { FAKE_MODEL_CONFIG } from '../../../src/server/u11-briefing/briefing/port.ts';
import { BriefingService } from '../../../src/server/u11-briefing/briefing/service.ts';
import {
  DEFAULT_BRIEFING_SETTINGS,
  type BriefingSettingsValue,
} from '../../../src/server/u11-briefing/briefing/settings-rules.ts';
import type { DataMode } from '../../../src/shared/contracts/index.ts';
import { memoryLogger } from '../../u1-walking-skeleton/server/helpers/log.ts';
import {
  briefingDoors,
  briefingSnapshot,
  fakeClock,
  SAMPLE_AS_OF,
  testPort,
} from '../../u33-briefing-thread/fixtures/briefing-doors.ts';
import { mutableStore } from '../../u3-hierarchy-people/fixtures/snapshot-builder.ts';
import type { BriefingGenerateInput } from '../../../src/server/u11-briefing/briefing/port.ts';

export const SAMPLE = 'SAMPLE-RECORD-TEXT-7f3a';
export const USUAL_USAGE = { inputTokens: 8_000, outputTokens: 5_000 } as const;

export type RealScript =
  | { readonly kind: 'ok' }
  | { readonly kind: 'fail'; readonly usage?: { inputTokens: number; outputTokens: number } }
  | { readonly kind: 'throw' }
  | { readonly kind: 'wait'; readonly until: Promise<void> };

/** The real-mode port of the tests: a valid output with the usual usage unless scripted. */
export function realTestPort(script: RealScript[] = []) {
  const calls: BriefingGenerateInput[] = [];
  return {
    calls,
    script,
    closed: 0,
    async generate(input: BriefingGenerateInput): Promise<BriefingGenerateResult> {
      calls.push(input);
      const next = script.shift() ?? { kind: 'ok' };
      if (next.kind === 'throw') {
        throw Object.assign(new Error(`${SAMPLE} upstream said`), { name: `Bad ${SAMPLE}` });
      }
      if (next.kind === 'fail') {
        return {
          ok: false,
          code: 'refusal',
          errorName: `Refused${SAMPLE.replace(/-/g, '')}`,
          ...(next.usage === undefined ? {} : { usage: next.usage }),
        };
      }
      if (next.kind === 'wait') await next.until;
      return {
        ok: true,
        output: fakeOutputOf(input.pack, input.lang),
        usage: USUAL_USAGE,
        stopReason: 'end_turn',
      };
    },
    async describeRecipient() {
      return { crossRegion: false };
    },
    close() {
      this.closed += 1;
    },
  };
}

export function realSetup(
  options: {
    dataMode?: DataMode;
    enabled?: (mode: DataMode) => boolean;
    settings?: Partial<BriefingSettingsValue>;
    script?: RealScript[];
  } = {},
) {
  const store = mutableStore(briefingSnapshot({ dataMode: options.dataMode ?? 'real' }));
  const log = memoryLogger('debug');
  const { doors } = briefingDoors(store);
  const sample = testPort();
  const real = realTestPort(options.script);
  let settings: BriefingSettingsValue = {
    ...DEFAULT_BRIEFING_SETTINGS,
    profileName: 'atlas-test',
    ...options.settings,
  };
  const clock = fakeClock();
  const service = new BriefingService({
    store,
    doors,
    sampleAsOf: Promise.resolve(SAMPLE_AS_OF),
    port: sample,
    model: FAKE_MODEL_CONFIG,
    real: { port: real, settings: { current: () => settings } },
    enabledFor: options.enabled ?? (() => true),
    disk: null,
    logger: log.logger,
    clock,
  });
  return {
    store,
    service,
    sample,
    real,
    log,
    clock,
    setSettings(change: Partial<BriefingSettingsValue>) {
      settings = { ...settings, ...change };
    },
  };
}
