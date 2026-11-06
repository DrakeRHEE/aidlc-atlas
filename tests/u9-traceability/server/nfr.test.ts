// U9 NFR side (BR91.5, BR91.8; AC1.2.9, AC1.3.5, AC1.3.6): the two end groups of matrix rows,
// a matrix row of a top NFR ID right below that NFR, an unknown verdict, the four verdict texts
// and the NFR gauge, the three end groups always present, and detailed NFRs per unit.
import { describe, expect, it } from 'vitest';
import { buildChain } from '../../../src/server/u9-traceability/chain/index.ts';
import {
  ALL_STAGES,
  checklist,
  kids,
  matrixRow,
  records,
  reqFile,
  row,
  stageFile,
} from '../fixtures/chain-input.ts';

const done = checklist(ALL_STAGES);

describe('U9 NFR side (BR91.5)', () => {
  it('puts T rows into "team targets" and unlinked detailed NFRs into their group (AC1.2.9)', () => {
    const chain = buildChain(
      records([reqFile([['NFR1', 'n']])], {
        rows: [
          matrixRow('T-TEAM-COV80', 'Met'),
          matrixRow('NFR9.9', 'Met'),
          matrixRow('T-CI', 'Not Met'),
        ],
      }),
      done,
      'x',
    );
    const [team, orphan] = chain.roots.slice(-3);
    expect([team!.label, kids(team!)]).toEqual([
      'team-targets',
      ['verdict:T-TEAM-COV80=met', 'verdict:T-CI=not-met'],
    ]);
    expect(team!.rollup).toEqual({ numerator: 1, denominator: 2 });
    expect([orphan!.label, kids(orphan!)]).toEqual(['orphan-nfr-detail', ['verdict:NFR9.9=met']]);
  });

  it('puts a matrix row of a top NFR ID right below that NFR (short plans)', () => {
    const chain = buildChain(
      records([reqFile([['NFR2', 'n']])], { rows: [matrixRow('NFR2', 'Met')] }),
      done,
      'x',
    );
    const nfr = row(chain, 'nfr', 'NFR2');
    expect(kids(nfr)).toEqual(['verdict:NFR2=met']);
    expect(nfr.rollup).toEqual({ numerator: 1, denominator: 1 });
    expect(nfr.status).toBe('linked');
  });

  it('shows an unknown verdict with its value and counts it (AC1.3.5)', () => {
    const chain = buildChain(
      records([reqFile([['NFR1', 'n']])], { rows: [matrixRow('NFR1', 'Passed?')] }),
      done,
      'x',
    );
    const verdict = row(chain, 'verdict', 'NFR1');
    expect([verdict.status, verdict.statusDetail]).toEqual(['unknown', 'Passed?']);
    expect(chain.unknownValueCount).toBe(1);
    expect(chain.gauges.nfr).toMatchObject({ numerator: 0, denominator: 1, unknown: 1 });
  });

  it('reads the four verdict texts and counts them in the NFR gauge (AC1.3.6, BR91.8)', () => {
    const chain = buildChain(
      records(
        [
          reqFile([
            ['NFR1', 'n'],
            ['NFR2', 'n'],
            ['NFR3', 'n'],
            ['NFR4', 'n'],
          ]),
        ],
        {
          rows: [
            matrixRow('NFR1', 'Met'),
            matrixRow('NFR2', 'Not Met'),
            matrixRow('NFR3', 'Unverified'),
            matrixRow('NFR4', 'N/A'),
          ],
        },
      ),
      done,
      'x',
    );
    expect(['NFR1', 'NFR2', 'NFR3', 'NFR4'].map((id) => row(chain, 'verdict', id).status)).toEqual([
      'met',
      'not-met',
      'unverified',
      'not-applicable',
    ]);
    expect(chain.gauges.nfr).toEqual({
      numerator: 1,
      denominator: 4,
      notMet: 1,
      unverified: 1,
      notApplicable: 1,
      unknown: 0,
    });
    expect(row(chain, 'nfr', 'NFR2').status).toBe('not-met');
  });

  it('always ends the roots with the three groups, empty ones included', () => {
    const chain = buildChain(records([reqFile([['FR1', 'f']])]), done, 'x');
    const last = chain.roots.slice(-3);
    expect(last.map((g) => [g.kind, g.label, g.children.length])).toEqual([
      ['group', 'team-targets', 0],
      ['group', 'orphan-nfr-detail', 0],
      ['group', 'unknown-story-ac', 0],
    ]);
    expect(last[0]!.rollup).toEqual({ numerator: 0, denominator: 0 });
    expect(chain.gauges.nfr.denominator).toBe(0);
  });

  it('shows detailed NFRs per unit with their files and verdict rows only (Q2 A)', () => {
    const chain = buildChain(
      records(
        [
          reqFile([['NFR1', 'n']]),
          stageFile('nfr-requirements', [['NFR1', 'OK', 'NFR1.1, NFR1.2']], 'u1-a'),
          stageFile('nfr-requirements', [['NFR1', 'N/A', 'no screen']], 'u2-b'),
          stageFile('nfr-design', [['NFR1.1', 'OK', 'design text']], 'u1-a'),
          stageFile('code-generation', [['NFR1.1', 'OK', 'tests/perf.test.ts']], 'u1-a'),
          stageFile('code-generation', [], 'u2-b'),
        ],
        { rows: [matrixRow('NFR1.1', 'Met'), matrixRow('NFR1.2', 'Unverified')] },
      ),
      done,
      'x',
    );
    const nfr = row(chain, 'nfr', 'NFR1');
    expect(kids(nfr)).toEqual([
      'nfr-detail:NFR1.1@u1-a=linked',
      'nfr-detail:NFR1.2@u1-a=unverified',
      'nfr-detail:nfr-requirements@u2-b=not-applicable',
    ]);
    expect(kids(nfr.children[0]!)).toEqual([
      'file:tests/perf.test.ts@u1-a=linked',
      'verdict:NFR1.1=met',
    ]);
    expect(nfr.rollup).toEqual({ numerator: 1, denominator: 2 });
    expect(nfr.status).toBe('partial');
  });
});
