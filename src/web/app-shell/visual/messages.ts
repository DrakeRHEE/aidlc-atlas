// U10 VisualKit messages (NFR8.2): the meaning names of the semantic colours and the texts
// of the visual parts, in Korean and English. app-shell/messages.ts merges them into the shell
// catalog, so every screen's useT() finds them. Keys start with 'u10.visual.'.
import type { SemanticMeaning } from './colors.ts';

type Bundle = Readonly<Record<string, string>>;

const MEANINGS: Readonly<Record<SemanticMeaning, readonly [ko: string, en: string]>> = {
  'phase.initialization': ['초기화', 'Initialization'],
  'phase.ideation': ['아이디어', 'Ideation'],
  'phase.inception': ['인셉션', 'Inception'],
  'phase.construction': ['구축', 'Construction'],
  'phase.operation': ['운영', 'Operation'],
  'trace.linked': ['이어짐', 'Linked'],
  'trace.partial': ['일부', 'Partial'],
  'trace.broken': ['끊김', 'Broken'],
  'trace.deferred': ['미룸', 'Deferred'],
  'trace.not-applicable': ['해당 없음', 'Not applicable'],
  'trace.cannot-judge': ['판정할 수 없음', 'Cannot judge'],
  'trace.in-progress': ['진행 중', 'In progress'],
  'trace.unknown': ['알 수 없음', 'Unknown'],
  'trace.unit-not-found': ['단위 폴더를 찾지 못함', 'Unit folder not found'],
  'verdict.met': ['충족', 'Met'],
  'verdict.not-met': ['충족 안 됨', 'Not met'],
  'verdict.unverified': ['확인 안 됨', 'Unverified'],
  'verdict.not-applicable': ['해당 없음', 'Not applicable'],
  'verdict.unknown': ['알 수 없는 판정', 'Unknown verdict'],
  'kind.A': ['승인', 'Approval'],
  'kind.R': ['변경 요청', 'Changes requested'],
  'kind.a': ['답변', 'Answer'],
  'kind.D': ['지적 처리', 'Finding disposition'],
  'kind.RV': ['AI 리뷰', 'AI review'],
  'kind.autonomous': ['자동 승인', 'Automatic approval'],
  'series.value': ['값', 'Value'],
  'plugin.stage': ['플러그인 단계', 'Plugin stage'],
  // U22 (BR201.3): the delta-chip colour meanings - good / bad by the metric's good
  // direction, neutral for none / new / no good direction.
  'delta.good': ['긍정 변화', 'Favorable change'],
  'delta.bad': ['주의 변화', 'Unfavorable change'],
  'delta.neutral': ['중립 변화', 'Neutral change'],
  neutral: ['기타', 'Other'],
};

const PARTS: Readonly<Record<string, readonly [ko: string, en: string]>> = {
  unknown: ['알 수 없음', 'Unknown'],
  'sparkline.label': ['{label}: {values}', '{label}: {values}'],
  'sparkline.weeksAgo': ['{n}주 전', '{n} weeks ago'],
  'sparkline.weekAgo': ['1주 전', '1 week ago'],
  'sparkline.thisWeekPartial': ['이번 주 진행 중', 'this week so far'],
  'sparkline.latestWeek': ['마지막 주', 'latest week'],
  'sparkline.noRecord': ['기록 없음', 'no record'],
  'gauge.valueText': [
    '{denominator}개 중 {numerator}개 {caption}',
    '{numerator} of {denominator} {caption}',
  ],
  'gauge.empty': ['판정 대상 없음', 'Nothing to judge'],
  'hero.loading': ['불러오는 중', 'Loading'],
  'hero.error': ['불러오지 못함', 'Could not load'],
  'hero.noCost': ['비용 정보 없음', 'No cost information'],
  'avatar.unresolved': ['미확인', 'Unresolved'],
  // U22 (NFR8.221, BR201.2, BR201.4): the delta-chip state words (read by screen readers
  // beside the decorative ▲▼— symbols), the note-icon label, and the empty-state good-news
  // words that accompany the decorative ✓ (BR202.2).
  'delta.up': ['증가', 'Up'],
  'delta.down': ['감소', 'Down'],
  'delta.none': ['변화 없음', 'No change'],
  'delta.new': ['신규', 'New'],
  'delta.noteLabel': ['단서 보기', 'Show note'],
  // U25 (BR235.4, NFR8.251): the percentage-point figure of a chip ("+2.3%p" / "+2.3 pp").
  'delta.ppValue': ['{value}%p', '{value} pp'],
  // U38 (BR386.4, NFR4.381): a big change in words, and its exact value in the chip's popover.
  'delta.bigUp': ['크게 늘어남', 'Sharply up'],
  'delta.bigDown': ['크게 줄어듦', 'Sharply down'],
  'delta.exact': ['정확한 값: {value}', 'Exact value: {value}'],
  // U38 (BR384.3, NFR3.385): what screen readers hear for the empty mark "—".
  'cell.empty': ['값 없음', 'No value'],
  // U38 (BR387.1): the chart / table toggle and its one live line after a switch.
  'tableView.showTable': ['표로 보기', 'Show as table'],
  'tableView.showChart': ['차트로 보기', 'Show as chart'],
  'tableView.nowTable': ['표로 바뀜', 'Now showing the table'],
  'tableView.nowChart': ['차트로 바뀜', 'Now showing the chart'],
  // U39 (BR394.2, review Minor 3): the same toggle where the other view is cards (the hero).
  'tableView.showCards': ['카드로 보기', 'View as cards'],
  'tableView.nowCards': ['카드로 바뀜', 'Now showing cards'],
  'empty.positive': ['좋은 소식', 'Good news'],
  // U43 (BR437.1, PD-2): the explanation button's name and its failure words (the loading word
  // is hero.loading); the explanation texts themselves load with the `glossary` chunk.
  'glossary.trigger': ['{name} 풀이', '{name}: what it means'],
  'glossary.failed': ['풀이를 불러오지 못했습니다', 'Could not load the explanation'],
  'glossary.retry': ['다시 시도', 'Try again'],
  // U22 (NFR8.221): the hour texts of value-format.ts - with and without the day aside.
  'format.hours': ['{hours}h', '{hours}h'],
  'format.hoursDay': ['{hours}h ({days}일)', '{hours}h ({days} day)'],
  'format.hoursDays': ['{hours}h ({days}일)', '{hours}h ({days} days)'],
};

function bundle(index: 0 | 1): Bundle {
  const out: Record<string, string> = {};
  for (const [meaning, texts] of Object.entries(MEANINGS))
    out[`u10.visual.meaning.${meaning}`] = texts[index];
  for (const [key, texts] of Object.entries(PARTS)) out[`u10.visual.${key}`] = texts[index];
  return out;
}

export const VISUAL_MESSAGES: Readonly<Record<'ko' | 'en', Bundle>> = {
  ko: bundle(0),
  en: bundle(1),
};
