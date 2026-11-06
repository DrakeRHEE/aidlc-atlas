// U9 BR91.1 (AC1.3.1, AC1.3.2, AC1.3.3, AC1.3.7): a missing next record is read from the Stage
// Progress line of that stage - SKIP or S and a plan without the line are skipped (cannot judge),
// blank, -, ? and R are pending (in progress), x, an unknown mark and an unread progress record
// are done (broken). An existing file always decides first.
import { describe, expect, it } from 'vitest';
import {
  buildChain,
  missingStatus,
  stageState,
} from '../../../src/server/u9-traceability/chain/index.ts';
import type { StageChecklistItem } from '../../../src/shared/contracts/index.ts';
import { checklist, kids, records, reqFile, row, stageFile } from '../fixtures/chain-input.ts';

const item = (
  stage: string,
  mark: string,
  mode: string | null = 'EXECUTE',
): StageChecklistItem => ({
  stage,
  mark,
  mode,
  phase: 'construction',
});

describe('U9 stage state (BR91.1)', () => {
  it('reads a SKIP line as skipped, whatever its letter case', () => {
    expect(stageState([item('code-generation', ' ', 'SKIP')], 'code-generation')).toBe('skipped');
    expect(stageState([item('code-generation', 'x', 'skip')], 'code-generation')).toBe('skipped');
    expect(missingStatus('skipped')).toBe('cannot-judge');
  });

  it('reads the S mark (skipped by a jump) as skipped (AC1.3.2)', () => {
    expect(stageState([item('user-stories', 'S')], 'user-stories')).toBe('skipped');
  });

  it('reads a plan without that stage line as skipped (review R-02)', () => {
    expect(stageState([item('requirements-analysis', 'x')], 'domain-design')).toBe('skipped');
  });

  it('reads blank, -, ? and R as pending: in progress, not a break (AC1.3.3)', () => {
    for (const mark of [' ', '', '-', '?', 'R']) {
      expect(stageState([item('code-generation', mark)], 'code-generation'), mark).toBe('pending');
    }
    expect(missingStatus('pending')).toBe('in-progress');
  });

  it('reads x, an unknown mark and an unread progress record as done: a break (AC1.3.1, AC1.3.7)', () => {
    expect(stageState([item('code-generation', 'x')], 'code-generation')).toBe('done');
    expect(stageState([item('code-generation', 'X')], 'code-generation')).toBe('done');
    expect(stageState([item('code-generation', '#')], 'code-generation')).toBe('done');
    expect(stageState([], 'code-generation')).toBe('done');
    expect(stageState(undefined, 'code-generation')).toBe('done');
    expect(missingStatus('done')).toBe('broken');
  });

  it('lets an existing file decide before the progress line', () => {
    const input = records([
      reqFile([['FR1', 'f']]),
      stageFile('user-stories', [['FR1', 'OK', 'US1.1']]),
      stageFile('functional-design', [['AC1.1.1', 'OK', 'BR1.1']], 'u1-a'),
      stageFile('code-generation', [['AC1.1.1', 'OK', 'src/a.ts']], 'u1-a'),
    ]);
    // The progress record says code-generation was skipped, but its file exists: the BR1.1 line
    // missing from it is a break, not "skipped".
    const chain = buildChain(
      input,
      checklist(['user-stories', 'functional-design'], { 'code-generation': 'S' }),
      'x',
    );
    const br = row(chain, 'br', 'BR1.1');
    expect(kids(br)).toEqual(['file:code-generation@u1-a=broken']);
    expect(chain.brokenCount).toBe(1);
  });
});
