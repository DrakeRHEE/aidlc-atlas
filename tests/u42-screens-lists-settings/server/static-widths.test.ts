// U42 static width checks (BR424.2, BR425.1; NFR3.421, NFR3.422; performance-design.md PD-4,
// "the U37 static style test reads no width or border"): the two new width values are written
// only in the token files; the explorer stylesheet takes the tree pane's width from its token
// (no px width left, the 200 px minimum and 50% maximum stay) and draws the divider in the shell
// border colour; the settings files that wrap inputs carry no inline width.
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { describe, expect, it } from 'vitest';
import { APP_ROOT } from '../../u1-walking-skeleton/server/helpers/demo.ts';

const WEB = join(APP_ROOT, 'src/web');
const TOKEN_FILES = new Set([
  'src/web/app-shell/visual/tokens.ts',
  'src/web/app-shell/visual/tokens.css',
]);

function files(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) return files(path);
    return /\.(ts|tsx|css)$/.test(name) ? [path] : [];
  });
}

const read = (path: string): string => readFileSync(join(APP_ROOT, path), 'utf8');

describe('U42 width values (PD-4)', () => {
  it('writes 30rem and 20rem in the token files only', () => {
    const found = files(WEB)
      .map((path) => relative(APP_ROOT, path).split('\\').join('/'))
      .filter((path) => !TOKEN_FILES.has(path))
      .filter((path) => /\b(30|20)rem\b/.test(read(path)));
    expect(found).toEqual([]);
    for (const path of TOKEN_FILES) expect(read(path)).toMatch(/\b30rem\b[\s\S]*\b20rem\b/);
  });

  it('takes the tree pane width from its token, with the divider and no px width', () => {
    const css = read('src/web/u1-walking-skeleton/u1.css');
    const pane = /\.u1-explorer-tree-pane\s*\{([^}]*)\}/.exec(css)![1]!;
    // The `width` property itself (not min-width / max-width) never holds a px value.
    expect(css).not.toMatch(/(^|[\s;{])width:\s*\d+px/m);
    expect(pane).toContain('width: var(--atlas-size-explorer-tree);');
    expect(pane).toContain('min-width: 200px;');
    expect(pane).toContain('max-width: 50%;');
    expect(pane).toContain('resize: horizontal;');
    expect(pane).toContain('border-inline-end: 1px solid var(--atlas-shell-border);');
    expect(/\.u1-explorer-body\s*\{([^}]*)\}/.exec(css)![1]).toContain('align-items: stretch;');
  });

  it('sets the field width in visual-kit.css and no inline width in the settings files', () => {
    const kit = read('src/web/app-shell/visual/visual-kit.css');
    expect(/\.atlas-field-width\s*\{([^}]*)\}/.exec(kit)![1]).toMatch(
      /width: var\(--atlas-size-field\);\s*max-width: 100%;/,
    );
    for (const path of [
      'src/web/u2-ingestion/SettingsPage.tsx',
      'src/web/u10-value-insights/BaselineSettingsSection.tsx',
      'src/web/u11-briefing/settings/BriefingSettingsPart.tsx',
      'src/web/u11-briefing/settings/BriefingControls.tsx',
      'src/web/app-shell/visual/FieldWidth.tsx',
    ]) {
      // The code only: the file head comments name the CSS rule in words.
      const code = read(path).replace(/^\s*\/\/.*$/gm, '');
      expect(code, path).not.toMatch(/\b(width|inlineSize|minWidth|maxWidth)\s*:/);
    }
  });
});
