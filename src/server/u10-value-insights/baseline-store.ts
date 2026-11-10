// U23 BaselineStore (C41, BR213.4-BR213.6; nfr-design/security-design.md "쓰기 범위",
// reliability-design.md "손상 복구"). The only persisted data of this unit: one baseline per
// data mode, in its own section file of the app data folder (real -> baseline, demo ->
// baseline-demo, BR213.5), so a demo value never reaches the real one.
//   - Reading is read-only on purpose (NFR5.232): it goes through the raw section window
//     (readSection), not the validating read, because the validating read quarantines a broken
//     file - that is a write. A missing, unreadable or malformed section is simply unset
//     (BR213.2 answers that state with guidance), and the file is left exactly as it is.
//   - Writing goes through the existing section window (updateSection): the atomic write, the
//     per-section serialization and the secret guard are U2's and this unit adds no write code
//     (NFR2.234, NFR6.234). A broken file is quarantined there, by the existing rule.
//   - The value checks (positive numbers, the currency list) are pure functions here, so every
//     refusal branch is covered by tests (NFR2.232).
import {
  BASELINE_CURRENCIES,
  type BaselineCurrency,
  type BaselineData,
  type BaselineFieldReason,
  type BaselineRequest,
  type DataMode,
  type Settings,
} from '../../shared/contracts/index.ts';
import type { AppSettings, Parse } from '../app-settings/index.ts';

/** C10 section per data mode (the string is the file name: baseline.json / baseline-demo.json). */
export const BASELINE_SECTIONS: Readonly<Record<DataMode, string>> = {
  real: 'baseline',
  demo: 'baseline-demo',
};

/** The saved baseline of one mode (entities.md Baseline, without `mode`: the file is the mode). */
export interface StoredBaseline {
  readonly hourlyRate: number;
  readonly currency: BaselineCurrency;
  readonly hoursPerTopFr: number;
  /** ISO 8601 - one component of the C40 cache key (BR217.1). */
  readonly updatedAt: string;
}

/**
 * BR213.6, NFR4.231: the sample mode starts from a made-up baseline, so the saving card shows
 * the same feature in a demo. These are invented numbers, not any organization's real rate.
 */
export const DEMO_BASELINE: StoredBaseline = Object.freeze({
  hourlyRate: 150,
  currency: 'USD',
  hoursPerTopFr: 40,
  updatedAt: '2026-01-01T00:00:00.000Z',
});

const UNSET: BaselineData = Object.freeze({ set: false });

/**
 * Never written: `save` replaces the whole section inside updateSection, so `change` ignores
 * the current value and these defaults only satisfy the section window's signature.
 */
const NO_BASELINE: StoredBaseline = Object.freeze({
  hourlyRate: 0,
  currency: 'USD',
  hoursPerTopFr: 0,
  updatedAt: '',
});

const CURRENCIES: ReadonlySet<unknown> = new Set<BaselineCurrency>(BASELINE_CURRENCIES);

const isPositiveNumber = (v: unknown): v is number =>
  typeof v === 'number' && Number.isFinite(v) && v > 0;

/** One refused field of a baseline save (C41 details.fields[], AC2.1.2). */
export interface BaselineFieldError {
  readonly field: 'hourlyRate' | 'currency' | 'hoursPerTopFr';
  readonly reason: BaselineFieldReason;
}

export type BaselineCheck =
  | { readonly ok: true; readonly value: BaselineRequest }
  | { readonly ok: false; readonly fields: readonly BaselineFieldError[] };

const numberReason = (v: unknown): BaselineFieldReason | null => {
  if (typeof v !== 'number' || !Number.isFinite(v)) return 'not-a-number';
  return v > 0 ? null : 'not-positive';
};

/**
 * BR213.4: the three values hold only when both numbers are positive and the currency is one
 * of the list. Every failing field comes back with its own reason, and no input value travels
 * with it (NFR2.236). Pure.
 */
