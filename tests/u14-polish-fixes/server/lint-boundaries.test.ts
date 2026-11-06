// U14 boundary lint rules (security-design.md section 4, NFR9.52, NFR11.51), checked with the
// ESLint API on made-up file contents at the real paths: the pure title and intent list
// functions import no React or Cloudscape, and the earlier web rules still apply to them.
import { ESLint } from 'eslint';
import { describe, expect, it } from 'vitest';
import { APP_ROOT } from '../../u1-walking-skeleton/server/helpers/demo.ts';

const eslint = new ESLint({ cwd: APP_ROOT });

async function messages(code: string, filePath: string): Promise<string> {
  const [result] = await eslint.lintText(code, { filePath });
  return (result?.messages ?? []).map((m) => `${m.ruleId}: ${m.message}`).join('\n');
}

describe('U14 lint boundaries (NFR9.52)', () => {
  it('stops title.ts from importing React', async () => {
    const found = await messages(
      "import { useState } from 'react';\nexport const x = useState;\n",
      'src/web/app-shell/title.ts',
    );
    expect(found).toContain('NFR9.52');
  });

  it('stops list-model.ts from importing Cloudscape', async () => {
    const found = await messages(
      "import Box from '@cloudscape-design/components/box';\nexport const x = Box;\n",
      'src/web/u3-hierarchy-people/list-model.ts',
    );
    expect(found).toContain('NFR9.52');
    const allowed = await messages(
      "import { toStatusGroup } from '../../shared/contracts/index.ts';\nexport const x = toStatusGroup;\n",
      'src/web/u3-hierarchy-people/list-model.ts',
    );
    expect(allowed).toBe('');
  });

  it('still applies an earlier web rule to both files (no server import)', async () => {
    const code =
      "import { stageProgress } from '../../server/u3-hierarchy-people/directory/progress.ts';\n" +
      'export const x = stageProgress;\n';
    expect(await messages(code, 'src/web/u3-hierarchy-people/list-model.ts')).toContain(
      'src/shared',
    );
    expect(await messages(code, 'src/web/app-shell/title.ts')).toContain('src/shared');
  });
});
