// U9 chain states (BR91.1, BR91.9; AC1.3.1-AC1.3.4, AC1.3.7, AC1.3.8): a break where a finished
// stage has no record of the ID, a stage the plan skipped (not a break, cannot judge), a stage
// still in progress (not a break), an intent without trace records (no error), an unread
// progress record (gaps are breaks), and one broken file that drops only its own links.
import { describe, expect, it } from 'vitest';
import { buildChain } from '../../../src/server/u9-traceability/chain/index.ts';
import type { IntentTraceRecords } from '../../../src/server/record-reader/index.ts';
import { checklist, kids, records, reqFile, row, stageFile } from '../fixtures/chain-input.ts';

const base = () => [
  reqFile([
    ['FR1', 'f'],
    ['FR1.1', 'f', 'FR1'],
  ]),
  stageFile('user-stories', [['FR1.1', 'OK', 'US1.1']]),
];

describe('U9 chain states', () => {
  it('shows "broken: <stage>" where the finished next stage has no record of the ID (AC1.3.1)', () => {
    const chain = buildChain(
      records([
        ...base(),
        stageFile('functional-design', [['AC1.1.1', 'OK', 'BR1']], 'u1-a'),
        stageFile('code-generation', [['BR1', 'OK', 'src/b.ts']], 'u1-a'),
      ]),
      checklist(['user-stories', 'functional-design', 'code-generation']),
      'x',
    );
    const ac = row(chain, 'ac', 'AC1.1.1');
    expect(kids(ac)).toEqual(['br:BR1@u1-a=linked', 'file:code-generation@u1-a=broken']);
    expect(ac.children[1]!.statusDetail).toBe('code-generation');
    expect(chain.brokenCount).toBe(1);
    // The BR reaches code, so the AC reaches code; the break still makes the sub FR broken.
    expect(row(chain, 'sub-fr', 'FR1.1').status).toBe('broken');
  });

  it('shows a stage the plan skipped as cannot judge, not a break (AC1.3.2)', () => {
    const chain = buildChain(
      records([
        reqFile([
          ['FR1', 'f'],
          ['FR1.1', 'f', 'FR1'],
        ]),
      ]),
      checklist(['requirements-analysis'], { 'user-stories': 'S' }),
      'x',
    );
    const sub = row(chain, 'sub-fr', 'FR1.1');
    expect(kids(sub)).toEqual(['story:user-stories=cannot-judge']);
    expect(sub.status).toBe('cannot-judge');
    expect(chain.brokenCount).toBe(0);
    expect(chain.gauges.subFr).toMatchObject({ denominator: 0, cannotJudge: 1 });
  });

  it('shows a stage still in progress as in progress, not a break (AC1.3.3)', () => {
    const chain = buildChain(
      records([...base(), stageFile('functional-design', [['AC1.1.1', 'OK', 'BR1']], 'u1-a')]),
      checklist(['user-stories', 'functional-design'], { 'code-generation': '?' }),
      'x',
    );
    expect(kids(row(chain, 'ac', 'AC1.1.1'))).toEqual([
      'br:BR1@u1-a=in-progress',
      'file:code-generation@u1-a=in-progress',
    ]);
    expect(kids(row(chain, 'br', 'BR1'))).toEqual(['file:code-generation@u1-a=in-progress']);
    expect(chain.brokenCount).toBe(0);
    expect(chain.gauges.subFr).toMatchObject({ numerator: 0, denominator: 1, inProgress: 1 });
  });

  it('gives "no trace information" without any record: no roots, zero gauges, not an error (AC1.3.4)', () => {
    const chain = buildChain(records([]), checklist(['user-stories']), 'x');
    expect(chain.hasTrace).toBe(false);
    expect(chain.roots).toEqual([]);
    expect(
      chain.gauges.subFr.denominator +
        chain.gauges.topFr.denominator +
        chain.gauges.nfr.denominator,
    ).toBe(0);
    // Read issues alone still mean "no trace information", with the issues kept.
    const onlyIssues: IntentTraceRecords = {
      ...records([]),
      issues: [
        {
          sourceId: 's',
          filePath: 'ws/intent/inception/user-stories/traceability.json',
          line: null,
          reason: 'invalid-json',
        },
      ],
    };
    const withIssues = buildChain(onlyIssues, [], 'ws/intent');
    expect(withIssues.hasTrace).toBe(false);
    expect(withIssues.readIssues).toEqual([
      { filePath: 'inception/user-stories/traceability.json', line: null, reason: 'invalid-json' },
    ]);
  });

  it('treats an unread progress record as finished: gaps are breaks (AC1.3.7)', () => {
    const chain = buildChain(records(base()), [], 'x');
    // user-stories exists; the story's ACs, domain-design and units-generation have no record.
    const story = row(chain, 'story', 'US1.1');
    expect(kids(story)).toEqual(['component:domain-design=broken', 'unit:units-generation=broken']);
    expect(chain.brokenCount).toBe(2);
    expect(row(chain, 'sub-fr', 'FR1.1').status).toBe('broken');
  });

  it('drops only the links of a broken file and counts one read issue (AC1.3.8)', () => {
    const files = [
      reqFile([
        ['FR1', 'f'],
        ['FR1.1', 'f', 'FR1'],
        ['FR2', 'f'],
        ['FR2.1', 'f', 'FR2'],
      ]),
      stageFile('user-stories', [
        ['FR1.1', 'OK', 'US1.1'],
        ['FR2.1', 'OK', 'US2.1'],
      ]),
      stageFile('functional-design', [['AC1.1.1', 'OK', 'BR1']], 'u1-a'),
      stageFile(
        'code-generation',
        [
          ['AC1.1.1', 'OK', 'src/a.ts'],
          ['BR1', 'OK', 'src/a.ts'],
        ],
        'u1-a',
      ),
      // u2-b's code-generation file could not be read (invalid JSON): it is simply absent.
      stageFile('functional-design', [['AC2.1.1', 'OK', 'BR2']], 'u2-b'),
    ];
    const input: IntentTraceRecords = {
      ...records(files, { unitFolders: ['u1-a', 'u2-b'] }),
      issues: [
        {
          sourceId: 's',
          filePath: 'i/construction/u2-b/code-generation/traceability.json',
          line: null,
          reason: 'invalid-json',
        },
      ],
    };
    const chain = buildChain(
      input,
      checklist(['user-stories', 'functional-design', 'code-generation']),
      'i',
    );
    expect(chain.readIssueCount).toBe(1);
    expect(row(chain, 'sub-fr', 'FR1.1').status).toBe('linked');
    expect(row(chain, 'sub-fr', 'FR2.1').status).toBe('broken');
    expect(chain.readIssues[0]?.filePath).toBe(
      'construction/u2-b/code-generation/traceability.json',
    );
  });
});
