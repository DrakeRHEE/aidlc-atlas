// ESLint flat config.
// Boundary rules (see nfr-design/logical-components.md and security-design.md):
//   NFR11.1 - outside src/server/record-reader/, only its entry file index.ts may be imported.
//   NFR5.1  - inside src/server/record-reader/, only safe-fs.ts may import the fs modules.
//   NFR2.8  - nothing under src/server/ may spawn processes or threads.
//   NFR5.2  - (U2) write-capable fs functions may be imported only by src/server/app-settings/
//             (the app data folder) and src/server/source-registry/git/ (Git clones).
//             safe-fs.ts may import `open`, which it only ever calls with the read-only 'r' flag.
//   BR24.1  - (U3) src/server/org-directory/ moved to src/server/u3-hierarchy-people/; nothing
//             may import the old folder.
//   BR25.1  - (U3) U4-U8 server folders import only u3-hierarchy-people/directory.ts (C11).
//   NFR2.19 - (U3) no RegExp built at run time inside src/server/u3-hierarchy-people/.
//   NFR11.5 - (U4) src/shared/time-rules/ is imported only through its index.ts, and its
//             files never read the clock (Date.now(), new Date()).
//   NFR2.26 - (U4) no RegExp built at run time inside src/server/u4-decisions-time/.
//   NFR2.28 - (U4) react-markdown and remark-gfm are imported only in
//             src/web/u4-decisions-time/markdown/, which is loaded with import() only.
//   NFR5.7  - (U5) src/server/u5-cost/ imports no file system or network module, uses no
//             fetch / XMLHttpRequest / WebSocket and builds no RegExp at run time; its
//             ledger/ never reads the clock (NFR8.5).
//   NFR11.7 - (U5) U4-U8 server folders import only src/server/u5-cost/index.ts; U1-U3
//             server folders import no U5 file at all (no dependency cycle).
//   NFR5.8  - (U6) src/server/u6-governance/ imports no process, write-capable fs or network
//             module, uses no fetch / XMLHttpRequest / WebSocket and builds no RegExp at run
//             time (NFR2.34); its rules/ never reads the clock.
//   NFR11.8 - (U6) U1-U5 server folders and the web UI import no U6 server file at all; U7 and
//             U8 import only src/server/u6-governance/index.ts (BR53.1).
//   NFR5.9  - (U7) src/server/u7-demo/ imports no process, write-capable fs or network module,
//             uses no fetch / XMLHttpRequest / WebSocket and builds no RegExp at run time; it
//             reaches U4 and U5 only through their index.ts. BR60.1: U1-U6 server folders and
//             the web UI outside src/web/u7-demo/ import no U7 file (main.ts registers it).
//   NFR5.10 - (U8) src/server/u8-reports-analytics/ imports no process, file system or network
//             module, uses no fetch / XMLHttpRequest / WebSocket and builds no RegExp at run
//             time; it reaches U3-U7 only through their doors; its calc/ never reads the
//             clock. NFR11.10: U1-U7 and the web UI outside src/web/u8-reports-analytics/
//             import no U8 file; html-to-image and jspdf are imported only by
//             src/web/u8-reports-analytics/export/render.ts (NFR1.67).
//             U12 (NFR11.21): value-metrics/{weeks,metrics}.ts never read the clock either.
//   BR83.2  - (U10) src/web/app-shell/visual/ (VisualKit) imports from the app shell only
//             messages.ts and shell-context.tsx: no router, registry, ShellLayout, api client,
//             other unit screen or fetch (NFR2.2, NFR11.1); the web rules still apply.
//   NFR11.11 - (U11) src/web/u4-decisions-time/ (the intent detail) imports no U5, U6 or U9
//             screen file: cost, versions, documents and trace come through number slots.
//   NFR11.31 - (U9) src/server/u9-traceability/ reads records only through the record reader's
//             index.ts and U3 through directory.ts, imports no U4-U8 server file, no process,
//             write-capable fs or network module; its chain/ reads neither the clock nor the
//             file system. src/web/u9-traceability/ imports no other unit screen file.
//   NFR9.52  - (U14) src/web/app-shell/title.ts and src/web/u3-hierarchy-people/list-model.ts
//             import no React, React DOM or Cloudscape (they are tested in node).
//   NFR11.231 - (U23) src/server/u10-value-insights/ reaches the earlier units only through
//             their doors (U3 directory.ts, U4, U5, U8 and U9 index.ts; no U6 or U7 file at
//             all), reads records through nothing, imports no process, write-capable fs or
//             network module and builds no RegExp at run time; its five pure calculation files
//             never read the clock (index.ts passes now). U1-U9 and the web UI import no U23
//             server file (main.ts registers it).
//   NFR11.321 - (U32) src/server/u11-briefing/ reaches the earlier units only through their
//             doors (U3 directory.ts, U4, U5, U8 and U9 index.ts; no U6 or U7 file), imports no
//             process, file system or network module and builds no RegExp at run time; its
//             anomalies/detect.ts never reads the clock. U1-U10 and the web UI import no file of
//             it; no web file outside src/web/u11-briefing/ imports that folder (C59 places).
//   NFR11.331 - (U33) the Bedrock client packages are imported (statically, with import() or
//             require, sub-paths too) only by src/server/u11-briefing/briefing/bedrock-client.ts,
//             in every .ts / .tsx file of the repository (a base block + withBedrockBoundary);
//             the five pure briefing calculation files never read the clock.
// Flat config replaces (does not merge) a rule set by an earlier block for the same file,
// so each server block below repeats the full restriction list it needs.
import tseslint from 'typescript-eslint';
import react from 'eslint-plugin-react';
import reactHooks from 'eslint-plugin-react-hooks';
import prettier from 'eslint-config-prettier';

const PROCESS_MODULES = [
  'child_process',
  'node:child_process',
  'worker_threads',
  'node:worker_threads',
];
const FS_MODULES = ['fs', 'node:fs', 'fs/promises', 'node:fs/promises'];

const processMessage = 'U1 never runs external programs or threads (NFR2.8).';
const fsMessage = 'Inside record-reader, only safe-fs.ts touches the file system (NFR5.1).';
const readerMessage =
  'Use only src/server/record-reader/index.ts from outside the record reader (NFR11.1).';

const asPaths = (names, message) => names.map((name) => ({ name, message }));

// U8 (NFR1.67, NFR11.10): the two export libraries are imported only by
// src/web/u8-reports-analytics/export/render.ts, which the report screen loads with import().
const EXPORT_LIBRARIES = ['html-to-image', 'jspdf'];
const exportLibraryMessage =
  'html-to-image and jspdf are imported only in src/web/u8-reports-analytics/export/render.ts ' +
  '(NFR1.67, NFR11.10).';
const exportLibraryPaths = asPaths(EXPORT_LIBRARIES, exportLibraryMessage);

/** Every server block: no process modules (NFR2.8) and no export library (NFR11.10). */
const serverPaths = () => [...asPaths(PROCESS_MODULES, processMessage), ...exportLibraryPaths];

/** Matches dynamic import('x') and require('x') of the given module names. */
const dynamicLoadSelectors = (names, message) => {
  const pattern = `/^(${names.map((n) => n.replace('/', '\\/')).join('|')})$/`;
  return [
    { selector: `ImportExpression[source.value=${pattern}]`, message },
    { selector: `CallExpression[callee.name='require'][arguments.0.value=${pattern}]`, message },
  ];
};

/** fs functions that create, change or delete files (plus the module objects that carry them). */
const FS_WRITE_NAMES = [
  'default',
  'promises',
  'appendFile',
  'appendFileSync',
  'chmod',
  'chmodSync',
  'chown',
  'chownSync',
  'copyFile',
  'copyFileSync',
  'cp',
  'cpSync',
  'createWriteStream',
  'link',
  'linkSync',
  'mkdir',
  'mkdirSync',
  'mkdtemp',
  'mkdtempSync',
  'open',
  'openSync',
  'rename',
  'renameSync',
  'rm',
  'rmSync',
  'rmdir',
  'rmdirSync',
  'symlink',
  'symlinkSync',
  'truncate',
  'truncateSync',
  'unlink',
  'unlinkSync',
  'utimes',
  'utimesSync',
  'writeFile',
  'writeFileSync',
  'write',
  'writeSync',
];
const fsWriteMessage =
  'Only src/server/app-settings/ and src/server/source-registry/git/ may write files (NFR5.2).';
