// U12 onboarding card rule without a DOM (BR89.1, BR89.2; AC2.2.1, AC2.2.3; NFR2.24, NFR6.24).
import { describe, expect, it } from 'vitest';
import {
  ONBOARDING_DISMISS_KEY,
  ONBOARDING_DISMISS_VALUE,
  onboardingOf,
  readDismissed,
  writeDismissed,
  type FlagStorage,
  type OnboardingInput,
} from '../../../src/web/u3-hierarchy-people/onboarding.ts';

const base: OnboardingInput = {
  dataMode: 'real',
  sourceCount: 1,
  intentCount: 5,
  dismissed: false,
  empty: false,
};
const of = (change: Partial<OnboardingInput>) => onboardingOf({ ...base, ...change });

/** An in-memory storage, or one that throws on every call. */
function memory(): FlagStorage & { items: Map<string, string> } {
  const items = new Map<string, string>();
  return {
    items,
    getItem: (k) => items.get(k) ?? null,
    setItem: (k, v) => void items.set(k, v),
  };
}
const throwing: FlagStorage = {
  getItem: () => {
    throw new Error('SecurityError');
  },
  setItem: () => {
    throw new Error('QuotaExceededError');
  },
};

describe('U12 onboarding rule (BR89.2)', () => {
  it('AC2.2.1: shows three buttons in real mode without a registered source', () => {
    expect(of({ sourceCount: 0 })).toEqual({
      show: true,
      buttons: ['settings', 'demo-mode', 'demo-start'],
      dismissible: true,
    });
    // Sources not known yet: the intent count alone decides.
    expect(of({ sourceCount: null }).show).toBe(false);
  });

  it('AC2.2.1: shows three buttons in real mode with fewer than three intents', () => {
    expect(of({ intentCount: 2 }).buttons).toEqual(['settings', 'demo-mode', 'demo-start']);
    expect(of({ intentCount: 3 }).show).toBe(false);
    expect(of({ intentCount: 2, sourceCount: null }).show).toBe(true);
  });

  it('AC2.2.3: shows two buttons in sample mode with two intents', () => {
    expect(of({ dataMode: 'demo', intentCount: 2, sourceCount: 0 })).toEqual({
      show: true,
      buttons: ['settings', 'demo-start'],
      dismissible: true,
    });
  });

  it('AC2.2.3: shows nothing in sample mode with the nine sample intents', () => {
    expect(of({ dataMode: 'demo', intentCount: 9, sourceCount: 0 })).toEqual({
      show: false,
      buttons: [],
      dismissible: false,
    });
  });

  it('hides a dismissed card, except on the empty dashboard where it has no [닫기] (BR89.1)', () => {
    expect(of({ sourceCount: 0, dismissed: true }).show).toBe(false);
    const empty = of({ intentCount: 0, dismissed: true, empty: true });
    expect([empty.show, empty.dismissible]).toEqual([true, false]);
    expect(of({ dataMode: 'demo', intentCount: 0, empty: true }).buttons).toEqual([
      'settings',
      'demo-start',
    ]);
  });

  it('keeps the flag under one constant key, and an unavailable storage means "not dismissed"', () => {
    const store = memory();
    expect(readDismissed(() => store)).toBe(false);
    expect(writeDismissed(() => store)).toBe(true);
    expect([...store.items]).toEqual([[ONBOARDING_DISMISS_KEY, ONBOARDING_DISMISS_VALUE]]);
    expect(readDismissed(() => store)).toBe(true);
    store.items.set(ONBOARDING_DISMISS_KEY, 'yes');
    expect(readDismissed(() => store)).toBe(false);
    expect(readDismissed(() => throwing)).toBe(false);
    expect(writeDismissed(() => throwing)).toBe(false);
    expect(
      readDismissed(() => {
        throw new Error('no storage');
      }),
    ).toBe(false);
  });
});
