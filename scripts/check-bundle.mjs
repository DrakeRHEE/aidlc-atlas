// `npm run check:bundle` (U4, cicd-pipeline.md item 5, NFR9.11; U8 NFR1.67): reads the Vite
// manifest of the web build (dist/web/.vite/manifest.json; keys are relative to the Vite root
// src/web) and checks that
//   (a) the chunk named `markdown` (react-markdown, remark-gfm and their packages) is at most
//       150 KB gzipped and no entry chunk reaches it through static imports;
//   (b) U8: exactly one chunk is named `report-export` (html-to-image and jspdf), it is at
//       most 150 KB gzipped and holds a marker text of each library; no chunk an entry reaches
//       through static imports holds those markers or is that chunk; report-export + the
//       renderer chunk (the whole export path) together are at most 150 KB gzipped; and the export renderer
//       (u8-reports-analytics/export/render.ts) is reached from an entry through
//       dynamicImports only. jsPDF's own optional imports (html2canvas, dompurify, canvg) are
//       separate lazy chunks nobody loads: they only must not be reached statically;
//   (c) U10 (NFR10.1): what index.html loads first (the entry chunk, its static imports and
//       their CSS files) is at most ENTRY_GZIP_LIMIT bytes gzipped;
//   (d) U13 (NFR10.41, NFR10.42): the `cost-charts` and `report-charts` chunks are one each,
//       reached from an entry through dynamicImports only, and each path (the chunk and the
//       chunks it imports statically that the entry does not load, JS + CSS) is within its
//       limit (checkChartChunks, run beside checkChunks);
//   (e) CI fix after U28 (NFR10.1): no file index.html loads first holds a text of
//       ENTRY_FORBIDDEN_TEXTS - the colour token table stays in theme-values.ts, out of the
//       entry (checkEntryTexts, run beside checkChunks); U37 (NFR8.373): so does the spacing
//       and type token table of tokens.ts. U37 (NFR8.372) also adds the `decision-graph`
//       chunk to the (d) list.
// The checks are the pure function checkChunks(manifest, readFile); the part at the bottom runs
// them on the real build (after `npm run build`; `npm run verify` runs it last).
import { existsSync, readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { gzipSync } from 'node:zlib';

export const LIMIT_BYTES = 150 * 1024;
export const MARKDOWN_CHUNK = 'markdown';
export const REPORT_EXPORT_CHUNK = 'report-export';
export const RENDER_KEY = 'u8-reports-analytics/export/render.ts';
/**
 * U10 (NFR10.1): the most index.html may load first, gzipped (entryGzipBytes). Baseline
 * measured 2026-11-05 on commit b4cb379 (before U10): 678,890 bytes (entry JS 431,065 +
 * rolldown-runtime 431 + entry CSS 247,394), plus 30,720 (30 KB) for the value-visualization
 * intent. The baseline is not measured again inside that intent.
 */
export const ENTRY_GZIP_LIMIT = 678_890 + 30_720;
/**
 * Texts that survive minification, one per export library, chosen from the real build:
 * jsPDF's argument error message and html-to-image's SVG data URL prefix.
 */
export const REPORT_EXPORT_MARKERS = [
  { library: 'jspdf', text: 'Invalid argument passed to jsPDF' },
  { library: 'html-to-image', text: 'data:image/svg+xml;charset=utf-8' },
];

const kb = (n) => `${(n / 1024).toFixed(1)} KB`;

/** Every chunk key a chunk reaches through static imports (itself included). */
export function staticReach(manifest, start) {
  const seen = new Set();
  const queue = [start];
  while (queue.length > 0) {
    const key = queue.pop();
    if (seen.has(key)) continue;
    seen.add(key);
    for (const next of manifest[key]?.imports ?? []) queue.push(next);
  }
  return seen;
}

/**
 * U10 (NFR10.1): the gzip size of everything index.html loads first - the entry chunk, every
 * chunk it reaches through static imports (rolldown-runtime included) and each of their `css`
 * files. Chunks reached only through dynamicImports are left out. gzip level 9, as above.
 */
export function entryGzipBytes(manifest, readFile, entry = 'index.html') {
  const files = new Set();
  for (const key of staticReach(manifest, entry)) {
    const chunk = manifest[key];
    if (!chunk) continue;
    files.add(chunk.file);
    for (const css of chunk.css ?? []) files.add(css);
  }
  let total = 0;
  for (const file of files) total += gzipSync(Buffer.from(readFile(file)), { level: 9 }).length;
  return { bytes: total, files: [...files].sort() };
}

function namedChunk(manifest, name, errors) {
  const found = Object.entries(manifest).filter(([, chunk]) => chunk.name === name);
  if (found.length !== 1) {
    errors.push(`expected one chunk named "${name}", found ${found.length}`);
    return null;
  }
  return found[0];
}

function sizeOf(name, chunk, readFile, lines, errors) {
  const bytes = Buffer.from(readFile(chunk.file));
  const gzipped = gzipSync(bytes, { level: 9 }).length;
  lines.push(
    `${name}: ${chunk.file} ${kb(bytes.length)} raw, ${kb(gzipped)} gzip (limit ${kb(LIMIT_BYTES)})`,
  );
  if (gzipped > LIMIT_BYTES)
    errors.push(`the ${name} chunk is ${kb(gzipped)} gzipped, over ${kb(LIMIT_BYTES)}`);
  return { bytes, gzipped };
}

/** (a) The U4 markdown chunk, as before. */
function checkMarkdown(manifest, readFile, starts, lines, errors) {
  const markdown = namedChunk(manifest, MARKDOWN_CHUNK, errors);
  if (!markdown) return;
  const [key, chunk] = markdown;
  sizeOf(MARKDOWN_CHUNK, chunk, readFile, lines, errors);
  for (const start of starts) {
    if (staticReach(manifest, start).has(key)) {
      errors.push(
        `entry ${start} imports the markdown chunk statically; it must load only through import()`,
      );
    }
  }
  const dynamic = Object.values(manifest).some((c) => (c.dynamicImports ?? []).length > 0);
  if (!dynamic)
    errors.push('no dynamic import found; the markdown viewer must be loaded with import()');
}

/** (b) The U8 report-export chunk and the renderer that loads it. */
function checkReportExport(manifest, readFile, starts, lines, errors) {
  const found = namedChunk(manifest, REPORT_EXPORT_CHUNK, errors);
  if (!found) return;
  const [key, chunk] = found;
  const { bytes, gzipped } = sizeOf(REPORT_EXPORT_CHUNK, chunk, readFile, lines, errors);
  // The whole export path: the renderer chunk (with jsPDF's own required packages) + report-export.
  const renderFile = manifest[RENDER_KEY]?.file;
  if (renderFile) {
    const renderGzip = gzipSync(Buffer.from(readFile(renderFile)), { level: 9 }).length;
    const sum = gzipped + renderGzip;
    lines.push(
      `export path: ${REPORT_EXPORT_CHUNK} ${kb(gzipped)} + render ${kb(renderGzip)} = ${kb(sum)} gzip (limit ${kb(LIMIT_BYTES)})`,
    );
    if (sum > LIMIT_BYTES) {
      errors.push(
        `the export path (report-export + render) is ${kb(sum)} gzipped, over ${kb(LIMIT_BYTES)}`,
      );
    }
  } else {
    errors.push(`no chunk for ${RENDER_KEY} in the manifest`);
  }
  const text = bytes.toString('utf8');
  for (const marker of REPORT_EXPORT_MARKERS) {
    if (!text.includes(marker.text)) {
      errors.push(
        `the ${REPORT_EXPORT_CHUNK} chunk holds no ${marker.library} marker ("${marker.text}")`,
      );
    }
  }
  const reached = new Set(starts.flatMap((s) => [...staticReach(manifest, s)]));
  if (reached.has(key)) errors.push(`an entry imports the ${REPORT_EXPORT_CHUNK} chunk statically`);
  if (reached.has(RENDER_KEY)) errors.push(`an entry imports ${RENDER_KEY} statically`);
  for (const k of reached) {
    const file = manifest[k]?.file;
    if (!file || k === key) continue;
    const content = Buffer.from(readFile(file)).toString('utf8');
    for (const marker of REPORT_EXPORT_MARKERS) {
      if (content.includes(marker.text)) {
        errors.push(`${file} (reached statically from an entry) holds ${marker.library} code`);
      }
    }
  }
  const dynamicFromEntry = starts.some((s) =>
    (manifest[s]?.dynamicImports ?? []).includes(RENDER_KEY),
  );
  if (!dynamicFromEntry) errors.push(`${RENDER_KEY} is not loaded through an entry's import()`);
  const optional = Object.keys(manifest).filter((k) => (chunk.dynamicImports ?? []).includes(k));
  lines.push(
    `${REPORT_EXPORT_CHUNK}: lazy optional chunks ${optional.map((k) => manifest[k].file).join(', ') || 'none'}`,
  );
}

/** (c) U10: what index.html loads first stays within ENTRY_GZIP_LIMIT (NFR10.1). */
function checkEntryLimit(manifest, readFile, starts, lines, errors) {
  const entry = starts.includes('index.html') ? 'index.html' : starts[0];
  const { bytes, files } = entryGzipBytes(manifest, readFile, entry);
  lines.push(
    `entry load ${entry}: ${bytes} bytes gzip over ${files.length} files (limit ${ENTRY_GZIP_LIMIT})`,
  );
  // An entry that loads no JS file means the manifest shape changed: fail instead of passing
  // with a near-zero sum (U10 code review).
  if (!files.some((f) => f.endsWith('.js'))) {
    errors.push(
      `${entry}: the entry load found no JS file in the manifest; the build shape changed`,
    );
  }
  if (bytes > ENTRY_GZIP_LIMIT) {
    errors.push(
      `${entry} loads ${bytes} bytes gzipped at start (JS + CSS), over the limit ${ENTRY_GZIP_LIMIT}`,
    );
  }
}

/**
 * All checks over one manifest. `readFile(file)` gives a chunk file's bytes (file as written in
 * the manifest, relative to dist/web). Returns the report lines and the errors (empty = pass).
 */
export function checkChunks(manifest, readFile) {
  const lines = [];
  const errors = [];
  const starts = Object.entries(manifest)
    .filter(([, chunk]) => chunk.isEntry)
    .map(([key]) => key);
  if (starts.length === 0) {
    errors.push('no entry chunk in the manifest');
    return { lines, errors };
  }
  checkMarkdown(manifest, readFile, starts, lines, errors);
  checkReportExport(manifest, readFile, starts, lines, errors);
  for (const start of starts) {
    const file = manifest[start].file;
    const gzipped = gzipSync(Buffer.from(readFile(file)), { level: 9 }).length;
    lines.push(`entry ${start}: ${file} ${kb(gzipped)} gzip`);
  }
  checkEntryLimit(manifest, readFile, starts, lines, errors);
  if (errors.length === 0) lines.push(`ok - not reached statically from ${starts.join(', ')}`);
  return { lines, errors };
}

/** U13 (NFR10.42): the cost screen's chart chunk (PieChart, LineChart, d3-shape, d3-path). */
export const COST_CHARTS_CHUNK = 'cost-charts';
/** U13 (NFR10.42): the report screen's chart chunk (change lines, heatmap). */
export const REPORT_CHARTS_CHUNK = 'report-charts';
/** U13: the cost-charts path limit (performance-requirements.md NFR10.42). */
export const COST_CHARTS_LIMIT_BYTES = 150 * 1024;
/**
 * U13: the report-charts path limit - the first measurement after the build of U13 (7,270
 * bytes gzip: ReportCharts 1,260 + its CSS 1,459 + report-charts 4,551) times 1.5, under the
 * 50 KB cap of NFR10.42.
 */
export const REPORT_CHARTS_LIMIT_BYTES = Math.round(7_270 * 1.5);
/** U19 (NFR10.191): the explorer detail panel chunk (cards, lists, panel request hook). */
export const EXPLORER_PANEL_CHUNK = 'explorer-panel';
/**
 * U19: the explorer-panel path limit - 30 KB gzip (performance-design.md section 1). First
 * measurement after the U19 build: 2,739 bytes gzip over 3 files (the panel chunk plus the
 * lazy explorer screen chunk it shares modules with), far under the limit.
 */
export const EXPLORER_PANEL_LIMIT_BYTES = 30_720;
/** U16 (NFR10.161): the plugin-screen tab bodies (cards, both tables, the catalog form). */
export const GOVERNANCE_PLUGINS_CHUNK = 'governance-plugins';
/**
 * U16: the governance-plugins path limit - 60 KB gzip (performance-design.md section 2 proposed
 * 61,440 bytes and the first build after the split confirmed it: 15,426 bytes gzip over 3 files
 * - the chunk, the lazy plugin-screen chunk it shares modules with, and their CSS - about a
 * quarter of the limit, while the entry fell from 704,860 to 701,465 bytes).
 */
export const GOVERNANCE_PLUGINS_LIMIT_BYTES = 61_440;
/** U21 (NFR10.211): the plugin-spread tab body of the report screen. */
export const PLUGIN_SPREAD_CHUNK = 'plugin-spread';
/**
 * U21: the plugin-spread path limit - the first build after the split measured 558 bytes gzip
 * over 1 file (the Cloudscape table modules are already in the entry, so the chunk holds only
 * the tab body). Tightened from the 61,440-byte starting value to 4 KB: enough headroom for
 * message or column growth, 1/15 of the start, and any dependency leaking into the chunk
 * (which would add kilobytes at once) still fails the check.
 */
export const PLUGIN_SPREAD_LIMIT_BYTES = 4_096;
/** U24 (NFR10.241): the six value parts of the dashboard, summary tab and settings. */
export const VALUE_INSIGHTS_CHUNK = 'value-insights';
/**
 * U24: the value-insights path limit - the 30 KB starting value of nfr-design/security-design.md
 * (the explorer-panel level, design review R-04), to be tightened after measurement like U21.
 */
export const VALUE_INSIGHTS_LIMIT_BYTES = 30_720;
/** U25 (NFR10.251): the delta chip (DeltaChip, delta-format, the hero's HeroDeltaChip). */
export const DELTA_CHIP_CHUNK = 'delta-chip';
/**
 * U25: the delta-chip path limit - the 4 KB starting value of nfr-design/performance-design.md
 * section 4 (the plugin-spread level), to be tightened after measurement like U21.
 */
export const DELTA_CHIP_LIMIT_BYTES = 4_096;
/** U28 (NFR10.281, NFR11.281): the empty-state kit with the eleven places' table and wordings. */
export const EMPTY_STATES_CHUNK = 'empty-states';
/**
 * U28: the empty-states path limit - the 4 KB starting value of nfr-design/performance-design.md
 * section 2 (the delta-chip level), to be tightened after measurement like U21.
 */
export const EMPTY_STATES_LIMIT_BYTES = 4_096;
/** U37 (NFR8.372): the decision graph of the intent detail (the U4 graph folder and its CSS). */
export const DECISION_GRAPH_CHUNK = 'decision-graph';
/**
 * U37: the decision-graph path limit - the 30 KB starting value of performance-design.md
 * section 1 (the explorer-panel level), to be tightened after measurement like U21 (U40).
 */
export const DECISION_GRAPH_LIMIT_BYTES = 30_720;
/** U32 (NFR8.322): the anomaly parts of the briefing places (list, row, count, wordings). */
export const ANOMALIES_CHUNK = 'anomalies';
/**
 * U32: the anomalies path limit - the 16 KB starting value of performance-design.md section 6,
 * to be tightened after measurement like U21.
 */
export const ANOMALIES_LIMIT_BYTES = 16_384;
/** U31 (NFR8.311): the read settings and the reading rows of the settings screen and notice. */
export const READ_SETTINGS_CHUNK = 'read-settings';
/** U31: the read-settings path limit - the 4 KB value of performance-design.md section 4. */
export const READ_SETTINGS_LIMIT_BYTES = 4_096;
/** U33 (NFR8.333): the briefing card of the briefing places (card, sentences, wordings). */
export const BRIEFING_CHUNK = 'briefing';
/**
 * U33: the briefing path limit - the 16 KB starting value of performance-design.md section 6.
 * The path counts the anomalies chunk too (the off state draws the anomaly list). U36 grows the
 * card, so the limit is not tightened in U33.
 */
export const BRIEFING_LIMIT_BYTES = 16_384;
/** U40 (NFR8.402): the gantt body of the intent detail's timeline tab (and gantt.css). */
export const GANTT_CHUNK = 'gantt';
/** U40: the gantt path limit - 16 KB, the `anomalies` and `briefing` value (NFR8.402). */
export const GANTT_LIMIT_BYTES = 16_384;
/** U35 (NFR8.353): the settings screen's briefing part (form, requests, wordings). */
export const BRIEFING_SETTINGS_CHUNK = 'briefing-settings';
/** U35: the briefing-settings path limit - the 4 KB `read-settings` value (performance-design.md 5). */
export const BRIEFING_SETTINGS_LIMIT_BYTES = 4_096;
/**
 * U36 (NFR8.363, PD-4 with the 2026-11-17 change line): the briefing controls and the consent
 * modal with their wordings (settings/boundary.tsx's import()).
 */
export const BRIEFING_CONTROLS_CHUNK = 'briefing-controls';
/** U36: the briefing-controls path limit - the 4 KB starting value of performance-design.md PD-4. */
export const BRIEFING_CONTROLS_LIMIT_BYTES = 4_096;
/** U43 (NFR8.432): the explanation text and the glossary table (GlossaryPopover's import()). */
export const GLOSSARY_CHUNK = 'glossary';
/** U43: the glossary path limit - the 4 KB starting value of performance-design.md PD-3. */
export const GLOSSARY_LIMIT_BYTES = 4_096;
/** U45 (NFR8.452): the report area's org briefing section (boundary.tsx's import()). */
export const BRIEFING_REPORT_CHUNK = 'briefing-report';
/** U45: the briefing-report path limit - the 4 KB `briefing-settings` value (PD-6). */
export const BRIEFING_REPORT_LIMIT_BYTES = 4_096;
/**
 * The lazy chunks of the list. U45 (PD-6): a row's `forbid` names chunks its path must not reach
 * through static imports - the report section never pulls the briefing card or the anomaly parts.
 */
export const CHART_CHUNKS = [
  { name: COST_CHARTS_CHUNK, limit: COST_CHARTS_LIMIT_BYTES },
  { name: REPORT_CHARTS_CHUNK, limit: REPORT_CHARTS_LIMIT_BYTES },
  { name: EXPLORER_PANEL_CHUNK, limit: EXPLORER_PANEL_LIMIT_BYTES },
  { name: GOVERNANCE_PLUGINS_CHUNK, limit: GOVERNANCE_PLUGINS_LIMIT_BYTES },
  { name: PLUGIN_SPREAD_CHUNK, limit: PLUGIN_SPREAD_LIMIT_BYTES },
  { name: VALUE_INSIGHTS_CHUNK, limit: VALUE_INSIGHTS_LIMIT_BYTES },
  { name: DELTA_CHIP_CHUNK, limit: DELTA_CHIP_LIMIT_BYTES },
  { name: EMPTY_STATES_CHUNK, limit: EMPTY_STATES_LIMIT_BYTES },
  { name: DECISION_GRAPH_CHUNK, limit: DECISION_GRAPH_LIMIT_BYTES },
  { name: ANOMALIES_CHUNK, limit: ANOMALIES_LIMIT_BYTES },
  { name: READ_SETTINGS_CHUNK, limit: READ_SETTINGS_LIMIT_BYTES },
  { name: BRIEFING_CHUNK, limit: BRIEFING_LIMIT_BYTES },
  { name: GANTT_CHUNK, limit: GANTT_LIMIT_BYTES },
  { name: BRIEFING_SETTINGS_CHUNK, limit: BRIEFING_SETTINGS_LIMIT_BYTES },
  { name: GLOSSARY_CHUNK, limit: GLOSSARY_LIMIT_BYTES },
  { name: BRIEFING_CONTROLS_CHUNK, limit: BRIEFING_CONTROLS_LIMIT_BYTES },
  {
    name: BRIEFING_REPORT_CHUNK,
    limit: BRIEFING_REPORT_LIMIT_BYTES,
    forbid: [BRIEFING_CHUNK, ANOMALIES_CHUNK],
  },
];

const gzipOf = (readFile, file) => gzipSync(Buffer.from(readFile(file)), { level: 9 }).length;

/**
 * U13: the gzip bytes of a lazy chunk's path - the chunk and every chunk it reaches through
 * static imports that the entry does not already load, with each one's CSS files.
 */
export function lazyPathGzipBytes(manifest, readFile, key, entryReach) {
  const files = new Set();
  for (const k of staticReach(manifest, key)) {
    const chunk = manifest[k];
    if (!chunk || entryReach.has(k)) continue;
    files.add(chunk.file);
    for (const css of chunk.css ?? []) files.add(css);
  }
  let bytes = 0;
  for (const file of files) bytes += gzipOf(readFile, file);
  return { bytes, files: [...files].sort() };
}

/**
 * U13 (NFR10.41, NFR10.42): for each chart chunk, (a) exactly one chunk has that name, (b) no
 * entry reaches it through static imports and a chunk the entry loads reaches it through
 * dynamicImports (then its static imports), (c) its path (lazyPathGzipBytes) is within its limit.
 */
export function checkChartChunks(manifest, readFile) {
  const lines = [];
  const errors = [];
  const starts = Object.entries(manifest)
    .filter(([, chunk]) => chunk.isEntry)
    .map(([key]) => key);
  const entryReach = new Set(starts.flatMap((s) => [...staticReach(manifest, s)]));
  for (const { name, limit, forbid = [] } of CHART_CHUNKS) {
    const found = namedChunk(manifest, name, errors);
    if (!found) continue;
    const [key] = found;
    // U45 (PD-6): a forbidden chunk reached statically from this one (outside the entry).
    const reach = staticReach(manifest, key);
    for (const other of forbid) {
      const hit = Object.entries(manifest).some(
        ([k, c]) => c.name === other && reach.has(k) && !entryReach.has(k),
      );
      if (hit) errors.push(`the ${name} path reaches the ${other} chunk`);
    }
    if (entryReach.has(key)) {
      errors.push(
        `an entry imports the ${name} chunk statically; it must load only through import()`,
      );
    }
    const dynamic = [...entryReach].some((k) =>
      (manifest[k]?.dynamicImports ?? []).some((d) => staticReach(manifest, d).has(key)),
    );
    if (!dynamic) errors.push(`the ${name} chunk is not loaded through an entry's import()`);
    const { bytes, files } = lazyPathGzipBytes(manifest, readFile, key, entryReach);
    lines.push(
      `${name} path: ${bytes} bytes gzip over ${files.length} files (limit ${limit}): ${files.join(', ')}`,
    );
    if (bytes > limit) {
      errors.push(`the ${name} path is ${bytes} bytes gzipped, over the limit ${limit}`);
    }
  }
  return { lines, errors };
}

/**
 * CI fix after U28 (NFR10.1): texts that must never be in what index.html loads first. The colour
 * token table (Cloudscape token names with their light / dark hex values) lives in
 * src/web/app-shell/visual/theme-values.ts, which only tests import; screens use the var()
 * references from colors.ts. A token name in the entry means the table came back (about 700
 * bytes gzipped of the entry limit).
 */
export const ENTRY_FORBIDDEN_TEXTS = [
  { what: 'colour token table (theme-values.ts)', text: 'colorChartsPaletteCategorical' },
  // U37 (BR371.2, NFR8.373): the spacing and type token table stays in tokens.ts, which only
  // tests read; its marker is a value inside the table, so it is in any bundle the table reaches.
  { what: 'spacing and type token table (tokens.ts)', text: 'atlas-token-table-v1' },
  // U33 (BR337.3, NFR2.338, security-design.md SC-8): the server-only Bedrock client packages
  // never reach the browser. A bundler may drop the package name, so U35 adds a text found only
  // in the real client build when it brings the package in.
  { what: 'Bedrock runtime client package', text: '@aws-sdk/client-bedrock-runtime' },
  { what: 'Anthropic Bedrock client package', text: '@anthropic-ai/bedrock-sdk' },
  // U43 (BR436.3, NFR8.432): the glossary table stays in the lazy `glossary` chunk; its marker is
  // a value inside the table, so it is in any bundle the table reaches.
  { what: 'glossary table (glossary.ts)', text: 'atlas-glossary-v1' },
];

/** Every file (JS + CSS) the entry loads first holds none of ENTRY_FORBIDDEN_TEXTS. */
export function checkEntryTexts(manifest, readFile) {
  const lines = [];
  const errors = [];
  const starts = Object.entries(manifest)
    .filter(([, chunk]) => chunk.isEntry)
    .map(([key]) => key);
  if (starts.length === 0) {
    errors.push('no entry chunk in the manifest');
    return { lines, errors };
  }
  const entry = starts.includes('index.html') ? 'index.html' : starts[0];
  const { files } = entryGzipBytes(manifest, readFile, entry);
  for (const file of files) {
    const text = Buffer.from(readFile(file)).toString('utf8');
    for (const { what, text: marker } of ENTRY_FORBIDDEN_TEXTS) {
      if (text.includes(marker)) {
        errors.push(`${entry} loads ${file}, which holds the ${what} ("${marker}")`);
      }
    }
  }
  lines.push(
    `entry texts ${entry}: ${files.length} files checked for ${ENTRY_FORBIDDEN_TEXTS.length} forbidden texts, ${errors.length} found`,
  );
  return { lines, errors };
}

/**
 * U35 (NFR8.352, performance-design.md section 5): texts of the two server-only Bedrock packages
 * that survive bundling and minification - string constants of their dist files, checked absent
 * from the web build when chosen. They must be in no JS file the build writes: the entry, the lazy
 * chunks and the shared chunks Vite makes (ENTRY_FORBIDDEN_TEXTS keeps its own entry-only job).
 *   - client: the service target of @aws-sdk/client-bedrock-runtime (dist-cjs/index.js and
 *     dist-es/runtimeConfig.shared.js, commandBuilder.js);
 *   - provider: the debug line of fromIni in @aws-sdk/credential-provider-ini (dist-cjs/index.js
 *     and dist-es/fromIni.js). `credential_process` was the design's candidate, but it is a
 *     property name there, not a string constant.
 */
export const SERVER_ONLY_TEXTS = [
  { what: 'Bedrock runtime client package', text: 'AmazonBedrockFrontendService' },
  {
    what: 'profile credentials provider package',
    text: '@aws-sdk/credential-provider-ini - fromIni',
  },
  // U36 (NFR8.364, performance-design.md PD-5): the sample briefing file is read by the server
  // only; its marker value would be in any web file that held it.
  { what: 'sample briefing file (demo/briefing-samples.json)', text: 'atlas-briefing-samples-v1' },
];

/** Every .js file of the manifest (entries, lazy chunks, shared chunks) holds no SERVER_ONLY_TEXTS. */
export function checkServerOnlyTexts(manifest, readFile) {
  const files = [...new Set(Object.values(manifest).map((chunk) => chunk.file))].filter((f) =>
    f.endsWith('.js'),
  );
  const errors = [];
  for (const file of files) {
    const text = Buffer.from(readFile(file)).toString('utf8');
    for (const { what, text: marker } of SERVER_ONLY_TEXTS) {
      if (text.includes(marker)) errors.push(`${file} holds the ${what} ("${marker}")`);
    }
  }
  const lines = [
    `server-only texts: ${files.length} JS files checked for ${SERVER_ONLY_TEXTS.length} texts, ${errors.length} found`,
  ];
  return { lines, errors };
}

function main() {
  const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
  const web = join(root, 'dist', 'web');
  const manifestPath = join(web, '.vite', 'manifest.json');
  if (!existsSync(manifestPath)) {
    console.error('check:bundle: no build manifest; run `npm run build` first');
    process.exit(1);
  }
  const manifest = JSON.parse(readFileSync(manifestPath, 'utf8'));
  const read = (file) => readFileSync(join(web, file));
  const base = checkChunks(manifest, read);
  const charts = checkChartChunks(manifest, read);
  const texts = checkEntryTexts(manifest, read);
  const server = checkServerOnlyTexts(manifest, read);
  const lines = [...base.lines, ...charts.lines, ...texts.lines, ...server.lines];
  const errors = [...base.errors, ...charts.errors, ...texts.errors, ...server.errors];
  for (const line of lines) console.log(`check:bundle: ${line}`);
  for (const error of errors) console.error(`check:bundle: ${error}`);
  if (errors.length > 0) process.exit(1);
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) main();
