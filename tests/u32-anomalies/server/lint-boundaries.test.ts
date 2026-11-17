// U32 boundary lint rules (security-design.md section 2, S9; NFR2.326, NFR11.321, AC1.5.2):
// made-up file contents linted at the real paths with the ESLint API - each of the six new
// messages answers its forbidden import or call, the doors the unit uses stay allowed, and the
// pure anomaly judgement may not read the clock while the service may.
import { ESLint } from 'eslint';
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { APP_ROOT } from '../../u1-walking-skeleton/server/helpers/demo.ts';

const eslint = new ESLint({ cwd: APP_ROOT });

async function messages(code: string, filePath: string): Promise<string> {
  const [result] = await eslint.lintText(code, { filePath });
  return (result?.messages ?? []).map((m) => `${m.ruleId}: ${m.message}`).join('\n');
}

const SERVER = 'src/server/u11-briefing/anomalies/sample.ts';
const WEB = 'src/web/u11-briefing/Sample.tsx';

describe('U32 lint boundaries (S9)', () => {
  it("allows the earlier units' doors and stops their internals (u11ReadOnlyMessage for fs and net)", async () => {
    const doors = await messages(
      [
        "import type { DirectoryQuery } from '../../u3-hierarchy-people/directory.ts';",
        "import { isHumanDecision } from '../../u4-decisions-time/index.ts';",
        "import type { CostLedger } from '../../u5-cost/index.ts';",
        "import type { TraceIndex } from '../../u9-traceability/index.ts';",
        "import { createHash } from 'node:crypto';",
        'export type X = [DirectoryQuery, CostLedger, TraceIndex];',
        'export const y = [isHumanDecision, createHash];',
      ].join('\n'),
      SERVER,
    );
    expect(doors).toBe('');
    const fs = await messages(
      "import { readFile } from 'node:fs/promises';\nexport const x = readFile;\n",
      SERVER,
    );
    expect(fs).toContain('u11-briefing reads the snapshot');
    const net = await messages('export const x = fetch("http://example.test");\n', SERVER);
    expect(net).toContain('u11-briefing reads the snapshot');
    const u7 = await messages(
      "import { loadAnomalyAsOf } from '../../u7-demo/index.ts';\nexport const x = loadAnomalyAsOf;\n",
      SERVER,
    );
    expect(u7).toContain('BR60.1');
  });

  it('(u11Whole) stops every earlier server unit from importing u11-briefing', async () => {
    const code =
      "import { AnomalyService } from '../u11-briefing/index.ts';\nexport const x = AnomalyService;\n";
    for (const unit of [
      'u3-hierarchy-people',
      'u4-decisions-time',
      'u5-cost',
      'u6-governance',
      'u7-demo',
      'u8-reports-analytics',
      'u9-traceability',
      'u10-value-insights',
    ]) {
      expect(await messages(code, `src/server/${unit}/sample.ts`), unit).toContain(
        'U1-U10 never import u11-briefing',
      );
    }
    // main.ts registers the unit.
    expect(
      await messages(code.replace('../u11', './u11'), 'src/server/main-sample.ts'),
    ).not.toContain('u11-briefing');
  });

  it('(u11ServerWhole, u11WebWhole) stops a screen from importing the server or the u11 screens', async () => {
    const server = await messages(
      "import { AnomalyService } from '../../server/u11-briefing/index.ts';\nexport const x = AnomalyService;\n",
      'src/web/u3-hierarchy-people/Sample.tsx',
    );
    expect(server).toContain('never imports the u11-briefing server');
    const screen = await messages(
      "import { AnomalySlot } from '../u11-briefing/AnomalySlot.tsx';\nexport const x = AnomalySlot;\n",
      'src/web/u3-hierarchy-people/Sample.tsx',
    );
    expect(screen).toContain('registered places (C59, ADR-007');
    // U35 (BR357.3) made web-u2 an exception for its one door file only (settings/boundary.tsx);
    // any other u11-briefing screen file is still refused there, with the U35 door message.
    expect(
      await messages(
        "import { AnomalySlot } from '../u11-briefing/AnomalySlot.tsx';\nexport const x = AnomalySlot;\n",
        'src/web/u2-ingestion/Sample.tsx',
      ),
    ).toContain('web-u2 imports only src/web/u11-briefing/settings/boundary.tsx');
  });

  it('(u11ScreenBoundary) keeps the screens to the shell, the kit, the api client and slot helpers', async () => {
    const allowed = await messages(
      [
        "import { useT } from '../app-shell/messages.ts';",
        "import { apiGet } from '../api/client.ts';",
        "import { NumberSlot } from '../u3-hierarchy-people/slots.tsx';",
        "import { AnomalyRow } from './AnomalyRow.tsx';",
        'export const x = [useT, apiGet, NumberSlot, AnomalyRow];',
      ].join('\n'),
      WEB,
    );
    expect(allowed).toBe('');
    const other = await messages(
      "import { LeadSentence } from '../u10-value-insights/LeadSentence.tsx';\nexport const x = LeadSentence;\n",
      WEB,
    );
    expect(other).toContain('The u11-briefing screens import only');
  });

  it('(u11PureMessage) stops the judgement from reading the clock; the service may', async () => {
    const clock =
      'export const t = Date.now();\nexport const d = new Date();\nexport const p = performance.now();\n';
    const found = await messages(clock, 'src/server/u11-briefing/anomalies/detect.ts');
    expect(found.split('\n').filter((m) => m.includes('judgement is pure'))).toHaveLength(3);
    expect(await messages(clock, 'src/server/u11-briefing/anomalies/service.ts')).not.toContain(
      'judgement is pure',
    );
  });

  it('counts 56 boundary messages in the config (41 before U32, 47 before U31, 50 before U33, 52 before U35, 54 before U43)', () => {
    const config = readFileSync(new URL('../../../eslint.config.js', import.meta.url), 'utf8');
    // U31 (B1-B3, NFR11.311) adds three messages; U33 (NFR11.331) two more; U35 two more (the
    // static bedrock-client.ts ban and the web-u2 settings door); U43 (SD-4) two more (the
    // glossary values-only block and the web glossary table ban).
    expect(config.match(/message:/g)).toHaveLength(56);
  });
});
