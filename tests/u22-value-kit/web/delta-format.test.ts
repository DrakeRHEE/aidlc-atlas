// U22 delta display calculation (BR201.1-BR201.3; AC5.1.1, AC5.1.3, AC5.2.1; NFR6.221):
// every row of the input-to-display table of nfr-requirements/security-requirements.md, and
// the full state x goodDirection colour mapping. No DOM - the chip only draws this result.
// U38 (BR386.3, AC6.2.4): the figures lose their sign ("12%", "2.3"); the expected values moved,
// the assertions stayed. U38 (BR386.4, AC6.2.5): the big-change rows are added here, in the
// owner folder, so the U22-scoped run keeps delta-format.ts at its path target on its own
// (team.md owner rule, NFR9.382).
import { describe, expect, it } from 'vitest';
import {
  BIG_CHANGE_PCT,
  deltaDisplay,
  type Delta,
} from '../../../src/web/app-shell/visual/delta-format.ts';

const display = (delta: Delta) => deltaDisplay(delta);

describe('deltaDisplay percent text (BR201.2, NFR6.221 table)', () => {
  it('rounds +12.4 half-up to "▲ 12%" with the state words SR-only (U38: no sign)', () => {
    const d = display({ state: 'up', pct: 12.4 });
    expect(d.symbol).toBe('▲');
    expect(d.pctText).toBe('12%');
    expect(d.stateKey).toBe('u10.visual.delta.up');
    expect(d.stateTextVisible).toBe(false);
  });

  it('shows -52.0 as "▼ 52%" (U38: no sign)', () => {
    const d = display({ state: 'down', pct: -52.0 });
    expect(d.symbol).toBe('▼');
    expect(d.pctText).toBe('52%');
    expect(d.stateKey).toBe('u10.visual.delta.down');
  });

  it('takes the absolute value, so a contradictory input sign is safe', () => {
    // state=down with a positive pct (the table's contradiction row): the absolute value gives
    // the same "52%" as a correctly signed input (U38: the arrow carries the direction).
    expect(display({ state: 'down', pct: 52.0 }).pctText).toBe('52%');
    expect(display({ state: 'up', pct: -12.4 }).pctText).toBe('12%');
  });

  it('rounds half-up (12.5 -> 13) on the absolute value', () => {
    expect(display({ state: 'up', pct: 12.5 }).pctText).toBe('13%');
    expect(display({ state: 'down', pct: -12.5 }).pctText).toBe('13%');
  });

  it('keeps a rounded zero as "0%" (the symbol and words carry the direction)', () => {
    expect(display({ state: 'up', pct: 0.3 }).pctText).toBe('0%');
  });

  it('omits the percent for a missing pct and shows the state words', () => {
    const d = display({ state: 'up' });
    expect(d.pctText).toBeNull();
    expect(d.symbol).toBe('▲');
    expect(d.stateTextVisible).toBe(true);
  });

  it('omits the percent for NaN and Infinity without throwing', () => {
    expect(display({ state: 'up', pct: Number.NaN }).pctText).toBeNull();
    expect(display({ state: 'down', pct: Number.POSITIVE_INFINITY }).pctText).toBeNull();
    expect(display({ state: 'up', pct: Number.NaN }).stateTextVisible).toBe(true);
  });

  it('shows "—" with the words for none, ignoring any pct', () => {
    const d = display({ state: 'none', pct: 7 });
    expect(d.symbol).toBe('—');
    expect(d.pctText).toBeNull();
    expect(d.stateKey).toBe('u10.visual.delta.none');
    expect(d.stateTextVisible).toBe(true);
  });

  it('shows "—" with the words for new (no denominator), ignoring any pct', () => {
    const d = display({ state: 'new', pct: 100 });
    expect(d.symbol).toBe('—');
    expect(d.pctText).toBeNull();
    expect(d.stateKey).toBe('u10.visual.delta.new');
  });
});

// U25 (BR235.4): the percentage-point rows. They live in this owner folder so the U22-scoped
// run keeps delta-format.ts at its path target on its own (team.md owner rule).
describe('deltaDisplay percentage points (U25 BR235.4)', () => {
  it('shows up in points with one decimal, no sign (U38) and the ppValue template', () => {
    const d = display({ state: 'up', pct: 2.34, unit: 'pp' });
    expect(d.pctText).toBe('2.3');
    expect(d.pctTemplateKey).toBe('u10.visual.delta.ppValue');
    expect(d.symbol).toBe('▲');
    expect(d.stateTextVisible).toBe(false);
  });

  it('shows down in points from either input sign', () => {
    expect(display({ state: 'down', pct: -1, unit: 'pp' }).pctText).toBe('1.0');
    expect(display({ state: 'down', pct: 12.3, unit: 'pp' }).pctText).toBe('12.3');
  });

  it('keeps a rounded zero as "0.0" (as U22 keeps "0%")', () => {
    expect(display({ state: 'up', pct: 0.04, unit: 'pp' }).pctText).toBe('0.0');
    expect(display({ state: 'down', pct: -0.049, unit: 'pp' }).pctText).toBe('0.0');
  });

  it('rounds half-up at the one-decimal boundary on the absolute value', () => {
    expect(display({ state: 'up', pct: 2.25, unit: 'pp' }).pctText).toBe('2.3');
    expect(display({ state: 'down', pct: -2.25, unit: 'pp' }).pctText).toBe('2.3');
    expect(display({ state: 'up', pct: 2.249, unit: 'pp' }).pctText).toBe('2.2');
  });

  it('reads a missing, pct or unknown unit as a relative percent with no template', () => {
    expect(display({ state: 'up', pct: 2.34 }).pctTemplateKey).toBeNull();
    expect(display({ state: 'up', pct: 2.34, unit: 'pct' }).pctText).toBe('2%');
    const unknown = display({ state: 'up', pct: 2.34, unit: 'bp' as Delta['unit'] });
    expect(unknown.pctText).toBe('2%');
    expect(unknown.pctTemplateKey).toBeNull();
  });

  it('omits a NaN point figure and its template without throwing, words visible', () => {
    const d = display({ state: 'up', pct: Number.NaN, unit: 'pp' });
    expect(d.pctText).toBeNull();
    expect(d.pctTemplateKey).toBeNull();
    expect(d.stateTextVisible).toBe(true);
    expect(display({ state: 'none', pct: 3, unit: 'pp' }).pctTemplateKey).toBeNull();
  });
});

