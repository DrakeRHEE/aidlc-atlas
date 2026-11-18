// U33 code review fixes (review-01 R-03 - R-06; scalability-design.md section 3, security-design.md
// SC-7, reliability-design.md sections 2 and 5): the real memory slot keeps 200 entries with the
// disk off; a data mode that turns real during the material awaits answers off and calls no
// model (GET and POST); a start-up loading that fails unexpectedly turns the disk off and the
// service answers from memory; a POST that reaches registration after close() starts no job.
// Made-up values.
import { describe, expect, it } from 'vitest';
import type { DataMode } from '../../../src/shared/contracts/index.ts';
import {
  BRIEFING_MAX_ITEMS,
  type BriefingDiskCache,
} from '../../../src/server/u11-briefing/briefing/service.ts';
import {
  briefingSetup,
  briefingSnapshot,
  intentScope,
  OPEN,
  settle,
  spaceScope,
} from '../fixtures/briefing-doors.ts';

const real = () => briefingSnapshot({ dataMode: 'real' });
/** U36: U33's fakeBriefingPolicy(true) is gone; its answer was on for sample data only. */
const sampleOnly = (dataMode: DataMode) => dataMode === 'demo';
const body = (packHash: string) => ({
  scope: spaceScope,
  lang: 'ko' as const,
  packHash,
  regenerate: false,
});

describe('U33 review fixes (R-03 - R-06)', () => {
  it('keeps the real memory slot at 200 entries when the disk is off (R-03)', async () => {
    const waits: Record<string, number> = { [OPEN]: 0 };
    const setup = briefingSetup({ snapshot: real(), disk: null, waitHours: waits });
    for (let i = 0; i <= BRIEFING_MAX_ITEMS; i += 1) {
      waits[OPEN] = i + 1;
      const { packHash } = (await setup.service.state(intentScope, 'ko')).data;
      await setup.service.generate({ scope: intentScope, lang: 'ko', packHash, regenerate: false });
      await settle();
      setup.clock.advance(1_000);
    }
    expect(setup.port.calls).toHaveLength(BRIEFING_MAX_ITEMS + 1);
    expect(setup.service.entryCount('real')).toBe(BRIEFING_MAX_ITEMS);
  });

  it('answers off and calls no model when the mode turns real during the awaits (R-04)', async () => {
    let release: () => void = () => undefined;
    let gate = new Promise<void>((resolve) => (release = resolve));
    const options = {
      enabled: sampleOnly,
      get gate() {
        return gate;
      },
    };
    const open = briefingSetup({ enabled: sampleOnly });
    const { packHash } = (await open.service.state(spaceScope, 'ko')).data;
    const setup = briefingSetup(options);
    const posted = setup.service.generate(body(packHash));
    await settle();
    setup.store.set(real());
    release();
    expect((await posted).data.state).toBe('off');
    gate = new Promise<void>((resolve) => (release = resolve));
    setup.store.set(briefingSnapshot());
    const asked = setup.service.state(spaceScope, 'ko');
    await settle();
    setup.store.set(real());
    release();
    expect((await asked).data.state).toBe('off');
    await settle();
    expect(setup.port.calls).toHaveLength(0);
    expect(setup.service.runningJobs).toBe(0);
  });

  it('goes on memory only after a loading that fails unexpectedly (R-05)', async () => {
    let writes = 0;
    const throwing: BriefingDiskCache = {
      enabled: () => {
        throw new Error('unexpected');
      },
      list: async () => [],
      load: async () => ({ kind: 'none' }),
      write: async () => {
        writes += 1;
        return 'written';
      },
      remove: async () => undefined,
      sweepTemp: async () => 0,
    };
    const setup = briefingSetup({ snapshot: real(), disk: throwing });
    await expect(setup.service.startLoading()).resolves.toBeUndefined();
    const { packHash } = (await setup.service.state(spaceScope, 'ko')).data;
    await setup.service.generate({ scope: spaceScope, lang: 'ko', packHash, regenerate: false });
    await settle();
    await setup.service.idle();
    expect((await setup.service.state(spaceScope, 'ko')).data.state).toBe('done');
    expect(writes).toBe(0);
    const reasons = setup.log
      .lines()
      .filter((l) => l.event === 'briefing-cache-discarded')
      .map((l) => l.reason);
    expect(reasons).toEqual(['unreadable']);
  });

  it('starts no job for a POST that reaches registration after close() (R-06)', async () => {
    let release: () => void = () => undefined;
    const gate = new Promise<void>((resolve) => (release = resolve));
    const open = briefingSetup();
    const { packHash } = (await open.service.state(spaceScope, 'ko')).data;
    const setup = briefingSetup({ gate });
    const posted = setup.service.generate(body(packHash));
    await settle();
    await setup.service.close();
    release();
    expect((await posted).data.state).toBe('off');
    await settle();
    expect(setup.port.calls).toHaveLength(0);
    expect(setup.service.runningJobs).toBe(0);
    expect(setup.clock.pending()).toBe(0);
  });
});
