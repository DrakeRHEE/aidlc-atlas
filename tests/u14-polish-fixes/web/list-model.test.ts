// U14 intent list model (BR100.2, BR101.1, AC8.1.2, AC8.2.1, NFR6.51): the filter count, the
// keys sent to C29, the progress texts in Korean and English and the key-set compare.
import { describe, expect, it } from 'vitest';
import {
  activeFilterCount,
  progressKeys,
  progressText,
  sameKeySet,
  stageCellText,
} from '../../../src/web/u3-hierarchy-people/list-model.ts';

const row = (intentKey: string, status: string) => ({ intentKey, status });

describe('U14 list model', () => {
  it('counts no filter for an empty query (AC8.1.2)', () => {
    expect(activeFilterCount({})).toBe(0);
    expect(activeFilterCount({ orgKey: '', status: undefined })).toBe(0);
  });

  it('counts each set filter, the date range as one (AC8.1.2)', () => {
    expect(activeFilterCount({ orgKey: 'o', status: 'complete' })).toBe(2);
    expect(activeFilterCount({ from: '2026-10-01', to: '2026-10-31', scope: 'mvp' })).toBe(2);
    expect(activeFilterCount({ to: '2026-10-31' })).toBe(1);
  });

  it('asks only for complete rows, in row order and without repeats', () => {
    const rows = [
      row('a', 'complete'),
      row('b', 'in-flight'),
      row('c', ' Complete'),
      row('a', 'complete'),
      row('d', 'archived'),
    ];
    expect(progressKeys(rows)).toEqual(['a', 'c']);
  });

  it('leaves a key with a comma out, sends nothing for no complete row and stops at 50', () => {
    expect(progressKeys([row('x,y', 'complete'), row('z', 'complete')])).toEqual(['z']);
    expect(progressKeys([row('b', 'in-flight')])).toEqual([]);
    const many = Array.from({ length: 60 }, (_, i) => row(`k${i}`, 'complete'));
    expect(progressKeys(many)).toHaveLength(50);
  });

  it('writes the progress text in Korean and English (AC8.2.1)', () => {
    const p = { completed: true, doneStages: 12, totalStages: 14 };
    expect(progressText(p, 'ko')).toBe('✓ 완료 · 끝난 단계 12 / 14');
    expect(progressText(p, 'en')).toBe('✓ Complete · stages done 12 / 14');
  });

  it('writes only "✓ 완료" for 0 stages, no answer, or C29 saying not complete', () => {
    expect(progressText({ completed: true, doneStages: 0, totalStages: 0 }, 'ko')).toBe('✓ 완료');
    expect(progressText(null, 'ko')).toBe('✓ 완료');
    expect(progressText(undefined, 'en')).toBe('✓ Complete');
    expect(progressText({ completed: false, doneStages: 3, totalStages: 4 }, 'ko')).toBe('✓ 완료');
    // Rows that are not complete keep their stage name or the dash.
    expect(stageCellText({ status: 'in-flight', currentStage: 'units' }, null, 'ko', '—')).toBe(
      'units',
    );
    expect(stageCellText({ status: 'in-flight', currentStage: null }, null, 'ko', '—')).toBe('—');
    expect(
      stageCellText(
        { status: 'complete', currentStage: null },
        { completed: true, doneStages: 1, totalStages: 2 },
        'ko',
        '—',
      ),
    ).toBe('✓ 완료 · 끝난 단계 1 / 2');
  });

  it('compares key sets regardless of order and repeats', () => {
    expect(sameKeySet(['a', 'b'], ['b', 'a'])).toBe(true);
    expect(sameKeySet(['a', 'a', 'b'], ['b', 'a'])).toBe(true);
    expect(sameKeySet(['a'], ['a', 'b'])).toBe(false);
    expect(sameKeySet(['a', 'c'], ['a', 'b'])).toBe(false);
    expect(sameKeySet([], [])).toBe(true);
  });
});
