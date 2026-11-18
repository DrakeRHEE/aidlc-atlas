// U7 demo door (C8 /demo/featured, BR55, NFR1.61, NFR6.62). The demo guide file is read once
// when the unit is made; the automatic choice is cached in one slot { snapshotId, targets }, so
// a new snapshot replaces it whole.
//
// Request order (like U4, U5 and U6 index.ts): take the snapshot, await what is needed (the
// guide file, or U4's aggregates and U5's intent costs), then check that the snapshot - and
// the snapshot each door answered from - is still the same one; if not start over, at most 5
// times, then 409 READ_IN_PROGRESS (the C1 code and sentence). U4 and U5 are asked through
// their index.ts only (BR60.1).
import type { FeaturedTargets } from '../../shared/contracts/index.ts';
import { HttpError } from '../http/errors.ts';
import { RETRY, withStableSnapshot, type Snapshot, type SnapshotStore } from '../snapshot/index.ts';
import { chooseAuto, fromGuide, targetsOf, type DemoLogger, type GuideKeys } from './featured.ts';

export { loadDemoGuide, type DemoLogger, type GuideKeys } from './featured.ts';
// U8 (BR61.1): the sample reference period of the report screen.
export { loadReportPeriod, type ReportPeriodDates } from './featured.ts';
// U32 (BR323.1, BR328.1): the fixed reference instant of the sample-mode anomalies.
export { loadAnomalyAsOf } from './featured.ts';
// U36 (BR368.1, LC-7): the text of the fixed sample briefings, passed by main.ts to the service.
export { BRIEFING_SAMPLES_FILE, loadBriefingSamples } from './briefing-samples.ts';

/**
 * The part of U4's DecisionIndex (src/server/u4-decisions-time/index.ts) U7 uses: the
 * aggregates of the current index slot. Written structurally so tests can pass a double.
 */
export interface DecisionsDoor {
  view(): Promise<{
    readonly snapshotId: string;
    full(): { readonly aggregates: ReadonlyMap<string, { readonly humanDecisions: number }> };
  }>;
}

/** The part of U5's CostLedger (src/server/u5-cost/index.ts) U7 uses. */
export interface CostDoor {
  intentCosts(keys: readonly string[]): Promise<{
    readonly items: readonly { readonly intentKey: string; readonly status: string }[];
    readonly view: { readonly snapshot: { readonly snapshotId: string } };
  }>;
}

export interface DemoOptions {
  readonly store: SnapshotStore;
  readonly decisions: DecisionsDoor;
  readonly cost: CostDoor;
  /** demo/demo-guide.json, read once (loadDemoGuide); null = choose automatically. */
  readonly guide: Promise<GuideKeys | null>;
  readonly logger?: DemoLogger;
}

export interface FeaturedAnswer {
  readonly targets: FeaturedTargets;
  readonly snapshot: Snapshot;
}

export class DemoFeatured {
  private slot: { readonly snapshotId: string; readonly targets: FeaturedTargets } | null = null;
  private readonly options: DemoOptions;
  /** How many automatic choices were computed (cache tests). */
  builds = 0;

  constructor(options: DemoOptions) {
    this.options = options;
  }

  /** W31: the featured targets of the current snapshot. */
  async featured(): Promise<FeaturedAnswer> {
    const started = performance.now();
    const answer = await withStableSnapshot(async () => (await this.attempt()) ?? RETRY, {
      exhausted: () => new HttpError(409, 'READ_IN_PROGRESS'),
    });
    // U30 (review R-04): the log line moved out of the old loop, after the helper; its
    // contents (event, mode, basis, ms since the start) are unchanged.
    this.options.logger?.debug(
      {
        event: 'demo-featured',
        mode: answer.targets.mode,
        basis: answer.targets.basis,
        ms: Math.round(performance.now() - started),
      },
      'demo-featured',
    );
    return answer;
  }

  /** One pass of the request order; null when the snapshot changed meanwhile. */
  private async attempt(): Promise<FeaturedAnswer | null> {
    const { store } = this.options;
    const id = store.get().snapshotId;
    if (store.get().dataMode === 'demo') {
      const guide = await this.options.guide;
      const snapshot = store.get();
      if (snapshot.snapshotId !== id) return null;
      if (guide !== null) return { targets: fromGuide(snapshot, guide), snapshot };
    }
    const cached = this.slot;
    const current = store.get();
    if (current.snapshotId !== id) return null;
    if (cached && cached.snapshotId === id) return { targets: cached.targets, snapshot: current };
    if (current.intents.length === 0) {
      return this.remember(current, targetsOf(current, null, null, 'none'));
    }
    const decisionSlot = await this.options.decisions.view();
    const costs = await this.options.cost.intentCosts(current.intents.map((i) => i.intentKey));
    // From here to the return there is no await.
    const snapshot = store.get();
    if (
      snapshot.snapshotId !== id ||
      decisionSlot.snapshotId !== id ||
      costs.view.snapshot.snapshotId !== id
    ) {
      return null;
    }
    const humanDecisions = new Map<string, number>();
    for (const [key, aggregate] of decisionSlot.full().aggregates) {
      humanDecisions.set(key, aggregate.humanDecisions);
    }
    const withCost = new Set(
      costs.items.filter((c) => c.status === 'has-cost').map((c) => c.intentKey),
    );
    this.builds += 1;
    return this.remember(snapshot, chooseAuto(snapshot, { humanDecisions, withCost }));
  }

  private remember(snapshot: Snapshot, targets: FeaturedTargets): FeaturedAnswer {
    this.slot = { snapshotId: snapshot.snapshotId, targets };
    return { targets, snapshot };
  }
}
