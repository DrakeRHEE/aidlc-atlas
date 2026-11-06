// U12 U4 door (C20, performance-design.md section 2): IndexSlot.scopeRuns / scopeEvents over
// the real U4 index and U3 people state (small real-shape audit fragments, made-up values).
import { afterEach, describe, expect, it } from 'vitest';
import { readFixture, sampleIntent } from '../../u4-decisions-time/fixtures/timeline-builder.ts';
import {
  indexSetup,
  sampleSnapshot,
  type U4Setup,
} from '../../u4-decisions-time/fixtures/u4-setup.ts';

const CLONE_A = 'c0ffee000012-0000feed12a1';
const CLONE_B = 'c0ffee000012-0000feed12b2';
const setups: U4Setup[] = [];
afterEach(() => {
  for (const s of setups.splice(0)) s.cleanup();
});

async function setup() {
  const one = await sampleIntent({
    dirName: '261101-one',
    audit: { [CLONE_A]: readFixture('per-question-summary.md') },
  });
  const two = await sampleIntent({
    dirName: '261102-two',
    audit: { [CLONE_A]: readFixture('ac-2-12-1.md'), [CLONE_B]: readFixture('written-answer.md') },
  });
  const records = { default: [one.record, two.record] };
  const s = await indexSetup(sampleSnapshot(records, { snapshotId: 'h1' }));
  setups.push(s);
  return { ...s, one, two, records };
}

describe('U12 U4 door: scopeRuns / scopeEvents (C20)', () => {
  it('joins the runs and events of every intent of the slot', async () => {
    const { index, one, two } = await setup();
    const slot = await index.view();
    const t1 = slot.timeline(one.intentKey)!;
    const t2 = slot.timeline(two.intentKey)!;
    expect(t1.runs.length + t2.runs.length).toBeGreaterThan(1);
    expect(slot.scopeRuns()).toEqual([...t1.runs, ...t2.runs]);
    expect(slot.scopeEvents()).toEqual([...t1.events, ...t2.events]);
    // The objects are the timelines' own, not copies (NFR1.26).
    expect(slot.scopeRuns()[0]).toBe(t1.runs[0]);
  });

  it('gives the same array on every call without keys (kept on the slot)', async () => {
    const { index } = await setup();
    const slot = await index.view();
    const runs = slot.scopeRuns();
    const events = slot.scopeEvents();
    expect(slot.scopeRuns()).toBe(runs);
    expect(slot.scopeEvents()).toBe(events);
    expect((await index.view()).scopeRuns()).toBe(runs);
  });

  it('filters by the given keys into a new array that is not kept', async () => {
    const { index, one, two } = await setup();
    const slot = await index.view();
    const onlyTwo = slot.scopeRuns([two.intentKey]);
    expect(onlyTwo).toEqual(slot.timeline(two.intentKey)!.runs);
    expect(onlyTwo.every((r) => r.intentKey === two.intentKey)).toBe(true);
    expect(slot.scopeRuns([two.intentKey])).not.toBe(onlyTwo);
    const events = slot.scopeEvents([one.intentKey]);
    expect(events).toEqual(slot.timeline(one.intentKey)!.events);
    // The kept whole-slot array is still the full one.
    expect(slot.scopeEvents().length).toBeGreaterThan(events.length);
  });

  it('gives new arrays from a new slot (new snapshot)', async () => {
    const { index, store, records } = await setup();
    const first = await index.view();
    const runs = first.scopeRuns();
    const events = first.scopeEvents();
    store.set(sampleSnapshot(records, { snapshotId: 'h2' }));
    const second = await index.view();
    expect(second).not.toBe(first);
    expect(second.scopeRuns()).not.toBe(runs);
    expect(second.scopeEvents()).not.toBe(events);
    expect(second.scopeRuns()).toEqual(runs);
  });

  it('skips unknown intent keys', async () => {
    const { index, one } = await setup();
    const slot = await index.view();
    expect(slot.scopeRuns(['github.com/demo-sample/shop/default/999999-none'])).toEqual([]);
    expect(slot.scopeEvents(['nope', one.intentKey])).toEqual(slot.timeline(one.intentKey)!.events);
    expect(slot.scopeRuns([])).toEqual([]);
  });
});
