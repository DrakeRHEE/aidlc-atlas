// U6 boundary lint rules (cicd-pipeline.md item 2, logical-components.md): forbidden snippets
// fail ESLint at the paths the rules cover; U7 and U8 may use index.ts only; U1-U5 and the web
// UI may not import U6 at all.
import { ESLint } from 'eslint';
import { describe, expect, it } from 'vitest';
import { APP_ROOT } from '../../u1-walking-skeleton/server/helpers/demo.ts';

const eslint = new ESLint({ cwd: APP_ROOT });

async function messages(code: string, filePath: string): Promise<string[]> {
  const [result] = await eslint.lintText(code, { filePath });
  return (result?.messages ?? []).map((m) => `${m.ruleId}: ${m.message}`);
}

describe('U6 lint boundaries', () => {
  it('keeps file writes, processes, the network and run-time RegExps out of src/server/u6-governance (NFR5.8)', async () => {
    const found = (
      await messages(
        [
          "import { writeFile } from 'node:fs/promises';",
          "import { spawn } from 'node:child_process';",
          "import { request } from 'node:https';",
          "import git from 'isomorphic-git';",
          'export const a = [writeFile, spawn, request, git];',
          "export const b = () => fetch('http://127.0.0.1/');",
          "export const c = () => import('node:net');",
          'export const d = (q: string) => new RegExp(q);',
        ].join('\n'),
        'src/server/u6-governance/sample.ts',
      )
    ).join('\n');
    expect(found).toContain('NFR5.2');
    expect(found).toContain('NFR2.8');
    expect(found.match(/NFR5\.8/g)?.length).toBeGreaterThanOrEqual(3);
    expect(found).toContain('no-restricted-globals');
    expect(found).toContain('NFR2.19');
    // Reading the demo catalog stays allowed.
    expect(
      await messages(
        "import { readFile } from 'node:fs/promises';\nexport const r = readFile;\n",
        'src/server/u6-governance/catalog/sample.ts',
      ),
    ).toEqual([]);
  });

  // U16 (infrastructure-specification.md review M1): the clock ban covers adoption/ too.
  it('keeps the clock out of rules/ and adoption/ only', async () => {
    const code =
      'export const a = Date.now();\nexport const b = new Date();\nexport const c = new Date(0);\n';
    const rules = await messages(code, 'src/server/u6-governance/rules/sample.ts');
    expect(rules.filter((m) => m.includes('NFR8.6'))).toHaveLength(2);
    const adoption = await messages(code, 'src/server/u6-governance/adoption/sample.ts');
    expect(adoption.filter((m) => m.includes('NFR8.6'))).toHaveLength(2);
    expect(await messages(code, 'src/server/u6-governance/sample.ts')).toEqual([]);
  });

  it('keeps every U6 file, index.ts included, out of U4, U5, U1-U3 and the web UI', async () => {
    for (const [filePath, up] of [
      ['src/server/u4-decisions-time/sample.ts', '../'],
      ['src/server/u5-cost/sample.ts', '../'],
      ['src/server/u5-cost/ledger/sample.ts', '../../'],
      ['src/server/u3-hierarchy-people/sample.ts', '../'],
      ['src/server/u1-walking-skeleton/sample.ts', '../'],
    ] as const) {
      for (const source of [`${up}u6-governance/index.ts`, `${up}u6-governance/rules/status.ts`]) {
        const found = await messages(
          `import * as x from '${source}';\nexport const y = x;\n`,
          filePath,
        );
        expect(found.join('\n'), `${filePath} ${source}`).toContain('NFR11.8');
      }
    }
    const web = await messages(
      "import * as x from '../../server/u6-governance/index.ts';\nexport const y = x;\n",
      'src/web/u6-governance/sample.ts',
    );
    expect(web.join('\n')).toContain('NFR11.8');
  });

  it('lets U7 import index.ts but no U6 internals; main.ts registers U6', async () => {
    expect(
      await messages(
        "import { Governance } from '../u6-governance/index.ts';\nexport const y = Governance;\n",
        'src/server/u7-demo-story/sample.ts',
      ),
    ).toEqual([]);
    for (const source of [
      '../u6-governance/rules/status.ts',
      '../u6-governance/catalog/store.ts',
      '../u6-governance/register.ts',
    ]) {
      const found = await messages(
        `import * as x from '${source}';\nexport const y = x;\n`,
        'src/server/u8-reports/sample.ts',
      );
      expect(found.join('\n'), source).toContain('BR53.1');
    }
    expect(
      await messages(
        "import { createU6 } from './u6-governance/register.ts';\nexport const y = createU6;\n",
        'src/server/main-sample.ts',
      ),
    ).toEqual([]);
  });
});
