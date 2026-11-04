// One request per key for a U6 slot, run again when the snapshot changes (shell dataVersion).
// The slot loads on its own after the U3 / U4 screen is drawn (NFR1.56); a failure stays inside
// the slot ('불러오지 못함') instead of becoming a page-wide notice. Answers of an earlier key are
// dropped (the same ignore-flag pattern as U4's use-load, kept inside U6).
import { useEffect, useState } from 'react';
import { useShell } from '../../app-shell/shell-context.tsx';

export interface SlotLoad<T> {
  readonly value: T | null;
  readonly failed: boolean;
}

export function useGovernanceLoad<T>(key: string | null, load: () => Promise<T>): SlotLoad<T> {
  const { dataVersion } = useShell();
  const fullKey = key === null ? null : `${key}#${dataVersion}`;
  const [state, setState] = useState<{ key: string; value: T | null; failed: boolean } | null>(
    null,
  );
  useEffect(() => {
    if (fullKey === null) return undefined;
    let active = true;
    load().then(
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
