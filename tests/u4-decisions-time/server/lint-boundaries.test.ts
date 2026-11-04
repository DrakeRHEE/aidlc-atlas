// U4 boundary lint rules (cicd-pipeline.md item 3, reliability-design.md lint note): small
// forbidden snippets fail ESLint at the paths the rules cover, while the earlier units' rules
// still apply in the same blocks.
import { ESLint } from 'eslint';
import { describe, expect, it } from 'vitest';
import { APP_ROOT } from '../../u1-walking-skeleton/server/helpers/demo.ts';

const eslint = new ESLint({ cwd: APP_ROOT });

async function messages(code: string, filePath: string): Promise<string[]> {
  const [result] = await eslint.lintText(code, { filePath });
  return (result?.messages ?? []).map((m) => `${m.ruleId}: ${m.message}`);
}

describe('U4 lint boundaries', () => {
  it('stops forbidden imports and calls at the U4 boundaries', async () => {
    const internal = await messages(
      "import { spanMs } from '../../shared/time-rules/format.ts';\nexport const x = spanMs;\n",
      'src/server/u4-decisions-time/sample.ts',
    );
    expect(internal.join('\n')).toContain('C12, NFR11.5');
    const markdown = await messages(
      "import Markdown from 'react-markdown';\nexport const x = Markdown;\n",
      'src/web/u4-decisions-time/feed/sample.tsx',
    );
    expect(markdown.join('\n')).toContain('NFR2.28');
    const inFolder = await messages(
      "import Markdown from 'react-markdown';\nexport const x = Markdown;\n",
      'src/web/u4-decisions-time/markdown/sample.tsx',
    );
    expect(inFolder).toEqual([]);
    const staticViewer = await messages(
      "import { SafeMarkdown } from '../markdown/SafeMarkdown.tsx';\nexport const x = SafeMarkdown;\n",
      'src/web/u4-decisions-time/outputs/sample.tsx',
    );
    expect(staticViewer.join('\n')).toContain('NFR9.11');
    const clock = await messages(
      'export const a = Date.now();\nexport const b = new Date();\nexport const c = new Date(0);\n',
      'src/shared/time-rules/sample.ts',
    );
    expect(clock.filter((m) => m.includes('NFR6.33'))).toHaveLength(2);
    const regexp = await messages(
      "export const r = (q: string) => new RegExp(q);\nexport const s = () => import('node:child_process');\n",
      'src/server/u4-decisions-time/sample.ts',
    );
    expect(regexp.join('\n')).toContain('NFR2.19');
    expect(regexp.join('\n')).toContain('NFR2.8');
  });
});
