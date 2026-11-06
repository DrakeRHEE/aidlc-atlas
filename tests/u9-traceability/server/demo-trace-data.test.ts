// U9 sample trace records (BR94.1, AC1.5.1, AC1.5.2; security-design.md section 6): only the
// three chosen sample intents carry trace files, their state files and audit logs are the
// committed bytes (the other screens' numbers stay), the trace files hold no e-mail, phone
// number or person name, and every file reads without a single problem.
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { join, posix, sep } from 'node:path';
import { describe, expect, it } from 'vitest';
import { parseMatrix, parseTraceJson } from '../../../src/server/record-reader/trace.ts';
import {
  APP_ROOT,
  DEMO_ROOT,
  SAMPLE_ROOT,
  listFiles,
  readJson,
} from '../../u1-walking-skeleton/server/helpers/demo.ts';

const TRACE_INTENTS = [
  'insights/aidlc/spaces/default/intents/260810-usage-metrics-pipeline',
  'orders/aidlc/spaces/default/intents/260902-order-history-export',
  'orders/aidlc/spaces/payments/intents/261020-refund-automation',
];
const isTraceFile = (f: string): boolean =>
  f.endsWith('/traceability.json') || f.endsWith('/build-and-test-summary.md');
const posixOf = (f: string): string => f.split(sep).join(posix.sep);
const traceFiles = (): string[] => listFiles(DEMO_ROOT).map(posixOf).filter(isTraceFile);
const intentOf = (f: string): string => f.split('/').slice(0, 6).join('/');

/** Git's blob id of a file's bytes (what `git rev-parse HEAD:<path>` names). */
function blobId(bytes: Buffer): string {
  return createHash('sha1').update(`blob ${bytes.length}\0`).update(bytes).digest('hex');
}

describe('U9 sample trace records (BR94.1)', () => {
  it('puts trace files into the three chosen sample intents only (AC1.5.1)', () => {
    const files = traceFiles();
    expect([...new Set(files.map(intentOf))].sort()).toEqual(TRACE_INTENTS);
    // (가) and (나) have a matrix; (다) is still in construction and has none.
    const summaries = files.filter((f) => f.endsWith('build-and-test-summary.md')).map(intentOf);
    expect(summaries.sort()).toEqual([TRACE_INTENTS[0], TRACE_INTENTS[1]]);
  });

  it('leaves the state files and audit logs of the sample intents at their committed bytes', () => {
    const records = listFiles(DEMO_ROOT)
      .map(posixOf)
      .filter((f) => TRACE_INTENTS.includes(intentOf(f)))
      .filter((f) => f.endsWith('/aidlc-state.md') || f.includes('/audit/'));
    expect(records.length).toBeGreaterThanOrEqual(6);
    for (const file of records) {
      const committed = execFileSync('git', ['rev-parse', `HEAD:demo/workspaces/${file}`], {
        cwd: APP_ROOT,
        encoding: 'utf8',
      }).trim();
      expect(blobId(readFileSync(join(DEMO_ROOT, file))), file).toBe(committed);
    }
  });

  it('holds no e-mail address, phone number or person name (AC1.5.2, NFR4.31)', () => {
    const mapping = readJson(join(SAMPLE_ROOT, 'people-mapping.json')) as {
      people: { displayName: string }[];
    };
    const names = mapping.people.map((p) => p.displayName);
    expect(names.length).toBeGreaterThan(0);
    const offenders: string[] = [];
    for (const file of traceFiles()) {
      const text = readFileSync(join(DEMO_ROOT, file), 'utf8');
      if (/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/.test(text))
        offenders.push(`${file}: email`);
      if (/\b0\d{1,2}-\d{3,4}-\d{4}\b|\+\d{1,3}[ -]?\d{2,4}[ -]?\d{3,4}[ -]?\d{4}/.test(text)) {
        offenders.push(`${file}: phone`);
      }
      for (const name of names) if (text.includes(name)) offenders.push(`${file}: ${name}`);
    }
    expect(offenders).toEqual([]);
  });

  it('reads every sample trace file without a problem (JSON shape and matrix)', () => {
    const files = traceFiles();
    expect(files.filter((f) => f.endsWith('.json'))).toHaveLength(13);
    for (const file of files) {
      const text = readFileSync(join(DEMO_ROOT, file), 'utf8');
      if (file.endsWith('.md')) {
        const matrix = parseMatrix(text);
        expect(matrix.problemLines, file).toEqual([]);
        expect(matrix.rows.length, file).toBeGreaterThan(0);
        continue;
      }
      const parts = file.split('/');
      const parsed = parseTraceJson(text, parts[parts.length - 2]!, null);
      expect(parsed.file, file).not.toBeNull();
      expect(parsed.brokenLine, file).toBe(false);
    }
  });
});
