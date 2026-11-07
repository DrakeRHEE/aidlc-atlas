// U9 read status (reliability-design.md section 5, NFR7.31): the four new trace reasons count
// as unreadable records in a snapshot, and the sample snapshot's numbers stay as they were (the
// re-read never gives the new reasons).
import { describe, expect, it } from 'vitest';
import { UNREADABLE_REASONS } from '../../../src/shared/contracts/index.ts';
import type { ReadIssue } from '../../../src/server/record-reader/index.ts';
import { buildSnapshot } from '../../../src/server/snapshot/index.ts';
import { demoSnapshot } from '../../u3-hierarchy-people/fixtures/app.ts';

const NEW_REASONS = ['too-large', 'invalid-json', 'matrix-row-shape', 'too-many-files'] as const;
const OLD_REASONS = ['broken-line', 'unsupported-format', 'unreadable-file'];

describe('U9 read status', () => {
  it('counts the new trace reasons in unreadableLines', () => {
    const issues: ReadIssue[] = [...NEW_REASONS, 'unsafe-path' as const].map((reason, i) => ({
      sourceId: 'local:x',
      filePath: `f${i}`,
      line: null,
      reason,
    }));
    const snapshot = buildSnapshot(
      {
        readStartedAt: '2026-11-06T00:00:00.000Z',
        readFinishedAt: '2026-11-06T00:00:01.000Z',
        results: [],
      },
      { orgs: [], projects: [], spaces: [], intents: [], issues },
    );
    expect(snapshot.unreadableLines).toBe(4);
  });

  // U15 (BR111.1, NFR7.151): the re-read now gives the new reasons for plugin files; in the
  // sample that is exactly the deliberately broken sample manifest, counted once.
  it('keeps the sample snapshot numbers: the only new reason on a re-read is the broken sample plugin', async () => {
    const snapshot = await demoSnapshot();
    expect(
      snapshot.issues.filter((i) => (NEW_REASONS as readonly string[]).includes(i.reason)),
    ).toEqual([
      {
        sourceId: 'demo:plugins',
        filePath: 'broken-plugin/.aidlc-plugin/plugin.json',
        line: null,
        reason: 'invalid-json',
      },
    ]);
    const before = snapshot.issues.filter((i) => OLD_REASONS.includes(i.reason)).length;
    expect(snapshot.unreadableLines).toBe(before + 1);
    expect(UNREADABLE_REASONS.slice(0, 3)).toEqual(OLD_REASONS);
  });
});
