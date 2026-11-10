// U22 delta display calculation (BR201.1-BR201.3; AC5.1.1, AC5.1.3, AC5.2.1; NFR6.221):
// every row of the input-to-display table of nfr-requirements/security-requirements.md, and
// the full state x goodDirection colour mapping. No DOM - the chip only draws this result.
import { describe, expect, it } from 'vitest';
import { deltaDisplay, type Delta } from '../../../src/web/app-shell/visual/delta-format.ts';

const display = (delta: Delta) => deltaDisplay(delta);

describe('deltaDisplay percent text (BR201.2, NFR6.221 table)', () => {
  it('rounds +12.4 half-up to "▲ +12%" with the state words SR-only', () => {
    const d = display({ state: 'up', pct: 12.4 });
    expect(d.symbol).toBe('▲');
    expect(d.pctText).toBe('+12%');
    expect(d.stateKey).toBe('u10.visual.delta.up');
    expect(d.stateTextVisible).toBe(false);
  });

  it('shows -52.0 as "▼ -52%"', () => {
    const d = display({ state: 'down', pct: -52.0 });
    expect(d.symbol).toBe('▼');
    expect(d.pctText).toBe('-52%');
    expect(d.stateKey).toBe('u10.visual.delta.down');
  });

  it('derives the sign from the state, so a contradictory input sign is safe', () => {
    // state=down with a positive pct (the table's contradiction row): absolute value + state
    // sign gives the same "-52%" as a correctly signed input.
    expect(display({ state: 'down', pct: 52.0 }).pctText).toBe('-52%');
    expect(display({ state: 'up', pct: -12.4 }).pctText).toBe('+12%');
  });

  it('rounds half-up (12.5 -> 13) on the absolute value', () => {
    expect(display({ state: 'up', pct: 12.5 }).pctText).toBe('+13%');
    expect(display({ state: 'down', pct: -12.5 }).pctText).toBe('-13%');
  });

  it('keeps a rounded zero as "+0%" (the symbol and words carry the direction)', () => {
    expect(display({ state: 'up', pct: 0.3 }).pctText).toBe('+0%');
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
