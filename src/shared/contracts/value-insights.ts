// C40 derived value metrics (GET /api/v1/value/insights) and C41 the organization baseline
// (GET and PUT /api/v1/value/baseline), U23. Every new field of this intent lives here: the
// existing contract files and their *_REQUIRED_FIELDS lists are untouched (NFR7.231).
// Numbers, enum values and ISO instants only - there is no place for a person's name or a
// recorded text (BR217.3). Shared by the server and the web UI; no runtime dependencies.
// The server gives raw values and states; every display format (money, hours, percentages) is
// the screen's own (contract-summary.md C40 "서버는 raw만").

/** C40 Delta.state: `new` means the comparison denominator does not hold (AC5.1.3). */
export const DELTA_STATES = ['up', 'down', 'none', 'new'] as const;
export type DeltaState = (typeof DELTA_STATES)[number];

/** Which direction of a metric is the good one (BR216.1); cost is `down`, the rest `up`. */
export type GoodDirection = 'up' | 'down';

/** C40 Delta: the chip receives this shape and never judges a state itself (C43). */
export interface Delta {
  readonly state: DeltaState;
  /** up / down only: a percentage value (+12 for "▲ +12%"); the screen rounds (BR216.2). */
  readonly pct?: number;
  readonly goodDirection?: GoodDirection;
  /** Message key of a longer note (popover); never a recorded text. */
  readonly noteKey?: string;
  /**
   * U25 (BR235.4): the unit of pct. 'pp' = percentage points (the hero rate cards); absent or
   * 'pct' = a relative percentage. U23 answers and the report adapter never set it.
   */
  readonly unit?: DeltaUnit;
}

/** U25 (BR235.4): the unit of Delta.pct. */
export type DeltaUnit = 'pct' | 'pp';

/** C40 Ratio: met of total (the FR gauges of the scale bundle). */
export interface Ratio {
  readonly met: number;
  readonly total: number;
}

/**
 * C40 leverage (FR1): the multiplier of elapsed over human-turn time (BR211.1). available is
 * false when the denominator does not hold; the hour fields and the multiplier are then absent.
 */
export interface LeverageFacts {
  readonly available: boolean;
  /** Hours of the human turn (unrounded; the screen decides the digits - BR211.2). */
  readonly humanHours?: number;
  readonly totalHours?: number;
  /** totalHours / humanHours. */
  readonly multiplier?: number;
  /** Absent for an intent scope: that scope has no previous 8-week window (BR216.3). */
  readonly delta?: Delta;
}

/** C40 scale.testMetrics: both values or neither (C45, BR212.3). */
export interface ScaleTestMetrics {
  readonly tests: number;
  readonly coveragePct: number;
}

/**
 * C40 scale (FR1.2): a recombination of values the earlier units already computed. The FR and
 * NFR pieces are absent when the scope has no trace aggregate (BR212.2).
 */
export interface ScaleFacts {
  readonly completedIntents?: number;
  readonly completedUnits?: number;
  readonly topFr?: Ratio;
  readonly subFr?: Ratio;
  readonly nfrMet?: number;
  readonly testMetrics?: ScaleTestMetrics;
}

export const LEAD_FRAGMENT_KEYS = [
  'people',
  'completed',
  'involvement',
  'cost',
  'decisions',
] as const;
export type LeadFragmentKey = (typeof LEAD_FRAGMENT_KEYS)[number];

/** C40 lead fragment notes (BR214.3, BR214.4): the screen picks the wording. */
export const LEAD_FRAGMENT_NOTES = ['full-trace', 'partial-trace', 'cost-caveat'] as const;
export type LeadFragmentNote = (typeof LEAD_FRAGMENT_NOTES)[number];

/**
 * C40 lead fragment (FR3): raw value with its own hold flag (BR214.2). `raw` units by key -
 * people: people, completed: intents, involvement: a percentage value 0-100 (the same unit as
 * Delta.pct and AssuranceItem.pct, BR215.6), cost: US cents, decisions: decisions.
 */
export interface LeadFragment {
  readonly key: LeadFragmentKey;
  readonly available: boolean;
  readonly raw?: number;
  readonly note?: LeadFragmentNote;
}

/** C40 lead: every fragment, in contract order; all of them may be unavailable (BR214.5). */
export interface LeadFacts {
  readonly fragments: readonly LeadFragment[];
}

export const ASSURANCE_KEYS = [
  'decision-trace',
  'named-approver',
  'finding-disposition',
  'chain-link',
] as const;
export type AssuranceKey = (typeof ASSURANCE_KEYS)[number];

/**
 * The period each assurance item covers in the ORGANIZATION scope (review R-04), so the card
 * can label it: (1) decision-trace is the hero's own trace rate and therefore the hero's
 * recent 8 weeks (BR215.1 - the same number as the hero card); (2) named-approver,
 * (3) finding-disposition and (4) chain-link are cumulative - every recorded gate approval,
 * every recorded disposition and U9's whole requirement chain. In an INTENT scope all four
 * cover that intent's whole life.
 */
export const ASSURANCE_ORG_PERIODS: Readonly<
  Record<AssuranceKey, 'recent-8-weeks' | 'cumulative'>
> = {
  'decision-trace': 'recent-8-weeks',
  'named-approver': 'cumulative',
  'finding-disposition': 'cumulative',
  'chain-link': 'cumulative',
};

