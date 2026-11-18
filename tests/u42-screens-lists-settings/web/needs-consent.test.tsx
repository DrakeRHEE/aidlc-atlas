// U42 consent judgement and limit check (BR425.3; security-design.md SD-1 table; NFR2.421): the
// controls module's pure needsConsent - switching on needs a valid consent of the recipient the
// form shows, [저장] needs one only when it changes the recipient while on (a limit-only save in
// needs-renewal goes straight, like the server's BR362.3) - and limitOf, a whole number 1-200.
import { describe, expect, it } from 'vitest';
import {
  limitOf,
  needsConsent,
  type ConsentQuestion,
} from '../../../src/web/u11-briefing/settings/BriefingControls.tsx';

const ask = (q: Partial<ConsentQuestion>): boolean =>
  needsConsent({
    action: 'enable',
    enabled: false,
    consentState: 'valid',
    recipientChanged: false,
    ...q,
  });

describe('U42 needsConsent (SD-1)', () => {
  it('switching on: no modal only for a valid consent of the unchanged recipient', () => {
    expect(ask({ consentState: 'valid', recipientChanged: false })).toBe(false);
    expect(ask({ consentState: 'valid', recipientChanged: true })).toBe(true);
    expect(ask({ consentState: 'needs-renewal', recipientChanged: false })).toBe(true);
    expect(ask({ consentState: 'none', recipientChanged: false })).toBe(true);
  });

  it('[저장] while on asks only when the recipient changes, even in needs-renewal', () => {
    const save = { action: 'save', enabled: true } as const;
    expect(ask({ ...save, recipientChanged: true })).toBe(true);
    expect(ask({ ...save, recipientChanged: false, consentState: 'needs-renewal' })).toBe(false);
    expect(ask({ ...save, recipientChanged: false, consentState: 'none' })).toBe(false);
  });

  it('[저장] while off never asks', () => {
    for (const consentState of ['none', 'valid', 'needs-renewal'] as const) {
      expect(ask({ action: 'save', enabled: false, recipientChanged: true, consentState })).toBe(
        false,
      );
    }
  });
});

describe('U42 limitOf (BR366.6)', () => {
  it('refuses 0 as not positive, 1.5, 201 and an empty text as out of the range', () => {
    expect(limitOf('0')).toBe('not-positive');
    expect(limitOf('-3')).toBe('not-positive');
    expect(limitOf('1.5')).toBe('limit');
    expect(limitOf('201')).toBe('limit');
    expect(limitOf(' ')).toBe('limit');
  });

  it('accepts the whole numbers 1, 20 and 200', () => {
    expect(limitOf('1')).toBe(1);
    expect(limitOf('20')).toBe(20);
    expect(limitOf('200')).toBe(200);
  });
});
