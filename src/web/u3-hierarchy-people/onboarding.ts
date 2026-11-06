// U12 onboarding card rule (BR89.1, BR89.2; frontend-components.md section 2; security-design.md
// 3): whether the dashboard shows the card and which buttons it has, as a pure function, and
// the one browser flag "dismissed" (a constant key and value in localStorage). Reading or
// writing the flag never throws: an unavailable storage counts as "not dismissed".

export const ONBOARDING_DISMISS_KEY = 'atlas.onboarding.dismissed';
export const ONBOARDING_DISMISS_VALUE = '1';
/** BR89.2: fewer intents than this make the card show. */
export const ONBOARDING_MIN_INTENTS = 3;

export type OnboardingButton = 'settings' | 'demo-mode' | 'demo-start';

export interface OnboardingInput {
  readonly dataMode: 'demo' | 'real';
  /** Registered sources of real mode (U2 state); null while unknown. */
  readonly sourceCount: number | null;
  /** Intents of the current data mode (/dashboard intentCount). */
  readonly intentCount: number;
  /** This browser closed the card before. */
  readonly dismissed: boolean;
  /** No records at all (no intent and no project): the card is the dashboard's only content. */
  readonly empty: boolean;
}

export interface Onboarding {
  readonly show: boolean;
  readonly buttons: readonly OnboardingButton[];
  /** [닫기] is offered (not on the empty dashboard, where the card is all there is). */
  readonly dismissible: boolean;
}

/** BR89.2 (with BR89.1's empty-dashboard exception). */
export function onboardingOf(input: OnboardingInput): Onboarding {
  const real = input.dataMode === 'real';
  const few = input.intentCount < ONBOARDING_MIN_INTENTS;
  const wanted = real ? input.sourceCount === 0 || few : few;
  const show = input.empty || (wanted && !input.dismissed);
  const buttons: OnboardingButton[] = real
    ? ['settings', 'demo-mode', 'demo-start']
    : ['settings', 'demo-start'];
  return { show, buttons: show ? buttons : [], dismissible: show && !input.empty };
}

/** The storage the flag lives in (tests pass their own). */
export type FlagStorage = Pick<Storage, 'getItem' | 'setItem'>;

function browserStorage(): FlagStorage {
  return window.localStorage;
}

/** True when this browser closed the card; false when the storage cannot be read. */
export function readDismissed(storage: () => FlagStorage = browserStorage): boolean {
  try {
    return storage().getItem(ONBOARDING_DISMISS_KEY) === ONBOARDING_DISMISS_VALUE;
  } catch {
    return false;
  }
}

/** Writes the flag; false when the storage cannot be written (the card hides for now only). */
export function writeDismissed(storage: () => FlagStorage = browserStorage): boolean {
  try {
    storage().setItem(ONBOARDING_DISMISS_KEY, ONBOARDING_DISMISS_VALUE);
    return true;
  } catch {
    return false;
  }
}
