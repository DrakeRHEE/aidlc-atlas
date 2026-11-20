// U33 bundle checks (NFR8.333, SC-8; BR337.3): CHART_CHUNKS carries the briefing chunk with its
// 16 KB starting limit and its path counts the anomalies chunk it imports; the two Bedrock package
// names are entry-forbidden texts that fail a build whose entry holds one. Made-up builds only.
import { describe, expect, it } from 'vitest';
import {
  BRIEFING_CHUNK,
  BRIEFING_LIMIT_BYTES,
  CHART_CHUNKS,
  checkChartChunks,
  checkEntryTexts,
  ENTRY_FORBIDDEN_TEXTS,
} from '../../../scripts/check-bundle.mjs';

const SLOT = 'u11-briefing/briefing/BriefingSlot.tsx';
const COUNT = 'u11-briefing/AnomalyCount.tsx';

function world() {
  return {
    manifest: {
      'index.html': {
        file: 'assets/index.js',
        isEntry: true,
        imports: ['_runtime.js'],
        dynamicImports: [SLOT, COUNT],
        css: ['assets/index.css'],
      },
      '_runtime.js': { file: 'assets/runtime.js', name: 'rolldown-runtime' },
      [SLOT]: {
        file: 'assets/BriefingSlot.js',
        isDynamicEntry: true,
        imports: ['_runtime.js', '_briefing.js', '_anomalies.js', 'index.html'],
      },
      '_briefing.js': {
        file: 'assets/briefing.js',
        name: 'briefing',
        imports: ['_runtime.js', 'index.html', '_anomalies.js', SLOT],
      },
      [COUNT]: {
        file: 'assets/AnomalyCount.js',
        isDynamicEntry: true,
        imports: ['_runtime.js', '_anomalies.js', 'index.html'],
      },
      '_anomalies.js': {
        file: 'assets/anomalies.js',
        name: 'anomalies',
        imports: ['_runtime.js', 'index.html'],
      },
    } as Record<string, Record<string, unknown>>,
    files: {
      'assets/index.js': 'app code',
      'assets/index.css': 'app css',
      'assets/runtime.js': 'runtime',
      'assets/BriefingSlot.js': 'slot',
      'assets/briefing.js': 'card',
      'assets/AnomalyCount.js': 'count',
      'assets/anomalies.js': 'anomaly parts',
    } as Record<string, string>,
  };
}

const read = (w: ReturnType<typeof world>) => (file: string) => {
  const text = w.files[file];
  if (text === undefined) throw new Error(`no file ${file}`);
  return text;
};

describe('U33 check:bundle briefing chunk and entry texts', () => {
  it('registers the briefing chunk with 16 KB and counts the anomalies chunk in its path', () => {
    expect(BRIEFING_CHUNK).toBe('briefing');
    expect(BRIEFING_LIMIT_BYTES).toBe(16_384);
    expect(CHART_CHUNKS).toContainEqual({ name: BRIEFING_CHUNK, limit: BRIEFING_LIMIT_BYTES });
    const w = world();
    const result = checkChartChunks(w.manifest as never, read(w));
    const line = result.lines.find((l: string) => l.startsWith('briefing path:'));
    expect(line).toMatch(/assets\/anomalies\.js, assets\/briefing\.js$/);
    // U35: this made-up build has no `briefing-settings` chunk, so only the briefing chunk's own
    // errors are looked at. U36: nor a `briefing-controls` chunk (expected value only). U45: nor a
    // `briefing-report` chunk (expected value only).
    expect(
      result.errors.filter(
        (e: string) =>
          e.includes('briefing') &&
          !e.includes('briefing-settings') &&
          !e.includes('briefing-controls') &&
          !e.includes('briefing-report'),
      ),
    ).toEqual([]);
  });

  it('forbids both Bedrock package names in what the entry loads', () => {
    const names = ENTRY_FORBIDDEN_TEXTS.map((t: { text: string }) => t.text);
    expect(names).toContain('@aws-sdk/client-bedrock-runtime');
    expect(names).toContain('@anthropic-ai/bedrock-sdk');
    const w = world();
    w.files['assets/index.js'] += " import('@anthropic-ai/bedrock-sdk');";
    expect(checkEntryTexts(w.manifest as never, read(w)).errors).toEqual([
      'index.html loads assets/index.js, which holds the Anthropic Bedrock client package ("@anthropic-ai/bedrock-sdk")',
    ]);
  });
});
