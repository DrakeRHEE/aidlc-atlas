// U5 cost ledger: the one door other units use (BR43.1, NFR11.7 - ESLint lets U7 and U8 import
// this file only). One cache slot { snapshotId, bundle } holds the stage-cost bundle of the
// current snapshot; a new snapshotId replaces it whole, so no old bundle stays referenced
// (NFR1.51). The bundle carries nothing about the hierarchy, so organization assignments do
// not invalidate it: every request asks U3's C11 listIntents() for the current membership
// (NFR6.43).
//
// Request order (logical-components.md "계층과 스냅샷 맞추기", like U4 index.ts):
//   id = store.get().snapshotId -> await listIntents() -> store.get().snapshotId === id ?
//   then build / reuse the bundle and sum synchronously (no await in between); otherwise
//   start again, at most 5 times, then 409 READ_IN_PROGRESS (the C1 code and sentence).
// The time zone and the clock are read here only; the ledger/ folder gets them as values.
// U12 (C20) adds weekly(weekStarts, lastDay) for the dashboard hero cost; nothing else changes.
// U13 (C20, C21) adds daily({ level, key, from, to }) for the cost screen's daily line; today
// is read here and passed to ledger/daily.ts.
import { dateInZone, type IntentSummary } from '../../shared/contracts/index.ts';
import { HttpError } from '../http/errors.ts';
import { RETRY, withStableSnapshot, type Snapshot, type SnapshotStore } from '../snapshot/index.ts';
import type { DirectoryQuery } from '../u3-hierarchy-people/directory.ts';
import { dailyCents, type DailyCents } from './ledger/daily.ts';
import { checkPeriod, createPeriod, type PeriodContext } from './ledger/period.ts';
import { buildCostBundle, type CostBundle } from './ledger/stage-costs.ts';
import {
  inScope,
  intentCosts,
  scopeCounts,
  scopeExists,
  summarize,
  type CostScope,
  type CostSummaryCents,
  type IntentCostCents,
  type ScopeCounts,
  type SummaryResult,
} from './ledger/summary.ts';
import { weekRanges, weeklyCents, type WeeklyCents } from './ledger/weekly.ts';

export type { CostSummaryCents, IntentCostCents } from './ledger/summary.ts';
export type { WeeklyCost } from './ledger/weekly.ts';
export type { DailyCents, DailyCentsPoint } from './ledger/daily.ts';

/** U12 (C20): the answer of CostLedger.weekly. */
export interface WeeklyAnswer extends WeeklyCents {
  readonly snapshotId: string;
}

/** NFR6.45: a bundle build slower than this logs a warn line. */
export const SLOW_BUILD_MS = 500;

/** The pino methods U5 uses (the U1 logger in the app, a memory stream in tests). */
export interface CostLogger {
  debug(obj: object, msg: string): void;
  warn(obj: object, msg: string): void;
}

export interface CostLedgerOptions {
  readonly store: SnapshotStore;
  readonly directory: Pick<DirectoryQuery, 'listIntents'>;
  readonly logger?: CostLogger;
  /** IANA time zone of the period dates (tests); default this computer's (NFR8.5). */
  readonly timeZone?: string;
  /** Current instant for the presets (tests); default the system clock. */
  readonly now?: () => number;
  /** Build-time limit for the slow line (tests); default 500 ms. */
  readonly slowMs?: number;
}

/** BR43.1 query: costSummary({ level, key?, from?, to?, page? }). */
export interface CostQuery extends CostScope {
  readonly from?: string | undefined;
  readonly to?: string | undefined;
  readonly page?: number | undefined;
}

/** One consistent view: the snapshot, its bundle and the C11 intents of that snapshot. */
export interface CostView {
  readonly snapshot: Snapshot;
  readonly bundle: CostBundle;
  readonly intents: readonly IntentSummary[];
}

export interface SummaryAnswer extends SummaryResult {
  readonly view: CostView;
  readonly timeZone: string;
}

export interface IntentCostsAnswer extends ScopeCounts {
  readonly items: readonly IntentCostCents[];
  readonly view: CostView;
  readonly timeZone: string;
}

const invalid = (field: string, reason: string): HttpError =>
  new HttpError(400, 'INVALID_INPUT', { fields: [{ field, reason }] });

export class CostLedger {
  private slot: { readonly snapshotId: string; readonly bundle: CostBundle } | null = null;
  private readonly options: CostLedgerOptions;
  readonly timeZone: string;
  /** How many bundles were built (cache tests). */
  builds = 0;

  constructor(options: CostLedgerOptions) {
    this.options = options;
    this.timeZone = options.timeZone ?? Intl.DateTimeFormat().resolvedOptions().timeZone;
  }

  /** The cached bundle, if any (memory tests hold it through a WeakRef). */
  get cachedBundle(): CostBundle | null {
    return this.slot?.bundle ?? null;
  }

  /** A fresh period context of this request (the clock is read here, NFR8.5). */
  periodContext(): PeriodContext {
    return createPeriod({ timeZone: this.timeZone, now: this.options.now?.() ?? Date.now() });
  }

