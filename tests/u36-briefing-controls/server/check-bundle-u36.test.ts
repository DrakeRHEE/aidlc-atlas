// U36 bundle checks (NFR8.363, NFR8.364; performance-design.md PD-4 with the 2026-11-17 change
// line, PD-5; requester decision A): CHART_CHUNKS carries the briefing-controls chunk (the briefing
// controls and the consent modal) with its 4 KB limit, reached through an entry's import() and
// refused when it is over the limit; the sample file's marker is a server-only text that fails any
// JS file holding it. Made-up builds only.
import { installNoNetwork } from '../../u35-bedrock-client/fixtures/no-network.ts';
installNoNetwork();

import { describe, expect, it } from 'vitest';
import {
  BRIEFING_CONTROLS_CHUNK,
  BRIEFING_CONTROLS_LIMIT_BYTES,
  CHART_CHUNKS,
  checkChartChunks,
  checkServerOnlyTexts,
  type Manifest,
} from '../../../scripts/check-bundle.mjs';

const DOOR = 'u11-briefing/settings/BriefingControls.tsx';

function world(files: Record<string, string> = {}) {
  return {
    manifest: {
      'index.html': {
        file: 'assets/index.js',
        isEntry: true,
        imports: ['_runtime.js'],
        dynamicImports: [DOOR],
      },
      '_runtime.js': { file: 'assets/runtime.js', name: 'rolldown-runtime' },
      [DOOR]: {
        file: 'assets/BriefingControls.js',
        isDynamicEntry: true,
        imports: ['_runtime.js', '_controls.js', 'index.html'],
      },
      '_controls.js': {
        file: 'assets/briefing-controls.js',
        name: 'briefing-controls',
        imports: ['_runtime.js', 'index.html', DOOR],
      },
    } as Manifest,
    files: {
      'assets/index.js': 'app code',
      'assets/runtime.js': 'runtime',
      'assets/BriefingControls.js': 'controls',
      'assets/briefing-controls.js': 'consent modal',
      ...files,
    } as Record<string, string>,
  };
}

const read = (w: ReturnType<typeof world>) => (file: string) => {
  const text = w.files[file];
  if (text === undefined) throw new Error(`no file ${file}`);
  return text;
};
const own = (errors: string[]) => errors.filter((e) => e.includes('briefing-controls'));

describe('U36 check:bundle briefing-controls chunk and the sample marker', () => {
  it('registers the briefing-controls chunk with 4 KB and fails a path over it', () => {
    expect([BRIEFING_CONTROLS_CHUNK, BRIEFING_CONTROLS_LIMIT_BYTES]).toEqual([
      'briefing-controls',
      4_096,
    ]);
    expect(CHART_CHUNKS).toContainEqual({ name: 'briefing-controls', limit: 4_096 });
    const w = world();
    const result = checkChartChunks(w.manifest, read(w));
    expect(result.lines.find((l) => l.startsWith('briefing-controls path:'))).toContain(
      'assets/BriefingControls.js, assets/briefing-controls.js',
    );
    expect(own(result.errors)).toEqual([]);
    let big = '';
    for (let i = 0; i < 2_000; i += 1) big += `${(i * 7919) % 104729}x`;
    const heavy = world({ 'assets/briefing-controls.js': big });
    expect(own(checkChartChunks(heavy.manifest, read(heavy)).errors)).toHaveLength(1);
  });

  it('fails any JS file holding the sample file marker (SERVER_ONLY_TEXTS)', () => {
    const clean = world();
    expect(checkServerOnlyTexts(clean.manifest, read(clean)).errors).toEqual([]);
    const leaked = world({ 'assets/briefing-controls.js': 'm="atlas-briefing-samples-v1"' });
    expect(checkServerOnlyTexts(leaked.manifest, read(leaked)).errors).toEqual([
      'assets/briefing-controls.js holds the sample briefing file (demo/briefing-samples.json) ("atlas-briefing-samples-v1")',
    ]);
  });
});
