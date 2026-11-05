// U10 boundary lint rules (security-design.md section 2, BR83.2, NFR2.2, NFR11.1): VisualKit
// files may not import the api client, the router or another unit screen, may import the shell
// messages, and the web rules repeated in the VisualKit block (time-rules internals, static
// markdown viewer) still apply there.
import { ESLint } from 'eslint';
import { describe, expect, it } from 'vitest';
import { APP_ROOT } from '../../u1-walking-skeleton/server/helpers/demo.ts';

const eslint = new ESLint({ cwd: APP_ROOT });
const FILE = 'src/web/app-shell/visual/sample.tsx';

async function messages(code: string, filePath = FILE): Promise<string[]> {
  const [result] = await eslint.lintText(code, { filePath });
  return (result?.messages ?? []).map((m) => `${m.ruleId}: ${m.message}`);
}

describe('U10 lint boundaries (BR83.2)', () => {
  it('stops VisualKit from importing the api client or calling fetch (NFR2.2)', async () => {
    const api = await messages(
      "import { apiGet } from '../../api/client.ts';\nexport const x = apiGet;\n",
    );
    expect(api.join('\n')).toContain('BR83.2');
    const fetchCall = await messages("export const x = () => fetch('/api/v1/status');\n");
    expect(fetchCall.join('\n')).toContain('no-restricted-globals');
  });

  it('stops VisualKit from importing the router, registry or layout', async () => {
    for (const path of ['../router.ts', '../registry.ts', '../ShellLayout.tsx']) {
      const found = await messages(`import * as m from '${path}';\nexport const x = m;\n`);
      expect(found.join('\n'), path).toContain('BR83.2');
    }
  });

  it('stops VisualKit from importing another unit screen', async () => {
    const found = await messages(
      "import { NumberSlot } from '../../u3-hierarchy-people/slots.tsx';\nexport const x = NumberSlot;\n",
    );
    expect(found.join('\n')).toContain('BR83.2');
  });

  it('lets VisualKit import the shell messages, shell context and its own files', async () => {
    const found = await messages(
      "import { useT } from '../messages.ts';\nimport { useShell } from '../shell-context.tsx';\n" +
        "import { semanticColor } from './colors.ts';\nexport const x = [useT, useShell, semanticColor];\n",
    );
    expect(found).toEqual([]);
  });

  it('keeps the web rule against time-rules internal files inside VisualKit', async () => {
    const found = await messages(
      "import { spanMs } from '../../../shared/time-rules/format.ts';\nexport const x = spanMs;\n",
    );
    expect(found.join('\n')).toContain('C12, NFR11.5');
    const door = await messages(
      "import { spanMs } from '../../../shared/time-rules/index.ts';\nexport const x = spanMs;\n",
    );
    expect(door).toEqual([]);
  });

  it('keeps the web rules against the static markdown viewer and the server inside VisualKit', async () => {
    const markdown = await messages(
      "import { SafeMarkdown } from '../../u4-decisions-time/markdown/SafeMarkdown.tsx';\nexport const x = SafeMarkdown;\n",
    );
    expect(markdown.join('\n')).toContain('NFR9.11');
    const server = await messages(
      "import { x as y } from '../../../server/http/app.ts';\nexport const x = y;\n",
    );
    expect(server.join('\n')).toContain('The web UI imports only from src/shared.');
    const elsewhere = await messages(
      "import { useSlot } from '../u3-hierarchy-people/slots.tsx';\nexport const x = useSlot;\n",
      'src/web/u4-decisions-time/sample.tsx',
    );
    expect(elsewhere).toEqual([]);
  });
});
