// U24 boundary lint rules (nfr-design/security-design.md "품질 게이트", NFR11.241, ADR-002,
// BR228.2), checked with the ESLint API on made-up file contents at the real paths:
//   (a) the slot owners web-u3 and web-u4 (and any other screen) import no value-screen file;
//   (b) web-u2 may place the value screens' settings section directly;
//   (c) the value screens import the app shell, VisualKit, the api client, the contracts and the
//       U3 slot helpers only - no other unit screen file and never the U23 server.
import { ESLint } from 'eslint';
import { describe, expect, it } from 'vitest';
import { APP_ROOT } from '../../u1-walking-skeleton/server/helpers/demo.ts';

const eslint = new ESLint({ cwd: APP_ROOT });

async function messages(code: string, filePath: string): Promise<string> {
  const [result] = await eslint.lintText(code, { filePath });
  return (result?.messages ?? []).map((m) => `${m.ruleId}: ${m.message}`).join('\n');
}

const importBoundary =
  "import { BaselineSettingsPlace } from '../u10-value-insights/boundary.tsx';\n" +
  'export const x = BaselineSettingsPlace;\n';

describe('U24 lint boundaries (NFR11.241)', () => {
  it('(a) stops the slot owners and other screens from importing the value screens', async () => {
    for (const path of [
      'src/web/u3-hierarchy-people/sample.tsx',
      'src/web/u4-decisions-time/sample.tsx',
      'src/web/u9-traceability/sample.tsx',
      'src/web/u1-walking-skeleton/sample.tsx',
    ]) {
      expect(await messages(importBoundary, path)).toContain('C42, ADR-002, NFR11.241');
    }
  });

  it('(b) lets web-u2 place the settings section directly', async () => {
    expect(await messages(importBoundary, 'src/web/u2-ingestion/sample.tsx')).toBe('');
    // Every other web rule still holds there.
    const server = await messages(
      "import { ValueInsights } from '../../server/u10-value-insights/index.ts';\n" +
        'export const x = ValueInsights;\n',
      'src/web/u2-ingestion/sample.tsx',
    );
    expect(server).toContain('NFR11.231');
  });

  it('(c) keeps the value screens to the shell, VisualKit, contracts and U3 slots', async () => {
    const SELF = 'src/web/u10-value-insights/sample.tsx';
    const allowed = await messages(
      [
        "import { useT } from '../app-shell/messages.ts';",
        "import { MetricCard } from '../app-shell/visual/index.ts';",
        "import { apiGet } from '../api/client.ts';",
        "import type { ValueInsightsData } from '../../shared/contracts/index.ts';",
        "import { NumberSlot } from '../u3-hierarchy-people/slots.tsx';",
        "import { leadSentence } from './lead-template.ts';",
        'export const x = [useT, MetricCard, apiGet, NumberSlot, leadSentence];',
        'export type Y = ValueInsightsData;',
      ].join('\n'),
      SELF,
    );
    expect(allowed).toBe('');
    const otherScreen = await messages(
      "import { DashboardPage } from '../u3-hierarchy-people/Dashboard.tsx';\n" +
        'export const x = DashboardPage;\n',
      SELF,
    );
    expect(otherScreen).toContain('U3 slot helpers (NFR11.241)');
    const u8 = await messages(
      "import { HeroSlot } from '../u8-reports-analytics/HeroSlot.tsx';\nexport const x = HeroSlot;\n",
      SELF,
    );
    expect(u8).toContain('NFR11.241');
    const server = await messages(
      "import { ValueInsights } from '../../server/u10-value-insights/index.ts';\n" +
        'export const x = ValueInsights;\n',
      SELF,
    );
    expect(server).toContain('NFR11.231');
  });
});
