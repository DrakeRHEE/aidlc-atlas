// U36 lazy wordings of the consent modal and the briefing controls (rules.md BR361.5,
// BR363.1-BR363.3; nfr-design performance-design.md PD-3, PD-4 with the 2026-11-17 change line;
// logical-components.md LC-21): imported only by ConsentModal.tsx and BriefingControls.tsx, so they
// load with the lazy `briefing-controls` chunk. They keep the `u11.briefing-consent.` prefix and the modal
// picks ko or en with the shell's current language (the settings-messages.ts way). ko and en carry
// the same keys. No wording carries an emoji.
import { formatMessage, useT, type Translate } from '../../app-shell/messages.ts';
import { useShell } from '../../app-shell/shell-context.tsx';
import { bundlesOf } from '../messages.ts';

export const CONSENT_PREFIX = 'u11.briefing-consent.';

export const CONSENT_MESSAGES = bundlesOf(
  {
    title: ['브리핑을 켜기 전에 확인해 주세요', 'Check this before you turn briefings on'],
    'row.sent': ['보내는 것', 'What is sent'],
    'row.recipient': ['받는 곳', 'Where it goes'],
    'row.kept': ['남는 것', 'What is kept'],
    'row.cost': ['비용', 'Cost'],
    sent: [
      '사실 묶음({kinds})의 이름·값·단위·출처·오래됨·용어를 보냅니다. 기록 원문(질문·답변·문서 본문)과 실명은 보내지 않고, 사람은 사람 1·사람 2처럼 가명으로 보냅니다.',
      'The fact pack ({kinds}) with each fact name, value, unit, source, staleness and term. Record texts (questions, answers, document bodies) and real names are not sent; people are sent as pseudonyms like Person 1 and Person 2.',
    ],
    kinds: [
      '인텐트 상태, 단계 진행, 경과 시간, 대기, 비용, 결정, 거버넌스, 추적, 가치, 특이점',
      'intent status, stage progress, elapsed time, wait, cost, decisions, governance, trace, value, anomalies',
    ],
    account: [
      '프로필 {profile}이 가리키는 AWS 계정 — 앱은 계정 번호를 확인하지 않습니다',
      'The AWS account the profile {profile} points to - the app does not check the account number',
    ],
    'account.empty': [
      '프로필이 비어 있습니다 — 먼저 프로필 이름을 넣어 주세요',
      'The profile is empty - enter a profile name first',
    ],
    'region.global': [
      '요청은 {region} 엔드포인트로 보내지만, AWS가 전 세계의 다른 리전에서 처리할 수 있습니다',
      'The request goes to the {region} endpoint, but AWS may process it in another Region anywhere in the world',
    ],
    'region.geography': [
      '{region}에서 받아 그 지역({prefix}) 안의 여러 리전에서 처리할 수 있습니다',
      'Received in {region} and may be processed in several Regions of that geography ({prefix})',
    ],
    'region.single': ['{region}에서 처리합니다', 'Processed in {region}'],
    model: ['모델: {name} ({id})', 'Model: {name} ({id})'],
    kept: [
      '앱 데이터 폴더에 동의 기록·브리핑 결과·생성 횟수가 남습니다. 로그에는 토큰 수·추정 비용·결과 코드만 남습니다.',
      'The app data folder keeps the consent, the briefings and the count. The log keeps token counts, estimated costs and result codes only.',
    ],
    cost: [
      '부를 때마다 비용이 듭니다. 기간마다 {limit}회까지 부릅니다.',
      'Every call costs money. At most {limit} calls a period.',
    ],
    cancel: ['취소', 'Cancel'],
    accept: ['동의하고 켜기', 'Agree and turn on'],
    failed: ['저장하지 못했습니다. 다시 시도하세요.', 'Could not save. Try again.'],
    // The controls above the settings form (BR361.5, BR362.4, BR366.6).
    switch: ['브리핑 생성', 'Briefing creation'],
    'switch.off': ['꺼짐', 'Off'],
    'switch.on': ['켜짐 (바깥 모델로 보냄)', 'On (sent to an outside model)'],
    limit: ['기간 생성 횟수 상한', 'Briefings a period'],
    'limit.save': ['상한 저장', 'Save limit'],
    period: ['기간: 최근 {days}일', 'Period: the last {days} days'],
    'consent.valid': ['동의함 · {time}', 'Consented · {time}'],
    'consent.renew': ['다시 동의 필요 — {changed}', 'Consent needed again - {changed}'],
    'consent.again': ['다시 동의', 'Consent again'],
    'changed.profileName': ['프로필', 'profile'],
    'changed.region': ['리전', 'Region'],
    'changed.modelId': ['모델', 'model'],
    'changed.packSchemaVersion': ['사실 묶음 판', 'fact pack version'],
    'reason.not-positive': ['1 이상의 정수를 넣으세요.', 'Enter a whole number of 1 or more.'],
    'reason.limit': ['1부터 200까지의 정수를 넣으세요.', 'Enter a whole number from 1 to 200.'],
    'reason.empty': ['켜려면 프로필 이름을 먼저 넣으세요.', 'Enter a profile name first.'],
  },
  CONSENT_PREFIX,
);

/** The modal's translate function (this file first, every other key through useT). */
export function useConsentT(): Translate {
  const t = useT();
  const { lang } = useShell();
  const bundle = CONSENT_MESSAGES[lang];
  return (key, params) => {
    const template = bundle[key];
    return template === undefined ? t(key, params) : formatMessage(template, params);
  };
}
