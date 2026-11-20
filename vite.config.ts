import { readFileSync } from 'node:fs';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

const apiPort = process.env.ATLAS_PORT ?? '4780';

/**
 * U4 (cicd-pipeline.md item 5, NFR9.11): react-markdown, remark-gfm and every package they pull
 * in, read from package-lock.json so the list follows the installed tree. These go into one
 * chunk named `markdown`, reached only through the viewer's dynamic import().
 */
function markdownPackages(): ReadonlySet<string> {
  const lock = JSON.parse(
    readFileSync(new URL('./package-lock.json', import.meta.url), 'utf8'),
  ) as {
    packages: Record<string, { dependencies?: Record<string, string> }>;
  };
  const found = new Set<string>();
  const queue = ['react-markdown', 'remark-gfm'];
  while (queue.length > 0) {
    const name = queue.pop()!;
    const entry = lock.packages[`node_modules/${name}`];
    if (found.has(name) || !entry) continue;
    found.add(name);
    queue.push(...Object.keys(entry.dependencies ?? {}));
  }
  return found;
}

const MARKDOWN_PACKAGES = markdownPackages();

/** U8 (NFR1.67): the export libraries of the `report-export` chunk. */
const REPORT_EXPORT_PACKAGES: ReadonlySet<string> = new Set(['html-to-image', 'jspdf']);

/** The package name of a module id inside node_modules, or null. */
function packageOf(id: string): string | null {
  const normalized = id.split('\\').join('/');
  const at = normalized.lastIndexOf('/node_modules/');
  if (at === -1) return null;
  const parts = normalized.slice(at + '/node_modules/'.length).split('/');
  const first = parts[0] ?? '';
  return first.startsWith('@') ? `${first}/${parts[1] ?? ''}` : first;
}

/** U13: the Cloudscape folders of PieChart and LineChart (with their shared chart parts). */
const CHART_FOLDERS = [
  'pie-chart/',
  'line-chart/',
  'mixed-line-bar-chart/',
  ...[
    'cartesian-chart',
    'chart-filter',
    'chart-legend',
    'chart-plot',
    'chart-popover',
    'chart-series-details',
    'chart-series-marker',
    'chart-status-container',
    'chart-wrapper',
  ].map((name) => `internal/components/${name}/`),
];

/** U13 `cost-charts`: the U5 chart folder, the Cloudscape chart modules, d3-shape and d3-path. */
function isCostChartModule(id: string): boolean {
  const normalized = id.split('\\').join('/');
  if (normalized.includes('/src/web/u5-cost/charts/')) return true;
  const pkg = packageOf(normalized);
  if (pkg === 'd3-shape' || pkg === 'd3-path') return true;
  if (pkg !== '@cloudscape-design/components') return false;
  const inside = normalized.slice(
    normalized.lastIndexOf('/@cloudscape-design/components/') +
      '/@cloudscape-design/components/'.length,
  );
  return CHART_FOLDERS.some((folder) => inside.startsWith(folder));
}

/** U13 `report-charts`: the U8 report chart files (not the lazy shell ReportChartsSlot). */
const REPORT_CHART_FILES = [
  '/src/web/u8-reports-analytics/ReportCharts.tsx',
  '/src/web/u8-reports-analytics/TrendLine.tsx',
  '/src/web/u8-reports-analytics/trend-format.ts',
  '/src/web/u8-reports-analytics/chart-request.ts',
  '/src/web/u8-reports-analytics/chart-messages.ts',
  // U25 (performance-design.md section 4): the report change view and its words.
  '/src/web/u8-reports-analytics/trend-view.ts',
  '/src/web/u8-reports-analytics/ChangeWords.tsx',
];

function isReportChartModule(id: string): boolean {
  const normalized = id.split('\\').join('/');
  return (
    normalized.includes('/src/web/u8-reports-analytics/heatmap/') ||
    REPORT_CHART_FILES.some((file) => normalized.endsWith(file))
  );
}

/**
 * U19 `explorer-panel` (NFR10.191, performance-design.md section 1): the explorer detail panel
 * and its panel-local request hook, reached only through ExplorerPanelBoundary's import().
 */
