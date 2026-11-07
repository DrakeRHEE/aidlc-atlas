// Audit log parsing (BR9.2-BR9.9, AC1.1.2, NFR6.11, NFR8.2).
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { parseAuditChunk, readSources } from '../../../src/server/record-reader/index.ts';
import {
  AUDIT_HEADER,
  auditEntry,
  auditFile,
  auditRel,
  buildWorkspace,
  makeTmpDir,
  removeDir,
} from '../fixtures/workspace-builder.ts';

const parse = (text: string | Buffer) =>
  parseAuditChunk(typeof text === 'string' ? Buffer.from(text, 'utf8') : text, {
    recordPrefix: 'local-000000000001:audit/c1.md',
    cloneId: 'c1',
    entryCount: 0,
    firstLine: 1,
    lastStage: null,
    atFileStart: true,
  });

let tmp: string;
beforeEach(() => {
  tmp = makeTmpDir();
});
afterEach(() => removeDir(tmp));

describe('audit log parsing', () => {
  it('reads complete entries with fields kept as written and stable recordIds', async () => {
    const text = auditFile([
      { event: 'STAGE_STARTED', stage: 'intent-capture', timestamp: '2026-10-01T09:00:00+09:00' },
      { event: 'GATE_APPROVED', stage: 'intent-capture', fields: { 'User Input': 'Approve\\nok' } },
    ]);
    const result = await parse(text);
    expect(result.entries).toHaveLength(2);
    expect(result.entries[0]).toMatchObject({
      recordId: 'local-000000000001:audit/c1.md#1',
      cloneId: 'c1',
      event: 'STAGE_STARTED',
      stage: 'intent-capture',
      timestamp: '2026-10-01T00:00:00.000Z',
      line: 3,
    });
    expect(result.entries[1]?.fields['User Input']).toBe('Approve\\nok');
    expect(result.entries[1]?.recordId).toMatch(/#2$/);
    expect(result.brokenLines).toEqual([]);
  });

  it('counts an entry without a required field as one broken line (BR9.3, AC1.1.2)', async () => {
    const text = auditFile([
      { event: 'STAGE_STARTED' },
      { event: 'GATE_APPROVED', stage: null },
      { event: 'WORKFLOW_STARTED', timestamp: null, stage: null },
      { event: 'STAGE_COMPLETED' },
    ]);
    const result = await parse(text);
    expect(result.entries.map((e) => e.event)).toEqual(['STAGE_STARTED', 'STAGE_COMPLETED']);
    expect(result.brokenLines).toHaveLength(2);
    expect(result.entries[1]?.recordId).toMatch(/#4$/);
  });

  it('ignores events outside the read list without counting them (BR9.4, BR9.9)', async () => {
    const text = auditFile([
      { event: 'HUMAN_TURN', stage: null },
      { event: 'SENSOR_FIRED', stage: null },
      { event: 'STAGE_NEW_KIND' },
      { event: 'QUESTION_REPLIED', stage: null },
    ]);
    const result = await parse(text);
    expect(result.entries.map((e) => e.event)).toEqual(['QUESTION_REPLIED']);
    expect(result.entries[0]?.recordId).toMatch(/#4$/);
    expect(result.brokenLines).toEqual([]);
    expect(result.entryCount).toBe(4);
  });

  it('leaves an unclosed last entry for the next read (BR9.5, NFR6.11)', async () => {
    const complete = AUDIT_HEADER + auditEntry({ event: 'STAGE_STARTED' });
    const text = complete + auditEntry({ event: 'STAGE_COMPLETED', unterminated: true });
    const result = await parse(text);
    expect(result.entries).toHaveLength(1);
    expect(result.brokenLines).toEqual([]);
    // readOffset sits right after the last '---' line (the blank line after it is no entry).
    const afterDashes = complete.lastIndexOf('---\n') + 4;
    expect(result.consumed).toBe(afterDashes);
    const noNewline = complete + '## Stage Completion\n**Timestamp**: 2026-10-01T00:00:00Z\n---';
    expect((await parse(noNewline)).consumed).toBe(afterDashes);
    expect((await parse(noNewline)).entries).toHaveLength(1);
  });

  it('closes an entry interrupted by a new heading as broken and keeps the next one (BR9.7)', async () => {
    const interrupted = auditEntry({ event: 'STAGE_STARTED', unterminated: true });
    const text = AUDIT_HEADER + interrupted + auditEntry({ event: 'STAGE_COMPLETED' });
    const result = await parse(text);
    expect(result.brokenLines).toEqual([3]);
    expect(result.entries.map((e) => [e.event, e.recordId.split('#')[1]])).toEqual([
      ['STAGE_COMPLETED', '2'],
    ]);
  });

  it('reads CRLF lines and a leading BOM the same way (BR9.8)', async () => {
    const text = auditFile([{ event: 'STAGE_STARTED' }, { event: 'STAGE_COMPLETED' }]);
    const plain = await parse(text);
    const crlfText = text.replace(/\n/g, '\r\n');
    const crlf = await parse(
      Buffer.concat([Buffer.from([0xef, 0xbb, 0xbf]), Buffer.from(crlfText)]),
    );
    expect(crlf.entries).toEqual(plain.entries);
    // Byte positions count the original bytes: BOM + CRLF line ends.
    expect(crlf.consumed).toBe(3 + crlfText.lastIndexOf('---\r\n') + 5);
  });

  it('rejects a Timestamp without zone and keeps UTC independent of TZ (NFR8.2)', async () => {
    const original = process.env.TZ;
    try {
      const text = auditFile([
        { event: 'STAGE_STARTED', timestamp: '2026-10-01T09:00:00' },
        { event: 'STAGE_STARTED', timestamp: '2026-10-01T09:00:00-05:00' },
      ]);
      process.env.TZ = 'Asia/Seoul';
      const seoul = await parse(text);
      process.env.TZ = 'UTC';
      const utc = await parse(text);
      expect(seoul.brokenLines).toHaveLength(1);
      expect(seoul.entries.map((e) => e.timestamp)).toEqual(['2026-10-01T14:00:00.000Z']);
      expect(utc.entries).toEqual(seoul.entries);
    } finally {
      if (original === undefined) delete process.env.TZ;
      else process.env.TZ = original;
    }
  });

  it('gives unstaged events the stage of the nearest earlier STAGE_STARTED, through readSources', async () => {
    const text = auditFile([
      { event: 'STAGE_STARTED', stage: 'scope-definition' },
      { event: 'QUESTION_REPLIED', stage: null, fields: { Question: 'Q?', Reply: 'A' } },
      { event: 'STAGE_STARTED', stage: 'user-stories' },
      { event: 'SUBAGENT_DISPATCHED', stage: null },
    ]);
    const root = buildWorkspace(tmp, 'ws', [
      { slug: 'one', dirName: '261001-one', audit: { 'aaa-bbb': text } },
    ]);
    const outcome = await readSources([
      { sourceId: 'local-0000000000aa', kind: 'demo-fixture', location: root },
    ]);
    const result = outcome.results[0];
    if (result?.status !== 'ok' || result.resultKind === 'plugin-folder')
      throw new Error('expected ok');
    const intent = result.workspace.spaces[0]?.intents[0];
    expect(intent?.auditEntries?.map((e) => [e.event, e.stage])).toEqual([
      ['STAGE_STARTED', 'scope-definition'],
      ['QUESTION_REPLIED', 'scope-definition'],
      ['STAGE_STARTED', 'user-stories'],
      ['SUBAGENT_DISPATCHED', 'user-stories'],
    ]);
    expect(intent?.auditEntries?.[1]?.recordId).toBe(
      `local-0000000000aa:${auditRel('261001-one', 'aaa-bbb')}#2`,
    );
    expect(intent?.auditFiles).toEqual([
      expect.objectContaining({ file: auditRel('261001-one', 'aaa-bbb'), cloneId: 'aaa-bbb' }),
    ]);
  });
});
