// U45 the report's org briefing section as lines (functional-spec.md section 4.3; rules.md
// BR451.1, BR451.5, BR452.1; performance-design.md PD-3; logical-components.md LC-13). Pure: the
// org GET answer (or that it is still loading / failed) in, one of seven states with its lines
// out. The screen (so PDF and PNG) and the Markdown export come from the same lines, so they say
// the same words. A line is a name, a text and its evidence ids - never a Markdown sign (web-u8
// writes '## ', '- ' and escapes every text, SD-1). The signature changes exactly when what the
// lines say may change, so the place hands a new section only then.
import type {
  BriefingSentence,
  BriefingState,
  ReportExportLine,
  ReportExportSection,
} from '../../../shared/contracts/index.ts';
import type { Translate } from '../../app-shell/messages.ts';
import { formatDateTime, type VisualLang } from '../../app-shell/visual/format.ts';

const P = 'u11.report.';

export type ReportSectionState =
  'loading' | 'shown' | 'none-yet' | 'generating' | 'off' | 'not-made' | 'unavailable';

/** What the place knows: the answer shown (null while none) and whether the request failed. */
export interface ReportFetch {
  readonly answer: BriefingState | null;
  readonly failed: boolean;
}

export interface ReportBriefingSection extends ReportExportSection {
  readonly state: ReportSectionState;
  readonly badge: string;
  readonly signature: string;
}

const VERDICTS: ReadonlySet<string> = new Set(['on-track', 'watch', 'at-risk', 'unclear']);
const PARTS = ['items', 'anomalyNotes', 'nextDecisions'] as const;

const lineOf = (label: string, text: string, evidenceIds: readonly string[] = []) => ({
  label,
  text,
  evidenceIds,
});

const idsOf = (s: BriefingSentence): string[] => s.evidence.map((e) => e.factId);

/** functional-spec.md 4.3: the state of an answer (a GET never answers blocked: none-yet). */
function stateOf({ answer, failed }: ReportFetch): ReportSectionState {
  if (answer === null) return failed ? 'unavailable' : 'loading';
  if (answer.state === 'generating') return 'generating';
  if (answer.state === 'off') return answer.sample ? 'none-yet' : 'off';
  if (answer.state !== 'done' || answer.briefing === undefined) return 'none-yet';
  return answer.briefing.allDropped ? 'not-made' : 'shown';
}

/** BR451.1, BR451.5: the two times, the changed line, the sentences, the verdict and the count. */
function shownLines(answer: BriefingState, t: Translate, zone: string, lang: VisualLang) {
  const b = answer.briefing!;
  const lines: ReportExportLine[] = [
    lineOf(t(`${P}asOf`), formatDateTime(b.asOf, lang, zone)),
    lineOf(t(`${P}made`), formatDateTime(b.generatedAt, lang, zone)),
  ];
  if (answer.dataChanged === true) lines.push(lineOf('', t(`${P}changed`)));
  lines.push(
    b.summary === null
      ? lineOf(t(`${P}summary`), t(`${P}summary.dropped`))
      : lineOf(t(`${P}summary`), b.summary.text, idsOf(b.summary)),
    lineOf(t(`${P}verdict`), VERDICTS.has(b.verdict) ? t(`${P}verdict.${b.verdict}`) : b.verdict),
  );
  for (const part of PARTS) {
    b[part].forEach((s, i) => lines.push(lineOf(t(`${P}${part}`, { n: i + 1 }), s.text, idsOf(s))));
  }
  lines.push(lineOf(t(`${P}dropped`), t(`${P}dropped.n`, { n: b.droppedCount })));
  return lines;
}

/** BR452.1: the section of what the place knows, in the screen language and the report zone. */
export function sectionOf(
  fetched: ReportFetch,
  t: Translate,
  timeZone: string,
  lang: VisualLang,
): ReportBriefingSection {
  const state = stateOf(fetched);
  const answer = fetched.answer;
  const b = answer?.briefing;
  const lines =
    state === 'shown'
      ? shownLines(answer!, t, timeZone, lang)
      : [lineOf('', t(`${P}${state}`, { n: b?.droppedCount ?? 0 }))];
  const shown = state === 'shown' || state === 'not-made';
  return {
    state,
    title: t(`${P}title`),
    badge: t(`${P}badge`),
    evidenceWord: t(`${P}evidence`),
    lines,
    signature: JSON.stringify([
      lang,
      timeZone,
      state,
      shown ? b!.generatedAt : '',
      answer?.packHash ?? '',
      answer?.dataChanged === true,
      shown ? b!.droppedCount : 0,
    ]),
  };
}

/** BR454.1: what web-u8's Markdown export receives (unescaped; web-u8 escapes it). */
export const exportOf = (s: ReportBriefingSection): ReportExportSection => ({
  title: s.title,
  lines: s.lines,
  evidenceWord: s.evidenceWord,
});
