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
