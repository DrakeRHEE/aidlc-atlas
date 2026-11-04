// U5 boundary lint rules (cicd-pipeline.md item 2, logical-components.md): forbidden snippets
// fail ESLint at the paths the rules cover; the earlier units' restrictions still apply there.
import { ESLint } from 'eslint';
import { describe, expect, it } from 'vitest';
import { APP_ROOT } from '../../u1-walking-skeleton/server/helpers/demo.ts';

const eslint = new ESLint({ cwd: APP_ROOT });

async function messages(code: string, filePath: string): Promise<string[]> {
  const [result] = await eslint.lintText(code, { filePath });
  return (result?.messages ?? []).map((m) => `${m.ruleId}: ${m.message}`);
}

describe('U5 lint boundaries', () => {
  it('keeps the file system, the network and dynamic loads out of src/server/u5-cost (NFR5.7)', async () => {
    const found = (
      await messages(
        [
          "import { readFileSync } from 'node:fs';",
          "import { request } from 'node:https';",
          "import git from 'isomorphic-git';",
          'export const a = [readFileSync, request, git];',
          "export const b = () => fetch('http://127.0.0.1/');",
          "export const c = () => import('node:net');",
          'export const d = (q: string) => new RegExp(q);',
          "export const e = () => import('node:child_process');",
        ].join('\n'),
        'src/server/u5-cost/sample.ts',
      )
    ).join('\n');
    expect(found.match(/NFR5\.7/g)?.length).toBeGreaterThanOrEqual(5);
    expect(found).toContain('no-restricted-globals');
    expect(found).toContain('NFR2.19');
    expect(found).toContain('NFR2.8');
  });

  it('keeps the clock out of the ledger only', async () => {
    const code =
      'export const a = Date.now();\nexport const b = new Date();\nexport const c = new Date(0);\n';
    const ledger = await messages(code, 'src/server/u5-cost/ledger/sample.ts');
    expect(ledger.filter((m) => m.includes('NFR8.5'))).toHaveLength(2);
    expect(await messages(code, 'src/server/u5-cost/sample.ts')).toEqual([]);
  });

  it('stops other units from importing U5 internals (NFR11.7)', async () => {
    for (const source of [
      '../u5-cost/register.ts',
      '../u5-cost/ledger/money.ts',
      '../u5-cost/routes.ts',
    ]) {
      const found = await messages(
        `import * as x from '${source}';\nexport const y = x;\n`,
        'src/server/u7-demo-story/sample.ts',
      );
      expect(found.join('\n'), source).toContain('NFR11.7');
    }
    const web = await messages(
      "import * as x from '../../server/u5-cost/ledger/summary.ts';\nexport const y = x;\n",
      'src/web/u5-cost/sample.ts',
    );
    expect(web.join('\n')).toContain('NFR11.7');
  });

  it('lets other units import src/server/u5-cost/index.ts', async () => {
    const found = await messages(
      "import { CostLedger } from '../u5-cost/index.ts';\nexport const y = CostLedger;\n",
      'src/server/u8-reports/sample.ts',
    );
    expect(found).toEqual([]);
    const fromU4 = await messages(
      "import type { CostLedger } from '../u5-cost/index.ts';\nexport type Y = CostLedger;\n",
      'src/server/u4-decisions-time/sample.ts',
    );
    expect(fromU4).toEqual([]);
  });

  it('keeps every U5 file, index.ts included, out of the U1-U3 server folders (no cycle)', async () => {
    for (const filePath of [
      'src/server/u3-hierarchy-people/sample.ts',
      'src/server/u3-hierarchy-people/directory/sample.ts',
      'src/server/u2-ingestion/sample.ts',
      'src/server/u1-walking-skeleton/sample.ts',
    ]) {
      const depth = filePath.split('/').length - 3;
      const up = '../'.repeat(depth);
      for (const source of [`${up}u5-cost/index.ts`, `${up}u5-cost/ledger/money.ts`]) {
        const found = await messages(
          `import * as x from '${source}';\nexport const y = x;\n`,
          filePath,
        );
        expect(found.join('\n'), `${filePath} ${source}`).toContain('U1-U3 never import U5');
      }
    }
    // The earlier restrictions still hold there (the block repeats the generic list).
    const still = await messages(
      "import { spawn } from 'node:child_process';\nexport const y = spawn;\n",
      'src/server/u3-hierarchy-people/sample.ts',
    );
    expect(still.join('\n')).toContain('NFR2.8');
    // main.ts (outside the unit folders) still registers U5.
    expect(
      await messages(
        "import { createU5 } from './u5-cost/register.ts';\nexport const y = createU5;\n",
        'src/server/main-sample.ts',
      ),
    ).toEqual([]);
  });
});