const fsWriteRestrictions = (allowed = []) =>
  FS_MODULES.map((name) => ({
    name,
    importNames: FS_WRITE_NAMES.filter((n) => !allowed.includes(n)),
    message: fsWriteMessage,
  }));

const recordReaderInternals = {
  group: ['**/record-reader/*', '!**/record-reader/index.ts', '!**/record-reader/index.js'],
  message: readerMessage,
};

// U31 (nfr-design/security-design.md section 2, B1, NFR11.311): the record reader reads records
// only - it never imports the app settings, the re-read manager or the snapshot (large file
// allowances and cached cursors come in as read options).
const readerUpstream = {
  group: [
    '**/app-settings',
    '**/app-settings/**',
    '**/reread',
    '**/reread/**',
    '**/snapshot',
    '**/snapshot/**',
  ],
  message:
    'record-reader reads records only; it does not import app-settings, reread or snapshot (U31 NFR11.311).',
};

const movedOrgDirectory = {
  group: ['**/org-directory', '**/org-directory/**'],
  message: 'The hierarchy code moved to src/server/u3-hierarchy-people/ (BR24.1).',
};

const u3Internals = {
  group: [
    '**/u3-hierarchy-people/**',
    '!**/u3-hierarchy-people/directory.ts',
    '!**/u3-hierarchy-people/directory.js',
  ],
  message: 'Other units use only src/server/u3-hierarchy-people/directory.ts (C11, BR25.1).',
};

const regExpMessage = 'Search and filters never build a RegExp at run time (NFR2.19).';
const runtimeRegExpSelectors = [
  { selector: "NewExpression[callee.name='RegExp']", message: regExpMessage },
  { selector: "CallExpression[callee.name='RegExp']", message: regExpMessage },
];

// U4 (reliability-design.md NFR11.5, NFR6.33; tech-stack-decisions.md boundary rules).
const timeRulesInternals = {
  group: ['**/time-rules/*', '!**/time-rules/index.ts', '!**/time-rules/index.js'],
  message: 'Use only src/shared/time-rules/index.ts (C12, NFR11.5).',
};
const MARKDOWN_MODULES = ['react-markdown', 'remark-gfm'];
const markdownMessage =
  'The markdown packages are imported only in src/web/u4-decisions-time/markdown/ (NFR2.28).';
const markdownFolderStatic = {
  // Relative imports name the folder only ('../markdown/x.tsx'); no other web folder is
  // called markdown.
  group: ['**/markdown/*'],
  allowTypeImports: true,
  message: 'The markdown viewer is loaded only with a dynamic import() (NFR9.11).',
};
const webServerImports = {
  group: ['**/server/**'],
  message: 'The web UI imports only from src/shared.',
};
const clockMessage = 'Time rules never read the clock; the caller passes now (NFR6.33).';
const clockSelectorsWith = (message) => [
  {
    selector: "CallExpression[callee.object.name='Date'][callee.property.name='now']",
    message,
  },
  { selector: "NewExpression[callee.name='Date'][arguments.length=0]", message },
];
const clockSelectors = clockSelectorsWith(clockMessage);
/** U31 B2: performance.now() and other performance members are a clock too. */
const performanceSelector = (message) => ({
  selector: "MemberExpression[object.name='performance']",
  message,
});

// U5 (nfr-design/logical-components.md boundary rules, security-design.md NFR5.7, NFR11.7).
const NET_MODULES = [
  'http',
  'node:http',
  'https',
  'node:https',
  'net',
  'node:net',
  'dgram',
  'node:dgram',
  'tls',
  'node:tls',
  'dns',
  'node:dns',
  'dns/promises',
  'node:dns/promises',
  'undici',
  'isomorphic-git',
];
const u5ReadOnlyMessage =
  'U5 reads the snapshot object only: no file system and no network (NFR5.7).';
const u5Internals = {
  // Relative imports name the folder only ('../u5-cost/register.ts').
  group: ['**/u5-cost/**', '!**/u5-cost/index.ts', '!**/u5-cost/index.js'],
  message: 'Other units use only src/server/u5-cost/index.ts (costSummary, BR43.1, NFR11.7).',
};
const u5Whole = {
  // U1-U3 are below U5 in the unit order: no U5 file at all, index.ts included (no cycle).
  group: ['**/u5-cost', '**/u5-cost/**'],
  message: 'U1-U3 never import U5 (the units depend on earlier units only, NFR11.7).',
};
const u5ServerInternals = {
  group: ['**/server/u5-cost/**', '!**/server/u5-cost/index.ts', '!**/server/u5-cost/index.js'],
  message: 'Other units use only src/server/u5-cost/index.ts (costSummary, BR43.1, NFR11.7).',
};
const u5Globals = ['fetch', 'XMLHttpRequest', 'WebSocket'].map((name) => ({
  name,
  message: u5ReadOnlyMessage,
}));
const u5Syntax = [
  ...dynamicLoadSelectors(PROCESS_MODULES, processMessage),
  ...dynamicLoadSelectors([...FS_MODULES, ...NET_MODULES], u5ReadOnlyMessage),
  ...runtimeRegExpSelectors,
];
const u5ClockSelectors = clockSelectorsWith(
  'The cost ledger never reads the clock; src/server/u5-cost/index.ts passes now (NFR8.5).',
);

// U6 (nfr-design/logical-components.md boundary rules, security-design.md NFR5.8, NFR2.34,
// reliability-design.md NFR11.8).
const u6ReadOnlyMessage =
  'U6 reads the snapshot and writes only through the U2 section window: no process, no ' +
  'file writes and no network (NFR5.8).';
const u6Whole = {
  // U1-U5 are below U6 in the unit order: no U6 file at all, index.ts included (no cycle).
  group: ['**/u6-governance', '**/u6-governance/**'],
  message: 'U1-U5 never import U6 (the units depend on earlier units only, NFR11.8).',
};
const u6ServerWhole = {
  group: ['**/server/u6-governance', '**/server/u6-governance/**'],
  message: 'The web UI never imports the U6 server (NFR11.8).',
};
const u6Internals = {
  group: ['**/u6-governance/**', '!**/u6-governance/index.ts', '!**/u6-governance/index.js'],
  message: 'Other units use only src/server/u6-governance/index.ts (BR53.1, NFR11.8).',
};
const u6Globals = ['fetch', 'XMLHttpRequest', 'WebSocket'].map((name) => ({
  name,
  message: u6ReadOnlyMessage,
}));
const u6Syntax = [
  ...dynamicLoadSelectors(PROCESS_MODULES, processMessage),
  ...dynamicLoadSelectors([...FS_MODULES, ...NET_MODULES], u6ReadOnlyMessage),
  ...runtimeRegExpSelectors,
];
const u6ClockSelectors = clockSelectorsWith(
  'The U6 rules never read the clock; src/server/u6-governance/index.ts passes now (NFR8.6).',
);

// U7 (nfr-design/logical-components.md boundary rules, security-design.md NFR5.9, BR60.1).
const u7ReadOnlyMessage =
  'U7 reads the snapshot and the demo/ files only: no process, no file writes and no ' +
  'network (NFR5.9).';
const u7Whole = {
  // U1-U6 are below U7 in the unit order: no U7 file at all (no cycle). main.ts is outside
  // the unit folders and registers U7.
  group: ['**/u7-demo', '**/u7-demo/**'],
  message: 'U1-U6 never import U7 (the units depend on earlier units only, BR60.1).',
};
const u4Internals = {
  group: [
    '**/u4-decisions-time/**',
    '!**/u4-decisions-time/index.ts',
    '!**/u4-decisions-time/index.js',
  ],
  message: 'U7 uses only src/server/u4-decisions-time/index.ts (BR60.1).',
};
const u7Globals = ['fetch', 'XMLHttpRequest', 'WebSocket'].map((name) => ({
  name,
  message: u7ReadOnlyMessage,
}));
const u7Syntax = [
  ...dynamicLoadSelectors(PROCESS_MODULES, processMessage),
  ...dynamicLoadSelectors([...FS_MODULES, ...NET_MODULES], u7ReadOnlyMessage),
  ...runtimeRegExpSelectors,
];

