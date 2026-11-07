// U19 split panel owner rules (BR121.1, BR121.5, C36): the pure functions behind open(owner),
// the active registration, the switch target and the hand-over of an unavailable active owner.
// Runs in the node project (no DOM); the shell's rendering of these rules is covered by
// tests/u19-explorer-master-detail/web/shell-split-panel.test.tsx.
import { describe, expect, it } from 'vitest';
import {
  activeIndex,
  openTargetIndex,
  otherAvailableIndex,
  resolveOwnerId,
  resolveUnavailableActive,
} from '../../../src/web/app-shell/split-panel-owner.ts';

const TWO = [{ id: 'u1-explorer' }, { id: 'u7-demo' }] as const;
const BARE = [{}] as const; // a registration without an id (today's single-panel screens)

describe('U19 split-panel-owner (BR121.1)', () => {
  it('selects the named registration for a known id and the first for everything else', () => {
    expect(openTargetIndex('u7-demo', TWO)).toBe(1);
    expect(openTargetIndex('u1-explorer', TWO)).toBe(0);
    // Absent, non-string (click-event protection) and unknown ids = first registration.
    expect(openTargetIndex(undefined, TWO)).toBe(0);
    expect(openTargetIndex({ type: 'click' }, TWO)).toBe(0);
    expect(openTargetIndex(7, TWO)).toBe(0);
    expect(openTargetIndex('nobody', TWO)).toBe(0);
    expect(openTargetIndex('u7-demo', BARE)).toBe(0);
    expect(openTargetIndex(undefined, [])).toBe(0);
  });

  it('records the resolved owner id, null for a registration without one', () => {
    expect(resolveOwnerId('u7-demo', TWO)).toBe('u7-demo');
    expect(resolveOwnerId({ type: 'click' }, TWO)).toBe('u1-explorer');
    expect(resolveOwnerId(undefined, BARE)).toBeNull();
    expect(resolveOwnerId('anything', [])).toBeNull();
  });

  it('draws the recorded owner and falls back to the first for null or an unknown id', () => {
    expect(activeIndex('u7-demo', TWO)).toBe(1);
    expect(activeIndex(null, TWO)).toBe(0);
    expect(activeIndex('gone', TWO)).toBe(0);
  });
});

describe('U19 split-panel-owner switch and hand-over (BR121.2, BR121.5)', () => {
  it('finds the first other available registration, or null', () => {
    expect(otherAvailableIndex(0, [true, true])).toBe(1);
    expect(otherAvailableIndex(1, [true, true])).toBe(0);
    expect(otherAvailableIndex(0, [true, false])).toBeNull();
    expect(otherAvailableIndex(0, [false, false])).toBeNull();
    expect(otherAvailableIndex(0, [true])).toBeNull();
    expect(otherAvailableIndex(1, [false, false, true])).toBe(2);
  });

  it('hands an unavailable active owner over, and closes when nobody is available', () => {
    expect(resolveUnavailableActive(1, [true, false])).toEqual({ kind: 'handover', index: 0 });
    expect(resolveUnavailableActive(0, [false, true])).toEqual({ kind: 'handover', index: 1 });
    expect(resolveUnavailableActive(0, [false, false])).toEqual({ kind: 'close' });
    expect(resolveUnavailableActive(0, [false])).toEqual({ kind: 'close' });
  });
});