const EXPLORER_PANEL_FILES = [
  '/src/web/u1-walking-skeleton/ExplorerDetailPanel.tsx',
  '/src/web/u1-walking-skeleton/panel-request.ts',
];

function isExplorerPanelModule(id: string): boolean {
  const normalized = id.split('\\').join('/');
  return EXPLORER_PANEL_FILES.some((file) => normalized.endsWith(file));
}

/**
 * U16 `governance-plugins` (NFR10.161, performance-design.md section 2, review m-2): the bodies
 * of the four plugin-screen tabs, reached only through PluginsTabsBoundary's import(). One
 * folder decides: the shared modules of that screen (PluginsPage's tab frame, format.ts,
 * messages.ts, api.ts, StatusCell.tsx, AdoptionBadge, GovernanceSlots) stay outside it and so
 * stay in the entry.
 */
const GOVERNANCE_PLUGINS_FOLDER = '/src/web/u6-governance/plugins-tabs/';

function isGovernancePluginsModule(id: string): boolean {
  return id.split('\\').join('/').includes(GOVERNANCE_PLUGINS_FOLDER);
}

/**
 * U21 `plugin-spread` (NFR10.211, performance-design.md section 3): the plugin-spread tab body,
 * reached only through the report screen's lazy boundary import(). One folder decides; the tab
 * frame (ReportsPage), paths.ts, messages.ts and api.ts stay outside it and so in the entry.
 */
const PLUGIN_SPREAD_FOLDER = '/src/web/u8-reports-analytics/spread/';

function isPluginSpreadModule(id: string): boolean {
  return id.split('\\').join('/').includes(PLUGIN_SPREAD_FOLDER);
}

/**
 * U24 `value-insights` (NFR10.241, nfr-design/security-design.md "묶음"): the six value parts,
 * reached only through the lazy places of src/web/u10-value-insights/boundary.tsx. Only these
 * .tsx files decide; the places, the registration and the messages stay in the entry.
 */
const VALUE_INSIGHTS_FILES = [
  '/src/web/u10-value-insights/LeadSentence.tsx',
  '/src/web/u10-value-insights/GovernanceAssuranceCard.tsx',
  '/src/web/u10-value-insights/SavingsCard.tsx',
  '/src/web/u10-value-insights/LeverageLine.tsx',
  '/src/web/u10-value-insights/ScaleRow.tsx',
  '/src/web/u10-value-insights/BaselineSettingsSection.tsx',
];

function isValueInsightsModule(id: string): boolean {
  const normalized = id.split('\\').join('/');
  return VALUE_INSIGHTS_FILES.some((file) => normalized.endsWith(file));
}

/**
 * U25 `delta-chip` (NFR10.251, performance-design.md section 4): the U22 chip and its display
 * calculation with the hero's chip part, reached only through HeroSlot's import() (and shared
 * by the lazy report-charts chunk). Nothing in the entry imports DeltaChip statically.
 */
const DELTA_CHIP_FILES = [
  '/src/web/app-shell/visual/DeltaChip.tsx',
  '/src/web/app-shell/visual/delta-format.ts',
  '/src/web/u8-reports-analytics/HeroDeltaChip.tsx',
];

function isDeltaChipModule(id: string): boolean {
  const normalized = id.split('\\').join('/');
  return DELTA_CHIP_FILES.some((file) => normalized.endsWith(file));
}

/**
 * U28 `empty-states` (NFR10.281, NFR11.281, performance-design.md section 2): the U22
 * EmptyStateKit with the eleven places' table and wordings, reached only through
 * LazyEmptyState's import(). Nothing in the entry imports EmptyStateKit statically (the
 * visual-kit index re-exports its types only).
 */
const EMPTY_STATES_FILES = [
  '/src/web/app-shell/empty-states/EmptyStates.tsx',
  '/src/web/app-shell/empty-states/empty-state-places.ts',
  '/src/web/app-shell/empty-states/empty-state-messages.ts',
  '/src/web/app-shell/visual/EmptyStateKit.tsx',
];

