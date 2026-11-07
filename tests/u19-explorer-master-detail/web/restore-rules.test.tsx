// Review fix regressions (code review Major 1, BR119.5 / BR121.2): (1) a selection whose data
// is still loading keeps the explorer AVAILABLE, so the shell never hands the panel to the
// guide in the gap between a user selection and its data (symptom A - choosing an intent
// during a running tour); (2) the restore rule reads the PANEL state, not another unit's id:
// a stale foreign activeOwner on a CLOSED panel (left behind when the tour ended elsewhere)
// no longer blocks URL restores (symptom B), while an OPEN panel under another owner (a
// running tour in front) is never stolen by a history move.
import { renderHook, act } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import {
  EXPLORER_PANEL_OWNER,
  clearExplorerPanelState,
  setExplorerPanelPending,
  setExplorerPanelState,
  shouldOpenOnRestore,
  useExplorerPanelAvailable,
  useExplorerPanelPending,
  type ExplorerPanelData,
} from '../../../src/web/u1-walking-skeleton/explorer-panel-state.ts';

const DATA: ExplorerPanelData = {
  selection: { level: 'org', key: 'org-1', name: 'Demo Org' },
  projectCount: 1,
  spaceCount: 2,
  intentTotal: 3,
};

afterEach(() => {
  act(() => clearExplorerPanelState());
});

describe('U19 pending selection availability (review Major 1, symptom A)', () => {
  it('stays available while a selection is loading, with no verified data yet', () => {
    const { result } = renderHook(() => useExplorerPanelAvailable());
    expect(result.current).toBe(false);
    act(() => setExplorerPanelPending(true));
    expect(result.current).toBe(true); // the loading gap never hands the panel over
    act(() => {
      setExplorerPanelState(DATA);
      setExplorerPanelPending(false);
    });
    expect(result.current).toBe(true);
  });

  it('reports the pending state for the panel loading card and clears it with the store', () => {
    const { result } = renderHook(() => useExplorerPanelPending());
    act(() => setExplorerPanelPending(true));
    expect(result.current).toBe(true);
    act(() => clearExplorerPanelState());
    expect(result.current).toBe(false);
    const { result: available } = renderHook(() => useExplorerPanelAvailable());
    expect(available.current).toBe(false);
  });
});

describe('U19 restore rule (review Major 1, symptom B)', () => {
  it('opens on a restore when the panel is closed, even with a stale foreign activeOwner', () => {
    // The tour ended on another screen: the shell closed the panel but activeOwner stays.
    expect(shouldOpenOnRestore(false, 'u7-demo', EXPLORER_PANEL_OWNER)).toBe(true);
    expect(shouldOpenOnRestore(false, null, EXPLORER_PANEL_OWNER)).toBe(true);
  });

  it('never steals an open panel from another owner (a running tour in front)', () => {
    expect(shouldOpenOnRestore(true, 'u7-demo', EXPLORER_PANEL_OWNER)).toBe(false);
  });

  it('opens when the panel is already its own, or open without a recorded owner', () => {
    expect(shouldOpenOnRestore(true, EXPLORER_PANEL_OWNER, EXPLORER_PANEL_OWNER)).toBe(true);
    expect(shouldOpenOnRestore(true, null, EXPLORER_PANEL_OWNER)).toBe(true);
  });
});
