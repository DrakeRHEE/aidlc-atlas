// U37 spacing and type tokens (BR371.1, BR371.2, BR376.3, AC5.1.1, AC5.4.4; style guide 2.1 and
// 2.2): the seven spacing steps and the seven type steps (four with variables plus the three
// Cloudscape headings) with the style guide's values; tokens.ts and tokens.css hold exactly the
// same variables and values; the marker text that keeps the table out of the entry is in the
// tokens.ts source once, as a value inside the table object.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  fontVar,
  SPACE,
  spaceVar,
  TOKEN_TABLE,
  tokenVariables,
  TYPE,
} from '../../../src/web/app-shell/visual/tokens.ts';
import { cssBlocks } from '../../u10-visual-kit/helpers/cloudscape-tokens.ts';
import { APP_ROOT } from '../../u1-walking-skeleton/server/helpers/demo.ts';

const read = (path: string): string => readFileSync(join(APP_ROOT, path), 'utf8');
const MARKER = 'atlas-token-table-v1';

describe('U37 tokens (BR371.1)', () => {
  it('has the seven spacing steps with the style guide 2.1 names and values', () => {
    expect(SPACE).toEqual({
      xxs: '4px',
      xs: '8px',
      s: '12px',
      m: '16px',
      l: '20px',
      xl: '24px',
      xxl: '32px',
    });
    expect(Object.keys(SPACE)).toHaveLength(7);
    expect(spaceVar('l')).toBe('--atlas-space-l');
  });

  it('has the seven type steps: four variables and the three Cloudscape headings (2.2)', () => {
    expect(Object.keys(TYPE).sort()).toEqual(
      ['body', 'display', 'h1', 'h2', 'h3', 'metric', 'small'].sort(),
    );
    expect(TYPE.display).toEqual({ size: '32px', lineHeight: '40px', bold: true });
    expect(TYPE.metric).toEqual({ size: '24px', lineHeight: '30px', bold: true });
    expect(TYPE.body).toEqual({ size: '14px', lineHeight: '20px', bold: false });
    expect(TYPE.small).toEqual({ size: '12px', lineHeight: '16px', bold: false });
    for (const heading of ['h1', 'h2', 'h3'] as const) {
      expect(TYPE[heading], heading).toBe('cloudscape-header');
    }
    expect(fontVar('small', 'line-height')).toBe('--atlas-font-small-line-height');
  });

  it('keeps tokens.ts and tokens.css equal, variable by variable', () => {
    const blocks = cssBlocks(read('src/web/app-shell/visual/tokens.css'));
    expect(blocks.map((b) => b.selector)).toEqual([':root']);
    const css = blocks[0]!.declarations.map(([name, value]) => [name, value]);
    expect(css).toEqual(tokenVariables().map(([name, value]) => [name, value]));
    // 7 spacing variables + 4 type steps x (size, line-height) + U42's 2 size variables (field,
    // explorer tree; performance-design.md PD-4 - an expected value moved, the check is the same).
    expect(css).toHaveLength(17);
  });

  it('is loaded by the entry beside the colours, and no screen imports the table (BR371.2)', () => {
    const main = read('src/web/main.tsx');
    expect(main).toContain("import './app-shell/visual/tokens.css';");
    expect(main.indexOf('tokens.css')).toBeGreaterThan(main.indexOf('semantic-colors.css'));
    expect(read('src/web/app-shell/visual/index.ts')).not.toContain('tokens.ts');
  });

  it('carries its marker once, as a value inside the table object (NFR8.373)', () => {
    const source = read('src/web/app-shell/visual/tokens.ts');
    expect(source.split(MARKER)).toHaveLength(2);
    expect(TOKEN_TABLE.id).toBe(MARKER);
    // Not a separate exported constant that tree shaking could keep apart from the table.
    expect(source).not.toMatch(new RegExp(`export const \\w+ = '${MARKER}'`));
    expect(source).toMatch(new RegExp(`export const TOKEN_TABLE = \\{\\s*id: '${MARKER}',`));
  });
});
