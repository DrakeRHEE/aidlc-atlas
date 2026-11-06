// U9 FR-side links (BR91.2-BR91.4; AC1.2.2, AC1.2.6, AC1.2.7, AC1.2.8): the component and unit
// side branches of a story, the file kinds, unit folders not found, a top FR without subs, an
// orphan sub FR, the group of ACs without a story, one AC row per unit, a functional-design N/A
// with a code-generation OK, and an OK line without a target.
import { describe, expect, it } from 'vitest';
import { buildChain } from '../../../src/server/u9-traceability/chain/index.ts';
import {
  ALL_STAGES,
  checklist,
  kids,
  records,
  reqFile,
  row,
  rows,
  stageFile,
} from '../fixtures/chain-input.ts';

const done = checklist(ALL_STAGES);

describe('U9 FR links (BR91.2-BR91.4)', () => {
  it('shows components and units as two side branches and the files by kind (AC1.2.2)', () => {
    const chain = buildChain(
      records([
        reqFile([
          ['FR1', 'f'],
          ['FR1.1', 'f', 'FR1'],
        ]),
        stageFile('user-stories', [['FR1.1', 'OK', 'US1.1']]),
        stageFile('domain-design', [['US1.1', 'OK', 'Reader, Index']]),
        stageFile('units-generation', [['US1.1', 'OK', 'U1']]),
        stageFile('functional-design', [['AC1.1.1', 'OK', 'BR1.1']], 'u1-a'),
        stageFile(
          'code-generation',
          [
            ['AC1.1.1', 'OK', 'src/a.ts, tests/a.test.ts, docs/a.md'],
            ['BR1.1', 'OK', 'src/a.ts'],
          ],
          'u1-a',
        ),
      ]),
      done,
      'x',
    );
    const story = row(chain, 'story', 'US1.1');
    expect(kids(story)).toEqual([
      'component:Reader=linked',
      'component:Index=linked',
      'unit:u1-a=linked',
      'ac:AC1.1.1@u1-a=linked',
    ]);
    const ac = row(chain, 'ac', 'AC1.1.1');
    expect(ac.children.filter((c) => c.kind === 'file').map((c) => [c.label, c.fileKind])).toEqual([
      ['src/a.ts', 'code'],
      ['tests/a.test.ts', 'test'],
      ['docs/a.md', 'other'],
    ]);
    expect(kids(row(chain, 'br', 'BR1.1'))).toEqual(['file:src/a.ts@u1-a=linked']);
    expect(chain.gauges.subFr.numerator).toBe(1);
  });

  it('shows U9 with "unit folder not found" when no folder or two folders match (AC1.2.6)', () => {
    const chain = buildChain(
      records(
        [
          reqFile([['FR1', 'f']]),
          stageFile('user-stories', [['FR1', 'OK', 'US1.1, US1.2']]),
          stageFile('domain-design', [
            ['US1.1', 'OK', 'A'],
            ['US1.2', 'OK', 'A'],
          ]),
          stageFile('units-generation', [
            ['US1.1', 'OK', 'U9'],
            ['US1.2', 'OK', 'U2'],
          ]),
        ],
        { unitFolders: ['u2-a', 'u2-b'] },
      ),
      done,
      'x',
    );
    for (const [story, short] of [
      ['US1.1', 'U9'],
      ['US1.2', 'U2'],
    ] as const) {
      const unit = row(chain, 'story', story).children.find((c) => c.kind === 'unit')!;
      expect([unit.label, unit.status, unit.statusDetail, unit.children.length]).toEqual([
        short,
        'unit-not-found',
        short,
        0,
      ]);
    }
    expect(chain.brokenCount).toBe(2);
    expect(row(chain, 'fr', 'FR1').status).toBe('broken');
  });

  it('puts the stories of a top FR without subs right below it and counts it as one sub', () => {
    const chain = buildChain(
      records([
        reqFile([['FR2', 'f']]),
        stageFile('user-stories', [['FR2', 'OK', 'US2.1']]),
        stageFile('code-generation', [['AC2.1.1', 'OK', 'tests/b.test.ts']], 'u1-a'),
        stageFile('functional-design', [['AC2.1.1', 'N/A', 'no rule']], 'u1-a'),
      ]),
      checklist(['user-stories', 'functional-design', 'code-generation']),
      'x',
    );
    const top = row(chain, 'fr', 'FR2');
    expect(top.children.map((c) => c.kind)).toEqual(['story']);
    expect(rows(chain, 'sub-fr')).toEqual([]);
    expect(chain.gauges.subFr).toMatchObject({ numerator: 1, denominator: 1 });
    expect(chain.gauges.topFr).toMatchObject({ numerator: 1, denominator: 1 });
    expect(top.rollup).toEqual({ numerator: 1, denominator: 1 });
  });

  it('makes a sub FR whose top does not exist a top FR of its own', () => {
    const chain = buildChain(
      records([
        reqFile([
          ['FR1', 'f'],
          ['FR1.1', 'f', 'FR1'],
          ['FR7.1', 'f', 'FR7'],
        ]),
        stageFile('user-stories', [
          ['FR1.1', 'N/A', 'later'],
          ['FR7.1', 'N/A', 'later'],
        ]),
      ]),
      done,
      'x',
    );
    expect(chain.roots.filter((r) => r.kind === 'fr').map((r) => r.label)).toEqual([
      'FR1',
      'FR7.1',
    ]);
    expect(chain.gauges.subFr).toMatchObject({ notApplicable: 2, denominator: 0 });
  });

  it('puts ACs without a story into the last group (AC1.2.7)', () => {
    const chain = buildChain(
      records([
        reqFile([['FR1', 'f']]),
        stageFile('user-stories', [['FR1', 'OK', 'US1.1']]),
        stageFile(
          'functional-design',
          [
            ['ACX-1', 'OK', 'BR1'],
            ['AC1.1.1', 'OK', 'BR1'],
            ['AC9.9.1', 'OK', 'BR1'],
          ],
          'u1-a',
        ),
      ]),
      done,
      'x',
    );
    const group = chain.roots.at(-1)!;
    expect([group.kind, group.label]).toEqual(['group', 'unknown-story-ac']);
    expect(group.children.map((c) => c.label)).toEqual(['ACX-1', 'AC9.9.1']);
    expect(
      row(chain, 'story', 'US1.1')
        .children.filter((c) => c.kind === 'ac')
        .map((c) => c.label),
    ).toEqual(['AC1.1.1']);
  });

  it('shows an AC found in two units twice, each with its unit (AC1.2.8)', () => {
    const chain = buildChain(
      records([
        reqFile([['FR1', 'f']]),
        stageFile('user-stories', [['FR1', 'OK', 'US1.1']]),
        stageFile('code-generation', [['AC1.1.1', 'OK', 'src/a.ts']], 'u1-a'),
        stageFile('code-generation', [['AC1.1.1', 'OK', 'src/b.ts']], 'u2-b'),
        stageFile('functional-design', [['AC1.1.1', 'N/A', 'x']], 'u1-a'),
        stageFile('functional-design', [['AC1.1.1', 'N/A', 'x']], 'u2-b'),
      ]),
      done,
      'x',
    );
    const acs = rows(chain, 'ac', 'AC1.1.1');
    expect(acs.map((a) => [a.unitName, a.nodePath.split('/').at(-1)])).toEqual([
      ['u1-a', 'ac:AC1.1.1@u1-a'],
      ['u2-b', 'ac:AC1.1.1@u2-b'],
    ]);
  });

  it('keeps an AC linked when functional-design is N/A and code-generation reaches code (BR91.4)', () => {
    const chain = buildChain(
      records([
        reqFile([['FR1', 'f']]),
        stageFile('user-stories', [['FR1', 'OK', 'US1.1']]),
        stageFile('functional-design', [['AC1.1.1', 'N/A', 'screen text only']], 'u1-a'),
        stageFile('code-generation', [['AC1.1.1', 'OK', 'src/a.tsx']], 'u1-a'),
      ]),
      // A short plan without the two side-branch stages: they show as "not in this plan".
      checklist(['user-stories', 'functional-design', 'code-generation']),
      'x',
    );
    const ac = row(chain, 'ac', 'AC1.1.1');
    expect(kids(ac)).toEqual([
      'br:functional-design@u1-a=not-applicable',
      'file:src/a.tsx@u1-a=linked',
    ]);
    expect(ac.status).toBe('linked');
    expect(ac.children[0]!.statusDetail).toBe('screen text only');
    expect(chain.gauges.subFr.numerator).toBe(1);
  });

  it('shows an OK line without a target as unknown "OK, target 없음" and counts it (BR91.2)', () => {
    const chain = buildChain(
      records([
        reqFile([
          ['FR1', 'f'],
          ['FR2', 'f'],
        ]),
        stageFile('user-stories', [
          ['FR1', 'OK', ' , '],
          // Two lines of one id (BR91.2, BR91.6): one marker row, the worse status kept.
          ['FR2', 'N/A', 'first reason'],
          ['FR2', 'Deferred', 'second reason'],
        ]),
      ]),
      done,
      'x',
    );
    const marker = row(chain, 'fr', 'FR1').children[0]!;
    expect([marker.kind, marker.status, marker.statusDetail]).toEqual([
      'story',
      'unknown',
      'OK, target 없음',
    ]);
    expect(chain.unknownValueCount).toBe(1);
    expect(row(chain, 'fr', 'FR1').status).toBe('unknown');
    const merged = row(chain, 'fr', 'FR2').children;
    expect(merged.map((m) => [m.kind, m.status, m.statusDetail])).toEqual([
      ['story', 'deferred', 'first reason'],
    ]);
    expect(row(chain, 'fr', 'FR2').status).toBe('deferred');
  });
});
