// U9 FR verdicts and gauges (BR91.6, BR91.7; AC1.1.1, AC1.1.2, AC1.1.4, AC1.1.5): the fixed
// AC1.1.4 and AC1.1.5 inputs, a sub FR whose story is N/A, a deferred sub in the denominator,
// three subs breaking at one story counted once, the tree row "partial" against the gauge's
// "broken", the roll-up definitions, and the previous intent's records (NFR 272/274 with N/A 2;
// sub FRs linked 66, broken 1, N/A 1).
import { describe, expect, it } from 'vitest';
import { buildChain } from '../../../src/server/u9-traceability/chain/index.ts';
import { rollUp } from '../../../src/server/u9-traceability/chain/merge.ts';
import {
  checklist,
  PAST_INTENT,
  readPastIntent,
  records,
  reqFile,
  row,
  stageFile,
  type Line,
} from '../fixtures/chain-input.ts';

const PLAN = ['user-stories', 'functional-design', 'code-generation', 'build-and-test'];
/** Story -> AC -> BR -> code for every story given (a complete chain in unit u1-a). */
function complete(stories: readonly string[]) {
  const fd: Line[] = [];
  const cg: Line[] = [];
  for (const story of stories) {
    const ac = `AC${story.slice(2)}.1`;
    fd.push([ac, 'OK', `BR${story.slice(2)}`]);
    cg.push([ac, 'OK', `src/${story}.ts`], [`BR${story.slice(2)}`, 'OK', `src/${story}.ts`]);
  }
  return { fd, cg };
}

