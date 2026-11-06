// U13 boundary lint rules (security-design.md section 4, NFR11.41), checked with the ESLint API
// on made-up file contents at the real paths:
//   (a) calc/inputs.ts never reads the clock (the U8 calc/ block);
//   (b) the U5 cost charts import no U8 screen file;
//   (c) the U8 report charts (heatmap/, TrendLine, trend-format, ReportCharts) import no U5
//       screen file.
import { ESLint } from 'eslint';
import { describe, expect, it } from 'vitest';
import { APP_ROOT } from '../../u1-walking-skeleton/server/helpers/demo.ts';

const eslint = new ESLint({ cwd: APP_ROOT });

async function messages(code: string, filePath: string): Promise<string> {
  const [result] = await eslint.lintText(code, { filePath });
  return (result?.messages ?? []).map((m) => `${m.ruleId}: ${m.message}`).join('\n');
}

describe('U13 lint boundaries (NFR11.41)', () => {
  it('(a) stops calc/inputs.ts from reading the clock, also in trend.ts and activity.ts', async () => {
    const code = 'export const t = Date.now();\n';
    const inputs = await messages(code, 'src/server/u8-reports-analytics/calc/inputs.ts');
    expect(inputs).toContain('NFR6.64');
    for (const file of ['trend.ts', 'activity.ts']) {
      const found = await messages(code, `src/server/u8-reports-analytics/value-metrics/${file}`);
      expect(found).toContain('NFR6.64');
    }
  });

  it('(b) stops the U5 cost charts from importing a U8 screen file', async () => {
    const found = await messages(
      "import { deltaText } from '../../u8-reports-analytics/trend-format.ts';\nexport const x = deltaText;\n",
      'src/web/u5-cost/charts/CostCharts.tsx',
    );
    expect(found).toContain('NFR11.10');
  });

  it('(c) stops the U8 report charts from importing a U5 screen file, allows VisualKit', async () => {
    const found = await messages(
      "import { formatUsd } from '../../u5-cost/format.ts';\nexport const x = formatUsd;\n",
      'src/web/u8-reports-analytics/heatmap/ActivityHeatmap.tsx',
    );
    expect(found).toContain('NFR11.41');
    const trend = await messages(
      "import { ShareBars } from '../u5-cost/ShareBars.tsx';\nexport const x = ShareBars;\n",
      'src/web/u8-reports-analytics/TrendLine.tsx',
    );
    expect(trend).toContain('NFR11.41');
    const visual = await messages(
      "import { Sparkline } from '../app-shell/visual/index.ts';\nexport const x = Sparkline;\n",
      'src/web/u8-reports-analytics/TrendLine.tsx',
    );
    expect(visual).toBe('');
  });
});
