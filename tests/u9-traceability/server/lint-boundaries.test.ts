// U9 boundary lint rules (security-design.md section 5, NFR5.31, NFR11.31), checked with the
// ESLint API on made-up file contents at the real paths:
//   (a) the U9 server reaches the record reader only through its index.ts (not trace.ts);
//   (b) the U9 server imports no U4-U8 server file (u4-decisions-time/index.ts included);
//   (c) chain/ never reads the clock (index.ts may) and imports no file system module;
//   (d) the U9 screens import no other unit's screen file (the U4 intent detail page).
import { ESLint } from 'eslint';
import { describe, expect, it } from 'vitest';
import { APP_ROOT } from '../../u1-walking-skeleton/server/helpers/demo.ts';

const eslint = new ESLint({ cwd: APP_ROOT });

async function messages(code: string, filePath: string): Promise<string> {
  const [result] = await eslint.lintText(code, { filePath });
  return (result?.messages ?? []).map((m) => `${m.ruleId}: ${m.message}`).join('\n');
}

describe('U9 lint boundaries (NFR11.31)', () => {
  it('(a) stops the U9 server from importing record-reader/trace.ts, allows index.ts', async () => {
    const internal = await messages(
      "import { readIntentTrace } from '../record-reader/trace.ts';\nexport const x = readIntentTrace;\n",
      'src/server/u9-traceability/sample.ts',
    );
    expect(internal).toContain('NFR11.1');
    const door = await messages(
      "import { readIntentTrace } from '../record-reader/index.ts';\nexport const x = readIntentTrace;\n",
      'src/server/u9-traceability/sample.ts',
    );
    expect(door).toBe('');
  });

  it('(b) stops the U9 server from importing a U4-U8 server file, keeps the U3 door', async () => {
    const u4 = await messages(
      "import { DecisionIndex } from '../u4-decisions-time/index.ts';\nexport const x = DecisionIndex;\n",
      'src/server/u9-traceability/sample.ts',
    );
    expect(u4).toContain('NFR11.31');
    const u8 = await messages(
      "import { ReportsAnalytics } from '../u8-reports-analytics/index.ts';\nexport const x = ReportsAnalytics;\n",
      'src/server/u9-traceability/chain/sample.ts',
    );
    expect(u8).toContain('NFR11.31');
    const u3 = await messages(
      "import type { DirectoryQuery } from '../u3-hierarchy-people/directory.ts';\nexport type X = DirectoryQuery;\n",
      'src/server/u9-traceability/sample.ts',
    );
    expect(u3).toBe('');
    const write = await messages(
      "import { writeFile } from 'node:fs/promises';\nexport const x = writeFile;\n",
      'src/server/u9-traceability/sample.ts',
    );
    expect(write).toContain('NFR5.2');
  });

  it('(c) stops chain/ from reading the clock or the file system; index.ts may read the clock', async () => {
    const code = 'export const t = Date.now();\nexport const d = new Date();\n';
    const chain = await messages(code, 'src/server/u9-traceability/chain/gauges.ts');
    expect(chain.split('\n').filter((m) => m.includes('pure calculation'))).toHaveLength(2);
    const fs = await messages(
      "import { readFile } from 'node:fs/promises';\nexport const x = readFile;\n",
      'src/server/u9-traceability/chain/links.ts',
    );
    expect(fs).toContain('pure calculation');
    const index = await messages(code, 'src/server/u9-traceability/index.ts');
    expect(index).not.toContain('pure calculation');
  });

  it('(d) stops the U9 screens from importing the U4 intent detail page', async () => {
    const page = await messages(
      "import { IntentDetailPage } from '../u4-decisions-time/IntentDetailPage.tsx';\nexport const x = IntentDetailPage;\n",
      'src/web/u9-traceability/TraceTab.tsx',
    );
    expect(page).toContain('NFR11.31');
    const allowed = await messages(
      "import { TraceGauge } from '../app-shell/visual/index.ts';\n" +
        "import { apiGet } from '../api/client.ts';\n" +
        'export const x = [TraceGauge, apiGet];\n',
      'src/web/u9-traceability/TraceTab.tsx',
    );
    expect(allowed).toBe('');
  });
});
