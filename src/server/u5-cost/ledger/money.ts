// Money as integer cents (BR36.3, BR39.1, NFR6.42, NFR6.47). The recorded text becomes cents
// without floating point; every sum goes through CentsSum, which keeps the total a safe
// integer and drops (and counts) an amount that would break that.

/** The record writer prints amounts with toFixed(2): digits, optionally a dot and 1-2 digits. */
const AMOUNT_PATTERN = /^\d+(\.\d{1,2})?$/;

/** Largest amount of one stage: 10^10 cents (100,000,000 USD, NFR6.47). */
export const MAX_STAGE_CENTS = 10_000_000_000;
/** Integer digits allowed before conversion (10^8 USD has nine). */
const MAX_INTEGER_DIGITS = 9;

export type ParsedCents = { readonly ok: true; readonly cents: number } | { readonly ok: false };

const BROKEN: ParsedCents = Object.freeze({ ok: false });

/** '4.76' -> 476, '0.4' -> 40, '007.50' -> 750; anything else (or above 10^10) is broken. */
export function parseCents(raw: string): ParsedCents {
  const text = raw.trim();
  if (!AMOUNT_PATTERN.test(text)) return BROKEN;
  const dot = text.indexOf('.');
  const whole = (dot === -1 ? text : text.slice(0, dot)).replace(/^0+(?=\d)/, '');
  if (whole.length > MAX_INTEGER_DIGITS) return BROKEN;
  const fraction = dot === -1 ? '' : text.slice(dot + 1);
  const cents = Number(whole) * 100 + Number(fraction.padEnd(2, '0'));
  if (!Number.isSafeInteger(cents) || cents > MAX_STAGE_CENTS) return BROKEN;
  return { ok: true, cents };
}

/** Cents as the C6 text: '4.76', '0.00', '-0.01' (BR39.1). */
export function formatUsd(cents: number): string {
  const sign = cents < 0 ? '-' : '';
  const abs = Math.abs(cents);
  return `${sign}${Math.floor(abs / 100)}.${String(abs % 100).padStart(2, '0')}`;
}

export type AddResult =
  { readonly ok: true; readonly value: number } | { readonly ok: false; readonly value: number };

/**
 * total + cents when the result stays a safe integer within `limit`; otherwise the total
 * unchanged and ok = false (the caller treats that amount as broken, NFR6.47).
 */
export function addCents(
  total: number,
  cents: number,
  limit: number = Number.MAX_SAFE_INTEGER,
): AddResult {
  const value = total + cents;
  if (Number.isSafeInteger(value) && Math.abs(value) <= limit) return { ok: true, value };
  return { ok: false, value: total };
}

/** A running cents total that drops and counts amounts addCents refuses. */
export class CentsSum {
  total = 0;
  dropped = 0;
  private readonly limit: number;

  constructor(limit: number = Number.MAX_SAFE_INTEGER) {
    this.limit = limit;
  }

  /** Adds `cents`; false when it was dropped. */
  add(cents: number): boolean {
    const result = addCents(this.total, cents, this.limit);
    this.total = result.value;
    if (!result.ok) this.dropped += 1;
    return result.ok;
  }
}
