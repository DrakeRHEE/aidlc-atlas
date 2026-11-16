// U40 hoursParts (BR402.6; review Minor 3): an hour value as a KPI cell's number and unit - "4.1"
// and "h" - and, below a tenth of an hour, the language's whole wording ("0.1h 미만" / "<0.1h")
// as the number without a unit, in both languages.
import { describe, expect, it } from 'vitest';
import type { Translate } from '../../../src/web/app-shell/messages.ts';
import { U4_MESSAGES } from '../../../src/web/u4-decisions-time/messages.ts';
import { hoursParts } from '../../../src/web/u4-decisions-time/format.ts';

const tOf =
  (lang: 'ko' | 'en'): Translate =>
  (key: string) =>
    U4_MESSAGES[lang][key] ?? key;

describe('hoursParts (BR402.6)', () => {
  it('splits a plain hour value into the number and the unit "h" in both languages', () => {
    expect(hoursParts(tOf('ko'), 4.12)).toEqual({ value: '4.1', unit: 'h' });
    expect(hoursParts(tOf('en'), 38.44)).toEqual({ value: '38.4', unit: 'h' });
    expect(hoursParts(tOf('ko'), 0)).toEqual({ value: '0', unit: 'h' });
  });

  it('keeps the under-a-tenth wording whole as the number, without a unit', () => {
    expect(hoursParts(tOf('ko'), 0.01)).toEqual({ value: '0.1h 미만' });
    expect(hoursParts(tOf('en'), 0.01)).toEqual({ value: '<0.1h' });
  });
});
