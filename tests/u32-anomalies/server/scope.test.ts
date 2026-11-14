// U32 scopes and read states (AC1.2.1-AC1.2.3; BR322.2, BR322.3; reliability-design.md R1;
// performance-design.md sections 3-4): the organization list is the sum of the space lists,
// an intent list is part of its space list, every line of the read-state decision table, and
// the 500-row answer limit with total and counts left whole. Made-up input.
import { describe, expect, it } from 'vitest';
import { ANSWER_ITEMS_LIMIT } from '../../../src/shared/contracts/index.ts';
import { detectAnomalies } from '../../../src/server/u11-briefing/anomalies/detect.ts';
import {
  answerOf,
  countsOf,
  filterScope,
  indexOf,
  readStateOf,
  type ScopePlace,
  type SourceFacts,
} from '../../../src/server/u11-briefing/anomalies/scope.ts';
import { before, DAY, input, intent, run, space } from '../fixtures/facts.ts';

const SPACE_A = 'github.com/demo-u32/p/alpha';
const SPACE_B = 'github.com/demo-u32/p/beta';

function world() {
  const a1 = intent('01-a', {
    spaceKey: SPACE_A,
    intentKey: `${SPACE_A}/261001-a`,
    unnamedApprovals: 1,
  });
  const a2 = intent('02-b', {
    spaceKey: SPACE_A,
    intentKey: `${SPACE_A}/261002-b`,
    runs: [run({ startedAt: before(5 * DAY) })],
    brokenTraceLinks: 2,
  });
  const b1 = intent('03-c', {
    spaceKey: SPACE_B,
    intentKey: `${SPACE_B}/261003-c`,
    unnamedApprovals: 4,
  });
  const all = detectAnomalies(
    input(
      [a1, a2, b1],
      [
        space({
          spaceKey: SPACE_A,
          decisionRows: [{ rowKey: 'r1', title: 't1', location: 'p#1' }],
        }),
        space({ spaceKey: SPACE_B }),
      ],
    ),
  );
  const spaceOf = new Map([a1, a2, b1].map((i) => [i.intentKey, i.spaceKey]));
  return { all, index: indexOf(all, spaceOf), a2, spaceOf };
}

const ids = (list: readonly { anomalyId: string }[]) => list.map((a) => a.anomalyId);

const ok = (sourceId: string, projectKey: string): SourceFacts => ({
  sourceId,
  status: 'ok',
  projectKey,
});
const failed = (sourceId: string, projectKey: string | null): SourceFacts => ({
  sourceId,
  status: 'failed',
  projectKey,
});
const SPACE_PLACE: ScopePlace = { kind: 'space', projectKey: 'pk', spaceName: 'alpha' };
const INTENT_PLACE: ScopePlace = {
  kind: 'intent',
  projectKey: 'pk',
  spaceName: 'alpha',
  dirName: '261001-a',
};

describe('U32 scopes (BR322.2)', () => {
  it('makes the organization list the sum of the space lists, same ids, same count (AC1.2.1)', () => {
    const { all, index } = world();
    const spaces = [
      ...filterScope(index, { kind: 'space', key: SPACE_A }),
      ...filterScope(index, { kind: 'space', key: SPACE_B }),
    ];
    expect(new Set(ids(spaces))).toEqual(new Set(ids(all)));
    expect(spaces).toHaveLength(all.length);
    expect(filterScope(index, { kind: 'org' })).toBe(all);
  });

  it('makes an intent list a part of its space list, in the same order (AC1.2.2)', () => {
    const { index, a2 } = world();
    const spaceList = filterScope(index, { kind: 'space', key: SPACE_A });
    const intentList = filterScope(index, { kind: 'intent', key: a2.intentKey });
    expect(intentList.map((a) => a.kind)).toEqual(['stage-dwell', 'trace-break']);
    const positions = intentList.map((a) => spaceList.indexOf(a));
    expect(positions.every((p) => p >= 0)).toBe(true);
    expect([...positions].sort((x, y) => x - y)).toEqual(positions);
  });

  it('puts a space target in its space only and gives an empty list for a quiet key', () => {
    const { index } = world();
    const row = filterScope(index, { kind: 'space', key: SPACE_A }).find(
      (a) => a.target.kind === 'space',
    );
    expect(row?.target.label).toBe('t1');
    for (const list of index.byIntent.values()) expect(list).not.toContain(row);
    expect(filterScope(index, { kind: 'intent', key: 'nope' })).toEqual([]);
  });

  it('counts the severities', () => {
    const { all } = world();
    const counts = countsOf(all);
    expect(counts.high + counts.medium + counts.low).toBe(all.length);
    expect(counts).toEqual({ high: 0, medium: 4, low: 1 });
  });
});

