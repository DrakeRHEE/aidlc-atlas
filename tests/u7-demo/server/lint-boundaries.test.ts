// U7 boundary lint rules (cicd-pipeline.md item 2, logical-components.md, NFR5.9, BR60.1):
// forbidden snippets fail ESLint inside src/server/u7-demo; U4 and U5 are reached through their
// index.ts only; U1-U6 and the web UI outside src/web/u7-demo import no U7 file; main.ts may.
import { ESLint } from 'eslint';
import { describe, expect, it } from 'vitest';
import { APP_ROOT } from '../../u1-walking-skeleton/server/helpers/demo.ts';

const eslint = new ESLint({ cwd: APP_ROOT });

async function messages(code: string, filePath: string): Promise<string[]> {
  const [result] = await eslint.lintText(code, { filePath });
  return (result?.messages ?? []).map((m) => `${m.ruleId}: ${m.message}`);
}

describe('U7 lint boundaries', () => {
  it('keeps file writes, processes, the network and run-time RegExps out of src/server/u7-demo (NFR5.9)', async () => {
    const found = (
      await messages(
        [
          "import { writeFile } from 'node:fs/promises';",
          "import { spawn } from 'node:child_process';",
          "import { request } from 'node:https';",
          'export const a = [writeFile, spawn, request];',
          "export const b = () => fetch('http://127.0.0.1/');",
          "export const c = () => import('node:net');",
          'export const d = (q: string) => new RegExp(q);',
        ].join('\n'),
        'src/server/u7-demo/sample.ts',
      )
    ).join('\n');
    expect(found).toContain('NFR5.2');
    expect(found).toContain('NFR2.8');
    expect(found.match(/NFR5\.9/g)?.length).toBeGreaterThanOrEqual(3);
    expect(found).toContain('no-restricted-globals');
    expect(found).toContain('NFR2.19');
    // Reading demo/demo-guide.json stays allowed.
    expect(
      await messages(
        "import { readFile } from 'node:fs/promises';\nexport const r = readFile;\n",
        'src/server/u7-demo/sample.ts',
      ),
    ).toEqual([]);
  });

  it('lets U7 use the U4 and U5 entry files only', async () => {
    expect(
      await messages(
        [
          "import { DecisionIndex } from '../u4-decisions-time/index.ts';",
          "import { CostLedger } from '../u5-cost/index.ts';",
          'export const y = [DecisionIndex, CostLedger];',
        ].join('\n'),
        'src/server/u7-demo/sample.ts',
      ),
    ).toEqual([]);
    for (const [source, rule] of [
      ['../u4-decisions-time/timeline/build.ts', 'BR60.1'],
      ['../u4-decisions-time/register.ts', 'BR60.1'],
      ['../u5-cost/ledger/summary.ts', 'NFR11.7'],
      ['../u6-governance/rules/status.ts', 'BR53.1'],
    ] as const) {
      const found = await messages(
        `import * as x from '${source}';\nexport const y = x;\n`,
        'src/server/u7-demo/sample.ts',
      );
      expect(found.join('\n'), source).toContain(rule);
    }
  });

  it('keeps every U7 file out of U1-U6 and the other web folders; main.ts registers U7', async () => {
    for (const [filePath, source] of [
      ['src/server/u1-walking-skeleton/sample.ts', '../u7-demo/index.ts'],
      ['src/server/u3-hierarchy-people/sample.ts', '../u7-demo/featured.ts'],
      ['src/server/u4-decisions-time/sample.ts', '../u7-demo/index.ts'],
      ['src/server/u5-cost/sample.ts', '../u7-demo/index.ts'],
      ['src/server/u6-governance/sample.ts', '../u7-demo/register.ts'],
      ['src/web/u3-hierarchy-people/sample.ts', '../u7-demo/scenes.ts'],
      ['src/web/app-shell/sample.ts', '../u7-demo/guide-state.tsx'],
    ] as const) {
      const found = await messages(
        `import * as x from '${source}';\nexport const y = x;\n`,
        filePath,
      );
      expect(found.join('\n'), `${filePath} ${source}`).toContain('BR60.1');
    }
    expect(
      await messages(
        "import { createU7 } from './u7-demo/register.ts';\nexport const y = createU7;\n",
        'src/server/main-sample.ts',
      ),
    ).toEqual([]);
  });
});
