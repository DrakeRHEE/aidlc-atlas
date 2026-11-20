import { installNoNetwork } from '../../u35-bedrock-client/fixtures/no-network.ts';
installNoNetwork();

// U45 bundle checks (NFR8.452, NFR8.453; performance-design.md PD-6; logical-components.md LC-16,
// LC-17): CHART_CHUNKS carries the briefing-report chunk with its 4 KB limit and the chunks its path
// must not reach; a build whose report section reaches the briefing (or the anomalies) chunk
// statically fails while one that does not passes; the vite groups keep the report folder out of
// the anomalies group and in its own. Made-up builds only (the U43 way).
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import {
  ANOMALIES_CHUNK,
  BRIEFING_CHUNK,
  BRIEFING_REPORT_CHUNK,
  BRIEFING_REPORT_LIMIT_BYTES,
  CHART_CHUNKS,
  checkChartChunks,
  type Manifest,
} from '../../../scripts/check-bundle.mjs';

const SECTION = 'u11-briefing/report/ReportBriefingSection.tsx';
const CARD = 'u11-briefing/briefing/BriefingSlot.tsx';

function world(sectionImports: string[] = []) {
  return {
    manifest: {
      'index.html': {
        file: 'assets/index.js',
        isEntry: true,
        imports: ['_runtime.js'],
        dynamicImports: [SECTION, CARD],
      },
      '_runtime.js': { file: 'assets/runtime.js', name: 'rolldown-runtime' },
      [SECTION]: {
        file: 'assets/ReportBriefingSection.js',
        isDynamicEntry: true,
        imports: ['_runtime.js', '_briefing-report.js', 'index.html'],
      },
      '_briefing-report.js': {
        file: 'assets/briefing-report.js',
        name: 'briefing-report',
        imports: ['_runtime.js', 'index.html', SECTION, ...sectionImports],
      },
      [CARD]: {
        file: 'assets/BriefingSlot.js',
        isDynamicEntry: true,
        imports: ['_runtime.js', '_briefing.js', 'index.html'],
      },
      '_briefing.js': {
        file: 'assets/briefing.js',
        name: 'briefing',
        imports: ['_runtime.js', 'index.html', '_anomalies.js', CARD],
      },
      '_anomalies.js': {
        file: 'assets/anomalies.js',
        name: 'anomalies',
        imports: ['_runtime.js', 'index.html'],
      },
    } as Manifest,
    files: {
      'assets/index.js': 'app code',
      'assets/runtime.js': 'runtime',
      'assets/ReportBriefingSection.js': 'section',
      'assets/briefing-report.js': 'section lines',
      'assets/BriefingSlot.js': 'slot',
      'assets/briefing.js': 'card',
      'assets/anomalies.js': 'anomaly parts',
    } as Record<string, string>,
  };
}

const ownErrors = (w: ReturnType<typeof world>) =>
  checkChartChunks(w.manifest, (file) => w.files[file]!).errors.filter((e) =>
    e.includes('briefing-report'),
  );

describe('U45 check:bundle briefing-report chunk (NFR8.452, PD-6)', () => {
  it('registers the chunk with 4 KB and forbids the briefing and anomalies chunks on its path', () => {
    expect([BRIEFING_REPORT_CHUNK, BRIEFING_REPORT_LIMIT_BYTES]).toEqual([
      'briefing-report',
      4_096,
    ]);
    expect(CHART_CHUNKS).toContainEqual({
      name: 'briefing-report',
      limit: 4_096,
      forbid: [BRIEFING_CHUNK, ANOMALIES_CHUNK],
    });
    // Only this row names forbidden chunks (the others keep their two fields).
    expect(CHART_CHUNKS.filter((row) => row.forbid !== undefined)).toHaveLength(1);
  });

  it('passes a section path without the card chunks and reports it', () => {
    const w = world();
    const result = checkChartChunks(w.manifest, (file) => w.files[file]!);
    expect(ownErrors(w)).toEqual([]);
    expect(result.lines.find((l) => l.startsWith('briefing-report path:'))).toMatch(
      /over 2 files \(limit 4096\): assets\/ReportBriefingSection\.js, assets\/briefing-report\.js$/,
    );
  });

  it('fails when the section path reaches the briefing chunk or the anomalies chunk', () => {
    expect(ownErrors(world(['_briefing.js']))).toEqual([
      'the briefing-report path reaches the briefing chunk',
      'the briefing-report path reaches the anomalies chunk',
    ]);
    expect(ownErrors(world(['_anomalies.js']))).toEqual([
      'the briefing-report path reaches the anomalies chunk',
    ]);
  });

  it('keeps the report folder out of the anomalies group and in its own group', () => {
    const vite = readFileSync(new URL('../../../vite.config.ts', import.meta.url), 'utf8');
    expect(vite).toContain("const REPORT_FOLDER = '/src/web/u11-briefing/report/';");
    expect(vite).toContain('!normalized.includes(REPORT_FOLDER) &&');
    expect(vite).toContain("name: 'briefing-report',");
    expect(vite).toContain('test: (id: string) => isBriefingReportModule(id),');
    const boundary = readFileSync(
      new URL('../../../src/web/u11-briefing/boundary.tsx', import.meta.url),
      'utf8',
    );
    expect(boundary).toContain("import('./report/ReportBriefingSection.tsx')");
  });
});
