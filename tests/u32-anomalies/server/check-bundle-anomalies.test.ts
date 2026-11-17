// U32 anomalies chunk check (NFR8.322; performance-design.md section 6): CHART_CHUNKS carries the
// anomalies entry with its 16 KB starting limit; a build whose chunk loads only through import()
// passes, while a missing chunk, a chunk the entry reaches statically, a chunk never loaded
// through import() and an over-limit path each fail (the same pure checkChartChunks the verify
// step runs). The build configuration keeps the registration, the places and the entry
// messages out of the group, and only boundary.tsx imports the parts, with import().
import { readdirSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import {
  ANOMALIES_CHUNK,
  ANOMALIES_LIMIT_BYTES,
  CHART_CHUNKS,
  checkChartChunks,
} from '../../../scripts/check-bundle.mjs';
import { makeRandom } from '../../u3-hierarchy-people/fixtures/synth-directory.ts';

const SLOT = 'u11-briefing/AnomalySlot.tsx';
const read = (path: string): string =>
  readFileSync(new URL(`../../../${path}`, import.meta.url), 'utf8');

function noise(length: number, seed: number): string {
  const random = makeRandom(seed);
  return Array.from({ length }, () => String.fromCharCode(33 + Math.floor(random() * 90))).join('');
}

function world() {
  return {
    manifest: {
      'index.html': {
        file: 'assets/index.js',
        isEntry: true,
        imports: ['_runtime.js'],
        dynamicImports: [SLOT],
      },
      '_runtime.js': { file: 'assets/runtime.js', name: 'rolldown-runtime' },
      [SLOT]: {
        file: 'assets/AnomalySlot.js',
        isDynamicEntry: true,
        imports: ['_runtime.js', '_anomalies.js', 'index.html'],
      },
      '_anomalies.js': {
        file: 'assets/anomalies.js',
        name: 'anomalies',
        imports: ['_runtime.js', 'index.html', SLOT],
      },
    } as Record<string, Record<string, unknown>>,
    files: {
      'assets/index.js': 'app',
      'assets/runtime.js': 'runtime',
      'assets/AnomalySlot.js': 'anomaly slot',
      'assets/anomalies.js': 'anomaly parts',
    } as Record<string, string>,
  };
}

const run = (w: ReturnType<typeof world>) =>
  checkChartChunks(w.manifest as never, (file: string) => {
    const text = w.files[file];
    if (text === undefined) throw new Error(`no file ${file}`);
    return text;
  });
const ownErrors = (w: ReturnType<typeof world>) =>
  run(w).errors.filter(
    (e: string) => e.includes(`${ANOMALIES_CHUNK} `) || e.includes(`"${ANOMALIES_CHUNK}"`),
  );

describe('U32 check:bundle anomalies chunk (NFR8.322)', () => {
  it('registers the anomalies chunk with a 16 KB limit and passes an import()-only build', () => {
    expect(ANOMALIES_CHUNK).toBe('anomalies');
    expect(ANOMALIES_LIMIT_BYTES).toBe(16_384);
    expect(CHART_CHUNKS).toContainEqual({ name: ANOMALIES_CHUNK, limit: ANOMALIES_LIMIT_BYTES });
    expect(ownErrors(world())).toEqual([]);
    expect(run(world()).lines.find((l: string) => l.startsWith('anomalies path:'))).toMatch(
      /over 2 files/,
    );
  });

  it('fails when the chunk is missing, reached statically, not loaded by import() or too big', () => {
    const missing = world();
    delete missing.manifest['_anomalies.js'];
    expect(ownErrors(missing)).toEqual(['expected one chunk named "anomalies", found 0']);
    const statically = world();
    (statically.manifest['index.html']!.imports as string[]).push('_anomalies.js');
    expect(ownErrors(statically)).toContain(
      'an entry imports the anomalies chunk statically; it must load only through import()',
    );
    const unreached = world();
    unreached.manifest['index.html']!.dynamicImports = [];
    expect(ownErrors(unreached)).toEqual([
      "the anomalies chunk is not loaded through an entry's import()",
    ]);
    const big = world();
    big.files['assets/anomalies.js'] = noise(ANOMALIES_LIMIT_BYTES * 1.5, 32);
    expect(ownErrors(big)).toEqual([
      expect.stringMatching(/^the anomalies path is \d+ bytes gzipped, over the limit 16384$/),
    ]);
  });

  it('configures the group without the entry files and loads the parts only through import()', () => {
    const vite = read('vite.config.ts');
    expect(vite).toContain("name: 'anomalies'");
    expect(vite).toContain("'/src/web/u11-briefing/'");
    expect(vite).toContain("['register.ts', 'boundary.tsx', 'messages.ts']");
    const boundary = read('src/web/u11-briefing/boundary.tsx');
    // U33 (performance-design.md section 6): the two briefing places load the briefing chunk,
    // which draws AnomalySlot while briefings are off; the count place keeps this chunk.
    expect(boundary).toContain("import('./briefing/BriefingSlot.tsx')");
    expect(boundary).toContain("import('./AnomalyCount.tsx')");
    expect(boundary).not.toMatch(/^import [^;]*from '\.\/(?!\.)[^']*'/m);
    const register = read('src/web/u11-briefing/register.ts');
    const imports = [...register.matchAll(/from '\.\/([^']+)'/g)].map((m) => m[1]);
    expect(imports.sort()).toEqual(['boundary.tsx', 'messages.ts']);
    // No web file outside the folder imports it (the slot owners use registered places). U35
    // (BR357.3): web-u2's import of the settings door file (settings/boundary.tsx) is the one
    // exception, so that path is not counted.
    const outside: string[] = [];
    const walk = (dir: string) => {
      for (const entry of readdirSync(new URL(`../../../${dir}`, import.meta.url), {
        withFileTypes: true,
      })) {
        const path = `${dir}/${entry.name}`;
        if (entry.isDirectory()) walk(path);
        else if (/\.tsx?$/.test(entry.name) && !path.includes('/u11-briefing/')) {
          if (/from '[^']*u11-briefing(?!\/settings\/boundary\.tsx')/.test(read(path))) {
            outside.push(path);
          }
        }
      }
    };
    walk('src/web');
    expect(outside).toEqual([]);
  });
});
