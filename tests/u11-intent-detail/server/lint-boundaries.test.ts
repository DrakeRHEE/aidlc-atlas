// U11 boundary lint rules (security-design.md section 7, NFR11.11): the U4 screens (the intent
// detail) may not import a U5, U6 or U9 screen file - cost, versions, documents and trace come
// through number slots - while the web rules repeated in the U4 block (no U8 file, time-rules
// only through its door) still apply, and the slot door of U3 stays allowed.
import { ESLint } from 'eslint';
import { describe, expect, it } from 'vitest';
import { APP_ROOT } from '../../u1-walking-skeleton/server/helpers/demo.ts';

const eslint = new ESLint({ cwd: APP_ROOT });
const FILE = 'src/web/u4-decisions-time/sample.tsx';

async function messages(code: string, filePath = FILE): Promise<string[]> {
  const [result] = await eslint.lintText(code, { filePath });
  return (result?.messages ?? []).map((m) => `${m.ruleId}: ${m.message}`);
}

describe('U11 lint boundaries (NFR11.11)', () => {
  it('stops the U4 screens from importing a U5 cost screen file', async () => {
    const found = await messages(
      "import { IntentCost } from '../u5-cost/IntentCostSlot.tsx';\nexport const x = IntentCost;\n",
    );
    expect(found.join('\n')).toContain('NFR11.11');
    const nested = await messages(
      "import { estimateText } from '../../u5-cost/format.ts';\nexport const x = estimateText;\n",
      'src/web/u4-decisions-time/graph/sample.tsx',
    );
    expect(nested.join('\n')).toContain('NFR11.11');
  });

  it('stops the U4 screens from importing a U9 trace or a U6 governance screen file', async () => {
    const trace = await messages(
      "import { TraceTab } from '../u9-traceability/TraceTab.tsx';\nexport const x = TraceTab;\n",
    );
    expect(trace.join('\n')).toContain('NFR11.11');
    const governance = await messages(
      "import { IntentVersion } from '../u6-governance/slots/IntentSlots.tsx';\nexport const x = IntentVersion;\n",
    );
    expect(governance.join('\n')).toContain('NFR11.11');
  });

  it('keeps the web rules against U8 files and time-rules internals in the U4 block', async () => {
    const u8 = await messages(
      "import { x as y } from '../u8-reports-analytics/register.ts';\nexport const x = y;\n",
    );
    expect(u8.join('\n')).toContain('no-restricted-imports');
    const internals = await messages(
      "import { runWaits } from '../../shared/time-rules/segments.ts';\nexport const x = runWaits;\n",
    );
    expect(internals.join('\n')).toContain('C12, NFR11.5');
  });

  it('lets the U4 screens use the U3 slot door, the time-rules door and VisualKit', async () => {
    const found = await messages(
      "import { NumberSlot } from '../u3-hierarchy-people/slots.tsx';\n" +
        "import { isHumanDecision } from '../../shared/time-rules/index.ts';\n" +
        "import { semanticColor } from '../app-shell/visual/index.ts';\n" +
        'export const x = [NumberSlot, isHumanDecision, semanticColor];\n',
    );
    expect(found).toEqual([]);
  });
});
