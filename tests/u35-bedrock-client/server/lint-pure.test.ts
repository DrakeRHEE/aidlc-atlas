// U35 pure-file lint rules (logical-components.md LC-3, LC-5, LC-6, LC-7; cicd-pipeline.md section 2
// "린트·형식"): made-up file contents linted at the real paths of the four new pure briefing files
// with the ESLint API (the U34 lint-privacy way) - the clock, `performance`, a file system or
// network import and a RegExp built at run time are errors there, while the real client file (not
// pure) may read the clock.
import { installNoNetwork } from '../fixtures/no-network.ts';
installNoNetwork();

import { ESLint } from 'eslint';
import { describe, expect, it } from 'vitest';
import { APP_ROOT } from '../../u1-walking-skeleton/server/helpers/demo.ts';

const eslint = new ESLint({ cwd: APP_ROOT });
const PURE = 'briefing calculations are pure';
const READ_ONLY = 'u11-briefing reads the snapshot';
const REGEXP = 'never build a RegExp at run time';
const FILES = ['wire-request', 'model-prices', 'gateway-errors', 'settings-rules'].map(
  (name) => `src/server/u11-briefing/briefing/${name}.ts`,
);

async function messages(code: string, filePath: string): Promise<string[]> {
  const [result] = await eslint.lintText(code, { filePath });
  return (result?.messages ?? []).map((m) => `${m.ruleId}: ${m.message}`);
}

describe('U35 new pure briefing files (BRIEFING_PURE_FILES)', () => {
  it('stops the clock, performance, fs, network and run-time RegExp in each of the four', async () => {
    const clock =
      'export const t = Date.now();\nexport const d = new Date();\nexport const p = performance.now();\n';
    for (const file of FILES) {
      expect((await messages(clock, file)).filter((m) => m.includes(PURE))).toHaveLength(3);
      const io = await messages(
        "import { readFileSync } from 'node:fs';\nimport https from 'node:https';\nexport const r = [readFileSync, https];\n",
        file,
      );
      expect(io.filter((m) => m.includes(READ_ONLY))).toHaveLength(2);
      const regexp = await messages("export const a = new RegExp('x');\n", file);
      expect(regexp.some((m) => m.includes(REGEXP))).toBe(true);
    }
  });

  it('lets the real client file read the clock (it is not a pure file)', async () => {
    const client = await messages(
      'export const t = Date.now();\n',
      'src/server/u11-briefing/briefing/bedrock-client.ts',
    );
    expect(client.some((m) => m.includes(PURE))).toBe(false);
  });
});