function isEmptyStatesModule(id: string): boolean {
  const normalized = id.split('\\').join('/');
  return EMPTY_STATES_FILES.some((file) => normalized.endsWith(file));
}

/**
 * U37 `decision-graph` (NFR8.372, performance-design.md section 1): the U4 graph folder - the
 * SVG, its parts, toolbar, minimap, layout and graph.css - reached only through
 * LazyDecisionGraph's import(). The lazy place itself stays in the entry; the modules the entry
 * shares with the graph (shell context, visual kit, time rules) stay there too.
 */
const DECISION_GRAPH_FOLDER = '/src/web/u4-decisions-time/graph/';
const DECISION_GRAPH_PLACE = '/src/web/u4-decisions-time/graph/LazyDecisionGraph.tsx';

function isDecisionGraphModule(id: string): boolean {
  const normalized = id.split('\\').join('/');
  return normalized.includes(DECISION_GRAPH_FOLDER) && !normalized.endsWith(DECISION_GRAPH_PLACE);
}

/**
 * U40 `gantt` (NFR8.402, performance-design.md section 1): the gantt body of the intent detail's
 * timeline tab - GanttBody, the row and group models, the stage table and gantt.css - reached only
 * through GanttTimeline's import(). The header (GanttTimeline.tsx) stays in the entry.
 */
const GANTT_FOLDER = '/src/web/u4-decisions-time/timeline/';
const GANTT_HEADER = '/src/web/u4-decisions-time/timeline/GanttTimeline.tsx';

function isGanttModule(id: string): boolean {
  const normalized = id.split('\\').join('/');
  return normalized.includes(GANTT_FOLDER) && !normalized.endsWith(GANTT_HEADER);
}

/**
 * U32 `anomalies` (NFR8.321, NFR8.322, performance-design.md section 6): the anomaly parts of
 * the briefing places - the list, row, count, enable link, request hook, path check and their
 * lazy wordings - reached only through the places' import() in boundary.tsx. The entry side of
 * the folder (the registration, the place wrappers and the three entry messages) stays out.
 */
const ANOMALIES_FOLDER = '/src/web/u11-briefing/';
const ANOMALIES_ENTRY_FILES = ['register.ts', 'boundary.tsx', 'messages.ts'].map(
  (name) => `${ANOMALIES_FOLDER}${name}`,
);

function isAnomaliesModule(id: string): boolean {
  const normalized = id.split('\\').join('/');
  return (
    normalized.includes(ANOMALIES_FOLDER) &&
    !normalized.includes(BRIEFING_FOLDER) &&
    !normalized.includes(BRIEFING_SETTINGS_FOLDER) &&
    !normalized.includes(REPORT_FOLDER) &&
    !ANOMALIES_ENTRY_FILES.some((file) => normalized.endsWith(file))
  );
}

/**
 * U45 `briefing-report` (NFR8.452, performance-design.md PD-6): the report area's org briefing
 * section - its part, its pure lines and its wordings - reached only through the place's import()
 * in boundary.tsx. Out of the `anomalies` group above, and it never imports the briefing or the
 * anomalies folders (check-bundle asserts its path holds neither chunk).
 */
const REPORT_FOLDER = '/src/web/u11-briefing/report/';

function isBriefingReportModule(id: string): boolean {
  return id.split('\\').join('/').includes(REPORT_FOLDER);
}

/**
 * U35 `briefing-settings` (NFR8.351, NFR8.353, performance-design.md section 5): the settings
 * screen's briefing part, its requests and its lazy wordings, reached only through the import()
 * of settings/boundary.tsx. boundary.tsx itself - the place web-u2 draws - stays in the entry.
 */
const BRIEFING_SETTINGS_FOLDER = '/src/web/u11-briefing/settings/';
const BRIEFING_SETTINGS_PLACE = `${BRIEFING_SETTINGS_FOLDER}boundary.tsx`;

