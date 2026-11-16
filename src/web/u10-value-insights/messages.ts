// U24 entry messages of the value screens (NFR8.241, NFR10.241, BR228.2): the place states and
// the wordings of the lead sentence, the assurance card, the summary line and the scale row, in
// Korean and English, under the `u10.value.` prefix only (`u10.visual.` is VisualKit's, FD
// review R-09). Each entry is a [ko, en] pair, so both bundles carry the same keys. The savings
// card and the settings section keep their own wordings in part-messages.ts, which loads with
// their lazy chunk (requester's choice B: the entry stays within the U24 share).
import type { Lang, MessageBundle } from '../app-shell/registry.ts';

const PAIRS: Readonly<Record<string, readonly [ko: string, en: string]>> = {
  // Place states (boundary.tsx) and every in-place failure of a part (BR227.1).
  loading: ['불러오는 중', 'Loading'],
  failed: ['이 부분을 불러오지 못했습니다.', 'Could not load this part.'],
  retry: ['다시 시도', 'Retry'],

  // Lead sentence (BR221). Every {value} / {pct} is a key figure and is drawn in <strong>.
  'lead.period': ['최근 8주:', 'Last 8 weeks:'],
  'lead.people': ['{value}명', '{value} people'],
  'lead.peopleOne': ['{value}명', '{value} person'],
  'lead.completed': ['인텐트 {value}건 완료', '{value} intents completed'],
  'lead.completedOne': ['인텐트 {value}건 완료', '{value} intent completed'],
  'lead.involvement': ['사람 개입 {value}%', 'human involvement {value}%'],
  'lead.costCaveat': ['(일부 인텐트 비용 정보 없음)', '(cost missing for some intents)'],
  'lead.fullTrace': ['결정 {value}건 전부 추적 가능', 'all {value} decisions traceable'],
  'lead.partialTrace': ['결정 {value}건 · 추적률 {pct}%', '{value} decisions · {pct}% traceable'],
  'lead.decisions': ['결정 {value}건', '{value} decisions'],

  // Governance assurance card (BR222).
  'assurance.title': ['감사 가능성', 'Auditability'],
  'assurance.key.decision-trace': ['결정 추적률', 'Decision trace rate'],
  'assurance.key.named-approver': ['실명 승인자 비율', 'Named approver share'],
  'assurance.key.finding-disposition': ['리뷰 지적 처리율', 'Finding disposition rate'],
  'assurance.key.chain-link': ['요구 사슬 연결률', 'Requirement chain link rate'],
  'assurance.period.recent-8-weeks': ['최근 8주', 'last 8 weeks'],
  'assurance.period.cumulative': ['누적', 'cumulative'],
  'assurance.empty': ['집계 대상 없음', 'Nothing to count'],
  'assurance.link.decisions': ['찾기', 'Search'],
  'assurance.link.trace': ['추적', 'Trace'],

  // Summary-tab leverage line and the scale pieces (BR226).
  'leverage.line': [
    '사람 {human} → {total} 분량 · {multiplier}',
    'Human {human} → {total} · {multiplier}',
  ],
  // U40 (BR402.3, BR402.7): the leverage cell of the intent detail's KPI row.
  'leverage.label': ['지렛대', 'Leverage'],
  'leverage.hours': ['사람 {human} → {total} 분량', 'Human {human} → {total}'],
  'leverage.none': ['정보 없음', 'No data'],
  'scale.label': ['결과물 규모', 'Output scale'],
  'scale.completedIntents': ['완료 인텐트 {value}', 'Completed intents {value}'],
  'scale.completedUnits': ['완료 단위 {value}', 'Completed units {value}'],
  'scale.topFr': ['상위 FR {met}/{total}', 'Top FR {met}/{total}'],
  'scale.subFr': ['하위 FR {met}/{total}', 'Sub FR {met}/{total}'],
  'scale.nfrMet': ['NFR Met {value}', 'NFR Met {value}'],
  'scale.testMetrics': ['시험 {tests} · 커버리지 {pct}%', 'Tests {tests} · coverage {pct}%'],
};

/** [ko, en] pairs under one prefix as the two bundles (shared with part-messages.ts). */
export function bundlesOf(
  pairs: Readonly<Record<string, readonly [string, string]>>,
): Readonly<Record<Lang, MessageBundle>> {
  const bundle = (index: 0 | 1): MessageBundle =>
    Object.fromEntries(
      Object.entries(pairs).map(([key, pair]) => [`u10.value.${key}`, pair[index]]),
    );
  return { ko: bundle(0), en: bundle(1) };
}

export const U10_MESSAGES = bundlesOf(PAIRS);
