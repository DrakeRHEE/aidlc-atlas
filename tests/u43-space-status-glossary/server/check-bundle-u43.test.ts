// U43 bundle checks (BR436.3; NFR8.432, NFR8.433; performance-design.md PD-3): CHART_CHUNKS
// carries the glossary chunk with its 4 KB limit and a build shaped like the real one passes it;
// the glossary table marker is one of the entry's forbidden texts, so the table reaching what
// index.html loads first fails the check while the lazy chunk may hold it. Made-up builds only.
import { describe, expect, it } from 'vitest';
import {
  CHART_CHUNKS,
  checkChartChunks,
  checkEntryTexts,
  ENTRY_FORBIDDEN_TEXTS,
  GLOSSARY_CHUNK,
  GLOSSARY_LIMIT_BYTES,
  type Manifest,
} from '../../../scripts/check-bundle.mjs';

const TEXT = 'app-shell/visual/glossary-text.tsx';

function world(files: Record<string, string> = {}) {
  return {
    manifest: {
      'index.html': {
        file: 'assets/index.js',
        isEntry: true,
        imports: ['_runtime.js'],
        dynamicImports: [TEXT],
        css: ['assets/index.css'],
      },
      '_runtime.js': { file: 'assets/runtime.js', name: 'rolldown-runtime' },
      [TEXT]: {
        file: 'assets/glossary-text.js',
        isDynamicEntry: true,
        imports: ['_runtime.js', '_glossary.js', 'index.html'],
      },
      '_glossary.js': {
        file: 'assets/glossary.js',
        name: 'glossary',
        imports: ['_runtime.js', 'index.html', TEXT],
      },
    } as Manifest,
    files: {
      'assets/index.js': 'app code',
      'assets/index.css': 'app css',
      'assets/runtime.js': 'runtime',
      'assets/glossary-text.js': 'text',
      'assets/glossary.js': 'const G={marker:"atlas-glossary-v1",terms:[]}',
      ...files,
    } as Record<string, string>,
  };
}

/** Text that barely compresses (a fixed linear congruential sequence of printable characters). */
function noise(length: number): string {
  let seed = 43;
  const chars: string[] = [];
  for (let i = 0; i < length; i += 1) {
    seed = (seed * 1_103_515_245 + 12_345) % 2_147_483_648;
    chars.push(String.fromCharCode(33 + (seed % 90)));
  }
  return chars.join('');
}

const read = (w: ReturnType<typeof world>) => (file: string) => {
  const text = w.files[file];
  if (text === undefined) throw new Error(`no file ${file}`);
  return text;
};

describe('U43 check:bundle glossary chunk (NFR8.432, BR436.3)', () => {
  it('registers the glossary chunk with 4 KB and passes a lazy glossary', () => {
    expect(GLOSSARY_CHUNK).toBe('glossary');
    expect(GLOSSARY_LIMIT_BYTES).toBe(4_096);
    expect(CHART_CHUNKS).toContainEqual({ name: 'glossary', limit: 4_096 });
    const w = world();
    const { lines, errors } = checkChartChunks(w.manifest, read(w));
    const path = lines.find((l) => l.startsWith('glossary path:')) ?? '';
    expect(path).toContain('assets/glossary.js');
    expect(errors.filter((e) => e.includes('glossary'))).toEqual([]);
    // The marker in the lazy chunk is fine.
    expect(checkEntryTexts(w.manifest, read(w)).errors).toEqual([]);
  });

  it('fails when the glossary table marker reaches what the entry loads first', () => {
    expect(ENTRY_FORBIDDEN_TEXTS.map((t) => t.text)).toContain('atlas-glossary-v1');
    const w = world({ 'assets/index.js': 'app code;const G={marker:"atlas-glossary-v1"}' });
    expect(checkEntryTexts(w.manifest, read(w)).errors).toEqual([
      'index.html loads assets/index.js, which holds the glossary table (glossary.ts) ("atlas-glossary-v1")',
    ]);
    const big = world({ 'assets/glossary.js': noise(GLOSSARY_LIMIT_BYTES * 2) });
    // (This made-up build has no other lazy chunk, so only the glossary errors are looked at.)
    const errors = checkChartChunks(big.manifest, read(big)).errors;
    expect(errors.filter((e) => e.includes('glossary'))).toEqual([
      expect.stringMatching(/^the glossary path is \d+ bytes gzipped, over the limit 4096$/),
    ]);
  });
});
