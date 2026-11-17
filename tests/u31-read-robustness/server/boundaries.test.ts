// U31 lint boundaries (security-design.md section 2, S11; NFR8.311, NFR9.311, NFR11.311): made-up
// file contents linted at the real paths with the ESLint API - B1 keeps the record reader from
// app-settings, reread and snapshot (safe-fs.ts too) while its fs rule still answers; B2 keeps
// the five pure files from fs, network and the clock while the earlier record-reader door still
// answers; B3 lets web files reach read-settings only through load.ts; the earlier server and
// web boundaries still answer on the same files; and the config holds 50 messages.
import { ESLint } from 'eslint';
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { APP_ROOT } from '../../u1-walking-skeleton/server/helpers/demo.ts';

const eslint = new ESLint({ cwd: APP_ROOT });

async function messages(code: string, filePath: string): Promise<string> {
  const [result] = await eslint.lintText(code, { filePath });
  return (result?.messages ?? []).map((m) => `${m.ruleId}: ${m.message}`).join('\n');
}

const UPSTREAM = 'does not import app-settings, reread or snapshot';
const PURE = 'U31 pure files take no fs or network imports';

describe('U31 lint boundaries (S11)', () => {
  it('(B1) stops the record reader from importing app-settings, reread and snapshot', async () => {
    for (const target of [
      '../app-settings/index.ts',
      '../reread/manager.ts',
      '../snapshot/index.ts',
    ]) {
      const code = `import * as x from '${target}';\nexport const y = x;\n`;
      expect(await messages(code, 'src/server/record-reader/sample.ts'), target).toContain(
        UPSTREAM,
      );
      expect(await messages(code, 'src/server/record-reader/safe-fs.ts'), target).toContain(
        UPSTREAM,
      );
    }
    // The earlier record-reader rules still answer in the same block (flat config merge).
    const fs = await messages(
      "import { readFile } from 'node:fs/promises';\nexport const x = readFile;\n",
      'src/server/record-reader/sample.ts',
    );
    expect(fs).toContain('only safe-fs.ts touches the file system (NFR5.1)');
    const allowed = await messages(
      "import { errorFields } from '../error-fields.ts';\nexport const x = errorFields;\n",
      'src/server/record-reader/sample.ts',
    );
    expect(allowed).toBe('');
  });

  it('(B2) keeps the five pure files from fs, network and the clock', async () => {
    const pure = [
      'src/server/snapshot/freshness.ts',
      'src/server/reread/cache-codec.ts',
      'src/server/error-fields.ts',
      'src/server/record-reader/progress.ts',
      'src/server/record-reader/audit-chunks.ts',
    ];
    const code = [
      "import { readFile } from 'node:fs/promises';",
      "import { connect } from 'node:net';",
      'export const a = [readFile, connect];',
      'export const t = Date.now();',
      'export const d = new Date();',
      'export const p = performance.now();',
      "export const later = import('node:fs');",
    ].join('\n');
    for (const file of pure) {
      const found = await messages(code, file);
      expect(
        found.split('\n').filter((m) => m.includes(PURE)),
        file,
      ).toHaveLength(3);
      expect(
        found.split('\n').filter((m) => m.includes('never read the clock')),
        file,
      ).toHaveLength(3);
    }
    // The clock is still free outside them (the manager passes it in).
    expect(
      await messages(code.split('\n').slice(3, 6).join('\n'), 'src/server/reread/manager.ts'),
    ).toBe('');
  });

  it('(B2) keeps the earlier boundaries on the pure files (record reader door, upstream ban)', async () => {
    const door = await messages(
      "import { readAuditFile } from '../record-reader/cursor.ts';\nexport const x = readAuditFile;\n",
      'src/server/reread/cache-codec.ts',
    );
    expect(door).toContain('Use only src/server/record-reader/index.ts');
    const upstream = await messages(
      "import { metaOf } from '../snapshot/index.ts';\nexport const x = metaOf;\n",
      'src/server/record-reader/progress.ts',
    );
    expect(upstream).toContain(UPSTREAM);
    const child = await messages(
      "import { spawn } from 'node:child_process';\nexport const x = spawn;\n",
      'src/server/error-fields.ts',
    );
    expect(child).toContain('never runs external programs');
  });

  it('(B3) lets web files reach read-settings only through load.ts; the web rules still answer', async () => {
    const direct = await messages(
      "import ReadSettings from './read-settings/ReadSettings.tsx';\nexport const x = ReadSettings;\n",
      'src/web/u2-ingestion/SettingsPage.tsx',
    );
    expect(direct).toContain('Load u2 read-settings only through its lazy loader');
    const viaLoader = await messages(
      "import { ReadSettingsPlace } from './read-settings/load.ts';\nexport const x = ReadSettingsPlace;\n",
      'src/web/u2-ingestion/SettingsPage.tsx',
    );
    expect(viaLoader).toBe('');
    const elsewhere = await messages(
      "import Rows from '../u2-ingestion/read-settings/ReadingRows.tsx';\nexport const x = Rows;\n",
      'src/web/u3-hierarchy-people/Sample.tsx',
    );
    expect(elsewhere).toContain('Load u2 read-settings only through its lazy loader');
    const server = await messages(
      "import { RereadManager } from '../../server/reread/manager.ts';\nexport const x = RereadManager;\n",
      'src/web/u2-ingestion/Sample.tsx',
    );
    expect(server).toContain('The web UI imports only from src/shared.');
  });

  it('counts 56 boundary messages in the config (47 before U31, 50 before U33, 52 before U35, 54 before U43)', () => {
    const config = readFileSync(new URL('../../../eslint.config.js', import.meta.url), 'utf8');
    // U33 (NFR11.331): the briefing pure block and the Bedrock boundary add one message each.
    // U35: the static bedrock-client.ts ban and the web-u2 settings door add one each.
    // U43 (SD-4): the glossary values-only block and the web glossary table ban add one each.
    expect(config.match(/message:/g)).toHaveLength(56);
  });
});
