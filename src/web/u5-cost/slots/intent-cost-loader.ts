// Batch loader of the intent list cost cells (logical-components.md 비용 칸, NFR1.48). A list
// cell only knows its own row (U3 slots.tsx contextOf(item)), so each cell calls
// load(intentKey); keys arriving in the same tick are queued, de-duplicated at the end of the
// microtask and sent as /cost/intents requests of at most 50 keys and 8,000 query characters
// (BR40.3). Answers are kept under `${intentKey}#${dataVersion}` (the shell's data version,
// like U4 use-load's fullKey), so one data version never asks twice; a new version drops the
// old answers. A cell that left the screen ignores its answer (the hook's active flag).
import { useEffect, useState } from 'react';
import {
  MAX_COST_KEYS,
  MAX_COST_QUERY_LENGTH,
  type IntentCostItem,
} from '../../../shared/contracts/index.ts';
import { useShell } from '../../app-shell/shell-context.tsx';
import { fetchIntentCosts, intentKeysQuery } from '../api.ts';

export type FetchBatch = (keys: readonly string[]) => Promise<readonly IntentCostItem[]>;

interface Waiting {
  readonly resolve: (item: IntentCostItem | null) => void;
  readonly reject: (err: unknown) => void;
}

export interface IntentCostLoader {
  /** The item of an intent at a data version; null when the server does not know the key. */
  load(intentKey: string, dataVersion: number): Promise<IntentCostItem | null>;
  /** Forgets every kept answer (requests already sent still answer their cells). */
  clear(): void;
}

/** A key whose query alone is longer than the server accepts (it is never sent). */
export const isOversizedKey = (key: string): boolean =>
  intentKeysQuery([key]).length > MAX_COST_QUERY_LENGTH;

/** Splits keys into requests within the key and query-length limits (oversized keys left out). */
export function chunkKeys(keys: readonly string[]): string[][] {
  const chunks: string[][] = [];
  let current: string[] = [];
  for (const key of keys) {
    if (isOversizedKey(key)) continue;
    const next = [...current, key];
    if (
      current.length > 0 &&
      (next.length > MAX_COST_KEYS || intentKeysQuery(next).length > MAX_COST_QUERY_LENGTH)
    ) {
      chunks.push(current);
      current = [key];
    } else {
      current = next;
    }
  }
  if (current.length > 0) chunks.push(current);
  return chunks;
}

/** Thrown to the cell of a key that cannot be asked for (BR40.3 query limit). */
export class OversizedKeyError extends Error {
  constructor() {
    super('intent key too long for /cost/intents');
    this.name = 'OversizedKeyError';
  }
}

interface Queued {
  readonly intentKey: string;
  readonly dataVersion: number;
  readonly waiting: Waiting[];
}

export function createIntentCostLoader(
  fetchBatch: FetchBatch,
  schedule: (task: () => void) => void = queueMicrotask,
): IntentCostLoader {
  const answers = new Map<string, Promise<IntentCostItem | null>>();
  // Each queued entry keeps its own data version (keys of two versions may share a tick).
  let queue = new Map<string, Queued>();
  let version = 0;
  let scheduled = false;

  const fail = (entry: Queued, err: unknown): void => {
    // A failed answer is not kept: the cell may ask again later.
    answers.delete(`${entry.intentKey}#${entry.dataVersion}`);
    for (const w of entry.waiting) w.reject(err);
  };

  const send = (entries: readonly Queued[]): void => {
    fetchBatch(entries.map((e) => e.intentKey)).then(
      (items) => {
        const byKey = new Map(items.map((i) => [i.intentKey, i]));
        for (const e of entries)
          for (const w of e.waiting) w.resolve(byKey.get(e.intentKey) ?? null);
      },
      (err: unknown) => {
        for (const e of entries) fail(e, err);
      },
    );
  };

  const flush = (): void => {
    scheduled = false;
    const queued = [...queue.values()];
    queue = new Map();
    const versions = new Set(queued.map((e) => e.dataVersion));
    for (const v of versions) {
      const byKey = new Map(
        queued.filter((e) => e.dataVersion === v).map((e) => [e.intentKey, e] as const),
      );
      for (const e of byKey.values())
        if (isOversizedKey(e.intentKey)) fail(e, new OversizedKeyError());
      for (const chunk of chunkKeys([...byKey.keys()])) send(chunk.map((k) => byKey.get(k)!));
    }
  };

  return {
    load(intentKey, dataVersion) {
      if (dataVersion !== version) {
        version = dataVersion;
        answers.clear();
      }
      const cacheKey = `${intentKey}#${dataVersion}`;
      const known = answers.get(cacheKey);
      if (known) return known;
      const promise = new Promise<IntentCostItem | null>((resolve, reject) => {
        const entry = queue.get(cacheKey);
        if (entry) entry.waiting.push({ resolve, reject });
        else queue.set(cacheKey, { intentKey, dataVersion, waiting: [{ resolve, reject }] });
      });
      answers.set(cacheKey, promise);
      if (!scheduled) {
        scheduled = true;
        schedule(flush);
      }
      return promise;
    },
    clear() {
      answers.clear();
    },
  };
}

/** The app's loader (one for all list cells). */
export const intentCostLoader = createIntentCostLoader(
  async (keys) => (await fetchIntentCosts(keys)).data,
);

export interface IntentCostState {
  readonly item: IntentCostItem | null;
  readonly loading: boolean;
  readonly failed: boolean;
}

/** The cost of one list row, through the batch loader (failures stay in the cell). */
export function useIntentCost(
  intentKey: string | null,
  loader: IntentCostLoader = intentCostLoader,
): IntentCostState {
  const { dataVersion } = useShell();
  const fullKey = intentKey === null ? null : `${intentKey}#${dataVersion}`;
  const [state, setState] = useState<{
    key: string;
    item: IntentCostItem | null;
    failed: boolean;
  } | null>(null);
  useEffect(() => {
    if (intentKey === null || fullKey === null) return undefined;
    let active = true;
    loader.load(intentKey, dataVersion).then(
      (item) => {
        if (active) setState({ key: fullKey, item, failed: false });
      },
      () => {
        if (active) setState({ key: fullKey, item: null, failed: true });
      },
    );
    return () => {
      active = false;
    };
  }, [intentKey, fullKey, dataVersion, loader]);
  if (state === null || state.key !== fullKey) return { item: null, loading: true, failed: false };
  return { item: state.item, loading: false, failed: state.failed };
}
