// U35 first-line rule (security-design.md SD-8 (2), unit-test-instructions.md "첫 줄 규칙"): every
// U35 server test file - this one included - starts, after its header comment, with the import of
// the network block and the call installNoNetwork(), before any other import or statement.
import { installNoNetwork } from '../fixtures/no-network.ts';
installNoNetwork();

import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const DIR = 'tests/u35-bedrock-client/server';

function testFiles(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) return testFiles(path);
    return entry.name.endsWith('.test.ts') ? [path] : [];
  });
}

/** The first two code lines (comments and blank lines skipped). */
function firstCodeLines(path: string): string[] {
  return readFileSync(path, 'utf8')
    .split('\n')
    .map((line) => line.trim())
    .filter((line) => line !== '' && !line.startsWith('//'))
    .slice(0, 2);
}

describe('U35 server tests install the network block first (SD-8 (2))', () => {
  it('finds the block import and call as the first two code lines of every file', () => {
    const files = testFiles(DIR);
    expect(files.length).toBeGreaterThanOrEqual(19);
    expect(files).toContain(join(DIR, 'no-network-coverage.test.ts'));
    const missing = files.filter((file) => {
      const [first, second] = firstCodeLines(file);
      return (
        !/^import \{[^}]*\binstallNoNetwork\b[^}]*\} from '\.\.\/fixtures\/no-network\.ts';$/.test(
          first ?? '',
        ) || second !== 'installNoNetwork();'
      );
    });
    expect(missing).toEqual([]);
  });
});
