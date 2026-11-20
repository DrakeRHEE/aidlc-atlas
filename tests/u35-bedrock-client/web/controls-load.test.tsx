// U35 owner test of the entry door's controls module load (src/web/u11-briefing/settings/boundary.tsx
// is a U35 PATH_TARGETS path; U42 PD-3, logical-components.md LC-10a; Build and Test Loop-back 1):
// a failed load is forgotten, so the next call loads the controls module again and succeeds. The
// door is imported fresh so its remembered promise starts empty, and `controlsLoader.load` is put
// back after the case. No network: the load is the local lazy import of BriefingControls.tsx.
import { afterEach, describe, expect, it, vi } from 'vitest';

type Door = typeof import('../../../src/web/u11-briefing/settings/boundary.tsx');
const freshDoor = async (): Promise<Door> => {
  vi.resetModules();
  return import('../../../src/web/u11-briefing/settings/boundary.tsx');
};

afterEach(() => vi.restoreAllMocks());

describe('U35 loadBriefingControls after a failed load', () => {
  it('rejects the first call and loads again on the second call', async () => {
    const door = await freshDoor();
    const load = vi
      .spyOn(door.controlsLoader, 'load')
      .mockImplementationOnce(() => Promise.reject(new Error('chunk failed')));
    try {
      await expect(door.loadBriefingControls()).rejects.toThrow('chunk failed');
      const module = await door.loadBriefingControls();
      expect(typeof module.BriefingSwitch).toBe('function');
      expect(load).toHaveBeenCalledTimes(2);
    } finally {
      load.mockRestore();
    }
  });
});