// U8 (nfr-design/security-design.md NFR5.10, reliability-design.md NFR11.10).
const u8ReadOnlyMessage =
  'U8 reads the snapshot and the U3-U7 doors only: no process, no file system and no ' +
  'network (NFR5.10).';
const u8Whole = {
  // U1-U7 are below U8 in the unit order: no U8 file at all (no cycle). main.ts is outside
  // the unit folders and registers U8.
  group: ['**/u8-reports-analytics', '**/u8-reports-analytics/**'],
  message: 'U1-U7 never import U8 (the units depend on earlier units only, NFR11.10).',
};
const u8ServerWhole = {
  group: ['**/server/u8-reports-analytics', '**/server/u8-reports-analytics/**'],
  message: 'The web UI never imports the U8 server (NFR11.10).',
};
const u8U4Door = {
  group: [
    '**/u4-decisions-time/**',
    '!**/u4-decisions-time/index.ts',
    '!**/u4-decisions-time/index.js',
  ],
  message: 'U8 uses only src/server/u4-decisions-time/index.ts (NFR11.10).',
};
const u8U7Door = {
  group: ['**/u7-demo/**', '!**/u7-demo/index.ts', '!**/u7-demo/index.js'],
  message: 'U8 uses only src/server/u7-demo/index.ts (NFR11.10).',
};
const u8Globals = ['fetch', 'XMLHttpRequest', 'WebSocket'].map((name) => ({
  name,
  message: u8ReadOnlyMessage,
}));
const u8Syntax = [
  ...dynamicLoadSelectors(PROCESS_MODULES, processMessage),
  ...dynamicLoadSelectors([...FS_MODULES, ...NET_MODULES], u8ReadOnlyMessage),
  ...runtimeRegExpSelectors,
];
// U23 (nfr-design/security-design.md "품질 게이트", NFR11.231): the derived value metrics read
// the snapshot and the earlier units' doors only - U3 directory.ts and the index.ts of U4, U5,
// U8 and U9 - and write nothing of their own (the baseline goes through the U2 section window).
// Three directions, as the existing unit rules do it: this folder -> earlier doors only,
// earlier units -> no file of this folder (no cycle), and the web UI -> no file of this folder.
const u10ReadOnlyMessage =
  "U23 reads the snapshot and the earlier units' doors only: no process, no file writes and " +
  'no network (NFR5.231).';
const u8Internals = {
  group: [
    '**/u8-reports-analytics/**',
    '!**/u8-reports-analytics/index.ts',
    '!**/u8-reports-analytics/index.js',
  ],
  message: 'U23 uses only src/server/u8-reports-analytics/index.ts (C44, NFR11.231).',
};
const u9Internals = {
  group: ['**/u9-traceability/**', '!**/u9-traceability/index.ts', '!**/u9-traceability/index.js'],
  message: 'U23 uses only src/server/u9-traceability/index.ts (C44, NFR11.231).',
};
const u10Whole = {
  // U1-U9 are below U23 in the unit order: no file of it at all, index.ts included (no cycle).
  group: ['**/u10-value-insights', '**/u10-value-insights/**'],
  message: 'U1-U9 never import U23 (the units depend on earlier units only, NFR11.231).',
};
const u10ServerWhole = {
  group: ['**/server/u10-value-insights', '**/server/u10-value-insights/**'],
  message: 'The web UI never imports the U23 server (NFR11.231).',
};
const u10Globals = ['fetch', 'XMLHttpRequest', 'WebSocket'].map((name) => ({
  name,
  message: u10ReadOnlyMessage,
}));
const u10Syntax = [
  ...dynamicLoadSelectors(PROCESS_MODULES, processMessage),
  ...dynamicLoadSelectors([...FS_MODULES, ...NET_MODULES], u10ReadOnlyMessage),
  ...runtimeRegExpSelectors,
];
const u10PureMessage =
  'The U23 value calculations are pure: no clock and no file system; ' +
  'src/server/u10-value-insights/index.ts passes now (NFR11.231).';

// U32 (nfr-design/security-design.md section 2, SC-7, NFR2.326, NFR11.321): the server folder
// src/server/u11-briefing/ reaches the earlier units only through their doors (U3 directory.ts,
// U4, U5, U8 and U9 index.ts; no U6 or U7 file - main.ts passes the U7 sample instant), reads
// records through nothing, imports no process, file system or network module and builds no
// RegExp at run time; its pure anomalies/detect.ts never reads the clock. U1-U10 import no file
// of it, and the web UI imports no file of it. The screens src/web/u11-briefing/ reach the slot
// owners only through registered places (C59, ADR-007), so no other web file imports them.
const u11Whole = {
  // U1-U10 are below u11-briefing in the unit order: no file of it at all (no cycle).
  group: ['**/u11-briefing', '**/u11-briefing/**'],
  message: 'U1-U10 never import u11-briefing (the units depend on earlier units only, NFR11.321).',
};
const u11ServerWhole = {
  group: ['**/server/u11-briefing', '**/server/u11-briefing/**'],
  message: 'The web UI never imports the u11-briefing server (NFR11.321).',
};
const u11WebWhole = {
  group: ['**/u11-briefing', '**/u11-briefing/**'],
  message:
    'No web file imports the u11-briefing screens; the slot owners get them through registered ' +
    'places (C59, ADR-007, NFR11.321).',
};
const u11ScreenBoundary = {
  group: ['**/u[0-9]*-*/**', '!**/u11-briefing/**', '!**/u3-hierarchy-people/slots.tsx'],
  message:
    'The u11-briefing screens import only the app shell, VisualKit, the api client, the shared ' +
    'contracts and the U3 slot helpers (NFR11.321).',
};
const u11ReadOnlyMessage =
  "u11-briefing reads the snapshot and the earlier units' doors only: no process, no file " +
  'system and no network (NFR2.326).';
const u11Globals = ['fetch', 'XMLHttpRequest', 'WebSocket'].map((name) => ({
  name,
  message: u11ReadOnlyMessage,
}));
const u11Syntax = [
  ...dynamicLoadSelectors(PROCESS_MODULES, processMessage),
  ...dynamicLoadSelectors([...FS_MODULES, ...NET_MODULES], u11ReadOnlyMessage),
  ...runtimeRegExpSelectors,
];
// U31 (security-design.md section 2, B2, NFR9.311): the five pure files take no file system or
// network module; the clock selectors keep the time rules' message (the callers pass now).
const u31PureMessage = 'U31 pure files take no fs or network imports (NFR9.311).';
const u31PurePaths = [...FS_MODULES, ...NET_MODULES].map((name) => ({
  name,
  message: u31PureMessage,
}));
const u11PureMessage =
  'The u11-briefing anomaly judgement is pure: no clock and no file system; ' +
  'src/server/u11-briefing/anomalies/service.ts passes the reference instant (AC1.5.2).';
const u11PureSelectors = [
  ...clockSelectorsWith(u11PureMessage),
  { selector: "MemberExpression[object.name='performance']", message: u11PureMessage },
];
// U33 (nfr-design/security-design.md section 2, BR331.7, BR333.4): the five pure briefing files.
const u33PureMessage =
  'briefing calculations are pure: no clock and no file system; the service passes asOfHour ' +
  '(BR331.7, BR333.4)';
const u33PureSelectors = [
  ...clockSelectorsWith(u33PureMessage),
  { selector: "MemberExpression[object.name='performance']", message: u33PureMessage },
];
// U43 (security-design.md SD-4, C62): the glossary files are values only - no clock or
// performance, no process, no network global and no node: module. One message for the block
// (the globals reuse asPaths, which gives the same { name, message } shape).
const glossaryPureMessage =
  'src/shared/glossary is values only: no clock, no process, no network and no node: module (C62).';
