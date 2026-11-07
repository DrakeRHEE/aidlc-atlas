// U19 static source checks (NFR2.193, BR122.2): no file under src/ reads or writes the stored
// role again - the string literal 'atlas.role' and the symbol ROLE_STORAGE_KEY are absent from
// every .ts / .tsx source. tests/ and documents are out of scope (the AC14.1.2 test itself
// plants that value). A Vitest check, not ESLint (nfr-requirements review m2).
import { readdirSync, readFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { describe, expect, it } from 'vitest';

const SRC = join(process.cwd(), 'src');

function sourceFiles(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) return sourceFiles(path);
    return /\.(ts|tsx)$/.test(entry.name) ? [path] : [];
  });
}

describe('U19 role removal static check (NFR2.193)', () => {
  const files = sourceFiles(SRC);

  it('scans a real source tree', () => {
    expect(files.length).toBeGreaterThan(100);
  });

  it("holds no 'atlas.role' text (any quote style) and no ROLE_STORAGE_KEY symbol under src/", () => {
    const offenders = files
      .filter((file) => {
        const text = readFileSync(file, 'utf8');
        // Quote-agnostic (code review m4): the bare substring catches single/double/template
        // quoting alike; assembled fragments are out of this check's reach by design.
        return text.includes('atlas.role') || text.includes('ROLE_STORAGE_KEY');
      })
      .map((file) => relative(process.cwd(), file));
    expect(offenders).toEqual([]);
  });

  it('holds no deleted role module or role select component', () => {
    const names = files.map((file) => relative(process.cwd(), file));
    expect(names).not.toContain(join('src', 'web', 'u7-demo', 'role.ts'));
    expect(names).not.toContain(join('src', 'web', 'u7-demo', 'RoleSelect.tsx'));
  });
});
