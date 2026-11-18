// U32 lazy wordings of the anomaly parts (NFR8.321, NFR4.321; performance-design.md section 6):
// the eight kind names, the three severities, the evidence names and units, the list and count
// states, the enable link and the truncation note. Imported only by the lazy parts, so they load
// with the `anomalies` chunk instead of the entry bundle. They are outside the registry's
// key-clash check, so they keep the `u11.anomalies.` prefix discipline, and the parts pick ko or
// en with the shell's current language (usePartT, the U24 way), so a language switch changes
// them exactly like the registered messages. No wording carries an emoji or a symbol (U37).
import { formatMessage, useT, type Translate } from '../app-shell/messages.ts';
import { useShell } from '../app-shell/shell-context.tsx';
import { bundlesOf } from './messages.ts';

export const PART_MESSAGES = bundlesOf({
  title: ['특이점', 'Anomalies'],
  'kind.stage-dwell': ['오래 머문 단계', 'Long stage dwell'],
  'kind.human-wait': ['긴 사람 대기', 'Long human wait'],
  'kind.repeated-change-request': ['반복된 변경 요청', 'Repeated change requests'],
  'kind.cost-spike': ['비용이 튀는 인텐트', 'Cost spike'],
  'kind.trace-break': ['추적 끊김', 'Broken trace links'],
  'kind.unnamed-approval': ['실명 승인자 없는 승인', 'Approvals without a named approver'],
  'kind.open-finding': ['처리 안 된 리뷰 지적', 'Open review findings'],
  'kind.decision-pending': ['결정 대기', 'Decision pending'],
  'severity.high': ['높음', 'High'],
  'severity.medium': ['주의', 'Medium'],
  'severity.low': ['낮음', 'Low'],
  'evidence.dwellDays': ['머문 기간 {value}', 'In stage {value}'],
  'evidence.waitHours': ['대기 {value}', 'Waiting {value}'],
  'evidence.longWaits': ['긴 대기 {value}', 'Long waits {value}'],
  'evidence.changeRequests': ['변경 요청 {value}', 'Change requests {value}'],
  'evidence.costCents': ['비용 {value}', 'Cost {value}'],
  'evidence.spaceMedianCents': ['팀 중앙값 {value}', 'Team median {value}'],
  'evidence.ratio': ['중앙값의 {value}', '{value} of the median'],
  'evidence.brokenLinks': ['끊긴 링크 {value}', 'Broken links {value}'],
  'evidence.unnamedApprovals': ['실명 없는 승인 {value}', 'Unnamed approvals {value}'],
  'evidence.openFindings': ['열린 지적 {value}', 'Open findings {value}'],
  'evidence.decisionRows': ['결정 필요 행 {value}', 'Decision rows {value}'],
  'unit.hours': ['{value}시간', '{value} h'],
  'unit.days': ['{value}일', '{value} d'],
  'unit.count': ['{value}건', '{value}'],
  'unit.multiplier': ['{value}배', '{value}x'],
  'unit.pct': ['{value}%', '{value}%'],
  'unit.ratio': ['{value}', '{value}'],
  'detail.link': ['자세히 보기', 'View details'],
  'more.show': ['모두 보기({count})', 'Show all ({count})'],
  'more.hide': ['접기', 'Show less'],
  truncated: [
    '전체 {total}건 가운데 높은 순으로 {shown}건만 보입니다',
    'Showing the {shown} highest of {total}',
  ],
  'empty.title': ['특이점 없음', 'No anomalies'],
  partial: ['일부 출처를 읽지 못함', 'Some sources could not be read'],
  'partial.link': ['읽기 문제 보기', 'View read issues'],
  unreadable: ['특이점을 읽지 못함', 'Could not read the anomalies'],
  enable: ['브리핑을 켜려면 설정', 'Turn on briefings in settings'],
  // U36 (BR368.3, BR369.6): sample mode without a sample for the scope (no enable link).
  'no-sample': ['이 범위에는 샘플 브리핑이 없습니다', 'There is no sample briefing for this scope'],
  'count.some': ['특이점 {total}건 · 높음 {high}', 'Anomalies {total} · high {high}'],
  'count.none': ['특이점 0건', 'Anomalies 0'],
  'count.unreadable': ['특이점: 읽지 못함', 'Anomalies: could not read'],
  'count.partial': ['일부 읽지 못함', 'some not read'],
  'count.loading': ['특이점 불러오는 중', 'Loading anomalies'],
  'count.link': ['팀 목록 보기', 'View teams'],
  // U31 (BR317.3): the stale mark of a line from a source shown with its last good data.
  stale: ['오래됨', 'Stale'],
  'stale.asOf': ['{time} 기준', 'as of {time}'],
  // U43 (BR435.1-BR435.3): the dashboard's team status cards (lazy, with the `anomalies` chunk).
  'team.title': ['팀 상황', 'Team status'],
  'team.counts': [
    '진행 중 {inProgress} · 완료 {completed} · 막힘 {blocked}',
    'In progress {inProgress} · Completed {completed} · Blocked {blocked}',
  ],
  'team.none': ['눈에 띄는 특이점이 없습니다', 'No anomalies stand out'],
  'team.stale': ['마지막으로 읽은 데이터 기준', 'As of the last data read'],
});

/** Whether a lazy wording exists (unknown kinds and evidence names fall back to raw text). */
export const hasPartMessage = (key: string): boolean => Object.hasOwn(PART_MESSAGES.ko, key);

/**
 * The parts' translate function: this file's wording in the shell's current language first,
 * every other key (the registered u11.anomalies.* and shell messages) through useT as usual.
 */
export function usePartT(): Translate {
  const t = useT();
  const { lang } = useShell();
  const bundle = PART_MESSAGES[lang];
  return (key, params) => {
    const template = bundle[key];
    return template === undefined ? t(key, params) : formatMessage(template, params);
  };
}