export function checkBaseline(input: {
  readonly hourlyRate?: unknown;
  readonly currency?: unknown;
  readonly hoursPerTopFr?: unknown;
}): BaselineCheck {
  const fields: BaselineFieldError[] = [];
  const rate = numberReason(input.hourlyRate);
  if (rate !== null) fields.push({ field: 'hourlyRate', reason: rate });
  if (!CURRENCIES.has(input.currency)) {
    fields.push({ field: 'currency', reason: 'unknown-currency' });
  }
  const hours = numberReason(input.hoursPerTopFr);
  if (hours !== null) fields.push({ field: 'hoursPerTopFr', reason: hours });
  if (fields.length > 0) return { ok: false, fields };
  return {
    ok: true,
    value: {
      hourlyRate: input.hourlyRate as number,
      currency: input.currency as BaselineCurrency,
      hoursPerTopFr: input.hoursPerTopFr as number,
    },
  };
}

/**
 * The saved object of a section file, or null when there is none or its shape is wrong
 * (reliability-design.md: a malformed section reads as unset, and nothing is written). Pure.
 */
export const parseBaseline: Parse<StoredBaseline> = (raw) => {
  if (!isPositiveNumber(raw.hourlyRate) || !isPositiveNumber(raw.hoursPerTopFr)) return null;
  if (!CURRENCIES.has(raw.currency)) return null;
  if (typeof raw.updatedAt !== 'string' || raw.updatedAt === '') return null;
  return {
    hourlyRate: raw.hourlyRate,
    currency: raw.currency as BaselineCurrency,
    hoursPerTopFr: raw.hoursPerTopFr,
    updatedAt: raw.updatedAt,
  };
};

/** The C41 answer shape of a saved baseline. */
export const baselineData = (stored: StoredBaseline): BaselineData => ({
  set: true,
  hourlyRate: stored.hourlyRate,
  currency: stored.currency,
  hoursPerTopFr: stored.hoursPerTopFr,
  updatedAt: stored.updatedAt,
});

/** The part of U2's AppSettings the baseline uses (C10 section window). */
export type BaselineSettingsPort = Pick<
  AppSettings,
  'readSection' | 'updateSection' | 'getSettings'
>;

export interface BaselineStoreOptions {
  readonly settings: BaselineSettingsPort;
  /** The clock (tests); default Date.now. */
  readonly now?: () => number;
  /** The warn line of an unreadable section (review R-06). */
  readonly logger?: { warn(obj: object, msg: string): void };
}

export class BaselineStore {
  private readonly options: BaselineStoreOptions;

  constructor(options: BaselineStoreOptions) {
    this.options = options;
  }

  /** The data mode of the saved settings (the mode whose section is in use). */
  get settingsMode(): Settings['dataMode'] {
    return this.options.settings.getSettings().dataMode;
  }

  /**
   * C41 GET: the baseline of that mode. No write happens on this path - a missing, unreadable
   * or malformed section is unset (BR213.2), and the sample mode falls back to the made-up
   * default (BR213.6).
   */
  async get(mode: DataMode): Promise<BaselineData> {
    const section = BASELINE_SECTIONS[mode];
    let raw: Record<string, unknown> | null;
    try {
      raw = await this.options.settings.readSection(section);
    } catch (err) {
      // Review R-06: U2's raw read answers null only for a missing file and throws any other
      // read error (EACCES, EISDIR, ...). One unreadable baseline file must not turn the
      // whole C40 answer into a 500, so it reads as "no saved value" - like a malformed one -
      // and leaves a warn line with the section and the error code only (no path, no value).
      const code = (err as { code?: unknown }).code;
      this.options.logger?.warn(
        { event: 'baseline-unreadable', section, code: typeof code === 'string' ? code : null },
        'baseline-unreadable',
      );
      raw = null;
    }
    const stored = raw === null ? null : parseBaseline(raw);
    if (stored !== null) return baselineData(stored);
    return mode === 'demo' ? baselineData(DEMO_BASELINE) : UNSET;
  }

  /**
   * C41 PUT: writes the checked values into that mode's section only (BR213.5) and raises
   * updatedAt, which changes the C40 cache key so the saving is computed again at once
   * (BR217.1). The atomic write and the serialization are U2's.
   */
  async save(mode: DataMode, value: BaselineRequest): Promise<BaselineData> {
    const next: StoredBaseline = {
      hourlyRate: value.hourlyRate,
      currency: value.currency,
      hoursPerTopFr: value.hoursPerTopFr,
      updatedAt: new Date(this.options.now?.() ?? Date.now()).toISOString(),
    };
    const saved = await this.options.settings.updateSection(
      BASELINE_SECTIONS[mode],
      parseBaseline,
      NO_BASELINE,
      () => next,
    );
    return baselineData(saved);
  }
}