// U38 (BR386.4, AC6.2.5, Q2 A): a relative percent whose ROUNDED absolute value is 1000 or more
// is shown as words with the signed exact value kept for the popover; points never are.
describe('deltaDisplay big changes (U38 BR386.4)', () => {
  it('keeps 999.4 as a figure "999%" with no exact text', () => {
    const d = display({ state: 'up', pct: 999.4 });
    expect(d.pctText).toBe('999%');
    expect(d.stateKey).toBe('u10.visual.delta.up');
    expect(d.exactText).toBeNull();
    expect(BIG_CHANGE_PCT).toBe(1000);
  });

  it('turns 999.5 (rounds to 1000) into "크게 늘어남" with the exact value "+1000%"', () => {
    const d = display({ state: 'up', pct: 999.5, goodDirection: 'up' });
    expect(d.pctText).toBeNull();
    expect(d.stateKey).toBe('u10.visual.delta.bigUp');
    expect(d.stateTextVisible).toBe(true);
    expect(d.exactText).toBe('+1000%');
    expect(d.meaning).toBe('delta.good');
  });

  it('turns 1000 and 5285 up into big up, keeping the arrow', () => {
    expect(display({ state: 'up', pct: 1000 }).stateKey).toBe('u10.visual.delta.bigUp');
    const d = display({ state: 'up', pct: 5285.2 });
    expect(d.symbol).toBe('▲');
    expect(d.exactText).toBe('+5285%');
  });

  it('turns -1000 down into big down with a negative exact value', () => {
    const d = display({ state: 'down', pct: -1000 });
    expect(d.symbol).toBe('▼');
    expect(d.pctText).toBeNull();
    expect(d.stateKey).toBe('u10.visual.delta.bigDown');
    expect(d.exactText).toBe('-1000%');
  });

  it('never applies to percentage points: 2000 pp stays "2000.0" in the ppValue template', () => {
    const d = display({ state: 'up', pct: 2000, unit: 'pp' });
    expect(d.pctText).toBe('2000.0');
    expect(d.pctTemplateKey).toBe('u10.visual.delta.ppValue');
    expect(d.stateKey).toBe('u10.visual.delta.up');
    expect(d.exactText).toBeNull();
  });

  it('has no exact text for none, new or a missing percent', () => {
    expect(display({ state: 'none', pct: 5000 }).exactText).toBeNull();
    expect(display({ state: 'new', pct: 5000 }).exactText).toBeNull();
    expect(display({ state: 'up' }).exactText).toBeNull();
  });
});

describe('deltaDisplay colour mapping (BR201.3, AC5.2.1)', () => {
  it('is neutral without a goodDirection, whatever the state', () => {
    expect(display({ state: 'up', pct: 12 }).meaning).toBe('delta.neutral');
    expect(display({ state: 'down', pct: -3 }).meaning).toBe('delta.neutral');
  });

  it('is neutral for none and new even with a goodDirection', () => {
    expect(display({ state: 'none', goodDirection: 'up' }).meaning).toBe('delta.neutral');
    expect(display({ state: 'new', goodDirection: 'down' }).meaning).toBe('delta.neutral');
  });

  it('is good when the state equals the good direction (completion up, cost down)', () => {
    expect(display({ state: 'up', pct: 12, goodDirection: 'up' }).meaning).toBe('delta.good');
    expect(display({ state: 'down', pct: -8, goodDirection: 'down' }).meaning).toBe('delta.good');
  });

  it('is bad on a mismatch (cost up, completion down) - same ▲, different colour', () => {
    expect(display({ state: 'up', pct: 12, goodDirection: 'down' }).meaning).toBe('delta.bad');
    expect(display({ state: 'down', pct: -8, goodDirection: 'up' }).meaning).toBe('delta.bad');
  });

  it('keeps colour and percent independent: a NaN pct still maps the colour', () => {
    const d = display({ state: 'up', pct: Number.NaN, goodDirection: 'down' });
    expect(d.meaning).toBe('delta.bad');
    expect(d.pctText).toBeNull();
  });
});