const glossaryNodeModules = { group: ['node:*'], message: glossaryPureMessage };
const glossaryGlobals = asPaths(
  ['process', 'fetch', 'XMLHttpRequest', 'WebSocket'],
  glossaryPureMessage,
);
const glossaryPureSelectors = [
  ...clockSelectorsWith(glossaryPureMessage),
  performanceSelector(glossaryPureMessage),
];
// U43 (security-design.md SD-4, BR436.3): in the web UI only the lazy glossary-text.tsx imports
// the glossary table (its own `glossary` chunk); every other web file may import its types only.
// Code review Minor 2: a static import of glossary-text.tsx itself (a re-export from
// visual/index.ts, or the anomalies / briefing chunks) is blocked too, with the same message, so
// the table cannot ride into a chunk that stays under its own limit; GlossaryPopover's import()
// and its `typeof import()` type are not imports this rule sees.
const glossaryWebStatic = {
  group: [
    '**/shared/glossary',
    '**/shared/glossary/**',
    '**/glossary-text',
    '**/glossary-text.tsx',
  ],
  allowTypeImports: true,
  message:
    'Only src/web/app-shell/visual/glossary-text.tsx imports the glossary table, through ' +
    "GlossaryPopover's import(); other web files take its types only (BR436.3).",
};
// U34 (nfr-design/logical-components.md section 2): privacy.ts joins the list (six files); the
// same message, so the boundary message count stays. U35 (logical-components.md LC-3, LC-5, LC-6,
// LC-7): the request body, the prices, the result codes and the settings rules join (ten files),
// with the same message again. U36 (security-design.md SD-7, logical-components.md LC-1, LC-2,
// LC-3, LC-6): the consent rules, the count window, the sample file and the mode join (fourteen
// files), with the same message again.
const BRIEFING_PURE_FILES = [
  'fact-pack',
  'numbers',
  'verify',
  'key',
  'cache-codec',
  'privacy',
  'wire-request',
  'model-prices',
  'gateway-errors',
  'settings-rules',
  'consent-rules',
  'usage-window',
  'sample-briefings',
  'mode',
  // U44 (security-design.md SD-6): the shared fact drafts and the organization layers.
  'fact-drafts',
  'org-pack',
  // U45 (security-design.md SD-6): the diff of the previous briefing.
  'diff',
].map((name) => `src/server/u11-briefing/briefing/${name}.ts`);

/** The u11-briefing server import rule (one function, so the Bedrock exception block matches). */
const u11ServerImportRule = () => [
  'error',
  {
    paths: [
      ...serverPaths(),
      ...fsWriteRestrictions(),
      ...asPaths(FS_MODULES, u11ReadOnlyMessage),
      ...asPaths(NET_MODULES, u11ReadOnlyMessage),
    ],
    patterns: [
      recordReaderInternals,
      movedOrgDirectory,
      u3Internals,
      timeRulesInternals,
      u4Internals,
      u5Internals,
      u6Whole,
      u7Whole,
      u8Internals,
      u9Internals,
      u10Whole,
    ],
  },
];
/** The u11-briefing server syntax rule (shared with the Bedrock exception block). */
const u11ServerSyntaxRule = () => ['error', ...u11Syntax];

// U33 (security-design.md section 2, SC-8, NFR2.338, NFR11.331; BR337.3): the Bedrock client
// packages are imported by src/server/u11-briefing/briefing/bedrock-client.ts only (U35 makes
// it) - statically, with import() or with require, sub-paths included. A base block gives both
// rules to every .ts / .tsx file, withBedrockBoundary adds the same group and selectors to every
// later block that sets either rule (flat config replaces a list), and the exception block at
// the end gives the client file the u11 server rules without them.
// U35 (rules.md BR351.1, logical-components.md LC-16): the profile provider package is part of the
// one server-only dependency, so it joins the list (same message).
const BEDROCK_MODULES = [
  '@aws-sdk/client-bedrock-runtime',
  '@anthropic-ai/bedrock-sdk',
  '@aws-sdk/credential-provider-ini',
];
const bedrockMessage =
  'Bedrock client packages are imported only in src/server/u11-briefing/briefing/bedrock-client.ts ' +
  '(BR337.3, NFR11.331).';
const BEDROCK_CLIENT_FILE = 'src/server/u11-briefing/briefing/bedrock-client.ts';
const bedrockPattern = {
  group: BEDROCK_MODULES.flatMap((name) => [name, `${name}/**`]),
  message: bedrockMessage,
};
const bedrockSelectors = (() => {
  const pattern = `/^(${BEDROCK_MODULES.map((n) => n.replace('/', '\\/')).join('|')})(\\/.*)?$/`;
  const message = bedrockMessage;
  return [
    { selector: `ImportExpression[source.value=${pattern}]`, message },
    { selector: `CallExpression[callee.name='require'][arguments.0.value=${pattern}]`, message },
  ];
})();

// U35 (performance-design.md section 4, logical-components.md LC-2): outside the tests the real
// client file is never imported statically - real-port.ts loads it with the import() main.ts
// passes, so the Bedrock packages are read on the first real call only. Added to every block of
// src/ files that sets the import rule (the tests' blocks keep their static imports).
const bedrockClientStatic = {
  regex: '(^|/)bedrock-client(\\.ts)?$',
  message:
    'bedrock-client.ts loads only through the import() main.ts passes to real-port.ts; no static ' +
    'import outside the tests (U35 LC-2, NFR8.352).',
};

/** Adds the Bedrock boundary to one rule value ('error' lists; 'off' becomes the boundary only). */
function withBedrock(ruleName, value, sourceOnly = false) {
  const added = sourceOnly ? [bedrockPattern, bedrockClientStatic] : [bedrockPattern];
  if (value === 'off' || value === 0) {
    return ruleName === 'no-restricted-imports'
      ? ['error', { patterns: added }]
      : ['error', ...bedrockSelectors];
  }
  if (!Array.isArray(value)) return value;
  const [level, ...rest] = value;
  if (ruleName === 'no-restricted-syntax') {
    return rest.includes(bedrockSelectors[0]) ? value : [level, ...rest, ...bedrockSelectors];
  }
  const options = rest[0] ?? {};
  const patterns = options.patterns ?? [];
  const missing = added.filter((p) => !patterns.includes(p));
  if (missing.length === 0) return value;
  return [level, { ...options, patterns: [...patterns, ...missing] }, ...rest.slice(1)];
}

/** Every block that sets either rule gets the boundary too, except the client's own block. */
function withBedrockBoundary(blocks, exception) {
  const isException = (block) =>
    block === exception || (block.files?.length === 1 && block.files[0] === exception.files[0]);
  // U35: a block of src/ files only (never a test file) also bans the static client import.
  const isSourceOnly = (block) =>
    Array.isArray(block.files) && block.files.every((f) => f.startsWith('src/'));
  return blocks.map((block) => {
    if (isException(block) || block.rules === undefined) return block;
    const rules = { ...block.rules };
    let changed = false;
    for (const name of ['no-restricted-imports', 'no-restricted-syntax']) {
      if (rules[name] === undefined) continue;
      rules[name] = withBedrock(name, rules[name], isSourceOnly(block));
      changed = true;
    }
    return changed ? { ...block, rules } : block;
  });
}

