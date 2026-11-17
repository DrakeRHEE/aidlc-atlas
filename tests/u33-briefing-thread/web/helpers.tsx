// U33 screen-test helpers: C50 states typed by the contract, and apiGet / apiSend stand-ins that
// answer /briefings from a test function (every other GET goes to the U32 helper, which answers
// /anomalies from its own function and the shell's paths from the U3 fake). Made-up values.
import type {
  BriefingSentence,
  BriefingState,
  BriefingView,
  Envelope,
} from '../../../src/shared/contracts/index.ts';
import { anomalyGet, envelope, list } from '../../u32-anomalies/web/helpers.tsx';

export { renderPart } from '../../u32-anomalies/web/helpers.tsx';

export const SPACE = 'github.com/demo-u33/p/default';
export const HASH = 'a'.repeat(64);

export const sentence = (text: string, value = 12): BriefingSentence => ({
  text,
  evidence: [
    { factId: 'f-1', label: '261101-a', value, unit: 'hours', source: 'u4.aggregate.waitHours' },
  ],
});

export function view(overrides: Partial<BriefingView> = {}): BriefingView {
  return {
    packHash: HASH,
    generatedAt: '2026-11-04T09:10:00.000Z',
    model: 'fake',
    asOf: '2026-11-04T09:00:00.000Z',
    // U35 (C50): every view carries the estimated cost; the fake model has no price.
    estimatedCostCents: null,
    inputTokens: 100,
    outputTokens: 40,
    summary: sentence('요약 문장 12시간'),
    verdict: 'watch',
    items: [sentence('안건 가'), sentence('안건 나'), sentence('안건 다')],
    anomalyNotes: [sentence('특이점 가')],
    nextDecisions: [sentence('결정 가')],
    droppedCount: 0,
    allDropped: false,
    ...overrides,
  };
}

export function state(overrides: Partial<BriefingState> = {}): BriefingState {
  return {
    scope: { kind: 'space', key: SPACE, label: 'default' },
    lang: 'ko',
    state: 'ready',
    packHash: HASH,
    sample: false,
    regenerateAllowed: false,
    ...overrides,
  };
}

export const done = (v: Partial<BriefingView> = {}, extra: Partial<BriefingState> = {}) =>
  state({ state: 'done', dataChanged: false, briefing: view(v), ...extra });

/** apiGet: /briefings from `answer`, /anomalies empty, the rest from the U3 fake. */
export function briefingGet(answer: (path: string) => unknown) {
  const base = anomalyGet(() => list([]));
  return async (path: string): Promise<Envelope<unknown>> => {
    if (!path.startsWith('/briefings')) return base(path);
    const value = await answer(path);
    if (value instanceof Error) throw value;
    return envelope(value);
  };
}

/** apiSend: the POST answer from `answer` (an Error is thrown). */
export function briefingSend(answer: (body: unknown) => unknown) {
  return async (_method: string, _path: string, body?: unknown): Promise<Envelope<unknown>> => {
    const value = await answer(body);
    if (value instanceof Error) throw value;
    return envelope(value);
  };
}