function isBriefingSettingsModule(id: string): boolean {
  const normalized = id.split('\\').join('/');
  return (
    normalized.includes(BRIEFING_SETTINGS_FOLDER) &&
    !normalized.endsWith(BRIEFING_SETTINGS_PLACE) &&
    !isBriefingControlsModule(id)
  );
}

/**
 * U36 `briefing-controls` (NFR8.363 and performance-design.md PD-4 with their 2026-11-17 change
 * lines; requester decision A): the briefing controls, the consent modal and their lazy wordings,
 * reached only through the import() of settings/boundary.tsx (the loader goes to the settings part
 * as a property). Out of the `briefing-settings` group above.
 */
const BRIEFING_CONTROLS_FILES = [
  `${BRIEFING_SETTINGS_FOLDER}BriefingControls.tsx`,
  `${BRIEFING_SETTINGS_FOLDER}ConsentModal.tsx`,
  `${BRIEFING_SETTINGS_FOLDER}consent-messages.ts`,
];

function isBriefingControlsModule(id: string): boolean {
  const normalized = id.split('\\').join('/');
  return BRIEFING_CONTROLS_FILES.some((file) => normalized.endsWith(file));
}

/**
 * U33 `briefing` (NFR8.331, NFR8.333, performance-design.md section 6): the briefing card, its
 * sentences, the state hook and the lazy wordings, reached only through the briefing places'
 * import() in boundary.tsx. The chunk imports the `anomalies` chunk statically (the off state
 * draws AnomalySlot), so its path counts both.
 */
const BRIEFING_FOLDER = '/src/web/u11-briefing/briefing/';

function isBriefingModule(id: string): boolean {
  return id.split('\\').join('/').includes(BRIEFING_FOLDER);
}

/**
 * U31 `read-settings` (NFR8.311, NFR8.312, performance-design.md section 4): the read settings
 * (large files, [읽기 캐시 지우기]) and the reading notice's progress rows with their lazy
 * wordings, reached only through the import() calls of read-settings/load.ts. load.ts itself - the
 * two places - stays in the entry.
 */
const READ_SETTINGS_FOLDER = '/src/web/u2-ingestion/read-settings/';
const READ_SETTINGS_PLACES = `${READ_SETTINGS_FOLDER}load.ts`;

function isReadSettingsModule(id: string): boolean {
  const normalized = id.split('\\').join('/');
  return normalized.includes(READ_SETTINGS_FOLDER) && !normalized.endsWith(READ_SETTINGS_PLACES);
}

/**
 * U43 `glossary` (NFR8.432, performance-design.md PD-3): the explanation text and the glossary
 * table, reached only through GlossaryPopover's import(). GlossaryPopover itself (the button)
 * stays in the entry.
 */
const GLOSSARY_FILES = [
  '/src/web/app-shell/visual/glossary-text.tsx',
  '/src/shared/glossary/glossary.ts',
];

function isGlossaryModule(id: string): boolean {
  const normalized = id.split('\\').join('/');
  return GLOSSARY_FILES.some((file) => normalized.endsWith(file));
}

