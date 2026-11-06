// U9 traceability.json reading (BR90.3, AC1.3.8, NFR6.31): a file that is not a JSON object is
// left out as invalid-json, items of the wrong shape are left out with one broken-line, unknown
// fields are dropped, ids[] come from requirements-analysis only (first of a duplicated id), a
// missing stage takes the folder name, and two lines of one id both come back.
import { afterEach, describe, expect, it } from 'vitest';
import { parseTraceJson } from '../../../src/server/record-reader/trace.ts';
import { readTrace, tempRecords, traceJson, type TempRecords } from '../fixtures/records.ts';

let temp: TempRecords | null = null;
afterEach(() => {
  temp?.cleanup();
  temp = null;
});

describe('U9 traceability.json reading (BR90.3)', () => {
  it('leaves out a file that is not a JSON object as invalid-json, the others still read', async () => {
    for (const text of ['{', '[]', '"text"', 'null', '']) {
      expect(parseTraceJson(text, 'functional-design', null).file, text).toBeNull();
    }
    const t = (temp = tempRecords());
    t.write('construction/u1-a/functional-design/traceability.json', '{"coverage": [');
    t.write(
      'construction/u1-a/code-generation/traceability.json',
      traceJson({ coverage: [{ id: 'AC1.1.1', target: 'src/a.ts' }] }),
    );
    const records = await readTrace(t.root);
    expect(records.files.map((f) => f.stage)).toEqual(['code-generation']);
    expect(records.issues.map((i) => [i.filePath.split('/').at(-2), i.reason, i.line])).toEqual([
      ['functional-design', 'invalid-json', null],
    ]);
  });

  it('leaves out items whose values are not text, with one broken-line for the file (AC1.3.8)', async () => {
    const text = JSON.stringify({
      stage: 'code-generation',
      upstream_ids: ['AC1.1.1', 7],
      coverage: [
        { id: 'AC1.1.1', status: 'OK', target: 'src/a.ts' },
        { id: 1, status: 'OK', target: 'src/b.ts' },
        { id: 'AC1.1.2', status: null, target: 'src/c.ts' },
        'not an item',
      ],
    });
    const parsed = parseTraceJson(text, 'code-generation', 'u1-a');
    expect(parsed.brokenLine).toBe(true);
    expect(parsed.file?.upstreamIds).toEqual(['AC1.1.1']);
    expect(parsed.file?.coverage).toEqual([{ id: 'AC1.1.1', status: 'OK', target: 'src/a.ts' }]);
    const t = (temp = tempRecords());
    t.write('construction/u1-a/code-generation/traceability.json', text);
    const records = await readTrace(t.root);
    expect(records.files).toHaveLength(1);
    expect(records.issues.map((i) => [i.reason, i.line])).toEqual([['broken-line', null]]);
  });

  it('drops unknown fields and the reverse list, keeping values as written', () => {
    const parsed = parseTraceJson(
      JSON.stringify({
        stage: 'functional-design',
        unit: 'ignored-here',
        extra: { a: 1 },
        upstream_ids: [' AC1.1.1 '],
        coverage: [{ id: 'AC1.1.1', status: ' ok ', target: 'BR1.1,, BR1.2', note: 'x' }],
        reverse: [{ id: 'BR9.9', status: 'N/A', target: 'r' }],
      }),
      'functional-design',
      'u1-a',
    );
    expect(parsed.brokenLine).toBe(false);
    expect(parsed.file).toEqual({
      stage: 'functional-design',
      unit: 'u1-a',
      ids: [],
      upstreamIds: [' AC1.1.1 '],
      coverage: [{ id: 'AC1.1.1', status: ' ok ', target: 'BR1.1,, BR1.2' }],
    });
  });

  it('reads ids[] from requirements-analysis only, the first of a duplicated id', () => {
    const ids = [
      { id: 'FR1', kind: 'functional' },
      { id: 'FR1.1', kind: 'functional', of: 'FR1' },
      { id: 'FR1.1', kind: 'non-functional' },
      { id: 'NFR1', kind: 'non-functional', of: 3 },
    ];
    const text = JSON.stringify({ stage: 'requirements-analysis', ids });
    expect(parseTraceJson(text, 'requirements-analysis', null).file?.ids).toEqual([
      { id: 'FR1', kind: 'functional', of: null },
      { id: 'FR1.1', kind: 'functional', of: 'FR1' },
      { id: 'NFR1', kind: 'non-functional', of: null },
    ]);
    expect(parseTraceJson(text, 'user-stories', null).file?.ids).toEqual([]);
    const broken = parseTraceJson(
      JSON.stringify({ ids: [{ id: 2, kind: 'functional' }] }),
      'requirements-analysis',
      null,
    );
    expect(broken.brokenLine).toBe(true);
  });

  it('takes the folder name when stage is missing or not text', () => {
    expect(parseTraceJson('{}', 'user-stories', null).file?.stage).toBe('user-stories');
    expect(parseTraceJson('{"stage": 5}', 'domain-design', null).file?.stage).toBe('domain-design');
    expect(parseTraceJson('{"stage": "custom"}', 'domain-design', null).file?.stage).toBe('custom');
    // A byte order mark in front still reads.
    expect(parseTraceJson('﻿{"stage":"units-generation"}', 'x', null).file?.stage).toBe(
      'units-generation',
    );
  });

  it('returns every line of an id written twice (TraceIndex merges them)', () => {
    const parsed = parseTraceJson(
      JSON.stringify({
        coverage: [
          { id: 'AC1.1.1', status: 'OK', target: 'src/a.ts' },
          { id: 'AC1.1.1', status: 'N/A', target: 'later' },
        ],
      }),
      'code-generation',
      'u1-a',
    );
    expect(parsed.file?.coverage.map((c) => c.status)).toEqual(['OK', 'N/A']);
  });
});
