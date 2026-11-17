// U43 glossary text (C61, C62; rules.md BR436.2, BR436.3; performance-design.md PD-3, PD-4;
// security-design.md SD-4; scalability-design.md SCD-3): the one web file that imports the
// glossary table, in its own lazy `glossary` chunk. GlossaryPopover loads it with import() the
// first time any explanation opens; visual/index.ts never re-exports it and no other chunk
// imports it statically, so the table and its marker stay out of the first screen and out of
// the `anomalies` / `briefing` paths. Every screen's explanation of one term comes from here, so
// the same term reads the same everywhere (BR436.2). Text is a React text child only.
import { GLOSSARY, type TermId } from '../../../shared/glossary/glossary.ts';

const LINES: ReadonlyMap<string, { readonly ko: string; readonly en: string }> = new Map(
  GLOSSARY.terms.map((t) => [t.termId, { ko: t.ko, en: t.en }]),
);

/** The one-line explanation of a term in a language; '' for an id the table does not hold. */
export function glossaryLine(termId: TermId, lang: 'ko' | 'en'): string {
  return LINES.get(termId)?.[lang] ?? '';
}

/**
 * Code review Minor 1: the web takes the answer's termId on trust, so an id the table does not
 * hold (an older server, a table out of step) says so instead of opening an empty popover.
 */
const NO_LINE = {
  ko: '이 지표의 풀이가 아직 없습니다.',
  en: 'No explanation for this metric yet.',
} as const;

export function GlossaryText({ termId, lang }: { termId: TermId; lang: 'ko' | 'en' }) {
  const line = glossaryLine(termId, lang);
  return <span data-testid="glossary-text">{line === '' ? NO_LINE[lang] : line}</span>;
}
