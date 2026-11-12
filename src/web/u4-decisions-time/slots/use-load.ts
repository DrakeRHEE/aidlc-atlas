// One request per key for a number slot, run again when the snapshot changes (shell
// dataVersion). A failure stays inside the slot ('불러오지 못함', logical-components.md) instead
// of becoming a page-wide notice. Answers of an earlier key are dropped. Requests of one key
// are shared by every cell of one table (one /totals?spaceKey= call per team).
// U30 (BR302.1, BR302.2): the shared app-shell hook does all of this (share mode, never
// aborted); this file keeps the U4 name for its callers.
import { useResource } from '../../app-shell/use-resource.ts';

export interface SlotLoad<T> {
  readonly value: T | null;
  readonly failed: boolean;
}

export function useSlotLoad<T>(key: string | null, load: () => Promise<T>): SlotLoad<T> {
  return useResource(key, load, { share: true });
}
