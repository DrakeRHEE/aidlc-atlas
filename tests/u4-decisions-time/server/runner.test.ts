// Runner bootstrap (code-generation-plan.md Step 2): the U4 test paths are in the Vitest
// projects, and the real-shape fixtures parse with the real U2 parser without broken entries.
import { readdirSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { parseAuditChunk } from '../../../src/server/record-reader/index.ts';
import { readFixture, REAL_SHAPE_DIR } from '../fixtures/timeline-builder.ts';

describe('U4 test runner', () => {
  it('parses every real-shape audit fragment, keeping only the intentionally broken parts', async () => {
    const audits = readdirSync(REAL_SHAPE_DIR).filter((f) => f !== 'aidlc-state.md');
    expect(audits.length).toBeGreaterThanOrEqual(8);
    for (const name of audits) {
      const parsed = await parseAuditChunk(Buffer.from(readFixture(name)), {
        recordPrefix: `fixture:${name}`,
        cloneId: 'fixture',
        entryCount: 0,
        firstLine: 1,
        lastStage: null,
        atFileStart: true,
      });
      expect(parsed.entries.length, name).toBeGreaterThan(3);
      expect(parsed.brokenLines, name).toEqual([]);
    }
  });
});
