// One request per key for a U6 slot, run again when the snapshot changes (shell dataVersion).
// The slot loads on its own after the U3 / U4 screen is drawn (NFR1.56); a failure stays inside
// the slot ('불러오지 못함') instead of becoming a page-wide notice. Answers of an earlier key are
// dropped.
// U30 (BR302.1, BR302.2): the shared app-shell hook does all of this; this file keeps the U6
// name for its callers. The U6 loads take no signal, so a replaced request still runs to its
// end and its answer is dropped, as before.
import { useResource } from '../../app-shell/use-resource.ts';

export interface SlotLoad<T> {
  readonly value: T | null;
  readonly failed: boolean;
}

export function useGovernanceLoad<T>(key: string | null, load: () => Promise<T>): SlotLoad<T> {
  return useResource(key, load);
}
