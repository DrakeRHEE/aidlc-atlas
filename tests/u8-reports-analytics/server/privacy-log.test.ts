// U8 log lines (NFR6.69, NFR6.70): report-built and report-slow with kind, ms, intents and
// cached only; report-invalid-input with the field only; report-retry-exhausted with the kind
// only. No period value, time zone, organization, project or space name, rule text or person
// reaches the log.
import { describe, expect, it } from 'vitest';
import { alphaSnapshot, call, intentRecord, u8Double, u8DoubleApp } from '../fixtures/u8-setup.ts';

/** The keys each U8 event may carry (plus pino's own level, time, pid, hostname, msg). */
const ALLOWED: Readonly<Record<string, readonly string[]>> = {
  'report-built': ['event', 'kind', 'ms', 'intents', 'cached'],
  'report-slow': ['event', 'kind', 'ms', 'intents', 'cached'],
  'report-invalid-input': ['event', 'field'],
  'report-retry-exhausted': ['event', 'kind'],
};
const PINO = new Set(['level', 'time', 'pid', 'hostname', 'msg']);

const RULE = 'ALWAYS keep the confidential ledger offline';
const ORG = 'zelda-secret-org';

function setup(snapshotIdOf?: () => string) {
  const snapshot = alphaSnapshot([intentRecord({ slug: 'hidden-ledger-export' })], {
    rules: [
      { file: 'project', phase: null, heading: 'Corrections', text: RULE, learnedAt: '2026-10-02' },
    ],
  });
  return u8Double(snapshot, {
    timeZone: 'Asia/Seoul',
    projects: [
      {
        projectKey: 'github.com/demo-real/alpha',
        label: 'alpha-confidential',
        orgKey: `github.com/${ORG}`,
        orgName: ORG,
        sources: [],
      },
    ],
    ...(snapshotIdOf ? { snapshotIdOf } : {}),
  });
}

describe('U8 log privacy', () => {
  it('logs only the allowed keys for every outcome (NFR6.69, NFR6.70)', async () => {
    const ok = setup();
    const app = await u8DoubleApp(ok);
    await call(app, '/api/v1/reports/summary?from=2026-10-01&to=2026-10-31');
    for (const kind of ['bottleneck', 'quality', 'org-comparison', 'rule-spread']) {
      await call(app, `/api/v1/analytics/${kind}`);
      await call(app, `/api/v1/analytics/${kind}`);
    }
    await call(app, '/api/v1/reports/summary?from=2026-10-31&to=2026-10-01');
    await call(app, '/api/v1/reports/summary?timeZone=Europe%2FBerlin');
    const busy = setup(() => 'other');
    await call(await u8DoubleApp(busy), '/api/v1/analytics/quality');
    const lines = [...ok.log.lines(), ...busy.log.lines()].filter(
      (l) => typeof l.event === 'string' && String(l.event).startsWith('report-'),
    );
    const events = new Set(lines.map((l) => String(l.event)));
    expect([...events].sort()).toEqual([
      'report-built',
      'report-invalid-input',
      'report-retry-exhausted',
    ]);
    for (const line of lines) {
      const allowed = ALLOWED[String(line.event)] ?? [];
      const extra = Object.keys(line).filter((k) => !PINO.has(k) && !allowed.includes(k));
      expect(extra, String(line.event)).toEqual([]);
    }
    const built = lines.filter((l) => l.event === 'report-built');
    expect(built.map((l) => l.kind)).toContain('summary');
    expect(built.some((l) => l.cached === true)).toBe(true);
    expect(lines.filter((l) => l.event === 'report-invalid-input').map((l) => l.field)).toEqual([
      'from',
      'timeZone',
    ]);
  });

  it('writes no period value, time zone, name, key or rule text into the log', async () => {
    const ok = setup();
    const app = await u8DoubleApp(ok);
    await call(app, '/api/v1/reports/summary?from=2026-10-01&to=2026-10-31&timeZone=Asia%2FSeoul');
    await call(app, '/api/v1/analytics/rule-spread');
    await call(app, '/api/v1/analytics/org-comparison');
    await call(app, '/api/v1/reports/summary?from=2026-02-30&to=2026-03-01');
    const text = ok.log.text();
    for (const secret of [
      '2026-10-01',
      '2026-10-31',
      '2026-02-30',
      'Asia/Seoul',
      ORG,
      'alpha-confidential',
      'hidden-ledger-export',
      'github.com/demo-real',
      RULE,
    ]) {
      expect(text, secret).not.toContain(secret);
    }
  });
});
