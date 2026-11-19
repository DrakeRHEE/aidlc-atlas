import { installNoNetwork } from '../../u35-bedrock-client/fixtures/no-network.ts';
installNoNetwork();

// U44 organization layers (BR442.1-BR442.7; PD-3; NFR1.445, NFR10.441): the layer order (totals,
// anomalies, space summaries), the three fixed sizes (totals at most 18, an anomaly group at most
// 5, layers 1+2 at most 118), the limit dropping the least urgent spaces first with the totals
// whole (200 spaces stay within 150), the status labels, the longest wait only with an
// in-progress intent, the cost fact rules, and the final-label choice: two spaces of one name, a
// space named 'organization', two of one project too, two labels the same over their first 120
// code points (the suffix stays within 120), a cut that never splits a pseudonym, and names in
// space and project labels pseudonymised through the one name table (no person fact). Made up.
import { describe, expect, it } from 'vitest';
import { FACT_LIMITS, type FactPack } from '../../../src/shared/contracts/index.ts';
import { buildFactPack } from '../../../src/server/u11-briefing/briefing/fact-pack.ts';
import {
  chooseLabels,
  cutLabel,
  orgDraftsOf,
  orgLayersOf,
  ORG_ANOMALY_FACTS_MAX,
  ORG_TOTALS_MAX,
  spaceGroupOf,
  type OrgPackInput,
  type OrgSpaceInput,
} from '../../../src/server/u11-briefing/briefing/org-pack.ts';
import {
  buildNameMatcher,
  type PeopleInput,
} from '../../../src/server/u11-briefing/briefing/privacy.ts';
import { AS_OF_HOUR, anomalyInput, spaceInput } from '../../u33-briefing-thread/fixtures/packs.ts';

function space(n: number, overrides: Partial<OrgSpaceInput> = {}): OrgSpaceInput {
  return {
    spaceKey: `github.com/demo-u44/p${n}/team-${n}`,
    name: `team-${n}`,
    project: `p${n}`,
    inProgress: 3,
    complete: 2,
    blocked: 1,
    waitMaxHours: 30.6,
    cost: { cents: 1_200 + n, hasUnpriced: false, noInfoReason: null },
    ...overrides,
  };
}

const TEN_STATES = Array.from({ length: 10 }, (_, i) => ({ state: `state-${i}`, count: 20 - i }));

function orgInput(spaces: OrgSpaceInput[], traceStates = TEN_STATES): OrgPackInput {
  const { rows: _rows, ...totals } = spaceInput({ traceStates });
  return { totals, spaces };
}

/** An anomaly with six evidence values that are not time (one more than a group keeps). */
const wide = (n: number) =>
  anomalyInput(n, {
    evidence: Array.from({ length: 6 }, (_, i) => ({ value: n * 10 + i, unit: 'count' as const })),
  });

const orgPack = (input: OrgPackInput, people?: PeopleInput, anomalies = [anomalyInput(1)]) =>
  buildFactPack({
    scope: { kind: 'org', label: 'organization' },
    asOfHour: AS_OF_HOUR,
    org: input,
    anomalies,
    ...(people === undefined ? {} : { people }),
  });

const labelsOf = (pack: FactPack, kind: string) => [
  ...new Set(pack.facts.filter((f) => f.subject.kind === kind).map((f) => f.subject.label)),
];

