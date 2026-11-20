// U13 chart chunk check (NFR10.41, NFR10.42, performance-design.md section 6) as a pure
// function over fake manifests and chunk files: a good build passes; (a) a missing or doubled
// chart chunk, (b) a chart chunk the entry imports statically or never imports at all, and
// (c) a chart path over its limit (the chunk with the lazy chunks it pulls in, JS and CSS) each
// fail. The earlier checkChunks vectors are unchanged.
import { describe, expect, it } from 'vitest';
import {
  checkChartChunks,
  COST_CHARTS_LIMIT_BYTES,
  REPORT_CHARTS_LIMIT_BYTES,
  type Manifest,
} from '../../../scripts/check-bundle.mjs';
import { makeRandom } from '../../u3-hierarchy-people/fixtures/synth-directory.ts';

/** Random-looking printable text (barely compresses), seeded. */
function noise(length: number, seed: number): string {
  const random = makeRandom(seed);
  const chars: string[] = [];
  for (let i = 0; i < length; i += 1)
    chars.push(String.fromCharCode(33 + Math.floor(random() * 90)));
  return chars.join('');
}

const COST = 'u5-cost/charts/CostCharts.tsx';
const REPORT = 'u8-reports-analytics/ReportCharts.tsx';
// U19 (NFR10.191): CHART_CHUNKS gained the explorer-panel chunk, so the fixture carries it too.
const PANEL = 'u1-walking-skeleton/ExplorerDetailPanel.tsx';
// U16 (NFR10.161): and the governance-plugins chunk of the plugin-screen tab bodies.
const TABS = 'u6-governance/plugins-tabs/index.tsx';
// U21 (NFR10.211): and the plugin-spread chunk of the report screen's fifth tab body.
const SPREAD = 'u8-reports-analytics/spread/index.tsx';
// U24 (NFR10.241): and the value-insights chunk of the six value parts.
const VALUE = 'u10-value-insights/LeadSentence.tsx';
// U25 (NFR10.251): and the delta-chip chunk of the hero chip (shared by the report charts).
const CHIP = 'u8-reports-analytics/HeroDeltaChip.tsx';
// U28 (NFR10.281): and the empty-states chunk of the empty-state kit and its wordings.
const EMPTY = 'app-shell/empty-states/EmptyStates.tsx';
// U37 (NFR8.372): and the decision-graph chunk of the intent detail's graph.
const GRAPH = 'u4-decisions-time/graph/DecisionGraph.tsx';
// U32 (NFR8.322): and the anomalies chunk of the briefing places' parts.
const ANOMALIES = 'u11-briefing/AnomalySlot.tsx';
// U31 (NFR8.311): and the read-settings chunk of the read settings and the reading rows.
const READ = 'u2-ingestion/read-settings/ReadSettings.tsx';
// U33 (NFR8.333): and the briefing chunk of the briefing card (it imports the anomalies chunk).
const BRIEFING = 'u11-briefing/briefing/BriefingSlot.tsx';
// U40 (NFR8.402): and the gantt chunk of the intent detail's gantt body.
const GANTT = 'u4-decisions-time/timeline/GanttBody.tsx';
// U35 (NFR8.353): and the briefing-settings chunk of the settings screen's briefing part.
const SETTINGS = 'u11-briefing/settings/BriefingSettingsPart.tsx';
// U43 (NFR8.432): and the glossary chunk of the explanation text (GlossaryPopover's import()).
const GLOSSARY = 'app-shell/visual/glossary-text.tsx';
// U36 (NFR8.363, requester decision A): and the briefing-controls chunk of the briefing controls
// and the consent modal (settings/boundary.tsx's import()).
const CONTROLS = 'u11-briefing/settings/BriefingControls.tsx';
// U45 (NFR8.452): and the briefing-report chunk of the report area's org briefing section.
const REPORT_SECTION = 'u11-briefing/report/ReportBriefingSection.tsx';

