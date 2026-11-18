// U42 controls module load of the entry door (PD-3; logical-components.md LC-10a; NFR6.421):
// one module-level promise remembers the load - two calls get the same promise - and a failed
// load is forgotten, so the next call loads again (the U43 GlossaryPopover way). Each case
// imports a fresh door so the remembered promise starts empty.
import { beforeEach, describe, expect, it, vi } from 'vitest';

type Door = typeof import('../../../src/web/u11-briefing/settings/boundary.tsx');
const freshDoor = async (): Promise<Door> => {
  vi.resetModules();
  return import('../../../src/web/u11-briefing/settings/boundary.tsx');
};

beforeEach(() => vi.restoreAllMocks());

describe('U42 loadBriefingControls (PD-3)', () => {
  it('gives the same promise to two calls and the module with its parts', async () => {
    const door = await freshDoor();
    const first = door.loadBriefingControls();
    expect(door.loadBriefingControls()).toBe(first);
    const module = await first;
    expect(typeof module.BriefingSwitch).toBe('function');
    expect(typeof module.PeriodLimitField).toBe('function');
    expect(typeof module.ConsentLine).toBe('function');
    expect(typeof module.ConsentModal).toBe('function');
    expect(typeof module.needsConsent).toBe('function');
  });

  it('forgets a failed load, so the next call loads again', async () => {
    const door = await freshDoor();
    const real = door.controlsLoader.load;
    const load = vi
      .spyOn(door.controlsLoader, 'load')
      .mockImplementationOnce(() => Promise.reject(new Error('chunk')));
    await expect(door.loadBriefingControls()).rejects.toThrow('chunk');
    load.mockImplementation(real);
    const again = door.loadBriefingControls();
    expect(typeof (await again).limitOf).toBe('function');
    expect(load).toHaveBeenCalledTimes(2);
    expect(door.loadBriefingControls()).toBe(again);
  });
});
