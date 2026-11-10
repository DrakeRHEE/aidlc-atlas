// U27 graph stage-label visibility (BR252.1, BR252.2, NFR1.272, NFR6.271; AC8.1.1): the greedy
// pass hides a label whose estimated box (plus the slack gap) reaches the last shown label,
// shows labels that are apart, judges against the last SHOWN label (not a hidden one), counts
// Korean text wider than Latin text, and gives an empty answer for no boundaries. Made-up names.
import { describe, expect, it } from 'vitest';
import {
  LABEL_FONT_SIZE,
  LABEL_GAP,
  LABEL_OFFSET,
  labelVisibility,
  labelWidth,
} from '../../../src/web/u4-decisions-time/graph/label-visibility.ts';

describe('label width estimate', () => {
  it('counts Latin characters narrower than Korean ones', () => {
    expect(labelWidth('abcd')).toBeCloseTo(4 * 0.6 * LABEL_FONT_SIZE);
    expect(labelWidth('단계')).toBe(2 * LABEL_FONT_SIZE);
    expect(labelWidth('(단계 없음)')).toBeGreaterThan(labelWidth('(no stage)') - 12);
    expect(labelWidth('', 10)).toBe(0);
    expect(labelWidth('ab', 10)).toBeCloseTo(12);
  });
});

describe('greedy label visibility (BR252.1)', () => {
  const name = 'requirements-analysis'; // 21 characters, about 151 units wide

  it('hides a label that would cross the label before it', () => {
    expect(labelVisibility([100, 150], [name, 'user-stories'])).toEqual([true, false]);
  });

  it('shows labels that are far enough apart', () => {
    const second = 100 + labelWidth(name) + LABEL_GAP;
    expect(labelVisibility([100, second], [name, 'user-stories'])).toEqual([true, true]);
  });

  it('keeps the slack gap: a label just inside the gap is hidden', () => {
    const touching = 100 + labelWidth(name) + LABEL_GAP - 1;
    expect(labelVisibility([100, touching], [name, 'x'])).toEqual([true, false]);
    expect(labelVisibility([100, touching], [name, 'x'], { gap: 0 })).toEqual([true, true]);
  });

  it('judges against the last shown label, not a hidden one', () => {
    // b is hidden under a; c clears a (though it would cross b's box) and is shown.
    const c = 100 + labelWidth(name) + LABEL_GAP;
    expect(labelVisibility([100, 120, c], [name, name, 'c'])).toEqual([true, false, true]);
  });

  it('hides more in Korean than in English when the names differ in width (ko/en)', () => {
    const xs = [100, 190];
    expect(labelVisibility(xs, ['(no stage)', 'intent-capture'])).toEqual([true, true]);
    expect(labelVisibility(xs, ['(단계 없음 단계 없음)', 'intent-capture'])).toEqual([true, false]);
  });

  it('shows the last label at the right end whatever its length (the drawing clips it)', () => {
    const shown = labelVisibility([100, 950], ['a', name.repeat(4)]);
    expect(shown).toEqual([true, true]);
    expect(950 + LABEL_OFFSET + labelWidth(name.repeat(4))).toBeGreaterThan(1000);
  });

  it('gives nothing for no boundary and shows a single one (NFR6.271)', () => {
    expect(labelVisibility([], [])).toEqual([]);
    expect(labelVisibility([5], ['only'])).toEqual([true]);
    // A missing name counts as an empty label instead of throwing.
    expect(labelVisibility([5, 6], [])).toEqual([true, false]);
    expect(labelVisibility([5, 5 + LABEL_GAP], [], { fontSize: 20 })).toEqual([true, true]);
  });
});
