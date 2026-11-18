// U36 pure-file lint rules (security-design.md SD-7, NFR11.361; cicd-pipeline.md section 2
// "린트"): made-up file contents linted at the real paths of the four new pure briefing files with
// the ESLint API (the U35 lint-pure way) - the clock, `performance` and a file system or network
// import are errors there - and the boundary message count stays at 56 (the four files join
// BRIEFING_PURE_FILES with its existing message).
import { installNoNetwork } from '../../u35-bedrock-client/fixtures/no-network.ts';
installNoNetwork();

import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { ESLint } from 'eslint';
import { describe, expect, it } from 'vitest';
import { APP_ROOT } from '../../u1-walking-skeleton/server/helpers/demo.ts';

const eslint = new ESLint({ cwd: APP_ROOT });
const PURE = 'briefing calculations are pure';
const READ_ONLY = 'u11-briefing reads the snapshot';
const FILES = ['consent-rules', 'usage-window', 'sample-briefings', 'mode'].map(
  (name) => `src/server/u11-briefing/briefing/${name}.ts`,
);

async function messages(code: string, filePath: string): Promise<string[]> {
  const [result] = await eslint.lintText(code, { filePath });
  return (result?.messages ?? []).map((m) => `${m.ruleId}: ${m.message}`);
}

describe('U36 new pure briefing files (BRIEFING_PURE_FILES)', () => {
  it('stops Date.now(), new Date(), performance, fs and network in each of the four', async () => {
    const clock =
      'export const t = Date.now();\nexport const d = new Date();\nexport const p = performance.now();\n';
    for (const file of FILES) {
      expect((await messages(clock, file)).filter((m) => m.includes(PURE))).toHaveLength(3);
      const io = await messages(
        "import { readFileSync } from 'node:fs';\nimport https from 'node:https';\nexport const r = [readFileSync, https];\n",
        file,
      );
      expect(io.filter((m) => m.includes(READ_ONLY))).toHaveLength(2);
    }
  });

  it('keeps the boundary message count at 56 (the same message, NFR11.361)', () => {
    const config = readFileSync(join(APP_ROOT, 'eslint.config.js'), 'utf8');
    expect(config.match(/message:/g)).toHaveLength(56);
    for (const name of ['consent-rules', 'usage-window', 'sample-briefings', 'mode']) {
      expect(config).toContain(`  '${name}',\n`);
    }
  });
});
