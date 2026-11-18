// U36 briefing mode (BR361.4, BR368.8, BR368.9; security-design.md SD-4): sample data without the
// test-only switch is the sample mode, with it the simulation, and real data is real whatever the
// switch says.
import { installNoNetwork } from '../../u35-bedrock-client/fixtures/no-network.ts';
installNoNetwork();

import { describe, expect, it } from 'vitest';
import { briefingModeOf } from '../../../src/server/u11-briefing/briefing/mode.ts';

describe('U36 briefing mode (SD-4)', () => {
  it('is sample for sample data without the switch', () => {
    expect(briefingModeOf({ dataMode: 'demo', fakeFlag: false })).toBe('sample');
  });

  it('is simulated for sample data with the switch', () => {
    expect(briefingModeOf({ dataMode: 'demo', fakeFlag: true })).toBe('simulated');
  });

  it('is real for real data, with or without the switch (BR368.9)', () => {
    expect(briefingModeOf({ dataMode: 'real', fakeFlag: true })).toBe('real');
    expect(briefingModeOf({ dataMode: 'real', fakeFlag: false })).toBe('real');
  });
});
