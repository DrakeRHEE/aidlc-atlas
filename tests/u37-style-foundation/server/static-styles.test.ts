// U37 static style test (BR376.1, BR376.2, NFR9.372, AC5.4.1-AC5.4.3; style guide chapter 6
// item 1): every .ts, .tsx and .css file under src/web and src/shared is read and judged by the
// style rules (spacing, font size, colour, motion, emoji); the test fails with every
// "file:line kind value" at once. Reading only - nothing is written or fixed
// (security-design.md SC-2).
//
// ALLOWLIST: adding an entry needs the requester's approval (team.md Code Style Q7 A,
// BR376.2). It is empty; the badge / chip "0 6px" padding is part of the rules (BR372.1), not
// an entry here.
import { readdirSync, readFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { describe, expect, it } from 'vitest';
import { checkFile, type Finding } from '../../../src/web/app-shell/visual/style-rules.ts';
import { APP_ROOT } from '../../u1-walking-skeleton/server/helpers/demo.ts';

/** file:line pairs allowed to break a rule. Empty; an entry needs the requester's approval. */
const ALLOWLIST: readonly string[] = [];

const ROOTS = ['src/web', 'src/shared'];

function sourceFiles(): string[] {
  return ROOTS.flatMap((root) =>
    readdirSync(join(APP_ROOT, root), { recursive: true, withFileTypes: true })
      .filter((e) => e.isFile() && /\.(tsx?|css)$/.test(e.name))
      .map((e) => relative(APP_ROOT, join(e.parentPath, e.name)).split('\\').join('/')),
  ).sort();
}

describe('U37 static style test (BR376.1)', () => {
  it('finds no spacing, font size, colour, motion or emoji finding in src/web and src/shared', () => {
    const findings: Finding[] = sourceFiles().flatMap((file) =>
      checkFile(file, readFileSync(join(APP_ROOT, file), 'utf8')),
    );
    const listed = findings
      .map((f) => `${f.file}:${f.line} ${f.kind} ${f.value}`)
      .filter((line) => !ALLOWLIST.some((entry) => line.startsWith(`${entry} `)));
    expect(listed).toEqual([]);
  });

  it('really reads the screens: at least 250 files, CSS and TS/TSX both', () => {
    const files = sourceFiles();
    expect(files.length).toBeGreaterThanOrEqual(250);
    expect(files.filter((f) => f.endsWith('.css')).length).toBeGreaterThanOrEqual(9);
    expect(files).toContain('src/web/app-shell/visual/tokens.css');
  });

  it('keeps the allowlist empty with the approval rule in the file head (BR376.2)', () => {
    expect(ALLOWLIST).toEqual([]);
    const head = readFileSync(
      join(APP_ROOT, 'tests/u37-style-foundation/server/static-styles.test.ts'),
      'utf8',
    ).slice(0, 800);
    expect(head).toContain("adding an entry needs the requester's approval");
  });
});
