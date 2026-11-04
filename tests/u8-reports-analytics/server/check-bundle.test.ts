// The bundle check as a pure function (NFR1.67, performance-design.md): fake manifests and fake
// chunk files. A good build passes; a static import of the renderer or of the report-export
// chunk, two report-export chunks, an oversized chunk, a missing library marker or a marker in
// a statically reached chunk each fail.
import { describe, expect, it } from 'vitest';
import {
  checkChunks,
  LIMIT_BYTES,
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

function good(): {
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
      },
      '_runtime.js': { file: 'assets/runtime.js', name: 'rolldown-runtime' },
      'u4-decisions-time/markdown/SafeMarkdown.tsx': {
        file: 'assets/SafeMarkdown.js',
        isDynamicEntry: true,
        imports: ['_markdown.js'],
      },
      '_markdown.js': { file: 'assets/markdown.js', name: 'markdown' },
      [RENDER_KEY]: {
        file: 'assets/render.js',
        isDynamicEntry: true,
        imports: ['index.html', '_report-export.js'],
      },
      '_report-export.js': {
        file: 'assets/report-export.js',
        name: 'report-export',
        dynamicImports: ['../../node_modules/html2canvas/dist/html2canvas.js'],
      },
      '../../node_modules/html2canvas/dist/html2canvas.js': {
        file: 'assets/html2canvas.js',
        isDynamicEntry: true,
      },
    },
    files: {
      'assets/index.js': 'app code',
      'assets/runtime.js': 'runtime',
      'assets/SafeMarkdown.js': 'viewer',
      'assets/markdown.js': 'markdown code',
      'assets/render.js': 'render code',
      'assets/report-export.js': `library code ${MARKERS}`,
      'assets/html2canvas.js': 'optional',
    },
  };
}

const run = (world: ReturnType<typeof good>) =>
  checkChunks(world.manifest as unknown as Manifest, (file) => {
    const text = world.files[file];
    if (text === undefined) throw new Error(`no file ${file}`);
    return text;
  });

describe('check:bundle checkChunks', () => {
  it('passes a good build and lists the optional lazy chunks', () => {
    const result = run(good());
    expect(result.errors).toEqual([]);
    expect(result.lines.join('\n')).toContain('lazy optional chunks assets/html2canvas.js');
    expect(result.lines.at(-1)).toBe('ok - not reached statically from index.html');
  });

  it('fails when the entry reaches the renderer or the report-export chunk statically', () => {
    const world = good();
    (world.manifest['index.html']!.imports as string[]).push(RENDER_KEY);
    world.manifest['index.html']!.dynamicImports = ['u4-decisions-time/markdown/SafeMarkdown.tsx'];
    const errors = run(world).errors.join('\n');
    expect(errors).toContain('imports the report-export chunk statically');
    expect(errors).toContain(`imports ${RENDER_KEY} statically`);
    expect(errors).toContain("is not loaded through an entry's import()");
  });

  it('fails with two report-export chunks', () => {
    const world = good();
    world.manifest['_report-export-2.js'] = {
      file: 'assets/report-export-2.js',
      name: 'report-export',
    };
    expect(run(world).errors).toEqual(['expected one chunk named "report-export", found 2']);
  });

  it('fails when the report-export chunk is over 150 KB gzipped', () => {
    const world = good();
    world.files['assets/report-export.js'] = MARKERS + noise(LIMIT_BYTES * 2, 7);
    expect(run(world).errors.join('\n')).toMatch(
      /the report-export chunk is .* gzipped, over 150\.0 KB/,
    );
  });

  it('fails when report-export and render together are over 150 KB gzipped, each under it', () => {
    const world = good();
    // Random-looking text gzips to about 0.82 byte per character: about 98 KB each.
    world.files['assets/report-export.js'] = MARKERS + noise(120_000, 7);
    world.files['assets/render.js'] = noise(120_000, 8);
    const result = run(world);
    expect(result.errors).toEqual([
      expect.stringMatching(
        /^the export path \(report-export \+ render\) is .* gzipped, over 150\.0 KB$/,
      ),
    ]);
    expect(result.lines.join('\n')).toMatch(/export path: report-export .* \+ render .* = .* gzip/);
  });

  it('fails when a library marker is missing from report-export or found in a static chunk', () => {
    const missing = good();
    missing.files['assets/report-export.js'] = 'library code without markers';
    const errors = run(missing).errors;
    expect(errors).toHaveLength(REPORT_EXPORT_MARKERS.length);
    expect(errors.join('\n')).toContain('holds no jspdf marker');
    const leaked = good();
    leaked.files['assets/index.js'] = `app code ${REPORT_EXPORT_MARKERS[1]!.text}`;
    expect(run(leaked).errors).toEqual([
      'assets/index.js (reached statically from an entry) holds html-to-image code',
    ]);
  });
});
