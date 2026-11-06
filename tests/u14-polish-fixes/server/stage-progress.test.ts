// U14 stageProgress (BR101.1, AC8.2.1, C29): SKIP in any letter case and the S / s marks are
// left out of the total, x and X are done, a missing checklist gives 0 and 0, and completed
// follows the shared status rule. Made-up records only.
import { describe, expect, it } from 'vitest';
import type { StageChecklistItem } from '../../../src/shared/contracts/index.ts';
import { stageProgress } from '../../../src/server/u3-hierarchy-people/directory/progress.ts';
import { intentRecord } from '../../u3-hierarchy-people/fixtures/snapshot-builder.ts';

const line = (mark: string, mode: string | null = 'EXECUTE'): StageChecklistItem => ({
  stage: `stage-${mark}-${mode ?? 'none'}`,
  mark,
  mode,
  phase: 'construction',
});

const progressOf = (lines: StageChecklistItem[] | undefined, status = 'complete') =>
  stageProgress(
    intentRecord({ slug: 'p', status, ...(lines !== undefined ? { stageChecklist: lines } : {}) }),
  );

describe('U14 stageProgress (C29)', () => {
  it('leaves SKIP lines out of the total whatever their letter case', () => {
    const result = progressOf([line('x'), line(' ', 'SKIP'), line('x', 'skip'), line(' ', 'Skip')]);
    expect(result).toEqual({ completed: true, doneStages: 1, totalStages: 1 });
  });

  it('leaves the S and s marks out of the total', () => {
    expect(progressOf([line('x'), line('S'), line('s'), line(' ')])).toEqual({
      completed: true,
      doneStages: 1,
      totalStages: 2,
    });
  });

  it('counts both x and X as done', () => {
    expect(progressOf([line('x'), line('X'), line(' ')])).toMatchObject({
      doneStages: 2,
      totalStages: 3,
    });
  });

  it('counts in-progress and other marks in the total but not as done', () => {
    expect(progressOf([line('-'), line('?'), line('R'), line('~')])).toMatchObject({
      doneStages: 0,
      totalStages: 4,
    });
  });

  it('gives 0 and 0 when the record has no checklist or an empty one', () => {
    expect(progressOf(undefined)).toEqual({ completed: true, doneStages: 0, totalStages: 0 });
    expect(progressOf([])).toEqual({ completed: true, doneStages: 0, totalStages: 0 });
  });

  it('is completed only for a status the shared rule groups as complete', () => {
    expect(progressOf([line('x')], ' Complete ').completed).toBe(true);
    expect(progressOf([line('x')], 'in-flight').completed).toBe(false);
    expect(progressOf([line('x')], 'archived').completed).toBe(false);
  });

  it('counts a mixed checklist shaped like a real one', () => {
    const lines = [
      line('x', 'EXECUTE'),
      line('x', 'EXECUTE'),
      line('S', 'SKIP'),
      line('x', 'EXECUTE'),
      line(' ', 'SKIP'),
      line('-', 'EXECUTE'),
      line(' ', 'EXECUTE'),
    ];
    expect(progressOf(lines)).toEqual({ completed: true, doneStages: 3, totalStages: 5 });
  });

  it('treats a line without a mode as counted', () => {
    expect(progressOf([line('x', null), line(' ', null), line('S', null)])).toMatchObject({
      doneStages: 1,
      totalStages: 2,
    });
  });
});
