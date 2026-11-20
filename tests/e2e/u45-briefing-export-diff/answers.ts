// U45 made-up org GET answers for page.route (infrastructure-specification.md section 3, review
// R-03): the first e2e server has no org briefing and the same demo data never gives a second pack
// on the second one, so the diff card and the largest section come from these two done answers,
// typed with the C50 BriefingState (a shape drift fails `npm run typecheck`). Demo words and
// made-up numbers only; every evidence source is a FACT_SOURCES value written as text (no server
// module is imported).
import type {
  BriefingEvidence,
  BriefingSentence,
  BriefingState,
  BriefingView,
} from '../../../src/shared/contracts/index.ts';

const HASH = 'e'.repeat(64);

const evidence = (n: number, label: string, source: string): BriefingEvidence => ({
  factId: `f-${n}`,
  label,
  value: n,
  unit: 'count',
  source,
});

const sentence = (text: string, ...rows: BriefingEvidence[]): BriefingSentence => ({
  text,
  evidence: rows,
});

function done(view: Partial<BriefingView>): BriefingState {
  return {
    scope: { kind: 'org', label: 'organization' },
    lang: 'ko',
    state: 'done',
    packHash: HASH,
    sample: false,
    dataChanged: false,
    regenerateAllowed: false,
    briefing: {
      packHash: HASH,
      generatedAt: '2026-11-04T00:12:00.000Z',
      model: 'fake',
      asOf: '2026-11-04T00:00:00.000Z',
      estimatedCostCents: null,
      inputTokens: 120,
      outputTokens: 40,
      summary: sentence(
        '데모 조직의 결정 대기가 이어집니다.',
        evidence(1, 'organization', 'u3.directory.status'),
      ),
      verdict: 'watch',
      items: [],
      anomalyNotes: [],
      nextDecisions: [],
      droppedCount: 0,
      allDropped: false,
      ...view,
    },
  };
}

/** Three items, the first one new, and one gone item (the diff card scene). */
export function doneWithDiff(): BriefingState {
  return done({
    items: [
      sentence(
        'checkout-demo의 결정이 오래 기다립니다.',
        evidence(2, 'checkout-demo', 'u4.timeline.waitMax'),
      ),
      sentence(
        'payments-demo의 비용이 늘었습니다.',
        evidence(3, 'payments-demo', 'u5.ledger.intentCents'),
      ),
      sentence(
        'studio-demo의 단계가 머물러 있습니다.',
        evidence(4, 'studio-demo', 'u4.timeline.stageDwellHours'),
      ),
    ],
    diff: {
      previousGeneratedAt: '2026-11-03T00:00:00.000Z',
      newItems: [0],
      goneItems: [
        sentence(
          'billing-demo의 막힌 단계가 풀렸습니다.',
          evidence(5, 'billing-demo', 'u11.anomaly.severity'),
        ),
      ],
    },
  });
}

/** C56 at its largest: 14 sentences of 200 characters, six evidence rows each. */
export function worstSize(): BriefingState {
  const text = (n: number) => `데모 문장 ${n} `.padEnd(200, '가나다라마바사 ');
  const rows = (n: number) =>
    Array.from({ length: 6 }, (_, j) =>
      evidence(n * 6 + j + 1, `demo-target-${n}-${j}`, 'u4.aggregate.waitHours'),
    );
  const many = (from: number, count: number) =>
    Array.from({ length: count }, (_, i) => sentence(text(from + i), ...rows(from + i)));
  return done({
    summary: sentence(text(0), ...rows(0)),
    items: many(1, 5),
    anomalyNotes: many(6, 5),
    nextDecisions: many(11, 3),
    droppedCount: 2,
  });
}
