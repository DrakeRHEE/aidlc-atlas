// U33 FactPackBuilder (AC2.1.1-AC2.1.4; BR331.1-BR331.7; security-design.md S3): both scopes give
// C55 packs whose facts carry id, value, unit and source from the fixed table; the limits keep
// anomalies, then totals, then the longest-waiting rows; the hash ignores asOf and input order
// and changes with one value; name texts lose control characters and stop at 120 code points;
// record-like text put next to the input never reaches the pack. Every value is made up.
import { describe, expect, it } from 'vitest';
import { FACT_LIMITS, FACT_PACK_REQUIRED_FIELDS } from '../../../src/shared/contracts/index.ts';
import {
  buildFactPack,
  cleanLabel,
  FACT_SOURCES,
  FactPackError,
  limitLayers,
  packHashOf,
  stableJson,
} from '../../../src/server/u11-briefing/briefing/fact-pack.ts';
import {
  AS_OF_HOUR,
  anomalyInput,
  intentInput,
  intentPackInput,
  row,
  SAMPLE_EMAIL,
  SAMPLE_TEXT,
  spacePackInput,
} from '../fixtures/packs.ts';

const sources = new Set<string>(FACT_SOURCES);

describe('U33 fact pack shape (AC2.1.1, AC2.1.2, BR331.1-BR331.3)', () => {
  it('builds an intent pack in the C55 shape with numbered facts from the table', () => {
    const { pack, packHash } = buildFactPack(intentPackInput());
    for (const field of FACT_PACK_REQUIRED_FIELDS.FactPack) expect(pack).toHaveProperty(field);
    expect(pack.scope).toEqual({ kind: 'intent', label: '261101-sample' });
    expect(pack.asOf).toBe(AS_OF_HOUR);
    expect(pack.stale).toBe(false);
    expect(packHash).toMatch(/^[0-9a-f]{64}$/);
    pack.facts.forEach((fact, i) => {
      for (const field of FACT_PACK_REQUIRED_FIELDS.Fact) expect(fact).toHaveProperty(field);
      expect(fact.id).toBe(`f-${i + 1}`);
      expect(sources.has(fact.source)).toBe(true);
    });
    const kinds = new Set(pack.facts.map((f) => f.kind));
    expect([...kinds].sort()).toEqual(
      [
        'anomaly',
        'cost',
        'decisions',
        'elapsed',
        'governance',
        'intent-status',
        'stage-progress',
        'trace',
        'value',
        'wait',
      ].sort(),
    );
  });

  it('builds a space pack with totals, rows and anomalies (no value facts)', () => {
    const { pack } = buildFactPack(spacePackInput());
    const bySource = (s: string) => pack.facts.filter((f) => f.source === s);
    expect(bySource('u5.ledger.spaceTotalCents').map((f) => f.value)).toEqual([123_456]);
    const traceLabels = bySource('u9.trace.state').map((f) => f.subject.label);
    expect(traceLabels.sort()).toEqual(['default:none', 'default:traced']);
    const rowWaits = pack.facts.filter((f) => f.subject.kind === 'intent' && f.kind === 'wait');
    expect(rowWaits).toHaveLength(3);
    expect(pack.facts.some((f) => f.kind === 'value')).toBe(false);
    expect(new Set(pack.facts.map((f) => f.source)).size).toBeGreaterThan(8);
    for (const fact of pack.facts) expect(sources.has(fact.source)).toBe(true);
  });

  it('keeps only non-time evidence of anomalies and floors hours to whole hours (BR331.4)', () => {
    const { pack } = buildFactPack(intentPackInput());
    const evidence = pack.facts.filter((f) => f.source === 'u11.anomaly.evidence');
    expect(evidence.map((f) => f.unit).sort()).toEqual(['cents', 'multiplier']);
    expect(pack.facts.find((f) => f.source === 'u4.aggregate.elapsedHours')?.value).toBe(30);
    expect(pack.facts.find((f) => f.source === 'u4.timeline.stageDwellHours')?.subject).toEqual({
      kind: 'stage',
      label: 'requirements-analysis',
    });
  });

  it('adds leverage only when given, and the no-info reason in place of missing cents', () => {
    const { pack } = buildFactPack(
      intentPackInput({
        intent: {
          statusGroup: 'complete',
          stageDwellHours: null,
          cost: { cents: null, hasUnpriced: true, noInfoReason: 'unknown-harness' },
          versionOlder: null,
          unresolvedLinks: null,
          trace: { state: null, frMet: null, frTotal: null, brokenCount: 0 },
          value: { leverage: 3.2, humanHours: 10, totalHours: 32, assurancePcts: [] },
        },
      }),
    );
    expect(pack.facts.find((f) => f.source === 'u10.value.leverage')?.value).toBe(3.2);
    const reason = pack.facts.find((f) => f.source === 'u5.ledger.noInfoReason');
    expect(reason?.value).toBe('unknown-harness');
    expect(pack.facts.some((f) => f.source === 'u5.ledger.intentCents')).toBe(false);
    expect(pack.facts.some((f) => f.source === 'u6.version.isOlder')).toBe(false);
    expect(pack.facts.some((f) => f.source === 'u4.timeline.stageDwellHours')).toBe(false);
    expect(pack.facts.some((f) => f.source === 'u9.trace.state')).toBe(false);
  });

  it('refuses a string value that is not an enum value (no free text, BR331.6)', () => {
    expect(() =>
      buildFactPack(intentPackInput({ intent: { statusGroup: `free ${SAMPLE_TEXT}` } })),
    ).toThrow(FactPackError);
    expect(() =>
      buildFactPack(intentPackInput({ anomalies: [anomalyInput(1, { kind: 'Not An Enum' })] })),
    ).toThrow('fact pack: unknown enum');
  });
});