/** A build shaped like the real one: each dynamic entry and its named chunk import each other. */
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
        dynamicImports: [
          COST,
          REPORT,
          PANEL,
          TABS,
          SPREAD,
          VALUE,
          CHIP,
          EMPTY,
          GRAPH,
          ANOMALIES,
          READ,
          BRIEFING,
          GANTT,
          SETTINGS,
          GLOSSARY,
          CONTROLS,
          REPORT_SECTION,
        ],
        css: ['assets/index.css'],
      },
      '_runtime.js': { file: 'assets/runtime.js', name: 'rolldown-runtime' },
      [COST]: {
        file: 'assets/CostCharts.js',
        isDynamicEntry: true,
        imports: ['_runtime.js', '_cost-charts.js', 'index.html'],
        css: ['assets/CostCharts.css'],
      },
      '_cost-charts.js': {
        file: 'assets/cost-charts.js',
        name: 'cost-charts',
        imports: ['_runtime.js', 'index.html', COST],
        css: ['assets/cost-charts.css'],
      },
      [REPORT]: {
        file: 'assets/ReportCharts.js',
        isDynamicEntry: true,
        imports: ['_runtime.js', '_report-charts.js', 'index.html'],
      },
      '_report-charts.js': {
        file: 'assets/report-charts.js',
        name: 'report-charts',
        imports: ['_runtime.js', 'index.html', REPORT],
      },
      [PANEL]: {
        file: 'assets/ExplorerDetailPanel.js',
        isDynamicEntry: true,
        imports: ['_runtime.js', '_explorer-panel.js', 'index.html'],
      },
      '_explorer-panel.js': {
        file: 'assets/explorer-panel.js',
        name: 'explorer-panel',
        imports: ['_runtime.js', 'index.html', PANEL],
      },
      [TABS]: {
        file: 'assets/PluginsTabBody.js',
        isDynamicEntry: true,
        imports: ['_runtime.js', '_governance-plugins.js', 'index.html'],
      },
      '_governance-plugins.js': {
        file: 'assets/governance-plugins.js',
        name: 'governance-plugins',
        imports: ['_runtime.js', 'index.html', TABS],
      },
      [SPREAD]: {
        file: 'assets/SpreadTab.js',
        isDynamicEntry: true,
        imports: ['_runtime.js', '_plugin-spread.js', 'index.html'],
      },
      '_plugin-spread.js': {
        file: 'assets/plugin-spread.js',
        name: 'plugin-spread',
        imports: ['_runtime.js', 'index.html', SPREAD],
      },
      [VALUE]: {
        file: 'assets/LeadSentence.js',
        isDynamicEntry: true,
        imports: ['_runtime.js', '_value-insights.js', 'index.html'],
      },
      '_value-insights.js': {
        file: 'assets/value-insights.js',
        name: 'value-insights',
        imports: ['_runtime.js', 'index.html', VALUE],
      },
      [CHIP]: {
        file: 'assets/HeroDeltaChip.js',
        isDynamicEntry: true,
        imports: ['_runtime.js', '_delta-chip.js', 'index.html'],
      },
      '_delta-chip.js': {
        file: 'assets/delta-chip.js',
        name: 'delta-chip',
        imports: ['_runtime.js', 'index.html', CHIP],
      },
      [EMPTY]: {
        file: 'assets/EmptyStates.js',
        isDynamicEntry: true,
        imports: ['_runtime.js', '_empty-states.js', 'index.html'],
      },
      '_empty-states.js': {
        file: 'assets/empty-states.js',
        name: 'empty-states',
        imports: ['_runtime.js', 'index.html', EMPTY],
      },
      [GRAPH]: {
        file: 'assets/DecisionGraph.js',
        isDynamicEntry: true,
        imports: ['_runtime.js', '_decision-graph.js', 'index.html'],
      },
      '_decision-graph.js': {
        file: 'assets/decision-graph.js',
        name: 'decision-graph',
        imports: ['_runtime.js', 'index.html', GRAPH],
      },
      [ANOMALIES]: {
        file: 'assets/AnomalySlot.js',
        isDynamicEntry: true,
        imports: ['_runtime.js', '_anomalies.js', 'index.html'],
      },
      '_anomalies.js': {
        file: 'assets/anomalies.js',
        name: 'anomalies',
        imports: ['_runtime.js', 'index.html', ANOMALIES],
      },
      [READ]: {
        file: 'assets/ReadSettings.js',
        isDynamicEntry: true,
        imports: ['_runtime.js', '_read-settings.js', 'index.html'],
      },
      '_read-settings.js': {
        file: 'assets/read-settings.js',
        name: 'read-settings',
        imports: ['_runtime.js', 'index.html', READ],
      },
      [BRIEFING]: {
        file: 'assets/BriefingSlot.js',
        isDynamicEntry: true,
        imports: ['_runtime.js', '_briefing.js', '_anomalies.js', 'index.html'],
      },
      '_briefing.js': {
        file: 'assets/briefing.js',
        name: 'briefing',
        imports: ['_runtime.js', 'index.html', '_anomalies.js', BRIEFING],
      },
      [GANTT]: {
        file: 'assets/GanttBody.js',
        isDynamicEntry: true,
        imports: ['_runtime.js', '_gantt.js', 'index.html'],
      },
      '_gantt.js': {
        file: 'assets/gantt.js',
        name: 'gantt',
        imports: ['_runtime.js', 'index.html', GANTT],
        css: ['assets/gantt.css'],
      },
      [SETTINGS]: {
        file: 'assets/BriefingSettingsPart.js',
        isDynamicEntry: true,
        imports: ['_runtime.js', '_briefing-settings.js', 'index.html'],
      },
      '_briefing-settings.js': {
        file: 'assets/briefing-settings.js',
        name: 'briefing-settings',
        imports: ['_runtime.js', 'index.html', SETTINGS],
      },
      [GLOSSARY]: {
        file: 'assets/glossary-text.js',
        isDynamicEntry: true,
        imports: ['_runtime.js', '_glossary.js', 'index.html'],
      },
      '_glossary.js': {
        file: 'assets/glossary.js',
        name: 'glossary',
        imports: ['_runtime.js', 'index.html', GLOSSARY],
      },
      [CONTROLS]: {
        file: 'assets/BriefingControls.js',
        isDynamicEntry: true,
        imports: ['_runtime.js', '_briefing-controls.js', 'index.html'],
      },
      '_briefing-controls.js': {
        file: 'assets/briefing-controls.js',
        name: 'briefing-controls',
        imports: ['_runtime.js', 'index.html', CONTROLS],
      },
      [REPORT_SECTION]: {
        file: 'assets/ReportBriefingSection.js',
        isDynamicEntry: true,
        imports: ['_runtime.js', '_briefing-report.js', 'index.html'],
      },
      '_briefing-report.js': {
        file: 'assets/briefing-report.js',
        name: 'briefing-report',
        imports: ['_runtime.js', 'index.html', REPORT_SECTION],
      },
    },
    files: {
      'assets/index.js': 'app code',
      'assets/index.css': 'app css',
      'assets/runtime.js': 'runtime',
      'assets/CostCharts.js': 'cost charts',
      'assets/CostCharts.css': 'cost charts css',
      'assets/cost-charts.js': 'pie and line',
      'assets/cost-charts.css': 'chart css',
      'assets/ReportCharts.js': 'report charts',
      'assets/report-charts.js': 'heatmap',
      'assets/ExplorerDetailPanel.js': 'explorer panel',
      'assets/explorer-panel.js': 'panel cards',
      'assets/PluginsTabBody.js': 'plugin tab bodies',
      'assets/governance-plugins.js': 'cards and tables',
      'assets/SpreadTab.js': 'spread tab body',
      'assets/plugin-spread.js': 'spread table',
      'assets/LeadSentence.js': 'lead sentence',
      'assets/value-insights.js': 'value cards',
      'assets/HeroDeltaChip.js': 'hero chip',
      'assets/delta-chip.js': 'delta chip',
      'assets/EmptyStates.js': 'empty states',
      'assets/empty-states.js': 'empty-state kit',
      'assets/DecisionGraph.js': 'decision graph',
      'assets/decision-graph.js': 'graph parts',
      'assets/AnomalySlot.js': 'anomaly slot',
      'assets/anomalies.js': 'anomaly parts',
      'assets/ReadSettings.js': 'read settings',
      'assets/read-settings.js': 'read settings parts',
      'assets/BriefingSlot.js': 'briefing slot',
      'assets/briefing.js': 'briefing card',
      'assets/GanttBody.js': 'gantt body',
      'assets/gantt.js': 'gantt rows',
      'assets/gantt.css': 'gantt css',
      'assets/BriefingSettingsPart.js': 'briefing settings part',
      'assets/briefing-settings.js': 'briefing settings form',
      'assets/glossary-text.js': 'glossary text',
      'assets/glossary.js': 'glossary table',
      'assets/BriefingControls.js': 'briefing controls',
      'assets/briefing-controls.js': 'consent modal',
      'assets/ReportBriefingSection.js': 'report section',
      'assets/briefing-report.js': 'report section lines',
    },
  };
}