// U10 (nfr-design/security-design.md section 2, BR83.2, NFR2.2, NFR11.1): VisualKit reads only
// the app shell's messages and context; no router, registry, layout, data requests or other
// unit screens. The web block's lists are repeated as the same constants (flat config replaces
// an earlier block's list for the same file).
const WEB_RESTRICTED_PATHS = [...asPaths(MARKDOWN_MODULES, markdownMessage), ...exportLibraryPaths];
// U24 (nfr-design/security-design.md "품질 게이트", NFR11.241, ADR-002, BR228.2): the value
// screens src/web/u10-value-insights/ reach the dashboard and the intent detail only through
// registered places (C42), so no web file imports that folder - except the folder itself and
// web-u2, which places the baseline settings section directly (the exception blocks below).
const u10WebWhole = {
  group: ['**/u10-value-insights', '**/u10-value-insights/**'],
  message:
    'Only web-u2 places a U10 value screen directly; the dashboard and the intent detail get ' +
    'them through registered places (C42, ADR-002, NFR11.241).',
};
// U24 (NFR11.241): the value screens themselves import no other unit screen file - only the app
// shell, VisualKit, the api client, the shared contracts and the U3 slot helpers.
// Files inside unit folders only (gitignore rules: a file can be re-included only when its
// folder itself is not excluded, so the folder form is left out for the slots.tsx exception).
const u10ScreenBoundary = {
  group: ['**/u[0-9]*-*/**', '!**/u10-value-insights/**', '!**/u3-hierarchy-people/slots.tsx'],
  message:
    'The U10 value screens import only the app shell, VisualKit, the api client, the shared ' +
    'contracts and the U3 slot helpers (NFR11.241).',
};
// U31 (security-design.md section 2, B3, NFR8.311): the read settings and the reading rows load
// only through read-settings/load.ts's import(); no web file imports the folder's other files
// statically (relative imports inside the folder name no folder, so they pass).
const readSettingsStatic = {
  group: ['**/read-settings/*', '!**/read-settings/load.ts'],
  message: 'Load u2 read-settings only through its lazy loader (U31 NFR8.311).',
};
const WEB_RESTRICTED_PATTERNS = [
  readSettingsStatic,
  webServerImports,
  timeRulesInternals,
  markdownFolderStatic,
  u5ServerInternals,
  u6ServerWhole,
  u7Whole,
  u8Whole,
  u8ServerWhole,
  u10ServerWhole,
  u10WebWhole,
  u11ServerWhole,
  u11WebWhole,
  glossaryWebStatic,
];
/** U43: the web rules without the glossary ban, for glossary-text.tsx (the exception block). */
const WEB_PATTERNS_WITH_GLOSSARY = WEB_RESTRICTED_PATTERNS.filter((p) => p !== glossaryWebStatic);
/** The web rules without the U24 folder ban: for that folder itself and for web-u2. */
const WEB_PATTERNS_WITH_U10 = WEB_RESTRICTED_PATTERNS.filter((p) => p !== u10WebWhole);
// U35 (rules.md BR357.3, ADR-007, domain-design review R-03): web-u2 places the briefing settings
// part through its one door file, settings/boundary.tsx; every other u11-briefing file stays out.
// A regex, not a group: a gitignore group cannot re-include a file under an excluded folder.
const u11WebFromU2 = {
  regex: '(^|/)u11-briefing(/(?!settings/boundary\\.tsx$).*)?$',
  message:
    'web-u2 imports only src/web/u11-briefing/settings/boundary.tsx of the briefing screens ' +
    '(BR357.3, ADR-007).',
};
/** U35: the web-u2 list - the U24 exception, and the briefing ban with its one door open. */
const WEB_PATTERNS_FOR_U2 = WEB_PATTERNS_WITH_U10.map((p) =>
  p === u11WebWhole ? u11WebFromU2 : p,
);
/** U32: the web rules without the u11-briefing screen ban, for that folder itself. */
const WEB_PATTERNS_WITH_U11 = WEB_RESTRICTED_PATTERNS.filter((p) => p !== u11WebWhole);
const visualKitMessage =
  'VisualKit reads only ../messages.ts and ../shell-context.tsx of the app shell: no router, ' +
  'registry, layout, data requests or unit screens (BR83.2, NFR11.1).';
const visualKitBoundary = {
  group: [
    '**/router.ts',
    '**/router',
    '**/registry.ts',
    '**/registry',
    '**/ShellLayout.tsx',
    '**/ShellLayout',
    '**/api',
    '**/api/**',
    '**/u[0-9]*-*',
    '**/u[0-9]*-*/**',
  ],
  message: visualKitMessage,
};
// U11 (nfr-design/security-design.md section 7, NFR11.11): the U4 screens (the intent detail)
// show the cost and the trace only through number slots (C26), so they import no U5, U6 or U9
// screen file. The web block's lists are repeated as the same constants.
const u4ScreenBoundary = {
  group: [
    '**/u5-cost',
    '**/u5-cost/**',
    '**/u6-governance',
    '**/u6-governance/**',
    '**/u9-traceability',
    '**/u9-traceability/**',
  ],
  message:
    'The U4 screens import no U5, U6 or U9 screen: cost, versions, documents and trace come ' +
    'through number slots registered by those units (C26, NFR11.11).',
};
const visualKitGlobals = ['fetch', 'XMLHttpRequest', 'WebSocket'].map((name) => ({
  name,
  message: 'VisualKit never requests data; screens pass it props (NFR2.2).',
}));

const u8ClockSelectors = clockSelectorsWith(
  'The U8 calculations never read the clock; src/server/u8-reports-analytics/index.ts passes ' +
    'now (NFR6.64).',
);

// U9 (nfr-design/security-design.md section 5, NFR5.31, NFR11.31): the trace server reads the
// records only through src/server/record-reader/index.ts (readIntentTrace, createSafeFs), the
// hierarchy only through U3's directory.ts, and no U4-U8 server file; no process, no file
// writes and no network. Its chain/ is a pure calculation: no clock and no file system.
const u9ReadOnlyMessage =
  'U9 reads records only through the record reader: no process, no file writes and no network ' +
  '(NFR5.31).';
const u9OtherUnits = {
  group: [
    '**/u4-decisions-time',
    '**/u4-decisions-time/**',
    '**/u5-cost',
    '**/u5-cost/**',
    '**/u6-governance',
    '**/u6-governance/**',
    '**/u7-demo',
    '**/u7-demo/**',
    '**/u8-reports-analytics',
    '**/u8-reports-analytics/**',
  ],
  message: 'The U9 server imports no U4-U8 server file (NFR11.31).',
};
const u9Globals = ['fetch', 'XMLHttpRequest', 'WebSocket'].map((name) => ({
  name,
  message: u9ReadOnlyMessage,
}));
const u9Syntax = [
  ...dynamicLoadSelectors(PROCESS_MODULES, processMessage),
  ...dynamicLoadSelectors([...FS_MODULES, ...NET_MODULES], u9ReadOnlyMessage),
  ...runtimeRegExpSelectors,
];
const u9ChainMessage =
  'The U9 chain is a pure calculation: no clock and no file system; ' +
  'src/server/u9-traceability/index.ts reads and passes the records (NFR11.31).';
// U9 screens (security-design.md section 5, NFR11.31): no other unit's screen file; the trace
// tab and summary line reach the intent detail through number slots (C26).
const u9ScreenBoundary = {
  group: ['**/u[0-9]*-*', '**/u[0-9]*-*/**', '!**/u9-traceability', '!**/u9-traceability/**'],
  message:
    'The U9 screens import no other unit screen file: they fill number slots and use the app ' +
    'shell, VisualKit and the api client only (NFR11.31).',
};
// U13 (security-design.md section 4, NFR11.41): the report charts import no U5 screen file.
// The U5 cost charts are already kept from U8 screens by u8Whole in the web rules.
const u13ReportChartsBoundary = {
  group: ['**/u5-cost', '**/u5-cost/**'],
  message:
    'The U13 report charts import no U5 screen file: the cost charts are U5 screens of their ' +
    'own lazy chunk (NFR11.41).',
};

// U14 (security-design.md section 4, NFR9.52): the pure title and intent list functions run in
// the node test project; they never import React, React DOM or Cloudscape.
const U14_DOM_MODULES = ['react', 'react-dom', 'react/jsx-runtime', 'react-dom/client'];
const u14PureMessage =
  'title.ts and list-model.ts are pure functions tested in node: no React, React DOM or ' +
  'Cloudscape (NFR9.52).';
const u14PureBoundary = {
  group: ['@cloudscape-design/*', '@cloudscape-design/**', 'react-dom/*'],
  message: u14PureMessage,
};

/** U33: the one file that may import the Bedrock packages (U35) - the u11 server rules without them. */
const bedrockException = {
  files: [BEDROCK_CLIENT_FILE],
  rules: {
    'no-restricted-imports': u11ServerImportRule(),
    'no-restricted-syntax': u11ServerSyntaxRule(),
  },
};

