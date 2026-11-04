// U4 API through Fastify inject (C5 + outputs, totals; NFR2.26, NFR9.8, NFR6.40).
import { afterEach, describe, expect, it } from 'vitest';
import { DECISIONS_REQUIRED_FIELDS } from '../../../src/shared/contracts/index.ts';
import { call, enc } from '../../u3-hierarchy-people/fixtures/app.ts';
import { readFixture, row, sampleIntent } from '../fixtures/timeline-builder.ts';
import { sampleSnapshot, u4App, type U4App } from '../fixtures/u4-setup.ts';

const CLONE_A = 'c0ffee000001-0000feed00a1';
const CLONE_B = 'c0ffee000001-0000feed00b2';
const apps: U4App[] = [];
afterEach(async () => {
  for (const a of apps.splice(0)) await a.cleanup();
});

async function app() {
  const one = await sampleIntent({
    dirName: '260501-one',
    audit: { [CLONE_A]: readFixture('per-question-summary.md') },
    checklist: [row('user-stories', 'x', 'inception')],
    stageOutputs: [
      {
        stage: 'user-stories',
        unit: null,
        path: 'aidlc/spaces/default/intents/260501-one/inception/user-stories/stories.md',
        name: 'stories.md',
      },
    ],
  });
  const two = await sampleIntent({
    dirName: '260502-two',
    audit: {
      [CLONE_A]: readFixture('construction-units.md'),
      [CLONE_B]: readFixture('dispositions.md'),
    },
  });
  const server = await u4App(sampleSnapshot({ default: [one.record, two.record] }));
  apps.push(server);
  return { server, one, two };
}

const hasFields = (item: unknown, fields: readonly string[]) =>
  fields.filter((f) => !Object.hasOwn(item as object, f));

