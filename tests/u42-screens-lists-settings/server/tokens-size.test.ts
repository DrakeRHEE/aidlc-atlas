// U42 size tokens (BR424.2, BR425.1; AC9.12.1, AC9.13.2; performance-design.md PD-4;
// logical-components.md LC-2, LC-11): the size table of tokens.ts gives the two layout widths
// (the settings field 30rem = 480 px, the explorer tree pane 20rem = 320 px), tokenVariables()
// writes them as --atlas-size-field and --atlas-size-explorer-tree after the type variables, and
// tokens.css declares the same two lines with the same values.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { sizeVar, TOKEN_TABLE, tokenVariables } from '../../../src/web/app-shell/visual/tokens.ts';
import { cssBlocks } from '../../u10-visual-kit/helpers/cloudscape-tokens.ts';
import { APP_ROOT } from '../../u1-walking-skeleton/server/helpers/demo.ts';

const SIZE_LINES = [
  ['--atlas-size-field', '30rem'],
  ['--atlas-size-explorer-tree', '20rem'],
] as const;

describe('U42 size tokens (PD-4)', () => {
  it('has the two widths in the size table, with the rem value texts', () => {
    expect(TOKEN_TABLE.size).toEqual({ field: '30rem', explorerTree: '20rem' });
    expect(sizeVar('field')).toBe('--atlas-size-field');
    expect(sizeVar('explorerTree')).toBe('--atlas-size-explorer-tree');
  });

  it('writes the two size variables last in tokenVariables()', () => {
    const all = tokenVariables().map(([name, value]) => [name, value]);
    expect(all.slice(-2)).toEqual(SIZE_LINES.map(([n, v]) => [n, v]));
    expect(all.filter(([name]) => name!.startsWith('--atlas-size-'))).toHaveLength(2);
  });

  it('declares the same two lines in tokens.css', () => {
    const css = readFileSync(join(APP_ROOT, 'src/web/app-shell/visual/tokens.css'), 'utf8');
    const declarations = cssBlocks(css)[0]!.declarations.map(([n, v]) => [n, v]);
    for (const [name, value] of SIZE_LINES) expect(declarations).toContainEqual([name, value]);
    expect(declarations.slice(-2)).toEqual(SIZE_LINES.map(([n, v]) => [n, v]));
  });
});
