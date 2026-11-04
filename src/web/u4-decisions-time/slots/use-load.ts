// One request per key for a number slot, run again when the snapshot changes (shell
// dataVersion). A failure stays inside the slot ('불러오지 못함', logical-components.md) instead
// of becoming a page-wide notice. Answers of an earlier key are dropped.
import { useEffect, useState } from 'react';
import { useShell } from '../../app-shell/shell-context.tsx';

export interface SlotLoad<T> {
  readonly value: T | null;
  readonly failed: boolean;
}

/** Requests shared by every cell of one table (one /totals?spaceKey= call per team). */
const shared = new Map<string, Promise<unknown>>();

export function sharedRequest<T>(key: string, load: () => Promise<T>): Promise<T> {
  let found = shared.get(key) as Promise<T> | undefined;
  if (!found) {
    found = load();
    shared.set(key, found);
    found.catch(() => shared.delete(key));
    if (shared.size > 200) shared.delete(shared.keys().next().value as string);
  }
  return found;
}

export function useSlotLoad<T>(key: string | null, load: () => Promise<T>): SlotLoad<T> {
  const { dataVersion } = useShell();
  const fullKey = key === null ? null : `${key}#${dataVersion}`;
  const [state, setState] = useState<{ key: string; value: T | null; failed: boolean } | null>(
    null,
  );
  useEffect(() => {
    if (fullKey === null) return undefined;
    let active = true;
    sharedRequest(fullKey, load).then(
      (value) => {
        if (active) setState({ key: fullKey, value, failed: false });
      },
      () => {
        if (active) setState({ key: fullKey, value: null, failed: true });
      },
    );
    return () => {
      active = false;
    };
  }, [fullKey, load]);
  if (state === null || state.key !== fullKey) return { value: null, failed: false };
  return { value: state.value, failed: state.failed };
}