describe('U4 routes', () => {
  it('answers stages, events and outputs with every contract field (C5, NFR9.8)', async () => {
    const { server, one, two } = await app();
    const stages = await call(server.app, 'GET', `/api/v1/intents/${enc(one.intentKey)}/stages`);
    expect(stages.status).toBe(200);
    for (const run of stages.body.data as unknown[]) {
      expect(hasFields(run, DECISIONS_REQUIRED_FIELDS.StageRun)).toEqual([]);
    }
    expect(stages.body.meta).toMatchObject({
      hasAudit: true,
      checklist: [{ stage: 'user-stories', mark: 'x' }],
    });
    const events = await call(server.app, 'GET', `/api/v1/intents/${enc(two.intentKey)}/events`);
    expect((events.body.data as unknown[]).length).toBeGreaterThan(10);
    for (const e of events.body.data as unknown[]) {
      expect(hasFields(e, DECISIONS_REQUIRED_FIELDS.DecisionEvent)).toEqual([]);
    }
    expect(events.body.meta).toMatchObject({ unplacedEvents: 0, brokenDispositions: 1 });
    const outputs = await call(server.app, 'GET', `/api/v1/intents/${enc(one.intentKey)}/outputs`);
    expect(hasFields(outputs.body.data, DECISIONS_REQUIRED_FIELDS.IntentOutputs)).toEqual([]);
    expect(outputs.body.data).toMatchObject({ documents: 1, units: null, codeChanges: null });
  });

  it('filters events by stage, unit and person', async () => {
    const { server, two } = await app();
    const url = (q: string) => `/api/v1/intents/${enc(two.intentKey)}/events?${q}`;
    const byUnit = await call(server.app, 'GET', url('stage=code-generation&unit=u2-sample'));
    expect((byUnit.body.data as Array<{ subkind: string }>).map((e) => e.subkind)).toEqual([
      'autonomous',
    ]);
    const byPerson = await call(server.app, 'GET', url(`personId=${enc(`unresolved:${CLONE_B}`)}`));
    const people = new Set(
      (byPerson.body.data as Array<{ cloneId: string }>).map((e) => e.cloneId),
    );
    expect([...people]).toEqual([CLONE_B]);
  });

  it('answers 404 for an intent that is not in the snapshot, without echoing the key', async () => {
    const { server } = await app();
    const key = 'github.com/demo-sample/shop/default/999999-missing-secret';
    for (const path of ['stages', 'events', 'outputs', 'outputs/content?path=x.md']) {
      const res = await call(server.app, 'GET', `/api/v1/intents/${enc(key)}/${path}`);
      expect(res.status, path).toBe(404);
      expect(res.text).not.toContain('missing-secret');
    }
    const totals = await call(server.app, 'GET', `/api/v1/decisions/totals?intentKey=${enc(key)}`);
    expect(totals.status).toBe(404);
  });

  it('refuses bad search input with field reasons and never echoes q (NFR2.26)', async () => {
    const { server } = await app();
    const secret = `secret-${'x'.repeat(200)}`;
    const cases: Array<[string, string]> = [
      [`q=${enc(secret)}`, '/q'],
      ['from=2026-13-40', 'from'],
      ['from=2026-05-03&to=2026-05-01', 'from'],
      ['page=0', '/page'],
      ['kind=X', '/kind'],
      [`stage=${'s'.repeat(4097)}`, '/stage'],
    ];
    for (const [query, field] of cases) {
      const res = await call(server.app, 'GET', `/api/v1/decisions/search?${query}`);
      expect(res.status, query).toBe(400);
      const fields = (res.body.error?.details as { fields: Array<{ field: string }> }).fields;
      expect(
        fields.map((f) => f.field),
        query,
      ).toContain(field);
      expect(res.text).not.toContain('secret-');
      expect(res.text).not.toContain('2026-13-40');
    }
    const ok = await call(server.app, 'GET', `/api/v1/decisions/search?q=${enc('(a+)+$')}`);
    expect(ok.status).toBe(200);
  });

  it('sums totals per scope and lists recent decisions with their context (BR33.1, BR33.4)', async () => {
    const { server, one, two } = await app();
    const all = await call(server.app, 'GET', '/api/v1/decisions/totals');
    expect(hasFields(all.body.data, DECISIONS_REQUIRED_FIELDS.Totals)).toEqual([]);
    const perIntent = await call(
      server.app,
      'GET',
      `/api/v1/decisions/totals?spaceKey=${enc('github.com/demo-sample/shop/default')}&perIntent=true`,
    );
    const list = perIntent.body.data as Array<{ intentKey: string; humanDecisions: number }>;
    expect(list.map((i) => i.intentKey).sort()).toEqual([one.intentKey, two.intentKey].sort());
    const sum = list.reduce((n, i) => n + i.humanDecisions, 0);
    expect((all.body.data as { humanDecisions: number }).humanDecisions).toBe(sum);
    const single = await call(
      server.app,
      'GET',
      `/api/v1/decisions/totals?intentKey=${enc(one.intentKey)}`,
    );
    expect(single.body.data).toMatchObject({ humanDecisions: 5, aiReviews: 1 });
    const two_scopes = await call(
      server.app,
      'GET',
      `/api/v1/decisions/totals?intentKey=${enc(one.intentKey)}&orgKey=x`,
    );
    expect(two_scopes.status).toBe(400);
    const recent = await call(server.app, 'GET', '/api/v1/decisions/recent?limit=2');
    const hits = recent.body.data as Array<{ context: { intentLabel: string; spaceName: string } }>;
    expect(hits).toHaveLength(2);
    for (const h of hits) expect(hasFields(h, DECISIONS_REQUIRED_FIELDS.DecisionHit)).toEqual([]);
    expect(hits[0]!.context.spaceName).toBe('default');
    const search = await call(server.app, 'GET', '/api/v1/decisions/search?kind=RV');
    expect(search.body.meta).toMatchObject({ page: { page: 1, pageSize: 20, total: 3 } });
  });

  it('sends JSON with nosniff, and no-store where record text or people are in the answer', async () => {
    const { server, one } = await app();
    const key = enc(one.intentKey);
    for (const url of [
      `/api/v1/intents/${key}/events`,
      '/api/v1/decisions/search?q=a',
      '/api/v1/decisions/recent',
    ]) {
      const res = await call(server.app, 'GET', url);
      expect(res.headers['cache-control'], url).toBe('no-store');
      expect(res.headers['x-content-type-options'], url).toBe('nosniff');
      expect(String(res.headers['content-type']), url).toContain('application/json');
    }
  });
});
