// Types for scripts/check-bundle.mjs (used by tests/u8-reports-analytics/server/check-bundle.test.ts
// and tests/u10-visual-kit/server/check-bundle-entry.test.ts; U13: check-bundle-charts.test.ts).
export interface ManifestChunk {
  readonly file: string;
  readonly name?: string;
  readonly src?: string;
  readonly isEntry?: boolean;
  readonly isDynamicEntry?: boolean;
  readonly imports?: readonly string[];
  readonly dynamicImports?: readonly string[];
  readonly css?: readonly string[];
}
export type Manifest = Readonly<Record<string, ManifestChunk>>;
export const LIMIT_BYTES: number;
export const ENTRY_GZIP_LIMIT: number;
export const MARKDOWN_CHUNK: string;
export const REPORT_EXPORT_CHUNK: string;
export const RENDER_KEY: string;
export const REPORT_EXPORT_MARKERS: readonly { readonly library: string; readonly text: string }[];
export function staticReach(manifest: Manifest, start: string): Set<string>;
export function entryGzipBytes(
  manifest: Manifest,
  readFile: (file: string) => Uint8Array | string,
  entry?: string,
): { bytes: number; files: string[] };
export const COST_CHARTS_CHUNK: string;
export const REPORT_CHARTS_CHUNK: string;
export const COST_CHARTS_LIMIT_BYTES: number;
export const REPORT_CHARTS_LIMIT_BYTES: number;
export const EXPLORER_PANEL_CHUNK: string;
export const EXPLORER_PANEL_LIMIT_BYTES: number;
// U24 (NFR10.241): the value-insights chunk of the six value parts.
export const VALUE_INSIGHTS_CHUNK: string;
export const VALUE_INSIGHTS_LIMIT_BYTES: number;
// U25 (NFR10.251): the delta-chip chunk of DeltaChip, delta-format and HeroDeltaChip.
export const DELTA_CHIP_CHUNK: string;
export const DELTA_CHIP_LIMIT_BYTES: number;
// U28 (NFR10.281): the empty-states chunk of EmptyStateKit and the eleven places' wordings.
export const EMPTY_STATES_CHUNK: string;
export const EMPTY_STATES_LIMIT_BYTES: number;
// U37 (NFR8.372): the decision-graph chunk of the U4 graph folder and its CSS.
export const DECISION_GRAPH_CHUNK: string;
export const DECISION_GRAPH_LIMIT_BYTES: number;
// U32 (NFR8.322): the anomalies chunk of the briefing places' parts.
export const ANOMALIES_CHUNK: string;
export const ANOMALIES_LIMIT_BYTES: number;
// U31 (NFR8.311): the read-settings chunk of the read settings and the reading rows.
export const READ_SETTINGS_CHUNK: string;
export const READ_SETTINGS_LIMIT_BYTES: number;
// U33 (NFR8.333): the briefing chunk of the briefing card (its path includes anomalies).
export const BRIEFING_CHUNK: string;
export const BRIEFING_LIMIT_BYTES: number;
// U40 (NFR8.402): the gantt chunk of the intent detail's gantt body.
export const GANTT_CHUNK: string;
export const GANTT_LIMIT_BYTES: number;
// U35 (NFR8.353): the briefing-settings chunk of the settings screen's briefing part.
export const BRIEFING_SETTINGS_CHUNK: string;
export const BRIEFING_SETTINGS_LIMIT_BYTES: number;
// U36 (NFR8.363): the briefing-controls chunk of the controls, the consent modal and wordings.
export const BRIEFING_CONTROLS_CHUNK: string;
export const BRIEFING_CONTROLS_LIMIT_BYTES: number;
// U43 (NFR8.432): the glossary chunk of the explanation text and the glossary table.
export const GLOSSARY_CHUNK: string;
export const GLOSSARY_LIMIT_BYTES: number;
// U45 (NFR8.452): the briefing-report chunk of the report area's org briefing section.
export const BRIEFING_REPORT_CHUNK: string;
export const BRIEFING_REPORT_LIMIT_BYTES: number;
// U45 (PD-6): `forbid` names the chunks a row's path must not reach statically.
export const CHART_CHUNKS: readonly {
  readonly name: string;
  readonly limit: number;
  readonly forbid?: readonly string[];
}[];
export function lazyPathGzipBytes(
  manifest: Manifest,
  readFile: (file: string) => Uint8Array | string,
  key: string,
  entryReach: ReadonlySet<string>,
): { bytes: number; files: string[] };
export function checkChartChunks(
  manifest: Manifest,
  readFile: (file: string) => Uint8Array | string,
): { lines: string[]; errors: string[] };
// CI fix after U28 (NFR10.1): texts the entry load must not hold (the colour token table).
export const ENTRY_FORBIDDEN_TEXTS: readonly { readonly what: string; readonly text: string }[];
export function checkEntryTexts(
  manifest: Manifest,
  readFile: (file: string) => Uint8Array | string,
): { lines: string[]; errors: string[] };
// U35 (NFR8.352): texts of the server-only Bedrock packages no JS file of the build may hold.
export const SERVER_ONLY_TEXTS: readonly { readonly what: string; readonly text: string }[];
export function checkServerOnlyTexts(
  manifest: Manifest,
  readFile: (file: string) => Uint8Array | string,
): { lines: string[]; errors: string[] };
export function checkChunks(
  manifest: Manifest,
  readFile: (file: string) => Uint8Array | string,
): { lines: string[]; errors: string[] };
