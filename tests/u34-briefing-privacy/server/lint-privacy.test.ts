// U34 pure-file lint rules (nfr-design/logical-components.md section 2, cicd-pipeline.md section 2
// review Major 2; NFR9.342, NFR11.341): made-up file contents linted at the real privacy.ts path
// with the ESLint API, the U33 lint-boundaries way - the clock, `performance`, a file system import
// and a RegExp built at run time are errors there, while the people door (not pure) may read the
// clock and node:crypto stays allowed in the pure file.
import { ESLint } from 'eslint';
import { describe, expect, it } from 'vitest';
import { APP_ROOT } from '../../u1-walking-skeleton/server/helpers/demo.ts';

const eslint = new ESLint({ cwd: APP_ROOT });
const PURE = 'briefing calculations are pure';
const READ_ONLY = 'u11-briefing reads the snapshot';
const REGEXP = 'never build a RegExp at run time';
const PRIVACY = 'src/server/u11-briefing/briefing/privacy.ts';

async function messages(code: string, filePath: string): Promise<string[]> {
  const [result] = await eslint.lintText(code, { filePath });
  return (result?.messages ?? []).map((m) => `${m.ruleId}: ${m.message}`);
}

describe('U34 privacy.ts is a pure briefing file (BRIEFING_PURE_FILES)', () => {
  it('stops the clock, performance, the file system and run-time RegExp in privacy.ts', async () => {
    const clock =
      'export const t = Date.now();\nexport const d = new Date();\nexport const p = performance.now();\n';
    expect((await messages(clock, PRIVACY)).filter((m) => m.includes(PURE))).toHaveLength(3);
    const fs = await messages(
      "import { readFileSync } from 'node:fs';\nexport const r = readFileSync;\n",
      PRIVACY,
    );
    expect(fs.join('\n')).toContain(READ_ONLY);
    const regexp = await messages(
      "export const a = new RegExp('x');\nexport const b = RegExp('y');\n",
      PRIVACY,
    );
    expect(regexp.filter((m) => m.includes(REGEXP))).toHaveLength(2);
  });

  it('lets the people door read the clock and the pure file use node:crypto', async () => {
    const door = await messages(
      'export const t = Date.now();\n',
      'src/server/u11-briefing/briefing/people-door.ts',
    );
    expect(door.some((m) => m.includes(PURE))).toBe(false);
    const crypto = await messages(
      "import { createHash } from 'node:crypto';\nexport const h = createHash;\n",
      PRIVACY,
    );
    expect(crypto).toEqual([]);
  });
});