describe('U44 org layers (BR442.1, BR442.5)', () => {
  it('orders the layers totals, anomalies, spaces and fixes the three sizes', () => {
    const anomalies = Array.from({ length: 20 }, (_, i) => wide(i));
    const { totals, layers } = orgLayersOf(orgInput([space(1), space(2)]), anomalies);
    expect(totals.every((d) => d.subject.kind === 'org')).toBe(true);
    expect(totals.length).toBeLessThanOrEqual(ORG_TOTALS_MAX);
    expect(totals.filter((d) => d.source === 'u9.trace.state')).toHaveLength(6);
    expect(layers[0].every((g) => g.length <= ORG_ANOMALY_FACTS_MAX)).toBe(true);
    expect(layers[0].every((g) => g[0]!.subject.kind === 'intent')).toBe(true);
    expect(totals.length + layers[0].reduce((n, g) => n + g.length, 0)).toBeLessThanOrEqual(118);
    expect(layers[1].map((g) => g[0]!.subject.label)).toEqual([
      'team-1:in-progress',
      'team-2:in-progress',
    ]);
  });

  it('drops the least urgent spaces first and keeps the totals whole: 200 spaces within 150', () => {
    const spaces = Array.from({ length: 200 }, (_, i) => space(i));
    const anomalies = Array.from({ length: 20 }, (_, i) => wide(i));
    const org = orgDraftsOf(orgInput(spaces), anomalies, FACT_LIMITS.org);
    const own = org.spaceDrafts((raw) => raw);
    const totals = org.drafts.filter((d) => d.subject.kind === 'org');
    expect(org.drafts.length + own.length).toBeLessThanOrEqual(FACT_LIMITS.org);
    expect(totals).toHaveLength(orgLayersOf(orgInput(spaces), anomalies).totals.length);
    const kept = [
      ...new Set(
        own.filter((d) => d.source === 'u11.spaceStatus.blocked').map((d) => d.subject.label),
      ),
    ];
    expect(kept).toEqual(spaces.slice(0, kept.length).map((s) => s.name));
    expect(kept.length).toBeGreaterThan(0);
    expect(org.candidates).toHaveLength(kept.length * 2);
    // With no room at all, the totals still stay and the anomalies go from the back.
    const tight = orgDraftsOf(orgInput(spaces), anomalies, 30);
    expect(tight.drafts.filter((d) => d.subject.kind === 'org')).toHaveLength(totals.length);
    expect(tight.spaceDrafts((raw) => raw)).toEqual([]);
  });

  it('labels the totals by status and adds the longest wait only with an in-progress intent', () => {
    const { totals, layers } = orgLayersOf(
      orgInput([space(1), space(2, { inProgress: 0, waitMaxHours: null })], []),
      [],
    );
    const status = totals.filter((d) => d.source === 'u3.directory.status');
    expect(status.map((d) => d.subject.label)).toEqual([
      'organization:in-progress',
      'organization:complete',
    ]);
    expect(layers[1][0]!.find((d) => d.source === 'u4.timeline.waitMax')?.value).toBe(30);
    expect(layers[1][1]!.some((d) => d.source === 'u4.timeline.waitMax')).toBe(false);
    expect(layers[1][0]!.length).toBeLessThanOrEqual(5);
  });

  it('gives a space one cost fact: cents, else the no-cost reason, else none', () => {
    const cents = spaceGroupOf(space(1), 'a').filter((d) => d.kind === 'cost');
    const reason = spaceGroupOf(
      space(2, { cost: { cents: null, hasUnpriced: false, noInfoReason: 'other-harness' } }),
      'b',
    ).filter((d) => d.kind === 'cost');
    const none = spaceGroupOf(
      space(3, { cost: { cents: null, hasUnpriced: false, noInfoReason: null } }),
      'c',
    ).filter((d) => d.kind === 'cost');
    expect([cents.map((d) => d.value), reason.map((d) => d.value), none]).toEqual([
      [1201],
      ['other-harness'],
      [],
    ]);
  });
});

