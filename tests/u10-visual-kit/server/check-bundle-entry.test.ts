// U10 entry bundle limit (NFR10.1, logical-components.md 2.6): entryGzipBytes adds up the gzip
// size of the entry chunk, its static imports and their css files, never a chunk reached only
// through dynamicImports; checkChunks fails when that sum is over ENTRY_GZIP_LIMIT.
import { gzipSync } from 'node:zlib';
import { describe, expect, it } from 'vitest';
import {
  checkChunks,
  ENTRY_GZIP_LIMIT,
  entryGzipBytes,
  RENDER_KEY,
  REPORT_EXPORT_MARKERS,
  type Manifest,
} from '../../../scripts/check-bundle.mjs';
import { makeRandom } from '../../u3-hierarchy-people/fixtures/synth-directory.ts';

const MARKERS = REPORT_EXPORT_MARKERS.map((m) => m.text).join(' ');

/** Random-looking printable text (barely compresses), seeded. */
function noise(length: number, seed: number): string {
  const random = makeRandom(seed);
  const chars: string[] = [];
  for (let i = 0; i < length; i += 1)
    chars.push(String.fromCharCode(33 + Math.floor(random() * 90)));
  return chars.join('');
}

/** A build shaped like the real one: entry + runtime + entry CSS, two lazy paths. */
function world(): {
  manifest: Record<string, Record<string, unknown>>;
  files: Record<string, string>;
} {
  return {
    manifest: {
      'index.html': {
        file: 'assets/index.js',
        isEntry: true,
        imports: ['_runtime.js'],
        dynamicImports: ['u4-decisions-time/markdown/SafeMarkdown.tsx', RENDER_KEY],
        css: ['assets/index.css'],
      },
      '_runtime.js': { file: 'assets/runtime.js', name: 'rolldown-runtime' },
      'u4-decisions-time/markdown/SafeMarkdown.tsx': {
        file: 'assets/SafeMarkdown.js',
        isDynamicEntry: true,
        imports: ['_markdown.js'],
        css: ['assets/SafeMarkdown.css'],
      },
      '_markdown.js': { file: 'assets/markdown.js', name: 'markdown' },
      [RENDER_KEY]: {
        file: 'assets/render.js',
        isDynamicEntry: true,
        imports: ['index.html', '_report-export.js'],
      },
      '_report-export.js': { file: 'assets/report-export.js', name: 'report-export' },
    },
    files: {
      'assets/index.js': 'app code',
      'assets/index.css': ':root{--atlas-g-phase-inception:#1c8e81}',
      'assets/runtime.js': 'runtime',
      'assets/SafeMarkdown.js': 'viewer',
      'assets/SafeMarkdown.css': 'viewer css',
      'assets/markdown.js': 'markdown code',
      'assets/render.js': 'render code',
      'assets/report-export.js': `library code ${MARKERS}`,
    },
  };
}

const reader = (w: ReturnType<typeof world>) => (file: string) => {
  const text = w.files[file];
  if (text === undefined) throw new Error(`no file ${file}`);
  return text;
};
const gz = (text: string) => gzipSync(Buffer.from(text), { level: 9 }).length;
const run = (w: ReturnType<typeof world>) =>
  checkChunks(w.manifest as unknown as Manifest, reader(w));

describe('check:bundle entry load limit (NFR10.1)', () => {
  it('passes a build within the limit and reports the entry load', () => {
    const result = run(world());
    expect(result.errors).toEqual([]);
    expect(result.lines.join('\n')).toContain(
      `entry load index.html: ${gz('app code') + gz('runtime') + gz(world().files['assets/index.css']!)} bytes gzip over 3 files (limit ${ENTRY_GZIP_LIMIT})`,
    );
    expect(ENTRY_GZIP_LIMIT).toBe(678_890 + 30_720);
  });

  it('fails when the entry chunk and its static imports are over the limit', () => {
    const w = world();
    // Random-looking text gzips to about 0.82 byte per character.
    w.files['assets/runtime.js'] = noise(Math.ceil(ENTRY_GZIP_LIMIT * 1.3), 11);
    const result = run(w);
    expect(result.errors).toEqual([
      expect.stringMatching(
        new RegExp(
          `^index\\.html loads \\d+ bytes gzipped at start \\(JS \\+ CSS\\), over the limit ${ENTRY_GZIP_LIMIT}$`,
        ),
      ),
    ]);
  });

  it('leaves out chunks reached only through dynamic imports', () => {
    const w = world();
    w.files['assets/markdown.js'] = noise(ENTRY_GZIP_LIMIT * 2, 12);
    w.files['assets/SafeMarkdown.css'] = noise(ENTRY_GZIP_LIMIT * 2, 13);
    const measured = entryGzipBytes(w.manifest as unknown as Manifest, reader(w));
    expect(measured.files).toEqual(['assets/index.css', 'assets/index.js', 'assets/runtime.js']);
    // The oversized markdown chunk still fails its own 150 KB check, not the entry limit.
    const errors = run(w).errors.join('\n');
    expect(errors).toContain('the markdown chunk is');
    expect(errors).not.toContain('gzipped at start');
  });

  it('fails instead of passing when the entry load finds no JS file', () => {
    const w = world();
    w.manifest['index.html']!.file = 'assets/index.css';
    w.manifest['index.html']!.imports = [];
    expect(run(w).errors).toContain(
      'index.html: the entry load found no JS file in the manifest; the build shape changed',
    );
  });

  it('counts the css files of the statically reached chunks', () => {
    const w = world();
    const base = entryGzipBytes(w.manifest as unknown as Manifest, reader(w)).bytes;
    w.manifest['_runtime.js']!.css = ['assets/runtime.css'];
    w.files['assets/runtime.css'] = noise(4_000, 14);
    const withCss = entryGzipBytes(w.manifest as unknown as Manifest, reader(w));
    expect(withCss.files).toContain('assets/runtime.css');
    expect(withCss.bytes).toBe(base + gz(w.files['assets/runtime.css']!));
  });
});