const run = (world: ReturnType<typeof good>) =>
  checkChartChunks(world.manifest as unknown as Manifest, (file) => {
    const text = world.files[file];
    if (text === undefined) throw new Error(`no file ${file}`);
    return text;
  });

describe('U13 check:bundle chart chunks', () => {
  it('passes a good build and reports both paths without the entry files', () => {
    const result = run(good());
    expect(result.errors).toEqual([]);
    expect(result.lines[0]).toMatch(
      /^cost-charts path: \d+ bytes gzip over 4 files \(limit 153600\): assets\/CostCharts\.css, assets\/CostCharts\.js, assets\/cost-charts\.css, assets\/cost-charts\.js$/,
    );
    expect(result.lines[1]).toMatch(/^report-charts path: \d+ bytes gzip over 2 files/);
    expect(result.lines[2]).toMatch(/^explorer-panel path: \d+ bytes gzip over 2 files/);
    expect(result.lines[3]).toMatch(/^governance-plugins path: \d+ bytes gzip over 2 files/);
    expect(result.lines[4]).toMatch(/^plugin-spread path: \d+ bytes gzip over 2 files/);
    expect(result.lines[5]).toMatch(/^value-insights path: \d+ bytes gzip over 2 files/);
    expect(result.lines[6]).toMatch(/^delta-chip path: \d+ bytes gzip over 2 files/);
    expect(result.lines[7]).toMatch(/^empty-states path: \d+ bytes gzip over 2 files/);
    // U37: the ninth path line (decision-graph) is in the same joined text checked below.
    expect(result.lines.join('\n')).not.toContain('assets/index.js');
  });

  it('(a) fails when a chart chunk is missing or doubled', () => {
    const missing = good();
    delete missing.manifest['_report-charts.js'];
    expect(run(missing).errors).toEqual(['expected one chunk named "report-charts", found 0']);
    const doubled = good();
    doubled.manifest['_cost-charts-2.js'] = {
      file: 'assets/cost-charts-2.js',
      name: 'cost-charts',
    };
    expect(run(doubled).errors).toEqual(['expected one chunk named "cost-charts", found 2']);
  });

  it('(b) fails when the entry imports a chart chunk statically, or never through import()', () => {
    const statically = good();
    (statically.manifest['index.html']!.imports as string[]).push('_cost-charts.js');
    expect(run(statically).errors).toEqual([
      'an entry imports the cost-charts chunk statically; it must load only through import()',
    ]);
    const unreached = good();
    unreached.manifest['index.html']!.dynamicImports = [
      COST,
      PANEL,
      TABS,
      SPREAD,
      VALUE,
      CHIP,
      EMPTY,
      GRAPH,
      ANOMALIES,
      READ,
      BRIEFING,
      GANTT,
      SETTINGS,
      // U43: the glossary chunk stays reached (the fixture list gained it; expected value only).
      GLOSSARY,
      // U36: the briefing-controls chunk stays reached too (expected value only).
      CONTROLS,
      // U45: and the briefing-report chunk (expected value only).
      REPORT_SECTION,
    ];
    expect(run(unreached).errors).toEqual([
      "the report-charts chunk is not loaded through an entry's import()",
    ]);
  });

  it('(c) fails when a chart path (JS and CSS of the lazy chunks) is over its limit', () => {
    const cost = good();
    // Random-looking text gzips to about 0.82 byte per character; split over JS and CSS.
    cost.files['assets/cost-charts.js'] = noise(COST_CHARTS_LIMIT_BYTES * 0.7, 3);
    cost.files['assets/CostCharts.css'] = noise(COST_CHARTS_LIMIT_BYTES * 0.7, 4);
    expect(run(cost).errors).toEqual([
      expect.stringMatching(/^the cost-charts path is \d+ bytes gzipped, over the limit 153600$/),
    ]);
    const report = good();
    report.files['assets/ReportCharts.js'] = noise(REPORT_CHARTS_LIMIT_BYTES * 2, 5);
    expect(run(report).errors).toEqual([
      expect.stringMatching(
        new RegExp(
          `^the report-charts path is \\d+ bytes gzipped, over the limit ${REPORT_CHARTS_LIMIT_BYTES}$`,
        ),
      ),
    ]);
    expect(REPORT_CHARTS_LIMIT_BYTES).toBeLessThanOrEqual(50 * 1024);
  });
});
