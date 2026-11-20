// U33 lazy wordings of the briefing card (frontend-components.md section 5; NFR8.332, NFR4.331):
// imported only by the briefing parts, so they load with the `briefing` chunk instead of the
// entry bundle. They keep the `u11.briefing.` prefix (outside the registry's key-clash check) and
// the parts pick ko or en with the shell's current language (the part-messages.ts way). No
// wording carries an emoji or a symbol (U37).
import { formatMessage, useT, type Translate } from '../../app-shell/messages.ts';
import { useShell } from '../../app-shell/shell-context.tsx';
import { bundlesOf } from '../messages.ts';

export const BRIEFING_PREFIX = 'u11.briefing.';

export const BRIEFING_MESSAGES = bundlesOf(
  {
    title: ['상황 브리핑', 'Situation briefing'],
    create: ['브리핑 만들기', 'Create briefing'],
    generating: ['브리핑을 만드는 중입니다', 'Creating the briefing'],
    'ai.badge': ['AI 생성', 'AI generated'],
    'ai.about': [
      '문장마다 근거 사실이 붙고, 근거가 없거나 숫자가 맞지 않는 문장은 버렸습니다. 늘었는지 줄었는지, 어느 대상인지, 상태 판정은 확인하지 않으니 [근거]로 직접 확인하세요.',
      'Each sentence cites facts, and sentences without evidence or with numbers that do not match were removed. Direction (up or down), which target a sentence means and the status verdict are not checked, so confirm them with [Evidence].',
    ],
    'verdict.on-track': ['순조', 'On track'],
    'verdict.watch': ['주의', 'Watch'],
    'verdict.at-risk': ['위험', 'At risk'],
    'verdict.unclear': ['판단 어려움', 'Unclear'],
    'section.summary': ['한 줄 요약', 'Summary'],
    'section.items': ['주요 안건', 'Key items'],
    'section.anomalyNotes': ['특이점 설명', 'Anomalies'],
    'section.nextDecisions': ['다음 결정', 'Next decisions'],
    'summary.dropped': [
      '요약 문장이 근거와 맞지 않아 버렸습니다',
      'The summary did not match its evidence and was removed',
    ],
    // U36 (BR369.3): the dropped count is always shown, 0 too.
    dropped: ['검증에서 버린 문장 {n}개', '{n} sentences removed by the checks'],
    'all-dropped': ['만들지 못함 — 버린 문장 {n}개', 'Could not create — {n} sentences removed'],
    regenerate: ['다시 만들기', 'Create again'],
    'data-changed': [
      '데이터가 바뀌었습니다. 새 데이터로 다시 만들 수 있습니다',
      'The data has changed. You can create a new briefing',
    ],
    // U34 (BR347.3, Q5 A): an earlier briefing whose pseudonym table is gone.
    'pseudonyms-kept': [
      '이전 브리핑이라 사람 이름을 되돌리지 못했습니다.',
      "This is an earlier briefing, so people's names could not be restored.",
    ],
    evidence: ['근거', 'Evidence'],
    'evidence.of': ['{section} {n}의 근거', 'Evidence for {section} {n}'],
    // U35 (BR357.1, Q2 A): the head line gains the model name and the estimated cost.
    meta: ['{time} · {model} · {cost}', '{time} · {model} · {cost}'],
    'cost.estimated': ['{amount} (추정)', '{amount} (estimated)'],
    'cost.unknown': ['비용 모름', 'Cost unknown'],
    'failed.refusal': ['모델이 답을 거부했습니다', 'The model refused'],
    'failed.timeout': ['시간이 초과되었습니다', 'The request timed out'],
    'failed.credentials': ['자격 증명을 확인하세요', 'Check the credentials'],
    'failed.invalid-output': ['답의 형식이 맞지 않았습니다', 'The answer had the wrong shape'],
    'failed.service-error': ['서비스 오류가 났습니다', 'The service failed'],
    // U35 (BR357.2, AC4.3.4): the credentials guide with its settings link, and the service line.
    'failed.credentials.guide': [
      '설정에서 프로필 이름을 확인하세요.',
      'Check the profile name in the settings.',
    ],
    'failed.credentials.link': ['설정 열기', 'Open settings'],
    'failed.service-error.guide': [
      '권한(bedrock:InvokeModel), 모델 id와 그 모델의 접근 허용, 리전도 확인하세요.',
      'Also check the permission (bedrock:InvokeModel), the model id and access to that model, and the Region.',
    ],
    retry: ['다시 시도', 'Try again'],
    // U36 (BR368.6, BR368.7, BR369.2): the head line of a sample and the two disabled reasons.
    'meta.sample': ['샘플 브리핑 · 바깥 호출 없음', 'Sample briefing · nothing sent outside'],
    'regenerate.not-needed': [
      '데이터가 그대로라 다시 만들 필요가 없습니다',
      'The data is unchanged, so there is no need to create it again',
    ],
    'regenerate.sample': [
      '샘플 브리핑은 다시 만들 필요가 없습니다',
      'A sample briefing never needs to be created again',
    ],
    // U36 (BR369.8, BR366.2, BR367.1): the card's warnings of a blocked answer.
    'blocked.consent-required': [
      '설정에서 다시 동의해 주세요.',
      'Give your consent again in the settings.',
    ],
    'blocked.count-limit': [
      '이번 기간 생성 {used}/{limit}회를 모두 썼습니다.',
      'All {used}/{limit} briefings of this period are used.',
    ],
    'blocked.count-limit.next': [
      '다음 생성은 {at} 이후에 됩니다.',
      'The next one can be created after {at}.',
    ],
    'blocked.token-limit': [
      '보낼 사실이 너무 많아 보내지 않았습니다(어림 {n} 토큰, 상한 {limit}).',
      'There were too many facts, so nothing was sent (about {n} tokens, limit {limit}).',
    ],
    'blocked.disabled': ['브리핑이 꺼졌습니다.', 'Briefings were turned off.'],
    // U36 (BR364.3): the preview modal.
    'preview.title': ['보낼 내용 확인 — {scope}', 'Check what will be sent — {scope}'],
    'preview.lead': [
      '사실 {n}개를 {model}(으)로 보냅니다. 사람 값은 가명 {k}명으로 보냅니다.',
      'Sends {n} facts to {model}. People are sent as {k} pseudonyms.',
    ],
    'preview.kind': ['사실 종류', 'Fact kind'],
    'preview.count': ['개수', 'Count'],
    'preview.tokens': ['어림 입력 토큰 {n}', 'Estimated input tokens {n}'],
    'preview.usage': [
      '이번 기간 생성 {used}/{limit}회(최근 {days}일)',
      'Created this period {used}/{limit} (last {days} days)',
    ],
    'preview.json': ['보낼 내용 전체(JSON)', 'Everything that will be sent (JSON)'],
    'preview.cancel': ['취소', 'Cancel'],
    'preview.send': ['보내기', 'Send'],
    'preview.loading': ['보낼 내용을 만드는 중', 'Preparing what will be sent'],
    'preview.failed': ['보낼 내용을 만들지 못했습니다', 'Could not prepare what would be sent'],
    'preview.close': ['닫기', 'Close'],
    'kind.intent-status': ['인텐트 상태', 'Intent status'],
    'kind.stage-progress': ['단계 진행', 'Stage progress'],
    'kind.elapsed': ['경과 시간', 'Elapsed time'],
    'kind.wait': ['대기', 'Wait'],
    'kind.cost': ['비용', 'Cost'],
    'kind.decisions': ['결정', 'Decisions'],
    'kind.governance': ['거버넌스', 'Governance'],
    'kind.trace': ['추적', 'Trace'],
    'kind.value': ['가치', 'Value'],
    'kind.anomaly': ['특이점', 'Anomalies'],
    'announce.done': ['브리핑을 만들었습니다', 'The briefing was created'],
    'announce.failed': ['브리핑을 만들지 못했습니다', 'The briefing could not be created'],
    reloaded: ['데이터가 바뀌어 다시 불러왔습니다', 'The data changed and was reloaded'],
    'state.failed': ['브리핑 상태를 불러오지 못했습니다.', 'Could not load the briefing state.'],
    'value.yes': ['예', 'yes'],
    'value.no': ['아니오', 'no'],
    'unit.hours': ['시간', 'hours'],
    'unit.days': ['일', 'days'],
    'unit.cents': ['센트', 'cents'],
    'unit.count': ['개', ''],
    'unit.pct': ['%', '%'],
    'unit.pp': ['%p', 'pp'],
    'unit.ratio': ['비율', 'ratio'],
    'unit.multiplier': ['배', 'x'],
    'unit.enum': ['', ''],
    'unit.none': ['', ''],
    'source.u3.directory.status': ['인텐트 상태', 'Intent status'],
    'source.u3.progress': ['단계 진행', 'Stage progress'],
    'source.u4.aggregate.elapsedHours': ['경과 시간', 'Elapsed time'],
    'source.u4.aggregate.waitHours': ['대기 시간', 'Wait time'],
    'source.u4.timeline.stageDwellHours': ['지금 단계 머문 시간', 'Time in the current stage'],
    'source.u4.events.humanDecisions': ['사람 결정', 'Human decisions'],
    'source.u4.events.aiReviews': ['AI 리뷰', 'AI reviews'],
    'source.u4.events.changesRequested': ['변경 요청', 'Change requests'],
    // U34 (BR344.2): the person fact's source (every source has a wording, U33 message test).
    'source.u4.events.humanDecisionsByPerson': ['사람별 사람 결정', 'Human decisions by person'],
    'source.u5.ledger.intentCents': ['비용', 'Cost'],
    'source.u5.ledger.spaceTotalCents': ['팀 비용 합계', 'Team cost total'],
    'source.u5.ledger.hasUnpriced': ['가격 모름 포함', 'Includes unpriced'],
    'source.u5.ledger.noInfoReason': ['비용 정보 없음 이유', 'Why there is no cost'],
    'source.u6.version.isOlder': ['낡은 버전', 'Older version'],
    'source.u6.documents.unresolvedLinks': ['끊긴 문서 링크', 'Broken document links'],
    'source.u9.trace.state': ['추적 상태', 'Trace state'],
    'source.u9.trace.frMet': ['충족한 FR', 'FRs met'],
    'source.u9.trace.frTotal': ['전체 FR', 'FRs in total'],
    'source.u9.trace.brokenCount': ['추적 끊김', 'Broken trace links'],
    'source.u10.value.leverage': ['지렛대', 'Leverage'],
    'source.u10.value.humanHours': ['사람 시간', 'Human hours'],
    'source.u10.value.totalHours': ['전체 시간', 'Total hours'],
    'source.u10.value.assurancePct': ['확인 비율', 'Assurance'],
    'source.u11.anomaly.kind': ['특이점 종류', 'Anomaly kind'],
    'source.u11.anomaly.severity': ['특이점 심각도', 'Anomaly severity'],
    'source.u11.anomaly.evidence': ['특이점 증거', 'Anomaly evidence'],
    // U44 (PD-6; BR446.2, BR447.1): the dashboard line, the org card and the two new sources.
    'source.u11.spaceStatus.blocked': ['막힌 인텐트', 'Blocked intents'],
    'source.u4.timeline.waitMax': ['가장 긴 대기', 'Longest wait'],
    'org.title': ['조직 브리핑', 'Organization briefing'],
    'org.scope': ['조직 전체', 'Whole organization'],
    'org.make': ['조직 브리핑 만들기', 'Create the organization briefing'],
    'org.generating': ['조직 브리핑을 만드는 중입니다', 'Creating the organization briefing'],
    'org.summary': ['조직 브리핑:', 'Organization briefing:'],
    'org.not-made': [
      '조직 브리핑을 만들지 못했습니다 — 버린 문장 {n}개',
      'Could not create the organization briefing — {n} sentences removed',
    ],
    'org.failed': ['조직 브리핑을 만들지 못했습니다', 'Could not create the organization briefing'],
    'org.changed': ['데이터가 바뀌었습니다', 'The data has changed'],
    'org.open': ['브리핑 보기', 'Show briefing'],
    'org.close': ['브리핑 접기', 'Hide briefing'],
    'org.teams': ['팀별 브리핑 보기', 'See briefings by team'],
    'org.loading': ['조직 브리핑을 불러오는 중', 'Loading the organization briefing'],
    // U45 (BR453.5): the new badge, the diff line, the gone items and their name.
    'diff.new': ['새로', 'New'],
    'diff.line': [
      '지난번({at}) 이후: 새 안건 {n} · 사라진 안건 {m}',
      'Since last time ({at}): {n} new items · {m} gone items',
    ],
    'diff.none': [
      '지난번({at}) 이후 새 안건·사라진 안건이 없습니다',
      'No new or gone items since last time ({at})',
    ],
    'diff.gone': ['사라진 안건 {m}', 'Gone items {m}'],
    'diff.gone.name': ['사라진 안건', 'Gone item'],
  },
  BRIEFING_PREFIX,
);

/** Whether a lazy wording exists (an unknown source or unit falls back to its raw text). */
export const hasBriefingMessage = (key: string): boolean =>
  Object.hasOwn(BRIEFING_MESSAGES.ko, key);

/** The briefing parts' translate function (this file first, every other key through useT). */
export function useBriefingT(): Translate {
  const t = useT();
  const { lang } = useShell();
  const bundle = BRIEFING_MESSAGES[lang];
  return (key, params) => {
    const template = bundle[key];
    return template === undefined ? t(key, params) : formatMessage(template, params);
  };
}
