// U45 wordings of the report's org briefing section (performance-design.md PD-7; NFR4.451,
// NFR8.452): imported only by the report section, so they load with the `briefing-report` chunk
// and never pull the `briefing` chunk in. The four verdict words repeat briefing-messages.ts on
// purpose (importing that file would put the briefing chunk on this path); the message test keeps
// them equal. The `u11.report.` prefix stays outside the registry's key-clash check.
import { formatMessage, useT, type Translate } from '../../app-shell/messages.ts';
import { useShell } from '../../app-shell/shell-context.tsx';
import { bundlesOf } from '../messages.ts';

export const REPORT_PREFIX = 'u11.report.';

export const REPORT_MESSAGES = bundlesOf(
  {
    title: ['조직 브리핑', 'Organization briefing'],
    badge: ['AI 생성', 'AI generated'],
    asOf: ['브리핑 기준 시각', 'Briefing as of'],
    made: ['만든 시각', 'Created at'],
    changed: ['이 브리핑 뒤로 데이터가 바뀌었습니다', 'The data has changed since this briefing'],
    summary: ['요약', 'Summary'],
    'summary.dropped': [
      '요약 문장은 근거와 맞지 않아 버렸습니다',
      'The summary did not match its evidence and was removed',
    ],
    verdict: ['판정', 'Verdict'],
    'verdict.on-track': ['순조', 'On track'],
    'verdict.watch': ['주의', 'Watch'],
    'verdict.at-risk': ['위험', 'At risk'],
    'verdict.unclear': ['판단 어려움', 'Unclear'],
    items: ['안건 {n}', 'Item {n}'],
    anomalyNotes: ['특이점 {n}', 'Anomaly {n}'],
    nextDecisions: ['다음 결정 {n}', 'Next decision {n}'],
    dropped: ['버린 문장', 'Removed sentences'],
    'dropped.n': ['{n}개', '{n}'],
    evidence: ['근거', 'Evidence'],
    loading: ['조직 브리핑을 불러오는 중입니다', 'Loading the organization briefing'],
    'none-yet': [
      '조직 브리핑이 아직 없습니다 — 대시보드에서 만들 수 있습니다',
      'There is no organization briefing yet — you can create one on the dashboard',
    ],
    generating: ['조직 브리핑을 만드는 중입니다', 'Creating the organization briefing'],
    off: ['브리핑이 꺼져 있습니다', 'Briefings are turned off'],
    'not-made': [
      '조직 브리핑을 만들지 못했습니다 — 버린 문장 {n}개',
      'Could not create the organization briefing — {n} sentences removed',
    ],
    unavailable: ['조직 브리핑을 불러오지 못했습니다', 'Could not load the organization briefing'],
  },
  REPORT_PREFIX,
);

/** The report section's translate function (this file first, every other key through useT). */
export function useReportT(): Translate {
  const t = useT();
  const { lang } = useShell();
  const bundle = REPORT_MESSAGES[lang];
  return (key, params) => {
    const template = bundle[key];
    return template === undefined ? t(key, params) : formatMessage(template, params);
  };
}
