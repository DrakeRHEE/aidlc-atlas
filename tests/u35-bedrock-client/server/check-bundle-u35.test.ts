// U35 bundle checks (NFR8.352, NFR8.353; performance-design.md section 5): CHART_CHUNKS carries the
// briefing-settings chunk with its 4 KB limit and counts the shared model-name chunk in its path;
// a server-only text of either Bedrock package in any JS file of a build - a lazy or shared chunk
// included, not only the entry - fails the check, and a clean build passes. Made-up builds only.
import { installNoNetwork } from '../fixtures/no-network.ts';
installNoNetwork();

import { describe, expect, it } from 'vitest';
import {
  BRIEFING_SETTINGS_CHUNK,
  BRIEFING_SETTINGS_LIMIT_BYTES,
  CHART_CHUNKS,
  checkChartChunks,
  checkServerOnlyTexts,
  SERVER_ONLY_TEXTS,
  type Manifest,
} from '../../../scripts/check-bundle.mjs';

const PART = 'u11-briefing/settings/BriefingSettingsPart.tsx';

function world(files: Record<string, string> = {}) {
  return {
    manifest: {
      'index.html': {
        file: 'assets/index.js',
        isEntry: true,
        imports: ['_runtime.js'],
        dynamicImports: [PART],
      },
      '_runtime.js': { file: 'assets/runtime.js', name: 'rolldown-runtime' },
      [PART]: {
        file: 'assets/BriefingSettingsPart.js',
        isDynamicEntry: true,
        imports: ['_runtime.js', '_settings.js', 'index.html'],
      },
      '_settings.js': {
        file: 'assets/briefing-settings.js',
        name: 'briefing-settings',
        imports: ['_runtime.js', 'index.html', '_models.js'],
      },
      '_models.js': { file: 'assets/briefing-models.js', name: 'briefing-models' },
    } as Manifest,
    files: {
      'assets/index.js': 'app code',
      'assets/runtime.js': 'runtime',
      'assets/BriefingSettingsPart.js': 'part',
      'assets/briefing-settings.js': 'form',
      'assets/briefing-models.js': 'names',
      ...files,
    } as Record<string, string>,
  };
}

const read = (w: ReturnType<typeof world>) => (file: string) => {
  const text = w.files[file];
  if (text === undefined) throw new Error(`no file ${file}`);
  return text;
};

describe('U35 check:bundle briefing-settings chunk and server-only texts', () => {
  it('registers the briefing-settings chunk with 4 KB and counts the shared chunk in its path', () => {
    expect(BRIEFING_SETTINGS_CHUNK).toBe('briefing-settings');
    expect(BRIEFING_SETTINGS_LIMIT_BYTES).toBe(4_096);
    expect(CHART_CHUNKS).toContainEqual({ name: 'briefing-settings', limit: 4_096 });
    const w = world();
    const { lines, errors } = checkChartChunks(w.manifest, read(w));
    const path = lines.find((l) => l.startsWith('briefing-settings path:')) ?? '';
    expect(path).toContain('assets/briefing-models.js');
    expect(path).toContain('assets/briefing-settings.js');
    expect(errors.filter((e) => e.includes('briefing-settings'))).toEqual([]);
  });

  it('fails a build with a server-only text in any JS file and passes a clean one', () => {
    // U36 (PD-5): the sample briefing file's marker joins the list (expected value only).
    expect(SERVER_ONLY_TEXTS.map((t) => t.text)).toEqual([
      'AmazonBedrockFrontendService',
      '@aws-sdk/credential-provider-ini - fromIni',
      'atlas-briefing-samples-v1',
    ]);
    const clean = world();
    expect(checkServerOnlyTexts(clean.manifest, read(clean)).errors).toEqual([]);
    const lazy = world({ 'assets/briefing-models.js': 'x="AmazonBedrockFrontendService"' });
    expect(checkServerOnlyTexts(lazy.manifest, read(lazy)).errors).toEqual([
      'assets/briefing-models.js holds the Bedrock runtime client package ("AmazonBedrockFrontendService")',
    ]);
    const entry = world({
      'assets/index.js': 'debug("@aws-sdk/credential-provider-ini - fromIni")',
    });
    expect(checkServerOnlyTexts(entry.manifest, read(entry)).errors).toHaveLength(1);
  });
});