describe('U32 read states (BR322.3, R1, AC1.2.3)', () => {
  it('organization: no source or all failed -> unreadable; one failed or an issue -> partial', () => {
    expect(readStateOf({ kind: 'org' }, [], [])).toBe('unreadable');
    expect(readStateOf({ kind: 'org' }, [failed('s1', null)], [])).toBe('unreadable');
    expect(readStateOf({ kind: 'org' }, [ok('s1', 'pk'), failed('s2', null)], [])).toBe('partial');
    expect(
      readStateOf({ kind: 'org' }, [ok('s1', 'pk')], [{ sourceId: 's1', filePath: 'x' }]),
    ).toBe('partial');
    expect(readStateOf({ kind: 'org' }, [ok('s1', 'pk')], [])).toBe('complete');
  });

  it('U31 first read: no source only because sources are still reading -> partial', () => {
    expect(readStateOf({ kind: 'org' }, [], [], true)).toBe('partial');
    expect(readStateOf(SPACE_PLACE, [ok('s9', 'other')], [], true)).toBe('partial');
    // A failed source is a real answer: still unreadable while another is reading.
    expect(readStateOf({ kind: 'org' }, [failed('s1', null)], [], true)).toBe('unreadable');
    expect(readStateOf(SPACE_PLACE, [failed('s1', 'pk')], [], true)).toBe('unreadable');
    // Sources with data keep the decision table as it is.
    expect(readStateOf({ kind: 'org' }, [ok('s1', 'pk')], [], true)).toBe('complete');
  });

  it('space: its source failed -> unreadable; its own or a source-wide issue -> partial', () => {
    expect(readStateOf(SPACE_PLACE, [failed('s1', 'pk')], [])).toBe('unreadable');
    expect(readStateOf(SPACE_PLACE, [ok('s9', 'other')], [])).toBe('unreadable');
    const sources = [ok('s1', 'pk'), ok('s2', 'other')];
    const backlog = 'aidlc/spaces/alpha/knowledge/aidlc-shared/deferred-backlog.md';
    expect(readStateOf(SPACE_PLACE, sources, [{ sourceId: 's1', filePath: backlog }])).toBe(
      'partial',
    );
    expect(
      readStateOf(SPACE_PLACE, sources, [{ sourceId: 's1', filePath: '.claude/settings.json' }]),
    ).toBe('partial');
    // Another space's issue, or another source's, leaves this space complete (0 found stays 0).
    expect(
      readStateOf(SPACE_PLACE, sources, [
        { sourceId: 's1', filePath: 'aidlc/spaces/beta/memory/team.md' },
        { sourceId: 's2', filePath: backlog },
      ]),
    ).toBe('complete');
  });

  it('intent: its source failed -> unreadable; its own folder or its space -> partial', () => {
    const sources = [ok('s1', 'pk')];
    expect(readStateOf(INTENT_PLACE, [failed('s1', 'pk')], [])).toBe('unreadable');
    const own = 'aidlc/spaces/alpha/intents/261001-a/audit/x.md';
    expect(readStateOf(INTENT_PLACE, sources, [{ sourceId: 's1', filePath: own }])).toBe('partial');
    const spaceLevel = 'aidlc/spaces/alpha/knowledge/aidlc-shared/deferred-backlog.md';
    expect(readStateOf(INTENT_PLACE, sources, [{ sourceId: 's1', filePath: spaceLevel }])).toBe(
      'partial',
    );
    const sibling = 'aidlc/spaces/alpha/intents/261002-b/aidlc-state.md';
    expect(readStateOf(INTENT_PLACE, sources, [{ sourceId: 's1', filePath: sibling }])).toBe(
      'complete',
    );
    expect(readStateOf(INTENT_PLACE, sources, [])).toBe('complete');
  });

  it('answers an unreadable scope with no items and a readable one with its items', () => {
    const { all } = world();
    const unreadable = answerOf({ kind: 'org' }, all, 'unreadable');
    expect(unreadable).toEqual({
      scope: { kind: 'org' },
      items: [],
      total: 0,
      counts: { high: 0, medium: 0, low: 0 },
      readState: 'unreadable',
    });
    const partial = answerOf({ kind: 'org' }, all, 'partial');
    expect(partial.items).toBe(all);
    expect(partial.total).toBe(all.length);
  });
});

describe('U32 answer limit (performance-design.md section 4)', () => {
  it('cuts the items at 500 and keeps total and counts of the whole list', () => {
    const many = detectAnomalies(
      input(
        Array.from({ length: 700 }, (_, i) =>
          intent(`${String(i).padStart(4, '0')}-x`, {
            unnamedApprovals: 1,
            brokenTraceLinks: i % 2 ? 12 : null,
          }),
        ),
      ),
    );
    expect(many.length).toBe(1_050);
    const answer = answerOf({ kind: 'org' }, many, 'complete');
    expect(answer.items).toHaveLength(ANSWER_ITEMS_LIMIT);
    expect(answer.items).toEqual(many.slice(0, 500));
    expect(answer.total).toBe(1_050);
    expect(answer.counts).toEqual(countsOf(many));
    expect(answer.items.length).toBeLessThanOrEqual(answer.total);
  });
});
