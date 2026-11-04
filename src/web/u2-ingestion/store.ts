// Small shared state of the U2 screens (top bar, notices, settings page). Registrations
// cannot add React providers, so this is an external store read with useSyncExternalStore.
import { useSyncExternalStore } from 'react';
import type { DataMode, Meta, ReadStatus, Source } from '../../shared/contracts/index.ts';
import type { SettingsView } from './api.ts';

export interface U2State {
  readonly settings: SettingsView | null;
  /** Registered sources; null until loaded. */
  readonly sources: readonly Source[] | null;
  /** Set when the re-read button got 409 (cleared when dismissed). */
  readonly busy: boolean;
  /** The last re-read was started with the button (failure text, BR11.3). */
  readonly startedByButton: boolean;
  readonly recoveredDismissed: boolean;
  /** The mode the person just switched to, until a snapshot of that mode arrives (BR7.3). */
  readonly pendingMode: DataMode | null;
  /** When that switch was asked (UTC ISO 8601). */
  readonly switchRequestedAt: string | null;
}

const initial: U2State = {
  settings: null,
  sources: null,
  busy: false,
  startedByButton: false,
  recoveredDismissed: false,
  pendingMode: null,
  switchRequestedAt: null,
};

let state: U2State = initial;
const listeners = new Set<() => void>();

export function setU2State(change: Partial<U2State>): void {
  state = { ...state, ...change };
  for (const listener of listeners) listener();
}

export function resetU2State(): void {
  state = initial;
  for (const listener of listeners) listener();
}

const subscribe = (listener: () => void): (() => void) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};

export function useU2State(): U2State {
  return useSyncExternalStore(
    subscribe,
    () => state,
    () => state,
  );
}

export interface SwitchState {
  /** The saved (or just asked) mode differs from the snapshot's and no failure since: "switching". */
  readonly switching: boolean;
  /** The switch read failed: "switch failed — still <snapshot mode> data". */
  readonly failed: boolean;
}

/**
 * BR7.3 from the status, the snapshot meta and the pending switch. The pending mode makes
 * "switching" show from the click on, even before the server has started the read.
 */
export function switchStateOf(
  status: ReadStatus | null,
  meta: Meta | null,
  u2: U2State,
): SwitchState {
  if (status === null || meta === null) return { switching: false, failed: false };
  const wanted = u2.pendingMode ?? status.settingsDataMode;
  if (wanted === meta.dataMode) return { switching: false, failed: false };
  const failedSince =
    status.state === 'failed' &&
    (u2.switchRequestedAt === null || (status.lastFailureAt ?? '') >= u2.switchRequestedAt);
  return { switching: !failedSince, failed: failedSince };
}

/** HH:MM in this computer's time zone (NFR8.2). */
export function formatTime(iso: string | null, lang: string): string | null {
  if (iso === null) return null;
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return null;
  return new Intl.DateTimeFormat(lang === 'en' ? 'en-GB' : 'ko-KR', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).format(date);
}
