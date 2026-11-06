// U14 progress scale (NFR1.51, performance-design.md section 7): GET /intents/progress over the
// U3 design-limit world (2,000 made-up intents, synth-directory.ts) with 30 checklist lines per
// intent (SKIP and S mixed in). The U3 directory is built by a /intents/facets warm-up first;
// then the first progress request (the lookup table is built) and, after one more warm-up, the
// median of five 50-key requests. Built in memory only. Limits double when CI=true.
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { StageChecklistItem } from '../../../src/shared/contracts/index.ts';
import { lookupBuilds } from '../../../src/server/u3-hierarchy-people/directory/progress.ts';
import { call, enc, u3App, type U3App } from '../../u3-hierarchy-people/fixtures/app.ts';
import { snapshotOf } from '../../u3-hierarchy-people/fixtures/snapshot-builder.ts';
import { synthDirectory } from '../../u3-hierarchy-people/fixtures/synth-directory.ts';

const ALLOW = process.env.CI === 'true' ? 2 : 1;
const LINES = 30;

let server: U3App;
let keys: string[];

/** 30 lines: every 7th SKIP, every 11th marked S, the first two thirds done. */
function checklist(seed: number): StageChecklistItem[] {
  return Array.from({ length: LINES }, (_, i) => ({
    stage: `stage-${i}`,
    mark: (i + seed) % 11 === 0 ? 'S' : i < 20 ? 'x' : ' ',
    mode: (i + seed) % 7 === 0 ? 'SKIP' : 'EXECUTE',
    phase: i < 10 ? 'inception' : 'construction',
  }));
}

beforeAll(async () => {
  const synth = synthDirectory();
  let n = 0;
  const workspaces = synth.workspaces.map((ws) => ({
    ...ws,
    spaces: ws.spaces.map((space) => ({
      ...space,
      intents: space.intents.map((record) => ({ ...record, stageChecklist: checklist((n += 1)) })),
    })),
  }));
  const snapshot = snapshotOf(workspaces, { snapshotId: 'u14-progress-scale' });
  server = await u3App({ snapshot });
  const listed = await call(server.app, 'GET', '/api/v1/intents/facets');
  expect(listed.status).toBe(200);
  keys = snapshot.intents
    .filter((i) => i.status === 'complete')
    .slice(0, 50)
    .map((i) => i.intentKey);
  expect(keys).toHaveLength(50);
  process.stdout.write(
    `U14 scale: intents ${snapshot.intents.length}, checklist lines ${snapshot.intents.length * LINES}\n`,
  );
}, 180_000);
afterAll(async () => {
  await server.cleanup();
});

const url = () => `/api/v1/intents/progress?keys=${keys.map(enc).join(',')}`;

describe('U14 /intents/progress at 2,000 intents (NFR1.51)', () => {
  it('answers the first request, which builds the lookup table, within 200 ms', async () => {
    const before = lookupBuilds.count;
    const started = performance.now();
    const res = await call(server.app, 'GET', url());
    const ms = performance.now() - started;
    expect(res.status).toBe(200);
    expect(res.body.data).toHaveLength(50);
    expect(lookupBuilds.count - before).toBe(1);
    process.stdout.write(
      `U14 scale first request: ${ms.toFixed(1)} ms (limit ${200 * ALLOW} ms)\n`,
    );
    expect(ms).toBeLessThanOrEqual(200 * ALLOW);
  }, 60_000);

  it('answers a 50-key request within 50 ms (warm-up 1 + median of 5)', async () => {
    const timed: number[] = [];
    const before = lookupBuilds.count;
    for (let i = 0; i < 6; i += 1) {
      const started = performance.now();
      const res = await call(server.app, 'GET', url());
      const ms = performance.now() - started;
      expect(res.status).toBe(200);
      if (i > 0) timed.push(ms);
    }
    timed.sort((a, b) => a - b);
    const median = timed[2]!;
    expect(lookupBuilds.count - before).toBe(0);
    process.stdout.write(
      `U14 scale 50 keys: median ${median.toFixed(1)} ms (limit ${50 * ALLOW} ms)\n`,
    );
    expect(median).toBeLessThanOrEqual(50 * ALLOW);
  }, 60_000);
});
