// U32 sample-mode API over the real demo workspaces (AC1.4.1, AC1.4.2; security-design.md S6;
// BR323.1, BR328.1): the real U3, U4, U5 and U9 doors over the demo snapshot (this repository's
// own records left out, so the numbers are fixed), the real U32 service with the demo guide's
// reference instant and the real route. The orders team shows its open approval gate and its
// one "결정 필요" row (title and place only); no person of the mapping table appears anywhere.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { FastifyInstance } from 'fastify';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createApp } from '../../../src/server/http/app.ts';
import { createU3 } from '../../../src/server/u3-hierarchy-people/register.ts';
import { createU4 } from '../../../src/server/u4-decisions-time/register.ts';
import { createU5 } from '../../../src/server/u5-cost/register.ts';
import { loadAnomalyAsOf } from '../../../src/server/u7-demo/index.ts';
import { createU9, type U9Unit } from '../../../src/server/u9-traceability/register.ts';
import { AnomalyService, anomalyRoutes } from '../../../src/server/u11-briefing/index.ts';
import { APP_ROOT } from '../../u1-walking-skeleton/server/helpers/demo.ts';
import { demoSnapshot } from '../../u3-hierarchy-people/fixtures/app.ts';
import {
  openSettingsDouble,
  type SettingsDouble,
} from '../../u3-hierarchy-people/fixtures/settings-double.ts';
import { mutableStore } from '../../u3-hierarchy-people/fixtures/snapshot-builder.ts';
import { call } from '../fixtures/anomaly-doors.ts';

const ORDERS_SPACE = 'github.com/demo-platform/orders/default';
const CHECKOUT = `${ORDERS_SPACE}/261015-checkout-redesign`;
const PATH = '/api/v1/anomalies';

let app: FastifyInstance;
let u9: U9Unit;
let double: SettingsDouble;

beforeAll(async () => {
  const snapshot = await demoSnapshot('demo');
  double = await openSettingsDouble({ dataMode: 'demo', level: 'info' });
  const store = mutableStore(snapshot);
  const logger = double.log.logger;
  const u3 = createU3({ store, settings: double.settings, appRoot: APP_ROOT, logger });
  const u4 = createU4({ store, directory: u3.directory, logger, timeZone: 'UTC' });
  const u5 = createU5({ store, directory: u3.directory, logger, timeZone: 'UTC' });
  u9 = createU9({ store, directory: u3.directory, logger });
  const anomalies = new AnomalyService({
    store,
    directory: u3.directory,
    decisions: u4.runtime.index,
    cost: u5.ledger,
    trace: u9.index,
    sampleAsOf: loadAnomalyAsOf(APP_ROOT, logger),
    logger,
  });
  app = await createApp({
    port: 4790,
    logger,
    routes: [{ plugin: anomalyRoutes, options: { anomalies } }],
  });
}, 60_000);

afterAll(async () => {
  await app.close();
  await u9.close();
  double.cleanup();
});

describe('U32 sample-mode API (AC1.4.1, AC1.4.2, S6)', () => {
  it('shows the orders team its open gate and its one deferred decision, title and place only', async () => {
    const answer = await call(app, `${PATH}?spaceKey=${encodeURIComponent(ORDERS_SPACE)}`);
    expect(answer.status).toBe(200);
    const items = answer.body.data!.items;
    // The gate (open since 2026-10-15, about 469 hours before 2026-11-04) and the backlog row.
    expect(items.map((a) => `${a.kind}:${a.severity}`)).toEqual([
      'decision-pending:high',
      'decision-pending:medium',
    ]);
    expect(answer.body.data!.total).toBe(2);
    const row = items.find(
      (a) => (a.origin as { kind?: string } | undefined)?.kind === 'deferred-backlog',
    );
    expect(row).toMatchObject({
      target: { kind: 'space', key: ORDERS_SPACE, label: '내보내기 파일 보관 기간' },
      origin: {
        kind: 'deferred-backlog',
        location: 'aidlc/spaces/default/knowledge/aidlc-shared/deferred-backlog.md#9',
      },
      detailPath: `/spaces/${encodeURIComponent(ORDERS_SPACE)}`,
    });
    // The made-up note cell never reaches the answer (AC1.4.2), and there is no decision button.
    expect(answer.text).not.toContain('메모 칸 표본');
    expect(answer.text).not.toContain('지어낸 설명');
    for (const item of items) expect(Object.keys(item)).not.toContain('actions');
  });

  it('shows the approval gate of checkout-redesign as decision-pending (AC1.4.1)', async () => {
    const answer = await call(app, `${PATH}?intentKey=${encodeURIComponent(CHECKOUT)}`);
    const gate = answer.body.data!.items.find((a) => a.kind === 'decision-pending');
    expect(gate).toMatchObject({
      target: { kind: 'stage', key: `${CHECKOUT}#requirements-analysis`, intentKey: CHECKOUT },
      origin: {
        kind: 'approval-gate',
        location: 'aidlc/spaces/default/intents/261015-checkout-redesign/aidlc-state.md',
      },
    });
    expect(answer.body.data!.scope).toEqual({
      kind: 'intent',
      key: CHECKOUT,
      label: 'checkout-redesign',
    });
  });

  it('names no person of the mapping table and builds no person target (S6)', async () => {
    const org = await call(app, PATH);
    expect(org.status).toBe(200);
    const mapping = JSON.parse(
      readFileSync(join(APP_ROOT, 'demo', 'people-mapping.json'), 'utf8'),
    ) as {
      people: { displayName: string; emails: string[] }[];
    };
    for (const person of mapping.people) {
      expect(org.text).not.toContain(person.displayName);
      for (const email of person.emails) expect(org.text).not.toContain(email);
    }
    for (const item of org.body.data!.items) {
      expect(['space', 'intent', 'stage']).toContain((item.target as { kind: string }).kind);
    }
    expect(org.body.data!.total).toBe(org.body.data!.items.length);
    // The fixed demo workspaces (BR323.1): four stage dwells, one gate, three unnamed approvals
    // and one backlog row; the broken sample plugin is not a workspace read problem.
    expect(org.body.data).toMatchObject({
      total: 9,
      counts: { high: 4, medium: 5, low: 0 },
      readState: 'complete',
    });
  });
});