/** C40 assurance item (FR4): an empty denominator leaves this item alone false (BR215.5). */
export interface AssuranceItem {
  readonly key: AssuranceKey;
  readonly available: boolean;
  /** A percentage value 0-100, never a 0-1 rate (BR215.6); the screen rounds. */
  readonly pct?: number;
  readonly numerator?: number;
  readonly denominator?: number;
}

export interface AssuranceFacts {
  readonly items: readonly AssuranceItem[];
}

/** C40 savings.state (FR2): no amount outside `estimated` (BR213.1-BR213.3). */
export const SAVINGS_STATES = ['unset', 'estimated', 'currency-mismatch', 'non-positive'] as const;
export type SavingsState = (typeof SAVINGS_STATES)[number];

export const SAVINGS_BASIS_UNITS = ['hours', 'cents', 'count', 'multiplier'] as const;
export type SavingsBasisUnit = (typeof SAVINGS_BASIS_UNITS)[number];

/** C40 savings.basis item (BR213.7): a raw value with its unit; the label is a message key. */
export interface SavingsBasisItem {
  readonly labelKey: string;
  readonly raw: number;
  readonly unit: SavingsBasisUnit;
}

/**
 * BR213.8: the basis item that states the scope the saving was computed over. It is always the
 * last basis item; its labelKey is the whole message, its raw is always 0 and its unit `count`
 * - the screen draws its label and never its raw (review R-07).
 */
export const SAVINGS_SCOPE_LABEL_KEYS = ['savings.scope.cumulative', 'savings.scope.intent'];

/** C40 savings (FR2): the state, the amount when it holds, and always the basis items. */
export interface SavingsEstimate {
  readonly state: SavingsState;
  /** `estimated` only: whole US cents, half-up rounded (BR213.1, BR213.9). */
  readonly amountCents?: number;
  readonly currency?: BaselineCurrency;
  readonly basis?: readonly SavingsBasisItem[];
}

/** data of GET /value/insights (C40). */
export interface ValueInsightsData {
  readonly leverage: LeverageFacts;
  readonly scale: ScaleFacts;
  readonly lead: LeadFacts;
  readonly assurance: AssuranceFacts;
  readonly savings: SavingsEstimate;
}

/** C41: the currencies the baseline accepts - a list, never free text (AC2.1.3). */
export const BASELINE_CURRENCIES = ['USD', 'KRW'] as const;
export type BaselineCurrency = (typeof BASELINE_CURRENCIES)[number];

/** The currency the cost records are in; another baseline currency is not converted (BR213.3). */
export const COST_CURRENCY: BaselineCurrency = 'USD';

/** C41 PUT body: the three values, all required (no partial save - FR2.1). */
export interface BaselineRequest {
  /** The main unit of the currency (dollars, won), greater than 0. */
  readonly hourlyRate: number;
  readonly currency: BaselineCurrency;
  readonly hoursPerTopFr: number;
}

/** data of GET and PUT /value/baseline (C41): `set` false means the value fields are absent. */
export interface BaselineData {
  readonly set: boolean;
  readonly hourlyRate?: number;
  readonly currency?: BaselineCurrency;
  readonly hoursPerTopFr?: number;
  /** ISO 8601 - one component of the C40 cache key (BR217.1). */
  readonly updatedAt?: string;
}

/**
 * C41 400 (code INVALID_INPUT) details.fields[].reason. The first three judge a VALUE and name
 * that field (BR213.4, AC2.1.2). `invalid` is a SHAPE violation - an unknown query name or body
 * field, a body that is not an object - and its field is one of the fixed names `query`,
 * `intentKey` or `body`, never a name taken from the request (review R-05).
 */
export const BASELINE_FIELD_REASONS = [
  'not-a-number',
  'not-positive',
  'unknown-currency',
  'invalid',
] as const;
export type BaselineFieldReason = (typeof BASELINE_FIELD_REASONS)[number];

/** NFR7.231, C40 and C41: every field each answer item carries, in contract order. */
export const VALUE_INSIGHTS_REQUIRED_FIELDS = {
  ValueInsightsData: ['leverage', 'scale', 'lead', 'assurance', 'savings'],
  LeverageFacts: ['available'],
  LeadFacts: ['fragments'],
  LeadFragment: ['key', 'available'],
  AssuranceFacts: ['items'],
  AssuranceItem: ['key', 'available'],
  SavingsEstimate: ['state'],
  SavingsBasisItem: ['labelKey', 'raw', 'unit'],
  Delta: ['state'],
  Ratio: ['met', 'total'],
  BaselineData: ['set'],
} as const satisfies {
  ValueInsightsData: readonly (keyof ValueInsightsData)[];
  LeverageFacts: readonly (keyof LeverageFacts)[];
  LeadFacts: readonly (keyof LeadFacts)[];
  LeadFragment: readonly (keyof LeadFragment)[];
  AssuranceFacts: readonly (keyof AssuranceFacts)[];
  AssuranceItem: readonly (keyof AssuranceItem)[];
  SavingsEstimate: readonly (keyof SavingsEstimate)[];
  SavingsBasisItem: readonly (keyof SavingsBasisItem)[];
  Delta: readonly (keyof Delta)[];
  Ratio: readonly (keyof Ratio)[];
  BaselineData: readonly (keyof BaselineData)[];
};
