// U14 favicon (BR99.3, NFR2.54): a same-origin SVG with no script, no event attribute, no
// foreignObject and no outside reference, linked from index.html; the build gives it a hashed
// name under assets/ (the one-year immutable cache of the static files). The build check runs
// when a build is present (npm run verify builds before the end-to-end tests).
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const ROOT = process.cwd();
const SVG = readFileSync(join(ROOT, 'src/web/favicon.svg'), 'utf8');
const BUILT = join(ROOT, 'dist/web/index.html');

describe('U14 favicon (NFR2.54)', () => {
  it('is a plain SVG drawing without script, events, foreignObject or outside references', () => {
    expect(SVG.trimStart().startsWith('<svg')).toBe(true);
    expect(SVG).not.toMatch(/<script/i);
    expect(SVG).not.toMatch(/\son[a-z]+\s*=/i);
    expect(SVG).not.toMatch(/<foreignObject/i);
    expect(SVG).not.toMatch(/(?:xlink:)?href\s*=\s*["'](?:https?:)?\/\//i);
    expect(readFileSync(join(ROOT, 'src/web/index.html'), 'utf8')).toContain(
      '<link rel="icon" type="image/svg+xml" href="./favicon.svg" />',
    );
  });

  it.skipIf(!existsSync(BUILT))('is built as assets/favicon-<hash>.svg and linked', () => {
    const html = readFileSync(BUILT, 'utf8');
    const href =
      /<link rel="icon" type="image\/svg\+xml" href="\/(assets\/favicon-[\w-]+\.svg)"/.exec(
        html,
      )?.[1];
    expect(href).toBeDefined();
    expect(existsSync(join(ROOT, 'dist/web', href!))).toBe(true);
  });
});
