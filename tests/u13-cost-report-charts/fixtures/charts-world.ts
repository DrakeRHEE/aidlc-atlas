// U13 scale world (performance-design.md section 7, NFR4.41): the U5 synthetic world at the
// design-limit size - 2,000 intents (20 projects x 5 teams x 20 intents) - with 28 plain audit
// entries and 15 priced stage completions per ordinary intent (about 86,000 audit entries,
// about 30,000 stage costs). Made up in code with a fixed seed; nothing is written to the
// repository. The entry times are synthWorld's own (2026-01-01 plus up to 300 days); the
// tests fix "now" near the end of that range.
import { synthWorld, type SynthWorld } from '../../u5-cost/fixtures/synth-cost.ts';

/** 2026-10-28 (a Wednesday) 12:00 UTC: just after the last synthetic day. */
export const SCALE_NOW = Date.parse('2026-10-28T12:00:00Z');

export function chartsWorld(snapshotId = 'u13-scale-1'): SynthWorld {
  return synthWorld({ plainPerIntent: 28, costPerIntent: 15, snapshotId });
}
