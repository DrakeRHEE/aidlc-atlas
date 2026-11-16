// U40 phase progress (BR401.2, BR401.3; NFR2.401, NFR6.401): the five phases in their fixed
// order, the name match (case and outer spaces), a missing phase drawn as Skipped, an unknown
// status as Pending, names outside the five dropped and counted, and the gantt groups using the
// same match. Values are made up.
import { describe, expect, it } from 'vitest';
import {
  canonicalPhase,
  PHASE_IDS,
  phaseStripModel,
} from '../../../src/web/app-shell/visual/phase-progress.ts';
import { groupKeyOf } from '../../../src/web/u4-decisions-time/timeline/gantt-groups.ts';
import type { GanttRow } from '../../../src/web/u4-decisions-time/timeline/gantt-rows.ts';

const statuses = (progress: Record<string, string>) =>
  phaseStripModel(progress).items.map((i) => `${i.phase}:${i.status}`);

describe('canonicalPhase (BR401.2)', () => {
  it('keeps the five ids in the AI-DLC order', () => {
    expect(PHASE_IDS).toEqual([
      'initialization',
      'ideation',
      'inception',
      'construction',
      'operation',
    ]);
  });

  it('ignores case and outer spaces, and gives null outside the five', () => {
    expect(canonicalPhase('Construction')).toBe('construction');
    expect(canonicalPhase('  OPERATION ')).toBe('operation');
    expect(canonicalPhase('Testing')).toBeNull();
    expect(canonicalPhase('')).toBeNull();
    expect(canonicalPhase(null)).toBeNull();
    expect(canonicalPhase(undefined)).toBeNull();
  });
});

describe('phaseStripModel (BR401.2, BR401.3)', () => {
  it('draws the five recorded phases in the fixed order, whatever the record order', () => {
    expect(
      statuses({
        Operation: 'Pending',
        Construction: 'Active',
        Initialization: 'Verified',
        Inception: 'Verified',
        Ideation: 'Skipped',
      }),
    ).toEqual([
      'initialization:Verified',
      'ideation:Skipped',
      'inception:Verified',
      'construction:Active',
      'operation:Pending',
    ]);
  });

  it('draws a phase the record does not name as Skipped (a classic scope, AC9.3.4)', () => {
    expect(
      statuses({ Initialization: 'Verified', Inception: 'Active', Construction: 'Pending' }),
    ).toEqual([
      'initialization:Verified',
      'ideation:Skipped',
      'inception:Active',
      'construction:Pending',
      'operation:Skipped',
    ]);
  });

  it('draws an unknown status as Pending and never throws (NFR6.401)', () => {
    expect(statuses({ Inception: 'Done', Construction: '' })).toEqual([
      'initialization:Skipped',
      'ideation:Skipped',
      'inception:Pending',
      'construction:Pending',
      'operation:Skipped',
    ]);
  });

  it('drops a name outside the five and counts it, the record text never in the items', () => {
    const model = phaseStripModel({
      Inception: 'Verified',
      'Plugin <b>review</b>': 'Active',
      Testing: 'Verified',
    });
    expect(model.dropped).toBe(2);
    expect(model.items).toHaveLength(5);
    expect(JSON.stringify(model.items)).not.toContain('review');
    expect(JSON.stringify(model.items)).not.toContain('Testing');
  });

  it('keeps the first of two names that match the same phase', () => {
    const model = phaseStripModel({ inception: 'Active', ' Inception ': 'Verified' });
    expect(model.items[2]).toEqual({ phase: 'inception', status: 'Active' });
    expect(model.dropped).toBe(0);
  });

  it('gives five Skipped items for an empty map', () => {
    const model = phaseStripModel({});
    expect(model.items.every((i) => i.status === 'Skipped')).toBe(true);
    expect(model.dropped).toBe(0);
  });
});

describe('the gantt groups share the match (BR401.2)', () => {
  const rowOf = (phase: string | null, attributionPhase?: string): GanttRow =>
    ({
      id: 'r',
      kind: 'stage',
      phase,
      ...(attributionPhase === undefined ? {} : { attribution: { phase: attributionPhase } }),
    }) as unknown as GanttRow;

  it('puts a row in the same phase canonicalPhase names, else in 기타', () => {
    expect(groupKeyOf(rowOf(' Operation'))).toBe('operation');
    expect(groupKeyOf(rowOf('inception', 'Construction'))).toBe('construction');
    expect(groupKeyOf(rowOf('Testing'))).toBe('other');
    expect(groupKeyOf(rowOf(null))).toBe('other');
  });
});