describe('U33 fact limits (AC2.1.1, BR331.3, NFR1.336)', () => {
  it('cuts a crowded space to 150 facts: anomalies kept, the shortest waits dropped first', () => {
    const anomalies = Array.from({ length: 20 }, (_, i) => anomalyInput(i));
    const rows = Array.from({ length: 15 }, (_, i) => row(i, 100 - i));
    const { pack } = buildFactPack(spacePackInput({ anomalies, space: { rows } }));
    // 80 anomaly facts + 12 totals + 15 rows of 4 = 152: the last row (4 facts) goes.
    expect(pack.facts).toHaveLength(148);
    expect(pack.facts.length).toBeLessThanOrEqual(FACT_LIMITS.space);
    expect(pack.facts.filter((f) => f.kind === 'anomaly')).toHaveLength(80);
    const kept = new Set(
      pack.facts
        .filter((f) => f.kind === 'wait' && f.subject.kind === 'intent')
        .map((f) => f.subject.label),
    );
    // Longest waits stay (rows 0, 1, ...); the shortest (row 14) left whole.
    expect(kept.has(row(0, 0).label)).toBe(true);
    expect(kept.has(row(14, 0).label)).toBe(false);
    expect(pack.facts.some((f) => f.subject.label === row(14, 0).label)).toBe(false);
  });

  it('cuts an intent to 80 facts, dropping totals after keeping every anomaly', () => {
    // 16 anomalies x 4 = 64 facts + 18 intent totals = 82: two totals go.
    const anomalies = Array.from({ length: 16 }, (_, i) => anomalyInput(i));
    const { pack } = buildFactPack(intentPackInput({ anomalies }));
    expect(pack.facts).toHaveLength(FACT_LIMITS.intent);
    expect(pack.facts.filter((f) => f.kind === 'anomaly')).toHaveLength(64);
  });

  it('drops whole groups from the last layer first', () => {
    const d = (n: number) => ({ n }) as never;
    expect(limitLayers([[[d(1)]], [[d(2), d(3)], [d(4)]]], 2)).toEqual([d(1)]);
    expect(limitLayers([[[d(1)]], [[d(2)], [d(3)]]], 2)).toEqual([d(1), d(2)]);
    expect(limitLayers([[[d(1), d(2)], [d(3)]], []], 2)).toEqual([d(1), d(2)]);
  });
});

describe('U33 pack hash (AC2.1.3, BR331.4, BR331.5)', () => {
  it('gives the same hash for another asOf and for shuffled rows and anomalies', () => {
    const a = buildFactPack(spacePackInput());
    const later = buildFactPack({ ...spacePackInput(), asOfHour: '2026-11-04T10:00:00.000Z' });
    const shuffledInput = spacePackInput({
      anomalies: [anomalyInput(2), anomalyInput(1)],
      space: { rows: [row(3, 20), row(1, 30), row(2, 10)] },
    });
    expect(later.packHash).toBe(a.packHash);
    expect(later.pack.asOf).not.toBe(a.pack.asOf);
    expect(buildFactPack(shuffledInput).packHash).toBe(a.packHash);
    expect(packHashOf(a.pack)).toBe(a.packHash);
  });

  it('changes the hash when one value changes', () => {
    const a = buildFactPack(intentPackInput());
    const b = buildFactPack(intentPackInput({ intent: { waitHours: 13.1 } }));
    expect(b.packHash).not.toBe(a.packHash);
  });

  it('serializes with sorted keys, no spaces and no undefined fields', () => {
    expect(stableJson({ b: 1, a: [true, 'x'], c: undefined, d: { z: null, y: 1.5 } })).toBe(
      '{"a":[true,"x"],"b":1,"d":{"y":1.5,"z":null}}',
    );
  });
});

describe('U33 names and record text (AC2.1.4, BR331.6, S3)', () => {
  it('removes control and invisible format characters and cuts at 120 code points', () => {
    expect(cleanLabel('a\u0000b‮c​d\n')).toBe('abcd');
    const long = '가'.repeat(200);
    expect(Array.from(cleanLabel(long))).toHaveLength(120);
    // U34 (BR342.2, Q4 A): an emoji is no longer a kept character (it becomes a space), so the
    // code point cut is checked with a letter outside the BMP (U+20000, kept by NFKC and BR342.2).
    const { pack } = buildFactPack({
      scope: { kind: 'intent', label: `x‮${'\u{20000}'.repeat(150)}` },
      asOfHour: AS_OF_HOUR,
      intent: intentInput(),
      anomalies: [],
    });
    expect(pack.scope.label.startsWith('x\u{20000}')).toBe(true);
    expect(Array.from(pack.scope.label)).toHaveLength(120);
  });

  it('never carries record-like text put next to the typed input fields', () => {
    const input = intentPackInput() as unknown as Record<string, unknown>;
    const intent = input.intent as Record<string, unknown>;
    const polluted = {
      ...input,
      questionText: SAMPLE_TEXT,
      intent: {
        ...intent,
        answerText: SAMPLE_TEXT,
        displayName: SAMPLE_EMAIL,
        personKey: SAMPLE_TEXT,
      },
    } as unknown as Parameters<typeof buildFactPack>[0];
    const text = JSON.stringify(buildFactPack(polluted).pack);
    expect(text.includes(SAMPLE_TEXT)).toBe(false);
    expect(text.includes(SAMPLE_EMAIL)).toBe(false);
  });
});
