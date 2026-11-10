// U24 lazy messages of the savings card and the settings section (NFR8.241, NFR10.241; the
// requester's choice B): these wordings - the savings states, the basis labels
// (u10.value.basis.<server labelKey>, BR223.2) and the baseline form - are imported only by the
// lazy parts, so they load with the `value-insights` chunk instead of the entry bundle. They are
// outside the registry's key-clash check, so they keep the same `u10.value.` prefix discipline
// (never `u10.visual.`), and the parts pick ko or en with the shell's current language
// (usePartT), so a language switch changes them exactly like the registered messages.
import { formatMessage, useT, type Translate } from '../app-shell/messages.ts';
import { useShell } from '../app-shell/shell-context.tsx';
import { bundlesOf, U10_MESSAGES } from './messages.ts';

export const PART_MESSAGES = bundlesOf({
  // Savings estimate card (BR223).
  'savings.title': ['절감 추정', 'Estimated savings'],
  'savings.badge': ['추정', 'Estimate'],
  'savings.unset': [
    '기준선을 설정하면 절감 추정이 보입니다.',
    'Set a baseline to see the estimate.',
  ],
  'savings.toSettings': ['설정으로 가기', 'Go to settings'],
  'savings.basis': ['계산 근거 보기', 'Show the calculation'],
  'savings.mismatch': [
    '기준선 통화({currency})가 비용 통화(USD)와 달라 환산·추정하지 않습니다.',
    'Baseline currency {currency} is not the cost currency (USD); nothing is converted or estimated.',
  ],
  'savings.nonPositive': [
    '아직 절감으로 잡히지 않습니다 — 실제 사람 시간이 기준선 추정보다 적지 않습니다.',
    'No saving yet — actual human time is not below the baseline estimate.',
  ],
  'savings.unavailable': ['절감 추정을 표시할 수 없습니다.', 'The estimate cannot be shown.'],

  // Savings basis labels: u10.value.basis.<server labelKey> (BR223.2, FD review R-09).
  'basis.savings.basis.topFrMet': ['충족된 상위 FR', 'Top FRs met'],
  'basis.savings.basis.hoursPerTopFr': ['상위 FR당 기준 소요 시간', 'Baseline hours per top FR'],
  'basis.savings.basis.humanHours': ['실제 사람 차례 시간', 'Actual human-turn hours'],
  'basis.savings.basis.hourlyRate': ['시간당 단가(기준선)', 'Hourly rate (baseline)'],
  'basis.savings.basis.savedHours': ['절감 시간', 'Hours saved'],
  'basis.savings.scope.cumulative': [
    '범위: 전체 누적(최근 8주 아님)',
    'Scope: cumulative (not 8 weeks)',
  ],
  'basis.savings.scope.intent': ['범위: 이 인텐트 전체', 'Scope: this whole intent'],

  // Settings: the organization baseline section (BR224).
  'baseline.title': ['조직 기준선', 'Organization baseline'],
  'baseline.rate': ['엔지니어 시간당 환산 단가', 'Engineer hourly rate'],
  'baseline.currency': ['통화', 'Currency'],
  'baseline.currency.USD': ['USD (미국 달러)', 'USD (US dollar)'],
  'baseline.currency.KRW': ['KRW (원)', 'KRW (Korean won)'],
  'baseline.hours': [
    '상위 FR(요구사항)당 전통 개발 소요 시간(추정)',
    'Traditional development hours per top FR (estimate)',
  ],
  'baseline.positiveOnly': ['양수 숫자만', 'Positive numbers only'],
  'baseline.invalid': ['양수 숫자를 입력하세요', 'Enter a positive number'],
  'baseline.unknownCurrency': ['목록의 통화를 고르세요', 'Choose a listed currency'],
  'baseline.hint': [
    '저장하면 대시보드의 절감 추정 카드에 반영됩니다.',
    'Saving updates the savings card on the dashboard.',
  ],
  'baseline.toCard': ['절감 추정 카드 보기 →', 'See the savings card →'],
  'baseline.save': ['저장', 'Save'],
  'baseline.saved': ['저장했습니다.', 'Saved.'],
  'baseline.saveFailed': [
    '저장하지 못했습니다. 입력값은 그대로 두었으니 다시 시도하세요.',
    'Could not save. Your values are kept; try again.',
  ],
  'baseline.loadFailed': [
    '저장된 기준선을 불러오지 못했습니다.',
    'Could not load the saved baseline.',
  ],
});

/**
 * BR223.2: whether a `u10.value.*` key has a wording at all - in the LAZY bundle of this file or
 * in the REGISTERED bundle of messages.ts. The basis-label check of insights-view uses it, so
 * "an unknown labelKey is left out" stays a judgment about the message existing (either source)
 * and never about which of the two files happens to hold it (review R-03). Both bundles carry
 * the same keys in ko and en, so one language is enough to answer.
 */
export const hasValueMessage = (key: string): boolean =>
  Object.hasOwn(PART_MESSAGES.ko, key) || Object.hasOwn(U10_MESSAGES.ko, key);

/**
 * The parts' translate function: this file's wording in the shell's current language first,
 * every other key (the registered u10.value.* and shell messages) through useT as usual.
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
