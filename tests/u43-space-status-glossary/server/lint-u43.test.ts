// U43 boundary lint rules (security-design.md SD-4; NFR11.431; BR436.3): made-up file contents
// linted at the real paths with the ESLint API. (a) A web file other than glossary-text.tsx may
// not import the glossary table (a type import stays allowed), and glossary-text.tsx may.
// (b) A glossary file may not read the clock, a process or network global or a node: module.
// (c) The pure team status may not read the clock while the anomaly service may.
import { ESLint } from 'eslint';
import { describe, expect, it } from 'vitest';
import { APP_ROOT } from '../../u1-walking-skeleton/server/helpers/demo.ts';

const eslint = new ESLint({ cwd: APP_ROOT });

async function messages(code: string, filePath: string): Promise<string> {
  const [result] = await eslint.lintText(code, { filePath });
  return (result?.messages ?? []).map((m) => `${m.ruleId}: ${m.message}`).join('\n');
}

const TABLE_IMPORT = (from: string) =>
  `import { GLOSSARY } from '${from}';\nexport const x = GLOSSARY;\n`;

describe('U43 lint boundaries (SD-4)', () => {
  it('lets only glossary-text.tsx import the glossary table in the web UI', async () => {
    const own = await messages(
      TABLE_IMPORT('../../../shared/glossary/glossary.ts'),
      'src/web/app-shell/visual/glossary-text.tsx',
    );
    expect(own).toBe('');
    for (const [file, from] of [
      ['src/web/app-shell/visual/Sample.tsx', '../../../shared/glossary/glossary.ts'],
      ['src/web/u8-reports-analytics/Sample.tsx', '../../shared/glossary/glossary.ts'],
      ['src/web/u11-briefing/briefing/Sample.tsx', '../../../shared/glossary/glossary.ts'],
      ['src/web/u3-hierarchy-people/Sample.tsx', '../../shared/glossary/term-of-source.ts'],
    ] as const) {
      expect(await messages(TABLE_IMPORT(from), file), file).toContain(
        'Only src/web/app-shell/visual/glossary-text.tsx imports the glossary table',
      );
    }
    const typeOnly = await messages(
      "import type { TermId } from '../../../shared/glossary/glossary.ts';\nexport type X = TermId;\n",
      'src/web/app-shell/visual/Sample.tsx',
    );
    expect(typeOnly).toBe('');
  });

  it('blocks a static import of glossary-text.tsx outside its lazy load (code review Minor 2)', async () => {
    for (const [code, file] of [
      [
        "export { GlossaryText } from './glossary-text.tsx';\n",
        'src/web/app-shell/visual/index.ts',
      ],
      [
        "import { GlossaryText } from '../../app-shell/visual/glossary-text.tsx';\nexport const x = GlossaryText;\n",
        'src/web/u11-briefing/anomalies/Sample.tsx',
      ],
      [
        "import { glossaryLine } from '../../app-shell/visual/glossary-text';\nexport const x = glossaryLine;\n",
        'src/web/u11-briefing/briefing/Sample.tsx',
      ],
    ] as const) {
      expect(await messages(code, file), file).toContain(
        'Only src/web/app-shell/visual/glossary-text.tsx imports the glossary table',
      );
    }
    // The popover's own lazy load and its module type stay allowed.
    const lazy = await messages(
      "type M = typeof import('./glossary-text.tsx');\n" +
        "export const load = (): Promise<M> => import('./glossary-text.tsx');\n",
      'src/web/app-shell/visual/GlossaryPopover.tsx',
    );
    expect(lazy).toBe('');
  });

  it('keeps the glossary files values only (no clock, process, network or node: module)', async () => {
    const file = 'src/shared/glossary/sample.ts';
    for (const code of [
      'export const x = Date.now();\n',
      'export const x = new Date();\n',
      'export const x = performance.now();\n',
      'export const x = process.env.HOME;\n',
      'export const x = fetch("http://example.test");\n',
      "import { readFileSync } from 'node:fs';\nexport const x = readFileSync;\n",
    ]) {
      expect(await messages(code, file), code).toContain('src/shared/glossary is values only');
    }
    expect(await messages("export const x = new Date('2026-11-17');\n", file)).toBe('');
  });

  it('keeps the team status pure while the service may read the clock', async () => {
    const clock = 'export const x = Date.now();\n';
    expect(await messages(clock, 'src/server/u11-briefing/anomalies/space-status.ts')).toContain(
      'anomaly judgement is pure',
    );
    expect(await messages(clock, 'src/server/u11-briefing/anomalies/service.ts')).toBe('');
  });
});