const blocks = tseslint.config(
  {
    ignores: [
      'node_modules/',
      'dist/',
      'coverage/',
      'playwright-report/',
      'test-results/',
      '.claude/',
      'aidlc/',
      'demo/',
    ],
  },
  ...tseslint.configs.recommended,
  {
    files: ['**/*.{ts,tsx}'],
    plugins: { react, 'react-hooks': reactHooks },
    settings: { react: { version: 'detect' } },
    rules: {
      ...react.configs.recommended.rules,
      ...react.configs['jsx-runtime'].rules,
      ...reactHooks.configs.recommended.rules,
      'react/no-danger': 'error',
      'react/prop-types': 'off',
      '@typescript-eslint/no-unused-vars': [
        'error',
        { argsIgnorePattern: '^_', ignoreRestSiblings: true },
      ],
    },
  },
  {
    // U33 (SC-8): the Bedrock base block - every .ts / .tsx file no later block sets these two
    // rules for (src/shared, tests, ...) keeps the Bedrock boundary from here.
    files: ['**/*.{ts,tsx}'],
    rules: {
      'no-restricted-imports': ['error', { patterns: [bedrockPattern] }],
      'no-restricted-syntax': ['error', ...bedrockSelectors],
    },
  },
  {
    // Every server file outside the record reader and the two writing folders.
    files: ['src/server/**/*.ts'],
    ignores: [
      'src/server/record-reader/**',
      'src/server/app-settings/**',
      'src/server/source-registry/git/**',
    ],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          paths: [...serverPaths(), ...fsWriteRestrictions()],
          patterns: [recordReaderInternals, movedOrgDirectory, timeRulesInternals],
        },
      ],
      'no-restricted-syntax': ['error', ...dynamicLoadSelectors(PROCESS_MODULES, processMessage)],
    },
  },
  {
    // U1-U3 server folders: the generic restrictions again (flat config replaces the list),
    // plus no import of any U5 file (NFR11.7; index.ts too, so U5 -> U3 stays one-way).
    files: [
      'src/server/u1-walking-skeleton/**/*.ts',
      'src/server/u2-ingestion/**/*.ts',
      'src/server/u3-hierarchy-people/**/*.ts',
    ],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          paths: [...serverPaths(), ...fsWriteRestrictions()],
          patterns: [
            recordReaderInternals,
            movedOrgDirectory,
            timeRulesInternals,
            u5Whole,
            u6Whole,
            u7Whole,
            u8Whole,
            u10Whole,
            u11Whole,
          ],
        },
      ],
    },
  },
  {
    // U3: same restrictions, plus no RegExp built at run time (NFR2.19).
    files: ['src/server/u3-hierarchy-people/**/*.ts'],
    rules: {
      'no-restricted-syntax': [
        'error',
        ...dynamicLoadSelectors(PROCESS_MODULES, processMessage),
        ...runtimeRegExpSelectors,
      ],
    },
  },
  {
    // U4-U8 server folders: the generic restrictions plus the C11 door into U3 (BR25.1).
    // U5: the other unit folders reach U5 only through its index.ts (NFR11.7); U5's own
    // block below replaces this list for its files.
    files: ['src/server/u[4-8]-*/**/*.ts'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          paths: [...serverPaths(), ...fsWriteRestrictions()],
          patterns: [
            recordReaderInternals,
            movedOrgDirectory,
            u3Internals,
            timeRulesInternals,
            u5Internals,
            u6Internals,
            u10Whole,
            u11Whole,
          ],
        },
      ],
    },
  },
  {
    // U4 server: the processes rule of the generic block, plus no RegExp built at run time
    // (NFR2.26; search uses includes on normalized text only). U6: the U4-U8 import list again
    // (flat config replaces it) with no U6 file at all (NFR11.8).
    files: ['src/server/u4-decisions-time/**/*.ts'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          paths: [...serverPaths(), ...fsWriteRestrictions()],
          patterns: [
            recordReaderInternals,
            movedOrgDirectory,
            u3Internals,
            timeRulesInternals,
            u5Internals,
            u6Whole,
            u7Whole,
            u8Whole,
            u10Whole,
            u11Whole,
          ],
        },
      ],
      'no-restricted-syntax': [
        'error',
        ...dynamicLoadSelectors(PROCESS_MODULES, processMessage),
        ...runtimeRegExpSelectors,
      ],
    },
  },
  {
    // U5 server (NFR5.7, NFR2.29): the U4 restriction list again (flat config replaces it),
    // plus no file system or network module, no fetch / XMLHttpRequest / WebSocket, and no
    // RegExp built at run time (the one cost pattern is a literal in ledger/money.ts).
    files: ['src/server/u5-cost/**/*.ts'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          paths: [
            ...serverPaths(),
            ...fsWriteRestrictions(),
            ...asPaths(FS_MODULES, u5ReadOnlyMessage),
            ...asPaths(NET_MODULES, u5ReadOnlyMessage),
          ],
          patterns: [
            recordReaderInternals,
            movedOrgDirectory,
            u3Internals,
            timeRulesInternals,
            u6Whole,
            u7Whole,
            u8Whole,
            u10Whole,
            u11Whole,
          ],
        },
      ],
      'no-restricted-globals': ['error', ...u5Globals],
      'no-restricted-syntax': ['error', ...u5Syntax],
    },
  },
  {
    // U5 cost ledger: the same syntax rules plus no clock (NFR8.5; index.ts passes now).
    files: ['src/server/u5-cost/ledger/**/*.ts'],
    rules: { 'no-restricted-syntax': ['error', ...u5Syntax, ...u5ClockSelectors] },
  },
  {
    // U6 server (NFR5.8, NFR2.34): the U4-U8 restriction list again (flat config replaces it),
    // plus no network module, no fetch / XMLHttpRequest / WebSocket, no dynamic fs or network
    // load and no RegExp built at run time. Reading fs functions stay allowed (the demo
    // catalog); writes go through the U2 section window only.
    files: ['src/server/u6-governance/**/*.ts'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          paths: [
            ...serverPaths(),
            ...fsWriteRestrictions(),
            ...asPaths(NET_MODULES, u6ReadOnlyMessage),
          ],
          patterns: [
            recordReaderInternals,
            movedOrgDirectory,
            u3Internals,
            timeRulesInternals,
            u5Internals,
            u7Whole,
            u8Whole,
            u10Whole,
            u11Whole,
          ],
        },
      ],
      'no-restricted-globals': ['error', ...u6Globals],
      'no-restricted-syntax': ['error', ...u6Syntax],
    },
  },
  {
    // U6 rules and the U16 adoption judgement: the same syntax rules plus no clock (NFR8.6;
    // index.ts passes now). U16 (infrastructure-specification.md review M1): adoption/ is a
    // total pure function outside rules/**, so the clock ban is extended to it by path.
    files: ['src/server/u6-governance/rules/**/*.ts', 'src/server/u6-governance/adoption/**/*.ts'],
    rules: { 'no-restricted-syntax': ['error', ...u6Syntax, ...u6ClockSelectors] },
  },
  {
    // U7 server (NFR5.9, BR60.1): the U4-U8 restriction list again (flat config replaces it),
    // plus U4 through its index.ts only, no network module, no fetch / XMLHttpRequest /
    // WebSocket, no dynamic fs or network load and no RegExp built at run time. Reading fs
    // functions stay allowed (demo/demo-guide.json); nothing writes.
    files: ['src/server/u7-demo/**/*.ts'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          paths: [
            ...serverPaths(),
            ...fsWriteRestrictions(),
            ...asPaths(NET_MODULES, u7ReadOnlyMessage),
          ],
          patterns: [
            recordReaderInternals,
            movedOrgDirectory,
            u3Internals,
            timeRulesInternals,
            u4Internals,
            u5Internals,
            u6Internals,
            u8Whole,
            u10Whole,
            u11Whole,
          ],
        },
      ],
      'no-restricted-globals': ['error', ...u7Globals],
      'no-restricted-syntax': ['error', ...u7Syntax],
    },
  },
  {
    // U8 server (NFR5.10, NFR11.10): the U4-U8 restriction list again (flat config replaces
    // it), plus U4 and U7 through their index.ts only, no file system or network module at
    // all, no fetch / XMLHttpRequest / WebSocket, no dynamic fs or network load and no RegExp
    // built at run time. The demo guide is read by U7 (loadReportPeriod); U8 reads nothing.
    files: ['src/server/u8-reports-analytics/**/*.ts'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          paths: [
            ...serverPaths(),
            ...fsWriteRestrictions(),
            ...asPaths(FS_MODULES, u8ReadOnlyMessage),
            ...asPaths(NET_MODULES, u8ReadOnlyMessage),
          ],
          patterns: [
            recordReaderInternals,
            movedOrgDirectory,
            u3Internals,
            timeRulesInternals,
            u8U4Door,
            u5Internals,
            u6Internals,
            u8U7Door,
            u10Whole,
            u11Whole,
          ],
        },
      ],
      'no-restricted-globals': ['error', ...u8Globals],
      'no-restricted-syntax': ['error', ...u8Syntax],
    },
  },
  {
    // U8 calculations: the same syntax rules plus no clock (NFR6.64; index.ts passes now).
    files: ['src/server/u8-reports-analytics/calc/**/*.ts'],
    rules: { 'no-restricted-syntax': ['error', ...u8Syntax, ...u8ClockSelectors] },
  },
  {
    // U12 hero numbers (security-design.md section 4, NFR11.21): the pure week and metric
    // calculations never read the clock either; value-metrics/index.ts reads it once and
    // passes now.
    // U13 (security-design.md section 4): trend.ts and activity.ts are pure the same way.
    // U25 (logical-components.md section 1): the new pure hero-delta.ts and good-direction.ts
    // join the same list (hero() passes now; no new rule).
    files: [
      'src/server/u8-reports-analytics/value-metrics/weeks.ts',
      'src/server/u8-reports-analytics/value-metrics/metrics.ts',
      'src/server/u8-reports-analytics/value-metrics/trend.ts',
      'src/server/u8-reports-analytics/value-metrics/activity.ts',
      'src/server/u8-reports-analytics/value-metrics/hero-delta.ts',
      'src/server/u8-reports-analytics/value-metrics/good-direction.ts',
    ],
    rules: { 'no-restricted-syntax': ['error', ...u8Syntax, ...u8ClockSelectors] },
  },
  {
    // U9 server (NFR5.31, NFR11.31): the generic restrictions again (flat config replaces the
    // list), plus the record reader through index.ts only, U3 through directory.ts only, no
    // U4-U8 server file, no network module, no fetch / XMLHttpRequest / WebSocket, no dynamic
    // fs or network load and no RegExp built at run time.
    files: ['src/server/u9-traceability/**/*.ts'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          paths: [
            ...serverPaths(),
            ...fsWriteRestrictions(),
            ...asPaths(NET_MODULES, u9ReadOnlyMessage),
          ],
          patterns: [
            recordReaderInternals,
            movedOrgDirectory,
            u3Internals,
            timeRulesInternals,
            u9OtherUnits,
            u10Whole,
            u11Whole,
          ],
        },
      ],
      'no-restricted-globals': ['error', ...u9Globals],
      'no-restricted-syntax': ['error', ...u9Syntax],
    },
  },
  {
    // U9 chain (NFR11.31): the same list plus no file system module at all and no clock.
    files: ['src/server/u9-traceability/chain/**/*.ts'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          paths: [
            ...serverPaths(),
            ...asPaths(FS_MODULES, u9ChainMessage),
            ...asPaths(NET_MODULES, u9ReadOnlyMessage),
          ],
          patterns: [
            recordReaderInternals,
            movedOrgDirectory,
            u3Internals,
            timeRulesInternals,
            u9OtherUnits,
            u10Whole,
            u11Whole,
          ],
        },
      ],
      'no-restricted-syntax': ['error', ...u9Syntax, ...clockSelectorsWith(u9ChainMessage)],
    },
  },
  {
    // U23 server (NFR5.231, NFR11.231): the generic restrictions again (flat config replaces
    // the list), plus the earlier units through their doors only - U3 directory.ts, U4, U5, U8
    // and U9 index.ts, and no U6 or U7 file at all - no record reader, no file system or
    // network module, no fetch / XMLHttpRequest / WebSocket, no dynamic fs or network load and
    // no RegExp built at run time. The baseline is written through the U2 section window.
    files: ['src/server/u10-value-insights/**/*.ts'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          paths: [
            ...serverPaths(),
            ...fsWriteRestrictions(),
            ...asPaths(FS_MODULES, u10ReadOnlyMessage),
            ...asPaths(NET_MODULES, u10ReadOnlyMessage),
          ],
          patterns: [
            recordReaderInternals,
            movedOrgDirectory,
            u3Internals,
            timeRulesInternals,
            u4Internals,
            u5Internals,
            u6Whole,
            u7Whole,
            u8Internals,
            u9Internals,
            u11Whole,
          ],
        },
      ],
      'no-restricted-globals': ['error', ...u10Globals],
      'no-restricted-syntax': ['error', ...u10Syntax],
    },
  },
  {
    // U32 server (NFR2.326, NFR11.321): the generic restrictions again (flat config replaces the
    // list), plus the earlier units through their doors only - U3 directory.ts, U4, U5, U8 and
    // U9 index.ts, and no U6 or U7 file at all - no record reader internals, no file system or
    // network module, no fetch / XMLHttpRequest / WebSocket, no dynamic fs or network load and
    // no RegExp built at run time. U33: the list comes from u11ServerImportRule() and
    // u11ServerSyntaxRule(), which the Bedrock client's exception block at the end reuses.
    files: ['src/server/u11-briefing/**/*.ts'],
    rules: {
      'no-restricted-imports': u11ServerImportRule(),
      'no-restricted-globals': ['error', ...u11Globals],
      'no-restricted-syntax': u11ServerSyntaxRule(),
    },
  },
  {
    // U32 anomaly judgement (AC1.5.2): the same list plus no clock (the service passes asOf).
    // U43 (security-design.md SD-4): the pure team status joins it with the same message.
    files: [
      'src/server/u11-briefing/anomalies/detect.ts',
      'src/server/u11-briefing/anomalies/space-status.ts',
    ],
    rules: { 'no-restricted-syntax': ['error', ...u11Syntax, ...u11PureSelectors] },
  },
  {
    // U33 briefing calculations (BR331.7, BR333.4): the same list plus no clock (the service
    // passes asOfHour); the u11 server block above still keeps fs and network out.
    files: BRIEFING_PURE_FILES,
    rules: { 'no-restricted-syntax': ['error', ...u11Syntax, ...u33PureSelectors] },
  },
  {
    // U23 value calculations: the same list plus no clock (index.ts passes now, NFR11.231).
    files: [
      'src/server/u10-value-insights/leverage.ts',
      'src/server/u10-value-insights/scale.ts',
      'src/server/u10-value-insights/savings.ts',
      'src/server/u10-value-insights/lead.ts',
      'src/server/u10-value-insights/assurance.ts',
    ],
    rules: {
      'no-restricted-syntax': ['error', ...u10Syntax, ...clockSelectorsWith(u10PureMessage)],
    },
  },
  {
    // U4 time rules (C12): pure functions; the caller passes `now` (NFR6.33).
    files: ['src/shared/time-rules/**/*.ts'],
    rules: { 'no-restricted-syntax': ['error', ...clockSelectors] },
  },
  {
    // U43 glossary (security-design.md SD-4, C62): values only - no clock, no process, no
    // network and no node: module.
    files: ['src/shared/glossary/**/*.ts'],
    rules: {
      'no-restricted-imports': ['error', { patterns: [glossaryNodeModules] }],
      'no-restricted-globals': ['error', ...glossaryGlobals],
      'no-restricted-syntax': ['error', ...glossaryPureSelectors],
    },
  },
  {
    // The app data folder and Git clones: may write files, still no processes or threads.
    files: ['src/server/app-settings/**/*.ts', 'src/server/source-registry/git/**/*.ts'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          paths: serverPaths(),
          patterns: [recordReaderInternals, movedOrgDirectory],
        },
      ],
      'no-restricted-syntax': ['error', ...dynamicLoadSelectors(PROCESS_MODULES, processMessage)],
    },
  },
  {
    // Record reader internals: no process modules, and fs only through safe-fs.ts.
    files: ['src/server/record-reader/**/*.ts'],
    ignores: ['src/server/record-reader/safe-fs.ts'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          paths: [...serverPaths(), ...asPaths(FS_MODULES, fsMessage)],
          // U31 (B1): merged into this block (flat config would replace a second list).
          patterns: [movedOrgDirectory, readerUpstream],
        },
      ],
      'no-restricted-syntax': [
        'error',
        ...dynamicLoadSelectors(PROCESS_MODULES, processMessage),
        ...dynamicLoadSelectors(FS_MODULES, fsMessage),
      ],
    },
  },
  {
    files: ['src/server/record-reader/safe-fs.ts'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          paths: [...serverPaths(), ...fsWriteRestrictions(['open'])],
          // U31 (B1): the same upstream ban.
          patterns: [readerUpstream],
        },
      ],
      'no-restricted-syntax': ['error', ...dynamicLoadSelectors(PROCESS_MODULES, processMessage)],
    },
  },
  {
    // U31 pure files (B2, NFR9.311): the status table, the cache codec, the error fields, the
    // progress clock and the audit piece splitter. Every earlier block's restriction for these
    // files again (flat config replaces the lists): the server paths, the record reader door,
    // the upstream ban of the record reader - plus no file system or network module (static or
    // dynamic) and no clock (the callers pass now).
    files: [
      'src/server/snapshot/freshness.ts',
      'src/server/reread/cache-codec.ts',
      'src/server/error-fields.ts',
      'src/server/record-reader/progress.ts',
      'src/server/record-reader/audit-chunks.ts',
    ],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          paths: [...serverPaths(), ...u31PurePaths],
          patterns: [recordReaderInternals, movedOrgDirectory, timeRulesInternals, readerUpstream],
        },
      ],
      'no-restricted-syntax': [
        'error',
        ...dynamicLoadSelectors(PROCESS_MODULES, processMessage),
        ...dynamicLoadSelectors([...FS_MODULES, ...NET_MODULES], u31PureMessage),
        ...clockSelectors,
        performanceSelector(clockMessage),
      ],
    },
  },
  {
    // The browser code shares only src/shared with the server. U4: the time rules only
    // through their entry file, the markdown packages only inside the markdown folder, and
    // that folder only through a dynamic import().
    files: ['src/web/**/*.{ts,tsx}'],
    rules: {
      'no-restricted-imports': [
        'error',
        { paths: WEB_RESTRICTED_PATHS, patterns: WEB_RESTRICTED_PATTERNS },
      ],
      // U18 (NFR9.181): big numbers are never drawn by hand again; VisualKit alone may use the
      // Cloudscape value-large variant (the exception block below turns this off there). One
      // selector is enough: a JSX attribute string value is a Literal node too.
      'no-restricted-syntax': [
        'error',
        {
          selector: "Literal[value='awsui-value-large']",
          message: 'Draw big numbers through VisualKit MetricCard (U18 one-card spec).',
        },
      ],
    },
  },
  {
    // U10 VisualKit (BR83.2, NFR2.2, NFR11.1): every web rule above again, plus no router,
    // registry, ShellLayout, api client or other unit screen, and no fetch / XMLHttpRequest /
    // WebSocket.
    files: ['src/web/app-shell/visual/**/*.{ts,tsx}'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          paths: WEB_RESTRICTED_PATHS,
          patterns: [...WEB_RESTRICTED_PATTERNS, visualKitBoundary],
        },
      ],
      'no-restricted-globals': ['error', ...visualKitGlobals],
      // U18 (NFR9.181): VisualKit is the one place the value-large literal may appear.
      'no-restricted-syntax': 'off',
    },
  },
  {
    // U8 report screen (NFR11.10): the same web rules without u8Whole (its own folder), and the
    // export libraries still forbidden; render.ts below is the one place they are imported.
    files: ['src/web/u8-reports-analytics/**/*.{ts,tsx}'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          paths: [...asPaths(MARKDOWN_MODULES, markdownMessage), ...exportLibraryPaths],
          patterns: [
            webServerImports,
            timeRulesInternals,
            markdownFolderStatic,
            u5ServerInternals,
            u6ServerWhole,
            u7Whole,
            u8ServerWhole,
            u11ServerWhole,
            u11WebWhole,
            glossaryWebStatic,
          ],
        },
      ],
    },
  },
  {
    // U13 report charts (security-design.md section 4, NFR11.41): the U8 screen rules above
    // again, plus no U5 screen file (the cost charts live in U5's own lazy chunk).
    files: [
      'src/web/u8-reports-analytics/heatmap/**/*.{ts,tsx}',
      'src/web/u8-reports-analytics/chart-request.ts',
      'src/web/u8-reports-analytics/chart-messages.ts',
      'src/web/u8-reports-analytics/ReportCharts.tsx',
      'src/web/u8-reports-analytics/TrendLine.tsx',
      'src/web/u8-reports-analytics/trend-format.ts',
    ],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          paths: [...asPaths(MARKDOWN_MODULES, markdownMessage), ...exportLibraryPaths],
          patterns: [
            webServerImports,
            timeRulesInternals,
            markdownFolderStatic,
            u5ServerInternals,
            u6ServerWhole,
            u7Whole,
            u8ServerWhole,
            u11ServerWhole,
            u11WebWhole,
            glossaryWebStatic,
            u13ReportChartsBoundary,
          ],
        },
      ],
    },
  },
  {
    // U8 export renderer: the one file that imports html-to-image and jspdf (NFR1.67).
    files: ['src/web/u8-reports-analytics/export/render.ts'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          paths: asPaths(MARKDOWN_MODULES, markdownMessage),
          patterns: [webServerImports, timeRulesInternals, markdownFolderStatic],
        },
      ],
    },
  },
  {
    // U11 intent detail (NFR11.11): every web rule above again, plus no U5, U6 or U9 screen
    // file (they fill number slots instead). The markdown block below replaces this list for
    // the markdown folder.
    files: ['src/web/u4-decisions-time/**/*.{ts,tsx}'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          paths: WEB_RESTRICTED_PATHS,
          patterns: [...WEB_RESTRICTED_PATTERNS, u4ScreenBoundary],
        },
      ],
    },
  },
  {
    // U9 screens (NFR11.31): every web rule above again, plus no other unit screen file.
    files: ['src/web/u9-traceability/**/*.{ts,tsx}'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          paths: WEB_RESTRICTED_PATHS,
          patterns: [...WEB_RESTRICTED_PATTERNS, u9ScreenBoundary],
        },
      ],
    },
  },
  {
    // U24 value screens (NFR11.241): every web rule above again without the ban on this very
    // folder, plus no other unit screen file (only the U3 slot helpers).
    files: ['src/web/u10-value-insights/**/*.{ts,tsx}'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          paths: WEB_RESTRICTED_PATHS,
          patterns: [...WEB_PATTERNS_WITH_U10, u10ScreenBoundary],
        },
      ],
    },
  },
  {
    // U32 briefing screens (NFR11.321): every web rule above again without the ban on this very
    // folder, plus no other unit screen file (only the U3 slot helpers).
    files: ['src/web/u11-briefing/**/*.{ts,tsx}'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          paths: WEB_RESTRICTED_PATHS,
          patterns: [...WEB_PATTERNS_WITH_U11, u11ScreenBoundary],
        },
      ],
    },
  },
  {
    // U24 (ADR-002, NFR11.241): web-u2 places the baseline settings section of the value
    // screens directly (screen to screen is allowed there); every other web rule stays. U35
    // (BR357.3): it places the briefing settings part through its door file only.
    files: ['src/web/u2-ingestion/**/*.{ts,tsx}'],
    rules: {
      'no-restricted-imports': [
        'error',
        { paths: WEB_RESTRICTED_PATHS, patterns: WEB_PATTERNS_FOR_U2 },
      ],
    },
  },
  {
    // U14 pure screen functions (security-design.md section 4, NFR9.52): the document title
    // text and the intent list model run in the node test project, so they import no React,
    // React DOM or Cloudscape. Every web rule above again (flat config replaces the list).
    files: ['src/web/app-shell/title.ts', 'src/web/u3-hierarchy-people/list-model.ts'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          paths: [...WEB_RESTRICTED_PATHS, ...asPaths(U14_DOM_MODULES, u14PureMessage)],
          patterns: [...WEB_RESTRICTED_PATTERNS, u14PureBoundary],
        },
      ],
    },
  },
  {
    // U4 markdown viewer: the one place the markdown packages are imported (NFR2.28).
    files: ['src/web/u4-decisions-time/markdown/**/*.{ts,tsx}'],
    rules: {
      'no-restricted-imports': ['error', { patterns: [webServerImports, timeRulesInternals] }],
    },
  },
  {
    // U43 (security-design.md SD-4, BR436.3): the one web file that imports the glossary table -
    // the VisualKit rules again without the glossary ban (flat config replaces the list, so this
    // block comes after the VisualKit block).
    files: ['src/web/app-shell/visual/glossary-text.tsx'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          paths: WEB_RESTRICTED_PATHS,
          patterns: [...WEB_PATTERNS_WITH_GLOSSARY, visualKitBoundary],
        },
      ],
    },
  },
  prettier,
  bedrockException,
);

export default withBedrockBoundary(blocks, bedrockException);
