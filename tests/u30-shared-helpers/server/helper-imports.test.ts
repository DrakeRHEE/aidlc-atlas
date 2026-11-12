// U30 helper sources (security-design.md SC-5 / S6, review R-03, NFR11.301): the three shared
// helpers make no new I/O - no network call, no Node module, no process - the server retry
// helper imports nothing at all, and no "TWIN FILE" marker is left anywhere under src/.
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const HELPERS = [
  'src/server/snapshot/stable.ts',
  'src/web/app-shell/use-resource.ts',
  'src/web/app-shell/LazyPlace.tsx',
] as const;
const FORBIDDEN = ['fetch(', 'XMLHttpRequest', 'WebSocket', "'node:", 'child_process'] as const;

const source = (path: string): string => readFileSync(path, 'utf8');

function sourceFiles(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) return sourceFiles(path);
    return /\.(ts|tsx|css|mjs|js)$/.test(entry.name) ? [path] : [];
  });
}

describe('U30 helper sources', () => {
  it('use no network call, no Node module and no process (S6)', () => {
    const found = HELPERS.flatMap((path) =>
      FORBIDDEN.filter((text) => source(path).includes(text)).map((text) => `${path}: ${text}`),
    );
    expect(found).toEqual([]);
  });

  it('keep the server retry helper free of imports', () => {
    const text = source('src/server/snapshot/stable.ts');
    expect(text.match(/^\s*import\b/gm)).toBeNull();
    expect(text).not.toMatch(/\brequire\(|\bimport\(/);
  });

  it('leave no TWIN FILE marker under src/ (NFR11.301)', () => {
    const files = sourceFiles('src');
    expect(files.length).toBeGreaterThan(100);
    expect(files.filter((path) => source(path).includes('TWIN FILE'))).toEqual([]);
  });
});
