// U43 Glossary (C62; rules.md BR436.1-BR436.3; nfr-design/logical-components.md LC-5): the one
// table of the six metric terms with their one-line meaning in Korean and English. Values only -
// no clock, no file, no network (ESLint glossary pure block). The server's fact pack reads it
// through term-of-source.ts; in the web UI only app-shell/visual/glossary-text.tsx imports it,
// and that file loads only through GlossaryPopover's import() (the `glossary` chunk). The marker
// is a value INSIDE the table object, so it travels with the table: check-bundle fails when the
// marker (and so the table) reaches the first-screen bundle (ENTRY_FORBIDDEN_TEXTS, BR436.3).

/** The six term ids (BR436.1, Q2 A). */
export const GLOSSARY_IDS = [
  'human-turn',
  'trace-rate',
  'automation-rate',
  'cost',
  'leverage',
  'assurance',
] as const;
export type TermId = (typeof GLOSSARY_IDS)[number];

export interface GlossaryTerm {
  readonly termId: TermId;
  /** One line, at most 80 characters. */
  readonly ko: string;
  /** One line, at most 120 characters. */
  readonly en: string;
}

export interface Glossary {
  /** The check-bundle marker (BR436.3); never shown. */
  readonly marker: string;
  readonly terms: readonly GlossaryTerm[];
}

/** BR436.1: the wording follows the screens' meaning lines (u8.hero.meaning.*, U10 assurance). */
export const GLOSSARY: Glossary = {
  marker: 'atlas-glossary-v1',
  terms: [
    {
      termId: 'human-turn',
      ko: '전체 경과 시간 가운데 사람의 승인·답을 기다린 시간의 몫입니다.',
      en: 'The share of the elapsed time spent waiting for a person to approve or answer.',
    },
    {
      termId: 'trace-rate',
      ko: '사람 결정 가운데 누가 정했는지 기록에 남은 결정의 비율입니다.',
      en: 'The share of human decisions whose decider is on record.',
    },
    {
      termId: 'automation-rate',
      ko: '단계 승인 가운데 사람 없이 자동으로 넘어간 승인의 비율입니다.',
      en: 'The share of stage approvals that went ahead without a person.',
    },
    {
      termId: 'cost',
      ko: 'Claude Code 사용 기록으로 어림한 비용이며, 실제 청구와 다를 수 있습니다.',
      en: 'Estimated from Claude Code usage records; it can differ from the actual bill.',
    },
    {
      termId: 'leverage',
      ko: '사람이 쓴 시간에 비해 전체 몇 시간 분량의 일이 진행됐는지와 그 배수입니다.',
      en: 'How many hours of work went ahead for the hours a person spent, and the multiple.',
    },
    {
      termId: 'assurance',
      ko: '결정 추적·실명 승인·지적 처리·요구 연결이 기록으로 확인되는 정도입니다.',
      en: 'How far decision traces, named approvals, finding dispositions and requirement links are on record.',
    },
  ],
};
