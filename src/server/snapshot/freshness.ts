// U31 status table (BR311.1-BR311.8, BR317.1; functional-spec.md 4.0): one pure function turns
// each source's state in this read - ok, failed, still reading, or shown from the read cache - and
// whether it has last good data into everything the screens and the doors read from it: the
// status shown in GET /sources, failedSources, partial, staleSources and the SourceFreshness of
// every source in the snapshot. Pure: no file system, no network and no clock (ESLint B2).
//
//   source                             status   failedSources  data          stale cause
//   read to the end this time          ok       -              new           (fresh)
//   failed, has last good data         failed   yes            last good     failed
//   failed, no data                    failed   yes            -             -
//   still reading, has last good data  reading  -              last good     reading
//   still reading, no data             reading  -              -             -
//   from the read cache (first read)   reading  -              cached        cached
//
//   partial = some source failed or is still reading.
import type {
  SourceFailure,
  SourceFailureReason,
  StaleCause,
  StaleSource,
} from '../../shared/contracts/index.ts';

/** A source's state in this read (cached = loaded from the read cache, not read yet). */
export type SourceReadState = 'ok' | 'failed' | 'reading' | 'cached';

/** What GET /sources shows for the source. */
export type ShownStatus = 'ok' | 'failed' | 'reading';

/** entities.md SourceFreshness: fresh only when the data is from this read. */
export interface SourceFreshness {
  readonly sourceId: string;
  readonly stale: boolean;
  /** UTC ISO 8601: when the shown data was read to the end. */
  readonly lastGoodAt: string;
  readonly cause: 'fresh' | StaleCause;
}

export interface FreshnessInput {
  readonly sourceId: string;
  readonly read: SourceReadState;
  /** Why this read failed (failed only; read-error when not known). */
  readonly failureReason?: SourceFailureReason | null;
  /** When the source's last good data was read to the end; null = it has none. */
  readonly lastGoodAt: string | null;
}

export interface FreshnessTable {
  readonly statuses: ReadonlyMap<string, ShownStatus>;
  readonly failedSources: readonly SourceFailure[];
  readonly partial: boolean;
  readonly staleSources: readonly StaleSource[];
  /** One row per source that has data in the snapshot, in input order. */
  readonly freshness: readonly SourceFreshness[];
}

const STALE_CAUSE: Readonly<Record<Exclude<SourceReadState, 'ok'>, StaleCause>> = {
  failed: 'failed',
  reading: 'reading',
  cached: 'cached',
};

/** BR311.8: the one status table (see the header). */
export function freshnessTableOf(inputs: readonly FreshnessInput[]): FreshnessTable {
  const statuses = new Map<string, ShownStatus>();
  const failedSources: SourceFailure[] = [];
  const freshness: SourceFreshness[] = [];
  let reading = false;
  for (const input of inputs) {
    const { sourceId, read, lastGoodAt } = input;
    if (read === 'ok') {
      statuses.set(sourceId, 'ok');
      if (lastGoodAt !== null)
        freshness.push({ sourceId, stale: false, lastGoodAt, cause: 'fresh' });
      continue;
    }
    if (read === 'failed') {
      statuses.set(sourceId, 'failed');
      failedSources.push({ sourceId, reason: input.failureReason ?? 'read-error' });
    } else {
      statuses.set(sourceId, 'reading');
      reading = true;
    }
    if (lastGoodAt !== null) {
      freshness.push({ sourceId, stale: true, lastGoodAt, cause: STALE_CAUSE[read] });
    }
  }
  return {
    statuses,
    failedSources,
    partial: failedSources.length > 0 || reading,
    staleSources: staleSourcesOf(freshness),
    freshness,
  };
}

/** BR317.1: the meta list - the stale rows only, as C57 StaleSource. */
export function staleSourcesOf(freshness: readonly SourceFreshness[]): StaleSource[] {
  const out: StaleSource[] = [];
  for (const f of freshness) {
    if (f.stale && f.cause !== 'fresh') {
      out.push({ sourceId: f.sourceId, lastGoodAt: f.lastGoodAt, cause: f.cause });
    }
  }
  return out;
}

/**
 * BR316.1: the instant a source's data stands for - lastGoodAt for a stale source, undefined for
 * a fresh one (it stands for the reference instant itself).
 */
export function staleAsOfBySource(
  freshness: readonly SourceFreshness[],
): ReadonlyMap<string, string> {
  const out = new Map<string, string>();
  for (const f of freshness) if (f.stale) out.set(f.sourceId, f.lastGoodAt);
  return out;
}
