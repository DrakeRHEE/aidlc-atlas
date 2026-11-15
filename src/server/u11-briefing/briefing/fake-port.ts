// U33 e2e fake model (rules.md BR337.1, BR337.2; security-design.md SC-7). main.ts attaches it only
// when the test-only switch ATLAS_E2E_FAKE_BRIEFING=1 is on in sample mode. It makes a
// deterministic C56 output from the pack it receives - every sentence cites one fact from the
// front of the pack and writes that fact's number as it is, so the verifier keeps all of them -
// and calls nothing outside. It logs nothing and keeps nothing.
import type { BriefingVerdict, Fact, FactPack } from '../../../shared/contracts/index.ts';
import type { BriefingGenerateInput, BriefingGenerateResult, BriefingModelPort } from './port.ts';

const WORDS = {
  ko: { summary: '요약', item: '안건', note: '특이점', next: '다음 결정', value: '값' },
  en: { summary: 'Summary', item: 'Item', note: 'Anomaly', next: 'Next decision', value: 'value' },
} as const;

/** The verdict a pack's anomalies suggest (high: at risk, any: watch, none: on track). */
function verdictOf(pack: FactPack): BriefingVerdict {
  const severities = pack.facts.filter((f) => f.source === 'u11.anomaly.severity');
  if (severities.some((f) => f.value === 'high')) return 'at-risk';
  return severities.length > 0 ? 'watch' : 'on-track';
}

/** One sentence citing one fact; a number is written exactly as the fact holds it. */
function sentenceOf(fact: Fact, head: string, words: (typeof WORDS)['ko' | 'en']) {
  const value = typeof fact.value === 'number' ? ` ${words.value} ${String(fact.value)}` : '';
  return { text: `${head}${value}`, factIds: [fact.id] };
}

/** The C56 output the fake answers for a pack (exported for the tests). */
export function fakeOutputOf(pack: FactPack, lang: 'ko' | 'en') {
  const words = WORDS[lang];
  const facts = pack.facts;
  const at = (i: number): Fact => facts[i % facts.length]!;
  const anomalies = facts.filter((f) => f.kind === 'anomaly' && typeof f.value === 'number');
  return {
    summary: sentenceOf(at(0), words.summary, words),
    verdict: verdictOf(pack),
    items: [1, 2, 3].map((i) => sentenceOf(at(i), words.item, words)),
    anomalyNotes: anomalies.slice(0, 2).map((f) => sentenceOf(f, words.note, words)),
    nextDecisions: [sentenceOf(at(4), words.next, words)],
  };
}

export function createFakeBriefingPort(): BriefingModelPort {
  return {
    async generate(input: BriefingGenerateInput): Promise<BriefingGenerateResult> {
      if (input.signal.aborted) return { ok: false, code: 'timeout', errorName: 'AbortError' };
      if (input.pack.facts.length === 0) {
        return { ok: false, code: 'invalid-output', errorName: null };
      }
      return {
        ok: true,
        output: fakeOutputOf(input.pack, input.lang),
        usage: { inputTokens: input.pack.facts.length * 12, outputTokens: 120 },
        stopReason: 'end_turn',
      };
    },
    async describeRecipient() {
      return { crossRegion: false };
    },
  };
}
