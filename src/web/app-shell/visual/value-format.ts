// U22 C43 value formats (BR203.1-BR203.3; AC10.2.1, AC10.3.1; NFR6.221): the two NEW display
// formats of the value claims - whole money without cents and hours with a days aside. Both
// are additions: the existing format.ts date/time functions and every other format stay
// untouched (BR203.3, NFR7.221). Pure functions; the locale comes in as an argument and the
// day words come from the visual-kit message catalog (NFR8.221), never from a global.
import { formatMessage } from '../messages.ts';
import type { VisualLang } from './format.ts';
import { VISUAL_MESSAGES } from './messages.ts';

const LOCALES: Readonly<Record<VisualLang, string>> = { ko: 'ko-KR', en: 'en-US' };

/**
 * Minor-unit digits of the currencies the records carry (nfr table: USD cents, KRW won).
 * An unlisted ISO currency falls back to the common two minor digits.
 */
const CURRENCY_MINOR_DIGITS: Readonly<Record<string, number>> = { USD: 2, KRW: 0 };

/**
 * C43 moneyWhole(minorUnits, currency): the whole-money text of a minor-unit integer, cents
 * dropped - "$2,976" from 297616 USD cents, "₩2,976" from 2976 KRW won (BR203.1). Truncates
 * toward zero so the absolute amount is never inflated, for negatives too (-150 USD -> "-$1";
 * floor would say "-$2"). A non-finite input or an invalid currency code gives '' instead of
 * throwing (NFR6.221) - the calling screen omits the fragment.
 */
export function moneyWhole(minorUnits: number, currency: string): string {
  if (!Number.isFinite(minorUnits)) return '';
  const digits = CURRENCY_MINOR_DIGITS[currency] ?? 2;
  const whole = Math.trunc(minorUnits / 10 ** digits);
  try {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency,
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(whole);
  } catch {
    // Intl throws RangeError on a malformed currency code; the screen omits the fragment.
    return '';
  }
}

/**
 * C43 hoursWithDays(hours, lang): "561h (23.4일)" / "561h (23.4 days)" - one day is 24 hours,
 * days rounded half-up to one decimal (x10 then Math.round against float drift) with a
 * trailing .0 dropped: 24 -> "24h (1일)" (BR203.2). Zero, negative and rounded-to-zero hours
 * drop the aside ("0h"; a 0.0-day aside says nothing); NaN/Infinity give '' instead of
 * throwing (NFR6.221).
 */
export function hoursWithDays(hours: number, lang: VisualLang): string {
  if (!Number.isFinite(hours)) return '';
  const locale = LOCALES[lang];
  const number = new Intl.NumberFormat(locale, { maximumFractionDigits: 1 });
  const hoursText = number.format(hours);
  const days = Math.round((hours / 24) * 10) / 10;
  const key =
    hours > 0 && days > 0
      ? days === 1
        ? 'u10.visual.format.hoursDay'
        : 'u10.visual.format.hoursDays'
      : 'u10.visual.format.hours';
  return formatMessage(VISUAL_MESSAGES[lang][key] ?? key, {
    hours: hoursText,
    days: number.format(days),
  });
}
