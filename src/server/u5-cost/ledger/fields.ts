// STAGE_COMPLETED cost fields (C9 fields, C14; BR36.3-BR36.5, NFR6.41). U5 alone gives these
// fields their meaning (BR43.1). Nothing here throws: every reader returns its value and how
// many broken pieces it skipped.
import { parseCents } from './money.ts';

export const COST_FIELD = 'Cost USD';
export const BY_MODEL_FIELD = 'By Model';
export const BY_AGENT_FIELD = 'By Agent';
const TOKEN_FIELDS = {
  in: 'Tokens In',
  out: 'Tokens Out',
  cacheRead: 'Cache Read',
  cacheWrite: 'Cache Write',
} as const;

/** The three recorded states of Cost USD, plus a value that cannot be read. */
export type CostValue =
  | { readonly state: 'absent' }
  | { readonly state: 'null' }
  | { readonly state: 'value'; readonly cents: number }
  | { readonly state: 'broken' };

export interface Parsed<T> {
  readonly value: T;
  /** Broken pieces skipped (0 when everything was read). */
  readonly broken: number;
}

/** One name=amount piece of By Model / By Agent; cents null = 'null' (price unknown). */
export interface Share {
  readonly name: string;
  readonly cents: number | null;
}

export interface Tokens {
  readonly in: number | null;
  readonly out: number | null;
  readonly cacheRead: number | null;
  readonly cacheWrite: number | null;
}

type Fields = Readonly<Record<string, string>>;

const has = (fields: Fields, name: string): boolean => Object.hasOwn(fields, name);

/** BR36.3: Cost USD as cents, 'null' (unpriced), absent, or broken. */
export function readCost(fields: Fields): Parsed<CostValue> {
  if (!has(fields, COST_FIELD)) return { value: { state: 'absent' }, broken: 0 };
  const raw = (fields[COST_FIELD] ?? '').trim();
  if (raw === 'null') return { value: { state: 'null' }, broken: 0 };
  const parsed = parseCents(raw);
  if (!parsed.ok) return { value: { state: 'broken' }, broken: 1 };
  return { value: { state: 'value', cents: parsed.cents }, broken: 0 };
}

/**
 * BR36.4 / BR36.5: 'name=amount; name=amount'. Each piece is trimmed and split at its last
 * '='; the name must not be empty and the amount must be a cost amount, or 'null' when
 * `allowNull` (models only). Broken pieces (empty ones included) are skipped and counted.
 * A missing or blank field gives no shares.
 */
export function readShares(fields: Fields, name: string, allowNull: boolean): Parsed<Share[]> {
  const raw = has(fields, name) ? (fields[name] ?? '') : '';
  if (raw.trim() === '') return { value: [], broken: 0 };
  const shares: Share[] = [];
  let broken = 0;
  for (const piece of raw.split(';')) {
    const text = piece.trim();
    const at = text.lastIndexOf('=');
    const shareName = at > 0 ? text.slice(0, at).trim() : '';
    const amount = at > 0 ? text.slice(at + 1).trim() : '';
    if (shareName === '') {
      broken += 1;
      continue;
    }
    if (allowNull && amount === 'null') {
      shares.push({ name: shareName, cents: null });
      continue;
    }
    const parsed = parseCents(amount);
    if (parsed.ok) shares.push({ name: shareName, cents: parsed.cents });
    else broken += 1;
  }
  return { value: shares, broken };
}

/** A whole non-negative token count; anything else is null (tokens are display only). */
function readCount(fields: Fields, name: string): Parsed<number | null> {
  if (!has(fields, name)) return { value: null, broken: 0 };
  const text = (fields[name] ?? '').trim();
  const value = /^\d+$/.test(text) ? Number(text) : Number.NaN;
  return Number.isSafeInteger(value) ? { value, broken: 0 } : { value: null, broken: 1 };
}

/** Tokens In / Out and Cache Read / Write; null when the entry has none of them. */
export function readTokens(fields: Fields): Parsed<Tokens | null> {
  const parts = {
    in: readCount(fields, TOKEN_FIELDS.in),
    out: readCount(fields, TOKEN_FIELDS.out),
    cacheRead: readCount(fields, TOKEN_FIELDS.cacheRead),
    cacheWrite: readCount(fields, TOKEN_FIELDS.cacheWrite),
  };
  const broken =
    parts.in.broken + parts.out.broken + parts.cacheRead.broken + parts.cacheWrite.broken;
  const values = {
    in: parts.in.value,
    out: parts.out.value,
    cacheRead: parts.cacheRead.value,
    cacheWrite: parts.cacheWrite.value,
  };
  const none = Object.values(values).every((v) => v === null);
  return { value: none ? null : values, broken };
}