  private bundleOf(snapshot: Snapshot): CostBundle {
    const slot = this.slot;
    if (slot && slot.snapshotId === snapshot.snapshotId) return slot.bundle;
    const started = performance.now();
    const bundle = buildCostBundle(snapshot);
    const ms = Math.round(performance.now() - started);
    this.builds += 1;
    // The old slot is dropped whole (NFR1.51).
    this.slot = { snapshotId: snapshot.snapshotId, bundle };
    const line = {
      intents: bundle.byIntent.size,
      stageCosts: bundle.stageCostCount,
      brokenCostFields: bundle.brokenCostFields,
      nonMonotonicCostStages: bundle.nonMonotonicCostStages,
      ms,
    };
    // NFR6.45, NFR2.31: counts and time only (no names, clone ids or amounts).
    if (ms > (this.options.slowMs ?? SLOW_BUILD_MS)) {
      this.options.logger?.warn({ event: 'cost-slow', ...line }, 'cost-slow');
    } else {
      this.options.logger?.debug({ event: 'cost-built', ...line }, 'cost-built');
    }
    return bundle;
  }

  /** The request order above. Use the view without awaiting first. */
  async view(): Promise<CostView> {
    return withStableSnapshot(
      async () => {
        const id = this.options.store.get().snapshotId;
        const intents = await this.options.directory.listIntents();
        // From here to the return there is no await.
        const snapshot = this.options.store.get();
        if (snapshot.snapshotId !== id) return RETRY;
        return { snapshot, bundle: this.bundleOf(snapshot), intents };
      },
      { exhausted: () => new HttpError(409, 'READ_IN_PROGRESS') },
    );
  }

  /** W23 with the BR38.2 checks; null for an unknown key (404). */
  async summary(query: CostQuery): Promise<SummaryAnswer | null> {
    const checked = checkPeriod(query.from, query.to);
    if (!checked.ok) throw invalid(checked.field, checked.reason);
    const page = query.page ?? 1;
    if (!Number.isInteger(page) || page < 1) throw invalid('page', 'range');
    const view = await this.view();
    const period = this.periodContext().range(checked.from, checked.to);
    const scope: CostScope = {
      level: query.level,
      ...(query.key !== undefined ? { key: query.key } : {}),
    };
    const result = summarize(view.bundle, view.intents, scope, period, page);
    return result ? { ...result, view, timeZone: this.timeZone } : null;
  }

  /** BR43.1: the C6 summary in integer cents for U7 and U8; null for an unknown key. */
  async costSummary(query: CostQuery): Promise<CostSummaryCents | null> {
    return (await this.summary(query))?.summary ?? null;
  }

  /** BR40.3: all-period costs of the listed intents (unknown keys left out). */
  async intentCosts(keys: readonly string[]): Promise<IntentCostsAnswer> {
    const view = await this.view();
    return { ...intentCosts(view.bundle, view.intents, keys), view, timeZone: this.timeZone };
  }

  /**
   * U12 (C20, BR88.5): known cents per week of the whole app. Week i = weekStarts[i] to its
   * Sunday, none past lastDay (server time zone dates); the inclusion rule is summary()'s for
   * level org, so one week's sum equals that week's summary total.
   */
  async weekly(weekStarts: readonly string[], lastDay: string): Promise<WeeklyAnswer> {
    const view = await this.view();
    // A period without dates only converts completions to local dates (one memo per request).
    const dates = this.periodContext().range(null, null);
    const result = weeklyCents(view, weekRanges(weekStarts, lastDay), dates);
    return { snapshotId: view.snapshot.snapshotId, ...result };
  }

  /**
   * U13 (C20, C21, BR95.1): the dense daily cents of a scope. Open ends are filled in (from =
   * the scope's first completion date, to = today in the server time zone, read here); a
   * filled-in range over 366 days keeps its last 366 days. null for an unknown key (404).
   */
  async daily(query: DailyQuery): Promise<DailyAnswer | null> {
    const checked = checkPeriod(query.from, query.to);
    if (!checked.ok) throw invalid(checked.field, checked.reason);
    const view = await this.view();
    const scope: CostScope = {
      level: query.level,
      ...(query.key !== undefined ? { key: query.key } : {}),
    };
    const keys = view.intents.filter((s) => inScope(scope, s)).map((s) => s.intentKey);
    if (!scopeExists(scope, view.bundle, keys.length)) return null;
    const context = this.periodContext();
    const result = dailyCents(view, scope, {
      from: checked.from,
      to: checked.to,
      today: dateInZone(context.now, this.timeZone),
      dates: context.range(null, null),
    });
    if (!result.ok) throw invalid(result.field, result.reason);
    return {
      daily: result.value,
      view,
      timeZone: this.timeZone,
      ...scopeCounts(view.bundle, keys),
    };
  }
}

/** U13: the query of CostLedger.daily (the /cost/summary scope and dates, no page). */
export interface DailyQuery extends CostScope {
  readonly from?: string | undefined;
  readonly to?: string | undefined;
}

export interface DailyAnswer extends ScopeCounts {
  readonly daily: DailyCents;
  readonly view: CostView;
  readonly timeZone: string;
}
