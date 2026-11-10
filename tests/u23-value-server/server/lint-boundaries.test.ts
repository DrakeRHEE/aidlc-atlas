// U23 boundary lint rules (nfr-design/security-design.md "품질 게이트", NFR11.231), checked with
// the ESLint API on made-up file contents at the real paths - the three directions the design
// names:
//   (a) this folder reaches the earlier units through their doors only (and no U6 or U7 file);
//   (b) an earlier unit imports no file of this folder (no cycle);
//   (c) the web UI imports no file of this folder;
//   (d) the five pure calculations never read the clock or the file system (index.ts may).
import { ESLint } from 'eslint';
import { describe, expect, it } from 'vitest';
import { APP_ROOT } from '../../u1-walking-skeleton/server/helpers/demo.ts';

const eslint = new ESLint({ cwd: APP_ROOT });

async function messages(code: string, filePath: string): Promise<string> {
  const [result] = await eslint.lintText(code, { filePath });
  return (result?.messages ?? []).map((m) => `${m.ruleId}: ${m.message}`).join('\n');
}

const SELF = 'src/server/u10-value-insights/sample.ts';

describe('U23 lint boundaries (NFR11.231)', () => {
  it("(a) allows the earlier units' doors and stops every other file of theirs", async () => {
    const doors = await messages(
      [
        "import type { DirectoryQuery } from '../u3-hierarchy-people/directory.ts';",
        "import { isHumanDecision } from '../u4-decisions-time/index.ts';",
        "import type { CostLedger } from '../u5-cost/index.ts';",
        "import type { CoreMetricsDoor } from '../u8-reports-analytics/index.ts';",
        "import type { TraceIndex } from '../u9-traceability/index.ts';",
        'export type X = [DirectoryQuery, CostLedger, CoreMetricsDoor, TraceIndex];',
        'export const y = isHumanDecision;',
      ].join('\n'),
      SELF,
    );
    expect(doors).toBe('');
    const u8Inside = await messages(
      "import { ValueMetrics } from '../u8-reports-analytics/value-metrics/index.ts';\n" +
        'export const x = ValueMetrics;\n',
      SELF,
    );
    expect(u8Inside).toContain('C44, NFR11.231');
    const u9Inside = await messages(
      "import { decideTraceState } from '../u9-traceability/trace-state.ts';\n" +
        'export const x = decideTraceState;\n',
      SELF,
    );
    expect(u9Inside).toContain('C44, NFR11.231');
    const u4Inside = await messages(
      "import { buildTimeline } from '../u4-decisions-time/timeline/build.ts';\n" +
        'export const x = buildTimeline;\n',
      SELF,
    );
    // The existing door-only rule answers here; its message names the U4 door.
    expect(u4Inside).toContain('src/server/u4-decisions-time/index.ts');
    const u6 = await messages(
      "import type { Governance } from '../u6-governance/index.ts';\nexport type X = Governance;\n",
      SELF,
    );
    expect(u6).toContain('NFR11.8');
    const u7 = await messages(
      "import { loadReportPeriod } from '../u7-demo/index.ts';\nexport const x = loadReportPeriod;\n",
      SELF,
    );
    expect(u7).toContain('BR60.1');
    const write = await messages(
      "import { writeFile } from 'node:fs/promises';\nexport const x = writeFile;\n",
      SELF,
    );
    expect(write).toContain('NFR5.231');
    const reader = await messages(
      "import { readIntentTrace } from '../record-reader/trace.ts';\nexport const x = readIntentTrace;\n",
      SELF,
    );
    expect(reader).toContain('NFR11.1');
  });

  it('(b) stops an earlier server unit from importing this folder', async () => {
    const code =
      "import { ValueInsights } from '../u10-value-insights/index.ts';\n" +
      'export const x = ValueInsights;\n';
    for (const path of [
      'src/server/u3-hierarchy-people/sample.ts',
      'src/server/u4-decisions-time/sample.ts',
      'src/server/u5-cost/sample.ts',
      'src/server/u6-governance/sample.ts',
      'src/server/u7-demo/sample.ts',
      'src/server/u8-reports-analytics/sample.ts',
      'src/server/u9-traceability/sample.ts',
    ]) {
      expect(await messages(code, path)).toContain('NFR11.231');
    }
  });

  it('(c) stops a screen from importing this server folder', async () => {
    const page = await messages(
      "import { ValueInsights } from '../../server/u10-value-insights/index.ts';\n" +
        'export const x = ValueInsights;\n',
      'src/web/u10-value-insights/ValueCard.tsx',
    );
    expect(page).toContain('NFR11.231');
  });

  it('(d) stops the five pure calculations from reading the clock or the file system', async () => {
    const clock = 'export const t = Date.now();\nexport const d = new Date();\n';
    for (const file of ['leverage', 'scale', 'savings', 'lead', 'assurance']) {
      const found = await messages(clock, `src/server/u10-value-insights/${file}.ts`);
      expect(found.split('\n').filter((m) => m.includes('are pure'))).toHaveLength(2);
    }
    const fs = await messages(
      "import { readFile } from 'node:fs/promises';\nexport const x = readFile;\n",
      'src/server/u10-value-insights/savings.ts',
    );
    expect(fs).toContain('NFR5.231');
    // The door reads the clock once and passes `now` on.
    expect(await messages(clock, 'src/server/u10-value-insights/index.ts')).not.toContain(
      'are pure',
    );
  });
});
