// U11 BR87.2 / BR86.4 (AC5.3.1): the featured sample intent of demo/demo-guide.json, read like
// the app does (the fixed demo records through the real U2-U4 servers), opens demo scene 3 on
// a range where its first A point is drawn on its own - so the guide's highlight selector
// [data-testid="u4-graph-point"][data-letter="A"] finds it. If this fails, only the sample audit
// generator's spacing around that A may change (scripts/make-demo-audit.mjs), never the rule.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { DecisionEvent, StageRun } from '../../../src/shared/contracts/index.ts';
import { participationSegments } from '../../../src/shared/time-rules/index.ts';
import { applyRange, layoutFull } from '../../../src/web/u4-decisions-time/graph/layout.ts';
import { firstAFocus, firstAPoint } from '../../../src/web/u4-decisions-time/graph/viewport.ts';
import { SAMPLE_ROOT } from '../../u1-walking-skeleton/server/helpers/demo.ts';
import { call, demoSnapshot, enc } from '../../u3-hierarchy-people/fixtures/app.ts';
import { u4App, type U4App } from '../../u4-decisions-time/fixtures/u4-setup.ts';

const featured = (
  JSON.parse(readFileSync(join(SAMPLE_ROOT, 'demo-guide.json'), 'utf8')) as {
    featuredIntentKey: string;
  }
).featuredIntentKey;

let app: U4App;
beforeAll(async () => {
  app = await u4App(await demoSnapshot());
});
afterAll(async () => {
  await app.cleanup();
});

describe('featured sample intent and demo scene 3 (BR87.2)', () => {
  it('opens a first-A range where the first A point is not in a cluster', async () => {
    const base = `/api/v1/intents/${enc(featured)}`;
    const stages = await call(app.app, 'GET', `${base}/stages`);
    const events = await call(app.app, 'GET', `${base}/events`);
    expect([stages.status, events.status]).toEqual([200, 200]);
    const runs = stages.body.data as StageRun[];
    const all = events.body.data as DecisionEvent[];
    const now = Date.parse('2026-11-04T00:00:00Z');
    const full = layoutFull({
      events: all.filter((e) => e.letter !== null),
      allEvents: all,
      segments: participationSegments(runs, all, now),
      runs,
      width: 1000,
      now,
    });
    const target = firstAPoint(full);
    expect(target).not.toBeNull();
    const layout = applyRange(full, firstAFocus(full));
    expect(layout.markOf.get(target!.eventId)?.kind).toBe('point');
  });
});
