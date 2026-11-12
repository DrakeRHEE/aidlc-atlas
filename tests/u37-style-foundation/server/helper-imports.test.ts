// U37 judge and scan sources (security-design.md SC-2, NFR2.372): the style rule judge is pure -
// it imports only the token table, no Node module, no network, no process, no writing - and the
// static scan test reads only: node:fs readdirSync / readFileSync and node:path, nothing that
// writes, spawns or fetches. No screen imports the judge or the token table.
import { readdirSync, readFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { describe, expect, it } from 'vitest';
import { APP_ROOT } from '../../u1-walking-skeleton/server/helpers/demo.ts';

const read = (path: string): string => readFileSync(join(APP_ROOT, path), 'utf8');
const importsOf = (text: string): string[] =>
  [...text.matchAll(/^import\s+(?:type\s+)?([^;]*?)\s+from\s+'([^']+)';/gms)].map(
    (m) => `${m[2]} ${m[1]!.replace(/\s+/g, ' ')}`,
  );
const FORBIDDEN = [
  'fetch(',
  'XMLHttpRequest',
  'WebSocket',
  'child_process',
  'writeFile',
  'appendFile',
  'rmSync',
  'unlink',
  'mkdir',
  'process.exit',
] as const;

describe('U37 judge and scan sources (SC-2)', () => {
  it('keeps the judge pure: the token table is its only import, and no I/O at all', () => {
    const judge = read('src/web/app-shell/visual/style-rules.ts');
    expect(importsOf(judge)).toEqual(['./tokens.ts { SPACE, TOKEN_TABLE }']);
    expect(judge).not.toMatch(/\brequire\(|\bimport\(|'node:/);
    expect(FORBIDDEN.filter((text) => judge.includes(text))).toEqual([]);
    expect(importsOf(read('src/web/app-shell/visual/tokens.ts'))).toEqual([]);
  });

  it('lets the scan test only read (readdirSync, readFileSync, node:path), and no screen import the judge', () => {
    const scan = read('tests/u37-style-foundation/server/static-styles.test.ts');
    const nodeImports = importsOf(scan).filter((i) => i.startsWith('node:'));
    expect(nodeImports).toEqual([
      'node:fs { readdirSync, readFileSync }',
      'node:path { join, relative }',
    ]);
    expect(FORBIDDEN.filter((text) => scan.includes(text))).toEqual([]);
    const screens = readdirSync(join(APP_ROOT, 'src'), { recursive: true, withFileTypes: true })
      .filter((e) => e.isFile() && /\.(tsx?|mts|mjs)$/.test(e.name))
      .map((e) => relative(APP_ROOT, join(e.parentPath, e.name)).split('\\').join('/'))
      .filter((path) => !path.endsWith('/style-rules.ts'));
    const importers = screens.filter((path) =>
      /from '[^']*\/(style-rules|tokens)(\.ts)?'/.test(read(path)),
    );
    expect(importers).toEqual([]);
  });
});
