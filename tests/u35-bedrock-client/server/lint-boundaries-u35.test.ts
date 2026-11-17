// U35 boundary lint rules (logical-components.md LC-16; cicd-pipeline.md section 2 "린트·형식";
// BR351.1, BR357.3): made-up file contents linted at real paths with the ESLint API - the profile
// provider package joins the Bedrock group (an error anywhere but bedrock-client.ts); a static
// import of bedrock-client.ts is an error in source files (main.ts, real-port.ts, the service)
// while its import() passes and the tests keep their static import; web-u2 may import the
// settings door file of u11-briefing and no other file of it.
import { installNoNetwork } from '../fixtures/no-network.ts';
installNoNetwork();

import { ESLint } from 'eslint';
import { describe, expect, it } from 'vitest';
import { APP_ROOT } from '../../u1-walking-skeleton/server/helpers/demo.ts';

const eslint = new ESLint({ cwd: APP_ROOT });
const BEDROCK = 'Bedrock client packages are imported only';
const STATIC = 'bedrock-client.ts loads only through the import()';
const DOOR = 'web-u2 imports only src/web/u11-briefing/settings/boundary.tsx';

async function messages(code: string, filePath: string): Promise<string[]> {
  const [result] = await eslint.lintText(code, { filePath });
  return (result?.messages ?? []).map((m) => `${m.ruleId}: ${m.message}`);
}

describe('U35 lint boundaries (LC-16)', () => {
  it('keeps the profile provider package inside bedrock-client.ts only', async () => {
    const loads = [
      "import { fromIni } from '@aws-sdk/credential-provider-ini';\nexport const a = fromIni;\n",
      "export const a = import('@aws-sdk/credential-provider-ini');\n",
    ];
    for (const place of [
      'src/server/u11-briefing/briefing/real-port.ts',
      'src/server/main.ts',
      'src/web/u11-briefing/settings/Sample.tsx',
      'tests/u35-bedrock-client/server/sample.test.ts',
    ]) {
      for (const code of loads) {
        const found = await messages(code, place);
        expect(
          found.filter((m) => m.includes(BEDROCK)),
          place,
        ).toHaveLength(1);
      }
    }
    const client = await messages(loads[0]!, 'src/server/u11-briefing/briefing/bedrock-client.ts');
    expect(client.some((m) => m.includes(BEDROCK))).toBe(false);
  });

  it('bans a static import of bedrock-client.ts in source files but not its import() or tests', async () => {
    const use = 'export const a = createBedrockPort;\n';
    const statics: Array<[string, string]> = [
      [
        `import { createBedrockPort } from './bedrock-client.ts';\n${use}`,
        'src/server/u11-briefing/briefing/real-port.ts',
      ],
      [
        "import type { BedrockPort } from './briefing/bedrock-client.ts';\nexport type A = BedrockPort;\n",
        'src/server/u11-briefing/index.ts',
      ],
      [
        `import { createBedrockPort } from './u11-briefing/briefing/bedrock-client.ts';\n${use}`,
        'src/server/main.ts',
      ],
    ];
    for (const [code, place] of statics) {
      const found = await messages(code, place);
      expect(
        found.filter((m) => m.includes(STATIC)),
        place,
      ).toHaveLength(1);
    }
    const dynamic = await messages(
      "export const load = () => import('./u11-briefing/briefing/bedrock-client.ts');\n",
      'src/server/main.ts',
    );
    expect(dynamic.some((m) => m.includes(STATIC))).toBe(false);
    const test = await messages(
      "import { createBedrockPort } from '../../../src/server/u11-briefing/briefing/bedrock-client.ts';\nexport const a = createBedrockPort;\n",
      'tests/u35-bedrock-client/server/sample.test.ts',
    );
    expect(test.some((m) => m.includes(STATIC))).toBe(false);
  });

  it('lets web-u2 import the settings door file of u11-briefing and no other file of it', async () => {
    const door = await messages(
      "import { BriefingSettingsPlace } from '../u11-briefing/settings/boundary.tsx';\nexport const a = BriefingSettingsPlace;\n",
      'src/web/u2-ingestion/SettingsPage.tsx',
    );
    expect(door.filter((m) => m.includes('no-restricted-imports'))).toEqual([]);
    for (const target of [
      '../u11-briefing/settings/BriefingSettingsPart.tsx',
      '../u11-briefing/briefing/BriefingCard.tsx',
      '../u11-briefing/boundary.tsx',
      '../u11-briefing',
    ]) {
      const found = await messages(
        `import * as x from '${target}';\nexport const a = x;\n`,
        'src/web/u2-ingestion/SettingsPage.tsx',
      );
      expect(
        found.filter((m) => m.includes(DOOR)),
        target,
      ).toHaveLength(1);
    }
    // Other web folders still may not import the door (registered places only).
    const other = await messages(
      "import { BriefingSettingsPlace } from '../u11-briefing/settings/boundary.tsx';\nexport const a = BriefingSettingsPlace;\n",
      'src/web/u5-cost/Sample.tsx',
    );
    const banned = other.some((m) => m.includes('No web file imports the u11-briefing screens'));
    expect(banned).toBe(true);
  });
});
