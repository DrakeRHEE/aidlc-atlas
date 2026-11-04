// U8 boundary lint rules (cicd-pipeline.md item 3, NFR5.10, NFR11.10, NFR1.67): forbidden
// snippets fail ESLint inside src/server/u8-reports-analytics; U4-U7 are reached through their
// doors only; U1-U7 and the web UI outside src/web/u8-reports-analytics import no U8 file; the
// two export libraries are imported only by the export renderer.
import { ESLint } from 'eslint';
import { describe, expect, it } from 'vitest';
import { APP_ROOT } from '../../u1-walking-skeleton/server/helpers/demo.ts';

const eslint = new ESLint({ cwd: APP_ROOT });

async function messages(code: string, filePath: string): Promise<string[]> {
  const [result] = await eslint.lintText(code, { filePath });
  return (result?.messages ?? []).map((m) => `${m.ruleId}: ${m.message}`);
}

describe('U8 lint boundaries', () => {
  it('keeps file system, processes, the network, fetch and run-time RegExps out of the U8 server (NFR5.10)', async () => {
    const found = (
      await messages(
        [
          "import { writeFile } from 'node:fs/promises';",
          "import { readFile } from 'node:fs';",
          "import { spawn } from 'node:child_process';",
          "import { request } from 'node:https';",
          'export const a = [writeFile, readFile, spawn, request];',
          "export const b = () => fetch('http://127.0.0.1/');",
          "export const c = () => import('node:net');",
          'export const d = (q: string) => new RegExp(q);',
        ].join('\n'),
        'src/server/u8-reports-analytics/sample.ts',
      )
    ).join('\n');
    expect(found).toContain('NFR5.2');
    expect(found).toContain('NFR2.8');
    expect(found.match(/NFR5\.10/g)?.length).toBeGreaterThanOrEqual(3);
    expect(found).toContain('no-restricted-globals');
    expect(found).toContain('NFR2.19');
    // calc/ never reads the clock.
    expect(
      (
        await messages(
          'export const n = () => Date.now();\n',
          'src/server/u8-reports-analytics/calc/x.ts',
        )
      ).join('\n'),
    ).toContain('NFR6.64');
  });

  it('lets U8 use the U3-U7 doors only', async () => {
    expect(
      await messages(
        [
          "import type { DirectoryQuery } from '../u3-hierarchy-people/directory.ts';",
          "import { DecisionIndex } from '../u4-decisions-time/index.ts';",
          "import { CostLedger } from '../u5-cost/index.ts';",
          "import { Governance } from '../u6-governance/index.ts';",
          "import { loadReportPeriod } from '../u7-demo/index.ts';",
          'export type Q = DirectoryQuery;',
          'export const y = [DecisionIndex, CostLedger, Governance, loadReportPeriod];',
        ].join('\n'),
        'src/server/u8-reports-analytics/sample.ts',
      ),
    ).toEqual([]);
    for (const [source, rule] of [
      ['../u3-hierarchy-people/cache.ts', 'BR25.1'],
      ['../u4-decisions-time/timeline/build.ts', 'NFR11.10'],
      ['../u5-cost/ledger/summary.ts', 'NFR11.7'],
      ['../u6-governance/rules/status.ts', 'BR53.1'],
      ['../u7-demo/featured.ts', 'NFR11.10'],
      ['../../shared/time-rules/totals.ts', 'NFR11.5'],
    ] as const) {
      const found = await messages(
        `import * as x from '${source}';\nexport const y = x;\n`,
        'src/server/u8-reports-analytics/sample.ts',
      );
      expect(found.join('\n'), source).toContain(rule);
    }
  });

  it('keeps every U8 file out of U1-U7 and the other web folders', async () => {
    for (const [filePath, source] of [
      ['src/server/u1-walking-skeleton/sample.ts', '../u8-reports-analytics/index.ts'],
      ['src/server/u3-hierarchy-people/sample.ts', '../u8-reports-analytics/calc/period.ts'],
      ['src/server/u4-decisions-time/sample.ts', '../u8-reports-analytics/index.ts'],
      ['src/server/u5-cost/sample.ts', '../u8-reports-analytics/index.ts'],
      ['src/server/u6-governance/sample.ts', '../u8-reports-analytics/register.ts'],
      ['src/server/u7-demo/sample.ts', '../u8-reports-analytics/index.ts'],
      ['src/web/u3-hierarchy-people/sample.ts', '../u8-reports-analytics/export/csv.ts'],
      ['src/web/u8-reports-analytics/sample.ts', '../../server/u8-reports-analytics/index.ts'],
    ] as const) {
      const found = await messages(
        `import * as x from '${source}';\nexport const y = x;\n`,
        filePath,
      );
      expect(found.join('\n'), `${filePath} -> ${source}`).toContain('NFR11.10');
    }
  });

  it('allows html-to-image and jspdf in the export renderer only (NFR1.67)', async () => {
    const code = [
      "import { toCanvas } from 'html-to-image';",
      "import { jsPDF } from 'jspdf';",
      'export const y = [toCanvas, jsPDF];',
    ].join('\n');
    expect(await messages(code, 'src/web/u8-reports-analytics/export/render.ts')).toEqual([]);
    for (const filePath of [
      'src/web/u8-reports-analytics/ReportsPage.tsx',
      'src/web/u8-reports-analytics/export/csv.ts',
      'src/web/u5-cost/sample.ts',
      'src/server/u8-reports-analytics/sample.ts',
    ]) {
      const found = (await messages(code, filePath)).join('\n');
      expect(found.match(/NFR1\.67/g)?.length, filePath).toBe(2);
    }
  });
});
