// U33 boundary lint rules (security-design.md section 2, S9; BR337.3, NFR2.338, NFR11.331,
// BR331.7, BR333.4): made-up file contents linted at real paths with the ESLint API - a static,
// sub-path, dynamic and require load of either Bedrock package is an error in a u11 server file,
// another server unit, a web file and a test file, and passes in bedrock-client.ts only; every
// .ts / .tsx file ESLint does not ignore gets both rules with the Bedrock group and selectors;
// the five pure briefing files may not read the clock or the file system while the service may;
// the .js / .mjs files (not linted by these rules) import neither package.
import { ESLint } from 'eslint';
import { readdirSync, readFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { describe, expect, it } from 'vitest';
import { APP_ROOT } from '../../u1-walking-skeleton/server/helpers/demo.ts';

const eslint = new ESLint({ cwd: APP_ROOT });
const BEDROCK = 'Bedrock client packages are imported only';
const PURE = 'briefing calculations are pure';

async function messages(code: string, filePath: string): Promise<string[]> {
  const [result] = await eslint.lintText(code, { filePath });
  return (result?.messages ?? []).map((m) => `${m.ruleId}: ${m.message}`);
}

const LOADS = [
  "import { BedrockRuntimeClient } from '@aws-sdk/client-bedrock-runtime';\nexport const a = BedrockRuntimeClient;\n",
  "import { x } from '@aws-sdk/client-bedrock-runtime/dist-cjs/index.js';\nexport const a = x;\n",
  "export const a = import('@anthropic-ai/bedrock-sdk');\n",
  "export const a = require('@anthropic-ai/bedrock-sdk/client');\n",
];

/** Every file under a folder (relative to the app root), skipping node_modules. */
function walk(dir: string, out: string[] = []): string[] {
  for (const entry of readdirSync(join(APP_ROOT, dir), { withFileTypes: true })) {
    if (entry.name === 'node_modules') continue;
    const path = join(dir, entry.name);
    if (entry.isDirectory()) walk(path, out);
    else out.push(path);
  }
  return out;
}

describe('U33 Bedrock import boundary (S9)', () => {
  it('stops every way of loading either package in four places and passes the client file', async () => {
    for (const place of [
      'src/server/u11-briefing/briefing/sample.ts',
      'src/server/u5-cost/sample.ts',
      'src/web/u11-briefing/briefing/Sample.tsx',
      'tests/u33-briefing-thread/server/sample.test.ts',
    ]) {
      for (const code of LOADS) {
        const found = await messages(code, place);
        expect(
          found.filter((m) => m.includes(BEDROCK)),
          `${place}: ${code}`,
        ).toHaveLength(1);
      }
    }
    for (const code of LOADS) {
      const found = await messages(code, 'src/server/u11-briefing/briefing/bedrock-client.ts');
      expect(found.some((m) => m.includes(BEDROCK))).toBe(false);
    }
    // A package whose name only begins like one of them is not caught.
    expect(
      (
        await messages(
          "export const a = import('@anthropic-ai/bedrock-sdk-like');\n",
          'src/server/u11-briefing/briefing/sample.ts',
        )
      ).some((m) => m.includes(BEDROCK)),
    ).toBe(false);
  });

  it('keeps the u11 server rules in the client file (no fs, no other unit internals)', async () => {
    const found = await messages(
      "import { readFile } from 'node:fs/promises';\nexport const a = readFile;\n",
      'src/server/u11-briefing/briefing/bedrock-client.ts',
    );
    expect(found.join('\n')).toContain('u11-briefing reads the snapshot');
  });

  it('gives both rules with the Bedrock group and selectors to every linted .ts / .tsx file', async () => {
    const files = ['src', 'tests', 'scripts']
      .flatMap((dir) => walk(dir))
      .concat(['vite.config.ts', 'vitest.config.ts', 'playwright.config.ts'])
      .filter((f) => /\.tsx?$/.test(f));
    const missing: string[] = [];
    let checked = 0;
    for (const file of files) {
      if (await eslint.isPathIgnored(file)) continue;
      const config = (await eslint.calculateConfigForFile(file)) as {
        rules: Record<string, unknown[]>;
      };
      checked += 1;
      const imports = JSON.stringify(config.rules['no-restricted-imports'] ?? []);
      const syntax = JSON.stringify(config.rules['no-restricted-syntax'] ?? []);
      const isClient = relative('.', file) === 'src/server/u11-briefing/briefing/bedrock-client.ts';
      if (isClient) continue;
      if (
        !imports.includes('@aws-sdk/client-bedrock-runtime/**') ||
        !syntax.includes('bedrock-sdk')
      ) {
        missing.push(file);
      }
    }
    expect(checked).toBeGreaterThan(800);
    expect(missing).toEqual([]);
  });

  it('names neither package in an import or require of a .js / .mjs file', () => {
    const files = ['scripts']
      .flatMap((dir) => walk(dir))
      .concat(readdirSync(APP_ROOT).filter((f) => /\.config\.(js|mjs|ts)$/.test(f)))
      .filter((f) => /\.(m?js|ts)$/.test(f));
    const loads =
      /(?:from\s*|import\s*\(\s*|require\s*\(\s*)['"](?:@aws-sdk\/client-bedrock-runtime|@anthropic-ai\/bedrock-sdk)/;
    const found = files.filter((f) => loads.test(readFileSync(join(APP_ROOT, f), 'utf8')));
    expect(files.length).toBeGreaterThan(5);
    expect(found).toEqual([]);
  });
});

describe('U33 pure briefing files (BR331.7, BR333.4)', () => {
  it('stops the clock and the file system in the five pure files; the service may read the clock', async () => {
    const clock =
      'export const t = Date.now();\nexport const d = new Date();\nexport const p = performance.now();\n';
    for (const name of ['fact-pack', 'numbers', 'verify', 'key', 'cache-codec']) {
      const path = `src/server/u11-briefing/briefing/${name}.ts`;
      expect(
        (await messages(clock, path)).filter((m) => m.includes(PURE)),
        name,
      ).toHaveLength(3);
      const fs = await messages(
        "import { readFile } from 'node:fs';\nexport const r = readFile;\n",
        path,
      );
      expect(fs.join('\n')).toContain('u11-briefing reads the snapshot');
    }
    const service = await messages(clock, 'src/server/u11-briefing/briefing/service.ts');
    expect(service.some((m) => m.includes(PURE))).toBe(false);
    const crypto = await messages(
      "import { createHash } from 'node:crypto';\nexport const h = createHash;\n",
      'src/server/u11-briefing/briefing/key.ts',
    );
    expect(crypto).toEqual([]);
  });
});