describe('U44 space labels (BR442.4; PD-3 final text)', () => {
  const same = (key: string, name: string, project: string) =>
    space(0, { spaceKey: key, name, project });

  it('keeps a unique name, adds the project to a shared name and to "organization"', () => {
    const spaces = [
      same('k/a/default', 'default', 'orders'),
      same('k/b/default', 'default', 'billing'),
      same('k/c/organization', 'organization', 'core'),
      same('k/d/payments', 'payments', 'orders'),
    ];
    expect(chooseLabels(spaces, (raw) => raw)).toEqual([
      'orders/default',
      'billing/default',
      'core/organization',
      'payments',
    ]);
  });

  it('decides on the final text (cleaned) and numbers a project clash in key order', () => {
    // A zero-width space is taken out by the cleaning, so its name renders as 'default'.
    const ZWSP = String.fromCodePoint(0x200b);
    const spaces = [
      same('k/2', `de${ZWSP}fault`, 'orders'),
      same('k/1', 'default', 'orders'),
      same('k/3', 'default', 'orders'),
    ];
    const render = (raw: string) => raw.replace(ZWSP, '');
    expect(chooseLabels(spaces, render)).toEqual([
      'orders/default #2',
      'orders/default',
      'orders/default #3',
    ]);
  });

  it('keeps the suffix within 120 code points for two labels alike over their first 120', () => {
    const long = '가'.repeat(130);
    const spaces = [same('k/1', `${long}x`, 'p'), same('k/2', `${long}y`, 'p')];
    const render = (raw: string) => Array.from(raw).slice(0, 120).join('');
    const labels = chooseLabels(spaces, render);
    expect(new Set(labels).size).toBe(2);
    expect(labels.every((l) => Array.from(l).length <= 120)).toBe(true);
    expect(labels[1]!.endsWith(' #2')).toBe(true);
    const status = spaceGroupOf(spaces[0]!, labels[0]!)[0]!.subject.label;
    expect([Array.from(status).length <= 120, status.endsWith(':in-progress')]).toEqual([
      true,
      true,
    ]);
  });

  // Code review R-03: a suffixed label never meets another space's own label.
  it('keeps every label apart when a space is already named like a suffixed one', () => {
    const spaces = [
      same('k/1', 'A', 'p'),
      same('k/2', 'A', 'p'),
      same('k/3', 'p/A #2', 'q'),
      same('k/4', 'A #2', 'r'),
    ];
    const labels = chooseLabels(spaces, (raw) => raw);
    expect(labels).toEqual(['p/A', 'p/A #3', 'p/A #2', 'A #2']);
    expect(new Set(labels).size).toBe(spaces.length);
  });

  it('never cuts inside a pseudonym', () => {
    const text = `${'가'.repeat(115)} 사람 12 끝`;
    expect(cutLabel(text, 118)).toBe('가'.repeat(115));
    expect(cutLabel(text, 200)).toBe(text);
    expect(cutLabel('가나다라', 2)).toBe('가나');
  });
});

describe('U44 org pack through the builder (BR442.6, BR442.7)', () => {
  const people: PeopleInput = {
    decisions: [{ personKey: 'p-1', displayName: '김민준', humanDecisions: 9 }],
    matchers: [
      buildNameMatcher([
        { text: '김민준', personKey: 'p-1', displayName: '김민준' },
        { text: '이서연', personKey: 'p-2', displayName: '이서연' },
      ]),
    ],
  };

  it('has no person fact, pseudonymises names in space and project labels, one table', () => {
    const input = orgInput([
      space(1, { name: '김민준 팀' }),
      space(2, { name: 'default', project: '이서연 랩' }),
      space(3, { name: 'default', project: 'orders' }),
    ]);
    const built = orgPack(input, people);
    const text = JSON.stringify(built.pack);
    expect(built.pack.facts.filter((f) => f.subject.kind === 'person')).toEqual([]);
    expect([text.includes('김민준'), text.includes('이서연')]).toEqual([false, false]);
    expect(built.pseudonymCount).toBe(2);
    expect(labelsOf(built.pack, 'space')).toEqual(
      expect.arrayContaining(['사람 1 팀', '사람 2 랩/default', 'orders/default']),
    );
    expect(built.pack.scope).toEqual({ kind: 'org', label: 'organization' });
    expect(built.pack.schemaVersion).toBe(3);
  });

  it('gives no pseudonym without names, sorts the org subject first and keeps one hash', () => {
    const input = orgInput([space(1), space(2)]);
    const a = orgPack(input);
    const b = orgPack({ ...input, spaces: [...input.spaces] });
    expect([a.pseudonymCount, a.packHash]).toEqual([0, b.packHash]);
    expect(a.pack.facts[0]!.subject).toEqual({ kind: 'org', label: 'organization:complete' });
    expect(a.pack.facts.every((f, i) => f.id === `f-${i + 1}`)).toBe(true);
    const stale = buildFactPack({
      scope: { kind: 'org', label: 'organization' },
      asOfHour: AS_OF_HOUR,
      org: input,
      anomalies: [],
      staleAsOf: '2026-11-04T07:00:00.000Z',
    });
    expect(stale.pack.facts.every((f) => f.stale)).toBe(true);
    expect(stale.pack.staleAsOf).toBe('2026-11-04T07:00:00.000Z');
  });
});
