import { installNoNetwork } from '../../u35-bedrock-client/fixtures/no-network.ts';
installNoNetwork();

// U45 lint rules (NFR11.451; security-design.md SD-6; logical-components.md LC-5): diff.ts is one
// of BRIEFING_PURE_FILES, so the clock, a file system or network import are errors there (the
// U35 lint-pure way with the ESLint API at the real path); web-u8 may use the web-u3 slot hook
// but never a u11-briefing file. Made-up file contents only.
import { ESLint } from 'eslint';
import { describe, expect, it } from 'vitest';
import { APP_ROOT } from '../../u1-walking-skeleton/server/helpers/demo.ts';

const eslint = new ESLint({ cwd: APP_ROOT });
const PURE = 'briefing calculations are pure';
const READ_ONLY = 'u11-briefing reads the snapshot';
const DIFF = 'src/server/u11-briefing/briefing/diff.ts';

async function messages(code: string, filePath: string): Promise<string[]> {
  const [result] = await eslint.lintText(code, { filePath });
  return (result?.messages ?? []).map((m) => `${m.ruleId}: ${m.message}`);
}

describe('U45 diff.ts is a pure briefing file (BRIEFING_PURE_FILES)', () => {
  it('stops Date.now(), new Date() and a file system or network import', async () => {
    const clock = await messages(
      'export const t = Date.now();\nexport const d = new Date();\n',
      DIFF,
    );
    expect(clock.filter((m) => m.includes(PURE))).toHaveLength(2);
    const io = await messages(
      "import { readFileSync } from 'node:fs';\nimport https from 'node:https';\nexport const r = [readFileSync, https];\n",
      DIFF,
    );
    expect(io.filter((m) => m.includes(READ_ONLY))).toHaveLength(2);
  });

  it('keeps web-u8 away from u11-briefing while the web-u3 slot hook is allowed', async () => {
    const file = 'src/web/u8-reports-analytics/SummaryTab.tsx';
    const slot = await messages(
      "import { useSlot } from '../u3-hierarchy-people/slots.tsx';\nexport const s = useSlot;\n",
      file,
    );
    expect(slot.filter((m) => m.startsWith('no-restricted-imports'))).toEqual([]);
    const u11 = await messages(
      "import { REPORT_MESSAGES } from '../u11-briefing/report/report-messages.ts';\nexport const m = REPORT_MESSAGES;\n",
      file,
    );
    expect(u11.filter((m) => m.startsWith('no-restricted-imports'))).toHaveLength(1);
  });
});