describe('U9 FR verdicts and gauges (BR91.7)', () => {
  it('gives top 2/3, sub 4/5, N/A 2 and one broken link for the AC1.1.4 input', () => {
    // FRa: a.1 and a.2 reach code; FRb: no subs, its story's AC reaches a test file; FRc: c.1 and
    // c.2 both N/A; FRd: d.1 reaches code, d.2's next (finished) stage - user-stories - has no
    // record of it.
    const links = complete(['US1.1', 'US1.2', 'US4.1']);
    const chain = buildChain(
      records([
        reqFile([
          ['FRa', 'f'],
          ['FRa.1', 'f', 'FRa'],
          ['FRa.2', 'f', 'FRa'],
          ['FRb', 'f'],
          ['FRc', 'f'],
          ['FRc.1', 'f', 'FRc'],
          ['FRc.2', 'f', 'FRc'],
          ['FRd', 'f'],
          ['FRd.1', 'f', 'FRd'],
          ['FRd.2', 'f', 'FRd'],
        ]),
        stageFile('user-stories', [
          ['FRa.1', 'OK', 'US1.1'],
          ['FRa.2', 'OK', 'US1.2'],
          ['FRb', 'OK', 'US2.1'],
          ['FRc.1', 'N/A', 'out of scope'],
          ['FRc.2', 'N/A', 'out of scope'],
          ['FRd.1', 'OK', 'US4.1'],
        ]),
        stageFile('functional-design', [...links.fd, ['AC2.1.1', 'N/A', 'no rule']], 'u1-a'),
        stageFile('code-generation', [...links.cg, ['AC2.1.1', 'OK', 'tests/b.test.ts']], 'u1-a'),
      ]),
      checklist(PLAN),
      'x',
    );
    expect(chain.gauges.topFr).toMatchObject({ numerator: 2, denominator: 3, notApplicable: 1 });
    expect(chain.gauges.subFr).toMatchObject({
      numerator: 4,
      denominator: 5,
      notApplicable: 2,
      broken: 1,
    });
    expect(row(chain, 'sub-fr', 'FRd.2').status).toBe('broken');
    expect(row(chain, 'fr', 'FRd').status).toBe('partial');
    expect(chain.brokenCount).toBe(1);
  });

  it('counts in-progress in the denominator and cannot-judge outside it (AC1.1.5)', () => {
    const chain = buildChain(
      records(
        [
          reqFile([
            ['FR1', 'f'],
            ['FR1.1', 'f', 'FR1'],
            ['FR1.2', 'f', 'FR1'],
            ['FR2', 'f'],
            ['FR2.1', 'f', 'FR2'],
          ]),
          stageFile('user-stories', [
            ['FR1.1', 'OK', 'US1.1'],
            ['FR1.2', 'OK', 'US1.2'],
            ['FR2.1', 'OK', 'US2.1'],
          ]),
          stageFile('units-generation', [
            ['US1.1', 'OK', 'U1'],
            ['US1.2', 'OK', 'U2'],
            ['US2.1', 'OK', 'U2'],
          ]),
          stageFile('domain-design', [
            ['US1.1', 'OK', 'A'],
            ['US1.2', 'OK', 'A'],
            ['US2.1', 'OK', 'A'],
          ]),
          stageFile('functional-design', [['AC1.1.1', 'OK', 'BR1.1']], 'u1-a'),
        ],
        { unitFolders: ['u1-a', 'u2-b'] },
      ),
      // code-generation in progress; functional-design skipped by a jump for the unit without it.
      checklist(['user-stories', 'units-generation', 'domain-design'], {
        'functional-design': 'S',
        'code-generation': '-',
      }),
      'x',
    );
    expect(row(chain, 'sub-fr', 'FR1.1').status).toBe('in-progress');
    expect(row(chain, 'sub-fr', 'FR1.2').status).toBe('cannot-judge');
    expect(chain.gauges.subFr).toMatchObject({
      numerator: 0,
      denominator: 1,
      inProgress: 1,
      cannotJudge: 2,
    });
    // FR1 is not linked (its in-progress sub); FR2's only sub cannot be judged: out of the top denominator.
    expect(chain.gauges.topFr).toMatchObject({
      numerator: 0,
      denominator: 1,
      cannotJudge: 1,
      inProgress: 1,
    });
    expect(chain.brokenCount).toBe(0);
  });

  it('takes a sub FR whose story link is N/A out of the denominator (AC1.1.2)', () => {
    const chain = buildChain(
      records([
        reqFile([
          ['FR1', 'f'],
          ['FR1.1', 'f', 'FR1'],
        ]),
        stageFile('user-stories', [['FR1.1', 'N/A', 'later intent']]),
      ]),
      checklist(PLAN),
      'x',
    );
    expect(chain.gauges.subFr).toMatchObject({ numerator: 0, denominator: 0, notApplicable: 1 });
    expect(row(chain, 'fr', 'FR1').status).toBe('not-applicable');
  });

  it('keeps a deferred sub FR in the denominator, not linked', () => {
    const chain = buildChain(
      records([
        reqFile([
          ['FR1', 'f'],
          ['FR1.1', 'f', 'FR1'],
        ]),
        stageFile('user-stories', [['FR1.1', 'OK', 'US1.1']]),
        stageFile('functional-design', [['AC1.1.1', 'Deferred', 'next bolt']], 'u1-a'),
        stageFile('code-generation', [['AC1.1.1', 'Deferred', 'next bolt']], 'u1-a'),
      ]),
      checklist(PLAN),
      'x',
    );
    expect(row(chain, 'sub-fr', 'FR1.1').status).toBe('deferred');
    expect(chain.gauges.subFr).toMatchObject({
      numerator: 0,
      denominator: 1,
      broken: 0,
      inProgress: 0,
    });
  });

  it('counts a break of one story shared by three sub FRs once', () => {
    const chain = buildChain(
      records([
        reqFile([
          ['FR1', 'f'],
          ['FR1.1', 'f', 'FR1'],
          ['FR1.2', 'f', 'FR1'],
          ['FR1.3', 'f', 'FR1'],
        ]),
        stageFile('user-stories', [
          ['FR1.1', 'OK', 'US1.1'],
          ['FR1.2', 'OK', 'US1.1'],
          ['FR1.3', 'OK', 'US1.1'],
        ]),
        stageFile('domain-design', [['US9.9', 'OK', 'A']]),
      ]),
      checklist([...PLAN, 'domain-design']),
      'x',
    );
    expect(chain.gauges.subFr.broken).toBe(3);
    expect(chain.brokenCount).toBe(1);
  });

  it('shows a top FR row as partial while its gauge verdict is broken', () => {
    const links = complete(['US1.1']);
    const chain = buildChain(
      records([
        reqFile([
          ['FR1', 'f'],
          ['FR1.1', 'f', 'FR1'],
          ['FR1.2', 'f', 'FR1'],
        ]),
        stageFile('user-stories', [['FR1.1', 'OK', 'US1.1']]),
        stageFile('functional-design', links.fd, 'u1-a'),
        stageFile('code-generation', links.cg, 'u1-a'),
      ]),
      checklist(PLAN),
      'x',
    );
    const top = row(chain, 'fr', 'FR1');
    expect(top.status).toBe('partial');
    expect(top.rollup).toEqual({ numerator: 1, denominator: 2 });
    expect(chain.gauges.topFr).toMatchObject({ numerator: 0, denominator: 1, broken: 1 });
  });

  it('rolls up sub FR and story rows by ACs reaching code or tests, out of the non-N/A ACs', () => {
    const chain = buildChain(
      records([
        reqFile([
          ['FR1', 'f'],
          ['FR1.1', 'f', 'FR1'],
        ]),
        stageFile('user-stories', [['FR1.1', 'OK', 'US1.1']]),
        stageFile(
          'functional-design',
          [
            ['AC1.1.1', 'OK', 'BR1'],
            ['AC1.1.2', 'OK', 'BR2'],
            ['AC1.1.3', 'N/A', 'x'],
          ],
          'u1-a',
        ),
        stageFile(
          'code-generation',
          [
            ['AC1.1.1', 'OK', 'src/a.ts'],
            ['AC1.1.2', 'OK', 'docs/b.md'],
            ['AC1.1.3', 'N/A', 'x'],
            ['BR1', 'OK', 'src/a.ts'],
            ['BR2', 'OK', 'docs/b.md'],
          ],
          'u1-a',
        ),
      ]),
      checklist(PLAN),
      'x',
    );
    expect(row(chain, 'sub-fr', 'FR1.1').rollup).toEqual({ numerator: 1, denominator: 2 });
    expect(row(chain, 'story', 'US1.1').rollup).toEqual({ numerator: 1, denominator: 2 });
    expect(row(chain, 'ac', 'AC1.1.2').rollup).toBeNull();
    expect(row(chain, 'ac', 'AC1.1.3').status).toBe('not-applicable');
    // BR91.6 roll-up of other rows: outside values left out, else linked / partial / the worst.
    expect(rollUp(['linked', 'met', 'not-applicable'])).toBe('linked');
    expect(rollUp(['linked', 'deferred'])).toBe('partial');
    expect(rollUp(['deferred', 'unknown', 'in-progress'])).toBe('unknown');
    expect(rollUp(['unverified', 'not-met'])).toBe('not-met');
    expect(rollUp(['not-applicable', 'not-applicable'])).toBe('not-applicable');
    expect(rollUp(['not-applicable', 'cannot-judge'])).toBe('cannot-judge');
    expect(rollUp([])).toBe('not-applicable');
  });

  it("matches the previous intent's records: NFR 272/274 (N/A 2), sub FRs linked 66, broken 1, N/A 1 (AC1.1.1)", async () => {
    const { records: read, checklist: progress } = await readPastIntent();
    expect(read.issues).toEqual([]);
    expect(read.files).toHaveLength(44);
    const started = performance.now();
    const chain = buildChain(read, progress, PAST_INTENT);
    const ms = performance.now() - started;
    expect(chain.gauges.nfr).toMatchObject({ numerator: 272, denominator: 274, notApplicable: 2 });
    expect(chain.gauges.subFr).toMatchObject({
      numerator: 66,
      broken: 1,
      notApplicable: 1,
      denominator: 67,
    });
    // NFR1.37: the chain of a previous-intent sized record within 200 ms (CI 400 ms).
    expect(ms).toBeLessThan(200 * (process.env.CI === 'true' ? 2 : 1));
  });
});