// Web UI build (performance-design.md, security-design.md):
// - assetsInlineLimit 0: the build generates no data: URIs; the CSP's only image exception
//   (img-src data:) is for the U8 report export, whose pictures are made in the browser;
// - hashed asset names (Vite default) allow one-year caching of /assets/*;
// - U4: a manifest (dist/web/.vite/manifest.json) for scripts/check-bundle.mjs, and the
//   markdown packages in their own `markdown` chunk (Vite 8 / Rolldown codeSplitting groups,
//   the successor of Rollup's manualChunks);
// - the dev server stays on 127.0.0.1 and forwards /api to Fastify with the Host header
//   unchanged (Fastify allows the Vite origin only when ATLAS_DEV=1).
export default defineConfig({
  root: 'src/web',
  plugins: [react()],
  build: {
    outDir: '../../dist/web',
    emptyOutDir: true,
    assetsInlineLimit: 0,
    sourcemap: false,
    manifest: true,
    // Served from this computer only; there is no bundle-size target for the first screen
    // (performance-requirements.md); the markdown chunk has its own limit (check:bundle).
    chunkSizeWarningLimit: 4096,
    rolldownOptions: {
      output: {
        codeSplitting: {
          groups: [
            {
              name: 'markdown',
              // Only the markdown packages themselves: their shared dependencies (React)
              // stay where the app's first screen already has them.
              includeDependenciesRecursively: false,
              test: (id: string) => {
                const pkg = packageOf(id);
                return pkg !== null && MARKDOWN_PACKAGES.has(pkg);
              },
            },
            {
              // U8 (NFR1.67): the two export libraries, reached only through the report
              // screen's import() of export/render.ts. Their own optional imports (jsPDF's
              // html2canvas, dompurify, canvg) stay separate lazy chunks nobody loads.
              name: 'report-export',
              includeDependenciesRecursively: false,
              test: (id: string) => {
                const pkg = packageOf(id);
                return pkg !== null && REPORT_EXPORT_PACKAGES.has(pkg);
              },
            },
            {
              // U13 (NFR10.41, NFR10.42, performance-design.md section 6): the cost screen's
              // donuts and daily line with the Cloudscape chart modules and d3-shape / d3-path,
              // reached only through LazyCostCharts' import(). Below '$initial' (priority -2), so
              // a module the first screen loads stays there and only the chart modules come here.
              name: 'cost-charts',
              priority: -2,
              includeDependenciesRecursively: false,
              test: (id: string) => isCostChartModule(id),
            },
            {
              // U13: the report change lines, sparkline wrappers and heatmap, reached only
              // through ReportChartsSlot's import().
              name: 'report-charts',
              priority: -2,
              includeDependenciesRecursively: false,
              test: (id: string) => isReportChartModule(id),
            },
            {
              // U19 (NFR10.191): the explorer detail panel files, reached only through
              // ExplorerPanelBoundary's import(). Below '$initial' (priority -2) like the chart
              // chunks, so modules the first screen loads stay in the entry.
              name: 'explorer-panel',
              priority: -2,
              includeDependenciesRecursively: false,
              test: (id: string) => isExplorerPanelModule(id),
            },
            {
              // U16 (NFR10.161): the plugin-screen tab bodies, reached only through
              // PluginsTabsBoundary's import(). Below '$initial' (priority -2) like the other
              // lazy chunks, so modules the first screen loads stay in the entry.
              name: 'governance-plugins',
              priority: -2,
              includeDependenciesRecursively: false,
              test: (id: string) => isGovernancePluginsModule(id),
            },
            {
              // U21 (NFR10.211): the plugin-spread tab body, reached only through the report
              // screen's lazy boundary import(). Below '$initial' (priority -2) like the other
              // lazy chunks, so modules the first screen loads stay in the entry.
              name: 'plugin-spread',
              priority: -2,
              includeDependenciesRecursively: false,
              test: (id: string) => isPluginSpreadModule(id),
            },
            {
              // U24 (NFR10.241): the six value parts, reached only through the lazy places'
              // import(). Below '$initial' (priority -2) like the other lazy chunks, so modules
              // the first screen loads stay in the entry.
              name: 'value-insights',
              priority: -2,
              includeDependenciesRecursively: false,
              test: (id: string) => isValueInsightsModule(id),
            },
            {
              // U25 (NFR10.251): the delta chip, reached only through HeroSlot's import() and
              // the report-charts chunk. Below '$initial' (priority -2) like the other lazy
              // chunks, so modules the first screen loads stay in the entry.
              name: 'delta-chip',
              priority: -2,
              includeDependenciesRecursively: false,
              test: (id: string) => isDeltaChipModule(id),
            },
            {
              // U28 (NFR10.281): the empty-state kit and its wordings, reached only through
              // LazyEmptyState's import(). Below '$initial' (priority -2) like the other lazy
              // chunks, so modules the first screen loads stay in the entry.
              name: 'empty-states',
              priority: -2,
              includeDependenciesRecursively: false,
              test: (id: string) => isEmptyStatesModule(id),
            },
            {
              // U37 (NFR8.372): the decision graph, reached only through LazyDecisionGraph's
              // import(). Below '$initial' (priority -2) like the other lazy chunks, so modules
              // the first screen loads stay in the entry.
              name: 'decision-graph',
              priority: -2,
              includeDependenciesRecursively: false,
              test: (id: string) => isDecisionGraphModule(id),
            },
            {
              // U40 (NFR8.402): the gantt body, reached only through GanttTimeline's import().
              // Below '$initial' (priority -2) like the other lazy chunks, so modules the first
              // screen loads stay in the entry.
              name: 'gantt',
              priority: -2,
              includeDependenciesRecursively: false,
              test: (id: string) => isGanttModule(id),
            },
            {
              // U32 (NFR8.322): the anomaly parts, reached only through the briefing places'
              // import(). Below '$initial' (priority -2) like the other lazy chunks, so modules
              // the first screen loads stay in the entry.
              name: 'anomalies',
              priority: -2,
              includeDependenciesRecursively: false,
              test: (id: string) => isAnomaliesModule(id),
            },
            {
              // U33 (NFR8.333): the briefing card parts, reached only through the briefing
              // places' import(). Below '$initial' (priority -2) like the other lazy chunks, so
              // modules the first screen loads stay in the entry.
              name: 'briefing',
              priority: -2,
              includeDependenciesRecursively: false,
              test: (id: string) => isBriefingModule(id),
            },
            {
              // U45 (NFR8.452): the report's org briefing section, reached only through the
              // place's import(). Below '$initial' (priority -2) like the other lazy chunks, so
              // modules the first screen loads stay in the entry.
              name: 'briefing-report',
              priority: -2,
              includeDependenciesRecursively: false,
              test: (id: string) => isBriefingReportModule(id),
            },
            {
              // U31 (NFR8.311): the read settings and the reading rows, reached only through the
              // places' import() in read-settings/load.ts. Below '$initial' (priority -2) like the
              // other lazy chunks, so modules the first screen loads stay in the entry.
              name: 'read-settings',
              priority: -2,
              includeDependenciesRecursively: false,
              test: (id: string) => isReadSettingsModule(id),
            },
            {
              // U35 (NFR8.353): the settings briefing part, reached only through the place's
              // import() in settings/boundary.tsx. Below '$initial' (priority -2) like the other
              // lazy chunks, so modules the first screen loads (Autosuggest) stay in the entry.
              name: 'briefing-settings',
              priority: -2,
              includeDependenciesRecursively: false,
              test: (id: string) => isBriefingSettingsModule(id),
            },
            {
              // U36 (NFR8.363): the briefing controls and the consent modal, reached only through
              // the loader of settings/boundary.tsx. Below '$initial' (priority -2) like the other
              // lazy chunks, so modules the first screen loads (Modal, RadioGroup) stay in the entry.
              name: 'briefing-controls',
              priority: -2,
              includeDependenciesRecursively: false,
              test: (id: string) => isBriefingControlsModule(id),
            },
            {
              // U43 (NFR8.432): the glossary text and table, reached only through
              // GlossaryPopover's import(). Below '$initial' (priority -2) like the other lazy
              // chunks, so modules the first screen loads stay in the entry.
              name: 'glossary',
              priority: -2,
              includeDependenciesRecursively: false,
              test: (id: string) => isGlossaryModule(id),
            },
            {
              // U9 (NFR10.31, NFR10.33): every module the first screen already loads (Rolldown's
              // '$initial' tag) stays with the entry. Without this, the shared modules of the
              // first lazy screens that use Cloudscape parts (button, space-between) became
              // separate common chunks with their own CSS, and the entry load grew from 3 to
              // 10 files (+12.5 KB gzip). Lowest priority, so markdown and report-export
              // above still take their packages first; the U9 screens stay lazy chunks.
              name: 'initial',
              tags: ['$initial'],
              priority: -1,
            },
          ],
        },
      },
    },
  },
  server: {
    host: '127.0.0.1',
    port: 5173,
    strictPort: true,
    proxy: {
      '/api': { target: `http://127.0.0.1:${apiPort}`, changeOrigin: false },
    },
  },
});
