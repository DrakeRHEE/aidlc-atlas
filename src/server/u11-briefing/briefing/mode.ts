// U36 briefing mode (functional-design rules.md BR361.4, BR368.8, BR368.9; nfr-design
// security-design.md SD-4; logical-components.md LC-6; C52). Pure: asked per request with the
// data mode of that request's snapshot and the test-only switch read once at start-up.
//   - 'sample': sample data without the switch - the fixed sample briefings, nothing goes out;
//   - 'simulated': sample data with ATLAS_E2E_FAKE_BRIEFING=1 - the real-mode controls (off by
//     default, consent, preview, count ledger, limits) over the fake port;
//   - 'real': real data - the switch is ignored; the settings decide and the real port answers.
// Whether briefings are on is not decided here (the service reads the switch and the consent).
import type { DataMode } from '../../../shared/contracts/index.ts';

export type BriefingMode = 'sample' | 'simulated' | 'real';

export function briefingModeOf(input: {
  readonly dataMode: DataMode;
  readonly fakeFlag: boolean;
}): BriefingMode {
  if (input.dataMode === 'real') return 'real';
  return input.fakeFlag ? 'simulated' : 'sample';
}
