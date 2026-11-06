// U12 boundary lint rules (security-design.md section 4, NFR5.21, NFR11.21), checked with the
// ESLint API on made-up file contents at the real paths:
//   (a) value-metrics reaches U4 only through its index.ts (no timeline/ internals);
//   (b) the U3 dashboard screens import no U8 screen file (HeroSlot fills a number slot);
//   (c) the U3 dashboard screens import no U7 file (the demo button fills a number slot);
//   (d) the pure value-metrics files never read the clock (index.ts passes now).
import { ESLint } from 'eslint';
import { describe, expect, it } from 'vitest';
import { APP_ROOT } from '../../u1-walking-skeleton/server/helpers/demo.ts';

const eslint = new ESLint({ cwd: APP_ROOT });

async function messages(code: string, filePath: string): Promise<string> {
  const [result] = await eslint.lintText(code, { filePath });
  return (result?.messages ?? []).map((m) => `${m.ruleId}: ${m.message}`).join('\n');
}

describe('U12 lint boundaries (NFR11.21)', () => {
  it('(a) stops value-metrics from importing U4 timeline internals, allows the U4 door', async () => {
    const internal = await messages(
      "import { buildTimeline } from '../../u4-decisions-time/timeline/build.ts';\nexport const x = buildTimeline;\n",
      'src/server/u8-reports-analytics/value-metrics/sample.ts',
    );
    expect(internal).toContain('NFR11.10');
    const door = await messages(
      "import { isHumanDecision } from '../../u4-decisions-time/index.ts';\nexport const x = isHumanDecision;\n",
      'src/server/u8-reports-analytics/value-metrics/sample.ts',
    );
    expect(door).toBe('');
  });

  it('(b) stops the U3 dashboard from importing the U8 HeroSlot', async () => {
    const found = await messages(
      "import { HeroSlot } from '../u8-reports-analytics/HeroSlot.tsx';\nexport const x = HeroSlot;\n",
      'src/web/u3-hierarchy-people/Dashboard.tsx',
    );
    expect(found).toContain('NFR11.10');
  });

  it('(c) stops the U3 dashboard from importing a U7 demo file', async () => {
    const found = await messages(
      "import { DemoStartButton } from '../u7-demo/slots/DemoStartButton.tsx';\nexport const x = DemoStartButton;\n",
      'src/web/u3-hierarchy-people/OnboardingCard.tsx',
    );
    expect(found).toContain('BR60.1');
  });

  it('(d) stops the pure value-metrics files from reading the clock, not index.ts', async () => {
    const code = 'export const t = Date.now();\nexport const d = new Date();\n';
    const metrics = await messages(
      code,
      'src/server/u8-reports-analytics/value-metrics/metrics.ts',
    );
    expect(metrics.split('\n').filter((m) => m.includes('NFR6.64'))).toHaveLength(2);
    const weeks = await messages(code, 'src/server/u8-reports-analytics/value-metrics/weeks.ts');
    expect(weeks).toContain('NFR6.64');
    const index = await messages(code, 'src/server/u8-reports-analytics/value-metrics/index.ts');
    expect(index).not.toContain('NFR6.64');
  });
});
