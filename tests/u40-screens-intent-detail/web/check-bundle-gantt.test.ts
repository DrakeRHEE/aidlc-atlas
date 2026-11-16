// U40 gantt chunk check (NFR8.402, NFR8.405; performance-design.md section 1): CHART_CHUNKS carries
// the gantt entry with its 16 KB limit; a build whose chunk loads only through import() passes
// with the chunk's CSS on its path line, while a missing chunk, a chunk the entry reaches
// statically and an over-limit path fail (the same checkChartChunks the verify step runs). The
// build configuration keeps the header out of the group, the header loads the body through one
// fixed import(), and no module outside the timeline folder imports a body module statically.
import { readdirSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import {
  CHART_CHUNKS,
  checkChartChunks,
  GANTT_CHUNK,
  GANTT_LIMIT_BYTES,
} from '../../../scripts/check-bundle.mjs';
import { makeRandom } from '../../u3-hierarchy-people/fixtures/synth-directory.ts';

const BODY = 'u4-decisions-time/timeline/GanttBody.tsx';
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
        dynamicImports: [BODY],
      },
      '_runtime.js': { file: 'assets/runtime.js', name: 'rolldown-runtime' },
      [BODY]: {
        file: 'assets/GanttBody.js',
        isDynamicEntry: true,
        imports: ['_runtime.js', '_gantt.js', 'index.html'],
      },
      '_gantt.js': {
        file: 'assets/gantt.js',
        name: 'gantt',
        imports: ['_runtime.js', 'index.html', BODY],
        css: ['assets/gantt.css'],
      },
    } as Record<string, Record<string, unknown>>,
    files: {
      'assets/index.js': 'app',
      'assets/runtime.js': 'runtime',
      'assets/GanttBody.js': 'gantt body',
      'assets/gantt.js': 'gantt rows',
      'assets/gantt.css': 'gantt css',
    } as Record<string, string>,
  };
}

const run = (w: ReturnType<typeof world>) =>
  checkChartChunks(w.manifest as never, (file: string) => {
    const text = w.files[file];
    if (text === undefined) throw new Error(`no file ${file}`);
    return text;
  });
const ganttErrors = (w: ReturnType<typeof world>) =>
  run(w).errors.filter(
    (e: string) => e.includes(`${GANTT_CHUNK} `) || e.endsWith(`"${GANTT_CHUNK}", found 0`),
  );

describe('U40 check:bundle gantt chunk (NFR8.402)', () => {
  it('registers the gantt chunk with a 16 KB limit and passes an import()-only build', () => {
    expect(GANTT_CHUNK).toBe('gantt');
    expect(GANTT_LIMIT_BYTES).toBe(16_384);
    expect(CHART_CHUNKS).toContainEqual({ name: GANTT_CHUNK, limit: GANTT_LIMIT_BYTES });
    expect(ganttErrors(world())).toEqual([]);
    const line = run(world()).lines.find((l: string) => l.startsWith('gantt path:'));
    expect(line).toMatch(/over 3 files .*assets\/gantt\.css/);
  });

  it('fails when the chunk is missing, reached statically or too big', () => {
    const missing = world();
    delete missing.manifest['_gantt.js'];
    expect(ganttErrors(missing)).toEqual(['expected one chunk named "gantt", found 0']);
    const statically = world();
    (statically.manifest['index.html']!.imports as string[]).push('_gantt.js');
    expect(ganttErrors(statically)).toContain(
      'an entry imports the gantt chunk statically; it must load only through import()',
    );
    const big = world();
    big.files['assets/gantt.js'] = noise(GANTT_LIMIT_BYTES * 1.5, 40);
    expect(ganttErrors(big)).toEqual([
      expect.stringMatching(/^the gantt path is \d+ bytes gzipped, over the limit 16384$/),
    ]);
  });

  it('keeps the header out of the group and loads the body only through import()', () => {
    const vite = read('vite.config.ts');
    expect(vite).toContain("name: 'gantt'");
    expect(vite).toContain("'/src/web/u4-decisions-time/timeline/GanttTimeline.tsx'");
    const header = read('src/web/u4-decisions-time/timeline/GanttTimeline.tsx');
    expect(header).toContain("import('./GanttBody.tsx')");
    // Only a type import of the body (erased at build) - never a value import of a body module.
    expect(header).not.toMatch(/^import (?!type )[^;]*from '\.\/[^']*'/m);
    const outside: string[] = [];
    const walk = (dir: string) => {
      for (const entry of readdirSync(new URL(`../../../${dir}`, import.meta.url), {
        withFileTypes: true,
      })) {
        const path = `${dir}/${entry.name}`;
        if (entry.isDirectory()) walk(path);
        else if (/\.tsx?$/.test(entry.name) && !path.includes('/u4-decisions-time/timeline/')) {
          const hits = read(path).match(
            /^import [^;]*from '[^']*\/timeline\/(?!GanttTimeline)[^']*'/gm,
          );
          if (hits) outside.push(`${path}: ${hits.join(' | ')}`);
        }
      }
    };
    walk('src/web');
    expect(outside).toEqual([]);
  });
});
