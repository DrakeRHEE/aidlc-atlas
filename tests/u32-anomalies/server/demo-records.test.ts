// U32 demo records (BR328.1, AC1.4.2, AC1.4.3; reliability-design.md R6): the fixed orders demo
// workspace carries one "결정 필요" row (its note cell never becomes a value), this repository's
// own space (demo:self) carries its two deferred decisions (U26 R-11, U23 savings basis), and
// the sample reference instant of demo/demo-guide.json is read loosely - a usable value, no
// key, a broken value and a value out of range.
import { join } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { newCursorBook } from '../../../src/server/record-reader/cursor.ts';
import { readSpaceDecisionRows } from '../../../src/server/record-reader/extras.ts';
import { readSources } from '../../../src/server/record-reader/index.ts';
import { createSafeFs } from '../../../src/server/record-reader/safe-fs.ts';
import type { ReadIssue } from '../../../src/server/record-reader/types.ts';
import { loadAnomalyAsOf } from '../../../src/server/u7-demo/index.ts';
import { memoryLogger } from '../../u1-walking-skeleton/server/helpers/log.ts';
import { APP_ROOT, DEMO_ROOT } from '../../u1-walking-skeleton/server/helpers/demo.ts';
import {
  makeTmpDir,
  removeDir,
  writeFiles,
} from '../../u1-walking-skeleton/server/helpers/workspace.ts';

const REL = 'aidlc/spaces/default/knowledge/aidlc-shared/deferred-backlog.md';

const roots: string[] = [];
afterEach(() => {
  for (const r of roots.splice(0)) removeDir(r);
});

/** An app root whose demo/demo-guide.json holds `text` (undefined = no file). */
function appRootWith(text: string | undefined): string {
  const root = makeTmpDir();
  roots.push(root);
  if (text !== undefined) writeFiles(root, { 'demo/demo-guide.json': text });
  return root;
}

describe('U32 demo records (BR328.1)', () => {
  it('reads one decision row from the orders demo workspace, title and place only (AC1.4.2)', async () => {
    const outcome = await readSources(
      [{ sourceId: 'demo:orders', kind: 'demo-fixture', location: join(DEMO_ROOT, 'orders') }],
      { claudeHome: join(APP_ROOT, '.no-claude-home') },
    );
    const result = outcome.results[0];
    if (result?.status !== 'ok' || result.resultKind === 'plugin-folder')
      throw new Error('expected an ok workspace');
    const rows = result.workspace.spaces.find((s) => s.name === 'default')?.decisionRows;
    expect(rows).toEqual([
      {
        rowKey: `demo:orders:${REL}#내보내기 파일 보관 기간`,
        title: '내보내기 파일 보관 기간',
        location: `${REL}#9`,
      },
    ]);
    // The made-up note cell and the out-of-table note never become values.
    expect(JSON.stringify(result.workspace)).not.toContain('메모 칸 표본');
    expect(JSON.stringify(result.workspace)).not.toContain('표 밖의 메모');
    expect(result.issues.filter((i) => i.filePath === REL)).toEqual([]);
  });

  it("reads this repository's own two deferred decisions (demo:self, AC1.4.3)", async () => {
    const issues: ReadIssue[] = [];
    const fs = await createSafeFs(APP_ROOT);
    const rows = await readSpaceDecisionRows(
      {
        fs,
        sourceId: 'demo:self',
        source: { sourceId: 'demo:self', kind: 'demo-self', location: APP_ROOT },
        root: APP_ROOT,
        realRoot: fs.realRoot,
        issues,
        cursors: newCursorBook(),
      },
      'default',
    );
    expect(rows).toHaveLength(2);
    expect(rows.map((r) => r.title.slice(0, 2))).toEqual(['추적', '절감']);
    expect(rows.every((r) => r.rowKey.startsWith(`demo:self:${REL}#`))).toBe(true);
    expect(issues).toEqual([]);
  });

  it('loads the sample reference instant, and null without a key or a file', async () => {
    const real = memoryLogger('debug');
    expect(await loadAnomalyAsOf(APP_ROOT, real.logger)).toBe('2026-11-04T00:00:00Z');
    const none = memoryLogger('debug');
    expect(await loadAnomalyAsOf(appRootWith('{"schemaVersion":1}'), none.logger)).toBeNull();
    expect(await loadAnomalyAsOf(appRootWith(undefined), none.logger)).toBeNull();
    expect(await loadAnomalyAsOf(appRootWith('{ broken'), none.logger)).toBeNull();
    expect([...real.lines(), ...none.lines()]).toEqual([]);
  });

  it('refuses a broken or out-of-range instant with one reason-only warn line (R6)', async () => {
    for (const value of [
      '2026-11-04',
      '2026-02-30T00:00:00Z',
      '1999-12-31T23:59:59Z',
      '2101-01-01T00:00:00Z',
      '2026-11-04T00:00:00+09:00',
      42,
    ]) {
      const log = memoryLogger('debug');
      const root = appRootWith(JSON.stringify({ schemaVersion: 1, anomalyAsOf: value }));
      expect(await loadAnomalyAsOf(root, log.logger), String(value)).toBeNull();
      expect(log.lines()).toEqual([
        expect.objectContaining({
          event: 'demo-guide-unreadable',
          reason: 'invalid-anomaly-as-of',
        }),
      ]);
      // The value never reaches the log (a number is left out: the line's time holds digits).
      if (typeof value === 'string') expect(log.text()).not.toContain(value);
    }
    const fraction = appRootWith(JSON.stringify({ anomalyAsOf: '2026-11-04T10:20:30.500Z' }));
    expect(await loadAnomalyAsOf(fraction)).toBe('2026-11-04T10:20:30.500Z');
  });
});
