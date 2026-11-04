// U4 index memory (NFR1.42, NFR1.44). Runs in the `memory` project (forks, --expose-gc): heap
// use is measured after forced collections and the smallest of three measurements is judged.
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { DecisionIndex, searchPoints } from '../../../../src/server/u4-decisions-time/index.ts';
import { synthTimeline, type SynthTimeline } from '../../fixtures/synth-timeline.ts';
import { indexSetup, type U4Setup } from '../../fixtures/u4-setup.ts';

const MB = 1024 * 1024;
const gc = (): void => {
  const collect = (globalThis as { gc?: () => void }).gc;
  if (!collect) throw new Error('run with --expose-gc (the memory test project)');
  collect();
  collect();
};

let synth: SynthTimeline;
let setup: U4Setup;
beforeAll(async () => {
  synth = synthTimeline();
  setup = await indexSetup(synth.snapshot);
  await setup.u3.directory.peopleView(); // U3's own index is not U4's memory
});
afterAll(() => setup.cleanup());

describe('U4 memory', () => {
  it('adds at most 60 MB for the whole event index at the design-limit scale (NFR1.42)', async () => {
    // One measurement: a new index (nothing of an earlier round alive), the whole index built
    // and held while the heap is measured.
    const measureOnce = async (): Promise<{ growth: number; points: number }> => {
      gc();
      const before = process.memoryUsage().heapUsed;
      const slot = await new DecisionIndex(setup.index.options).view();
      const full = slot.full();
      gc();
      const growth = process.memoryUsage().heapUsed - before;
      return { growth, points: full.points.length };
    };
    const growth: number[] = [];
    for (let round = 0; round < 3; round += 1) {
      const measured = await measureOnce();
      expect(measured.points).toBeGreaterThan(5_000);
      growth.push(measured.growth);
    }
    // The build really allocates (the measurement is not trivially zero) and stays in budget.
    expect(Math.min(...growth) / MB).toBeGreaterThan(1);
    expect(Math.min(...growth) / MB).toBeLessThan(60);
  });

  it('shares one event object between the intent detail and the search (NFR1.44)', async () => {
    const slot = await setup.index.view();
    const detail = slot.timeline(synth.largestIntentKey)!;
    const hit = searchPoints(slot.full(), { kind: 'RV' }).find(
      (e) => e.intentKey === synth.largestIntentKey,
    )!;
    expect(detail.events.includes(hit)).toBe(true);
    // The recorded text is the snapshot's own string, not a copy.
    const entry = synth.workspaces[0]!.spaces[0]!.intents[0]!.auditEntries!.find(
      (e) =>
        e.event === 'QUESTION_REPLIED' &&
        e.fields.Reply === detail.events.find((x) => x.letter === 'a')?.answerText,
    );
    expect(entry).toBeDefined();
    // Same string instance: the event keeps the snapshot's text without copying.
    const answer = detail.events.find((x) => x.letter === 'a')!.answerText;
    expect(Object.is(answer, entry!.fields.Reply)).toBe(true);
  });
});
