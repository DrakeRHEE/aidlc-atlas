import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';

// Four projects share one coverage report (cicd-pipeline.md section 7; U7 adds its server and
// screen tests to the server and web projects without a path target, NFR9.14; U8 adds its
// tests the same way, with two path targets, NFR9.15; U10 adds tests/u10-visual-kit/ to the
// server and web projects and makes each path target's owner a list, BR83.3; U11 adds
// tests/u11-intent-detail/ the same way with three path targets, NFR9.11; U12 adds
// tests/u12-dashboard-hero/ - its plain .ts screen-side tests run in the server project - with
// three path targets, NFR9.21, NFR9.22; U9 adds tests/u9-traceability/ - its plain .ts
// screen-side tests run in the server project, its memory tests in the memory project - with
// three path targets, NFR9.31, NFR9.32; U13 adds tests/u13-cost-report-charts/ - its plain .ts
// screen-side tests run in the server project - with three path targets and a second owner of
// value-metrics/, NFR9.41, NFR9.42; U14 adds tests/u14-polish-fixes/ the same way with three
// path targets, NFR9.51, NFR9.52; U15 adds tests/u15-plugin-records/ - its memory test in the
// memory project - with two path targets, NFR9.151, NFR9.152). The line-coverage
// floor (80%) is the project-wide target from team.md Testing Posture and is never lowered
// to pass a step.
//   server - U1-U6 server tests (Git and memory tests run in their own projects), plus the
//            plain .ts screen-side tests under tests/u3-*/web/, tests/u4-*/web/,
//            tests/u5-*/web/ and tests/u6-*/web/ (no DOM)
//   git    - Git hosting tests against the fake HTTPS server; forks, so the test CA from the
//            global setup is trusted through NODE_EXTRA_CA_CERTS when each worker starts
//   memory - rss measurements; forks with --expose-gc so global.gc() exists
//   perf   - U15 timing tests over real files, run after all other projects (groupOrder 1)
//   web    - U1 and U2 screen tests (jsdom + React Testing Library)
const SERVER_ENV = { ATLAS_DEMO_SELF: 'off' };

// Per-path line coverage targets and the units that own each one. U10 (BR83.3): the owner is
// a list, because a later unit can extend a path and its own tests then cover all of it (U10
// with the time rules). An owner is a unit whose own tests cover the whole path: a unit that
// only touches part of a shared path (U11-U13 on the time rules, the ledger and the report
// numbers) is not an owner there - those paths stay at 95% in every full run and in their
// owning unit's run (Build and Test, 2026-11-07).
export const PATH_TARGETS: ReadonlyArray<readonly [glob: string, owners: readonly string[]]> = [
  // U4 path target (NFR9.10, ADR-002): the shared time rules.
  ['src/shared/time-rules/**', ['u4-decisions-time', 'u10-visual-kit']],
  // U5 path target (NFR9.12): the cost ledger (money arithmetic).
  ['src/server/u5-cost/ledger/**', ['u5-cost']],
  // U6 path target (NFR9.13): the plugin status, version and document rules.
  ['src/server/u6-governance/rules/**', ['u6-governance']],
  // U8 path targets (NFR9.15): the report numbers and the export file formats.
  ['src/server/u8-reports-analytics/calc/**', ['u8-reports-analytics']],
  ['src/web/u8-reports-analytics/export/{csv,markdown,escape,pages}.ts', ['u8-reports-analytics']],
  // U11 path targets (NFR9.11, logical-components.md section 2): the pure calculations of the
  // intent detail behind the performance targets - graph clustering, the graph viewport and the
  // Gantt rows. Owned by U11 only: a U4-scoped run does not exercise these new files.
  ['src/web/u4-decisions-time/graph/cluster.ts', ['u11-intent-detail']],
  ['src/web/u4-decisions-time/graph/viewport.ts', ['u11-intent-detail']],
  ['src/web/u4-decisions-time/timeline/gantt-rows.ts', ['u11-intent-detail']],
  // U12 path targets (NFR9.22, logical-components.md section 2): the hero numbers on the
  // server, their display texts and the onboarding card rule. Owned by U12 only.
  // U13 (NFR9.42) extends value-metrics/ with the report trend and the activity heatmap. The
  // folder as a whole (its shared index.ts) is covered only by U12 and U13 together, so it is
  // checked in full runs; each unit's run checks the files its own tests cover.
  ['src/server/u8-reports-analytics/value-metrics/**', []],
  ['src/server/u8-reports-analytics/value-metrics/{metrics,weeks}.ts', ['u12-dashboard-hero']],
  ['src/server/u8-reports-analytics/value-metrics/{trend,activity}.ts', ['u13-cost-report-charts']],
  ['src/web/u8-reports-analytics/hero-format.ts', ['u12-dashboard-hero']],
  ['src/web/u3-hierarchy-people/onboarding.ts', ['u12-dashboard-hero']],
  // U9 path targets (NFR9.32, logical-components.md section 3): the trace record reading, the
  // pure chain calculation and the tree keyboard model. Owned by U9 only.
  ['src/server/record-reader/trace.ts', ['u9-traceability']],
  ['src/server/u9-traceability/chain/**', ['u9-traceability']],
  ['src/web/u9-traceability/tree-model.ts', ['u9-traceability']],
  // U13 path targets (NFR9.42, logical-components.md section 2): the pure screen functions of
  // the cost donut, the report change texts and the heatmap model. Owned by U13 only.
  ['src/web/u5-cost/charts/donut-slices.ts', ['u13-cost-report-charts']],
  ['src/web/u8-reports-analytics/trend-format.ts', ['u13-cost-report-charts']],
  ['src/web/u8-reports-analytics/heatmap/heat-model.ts', ['u13-cost-report-charts']],
  // U14 path targets (NFR9.52, logical-components.md section 2): the intent progress count on
  // the server, the document title text and the intent list model. Owned by U14 only.
  ['src/server/u3-hierarchy-people/directory/progress.ts', ['u14-polish-fixes']],
  ['src/web/app-shell/title.ts', ['u14-polish-fixes']],
  ['src/web/u3-hierarchy-people/list-model.ts', ['u14-polish-fixes']],
  // U15 path targets (NFR9.152, logical-components.md section 2): the plugin folder reading and
  // the harness plugin file reading. Owned by U15 only: its own tests cover both files.
  ['src/server/record-reader/plugins.ts', ['u15-plugin-records']],
  ['src/server/record-reader/harness-plugins.ts', ['u15-plugin-records']],
  // U18 path target (NFR9.183): the one card frame. Owned by U18 only: its own tests cover the
  // whole file (the enforcement point of the one-card spec).
  ['src/web/app-shell/visual/MetricCard.tsx', ['u18-metric-cards-dashboard']],
  // U19 path targets (NFR9.192): the explorer's shared panel store and the split panel owner
  // rules (BR121.1, BR121.5). Owned by U19 only: its own tests cover both whole files.
  ['src/web/u1-walking-skeleton/explorer-panel-state.ts', ['u19-explorer-master-detail']],
  ['src/web/app-shell/split-panel-owner.ts', ['u19-explorer-master-detail']],
  // U20 path target (NFR9.202): the trace-state judgement and the code-generation path
  // predicate (BR123.1), outside chain/. Owned by U20 only: its own tests cover the whole file.
  ['src/server/u9-traceability/trace-state.ts', ['u20-trace-chain']],
  // U16 path target (nfr-design/logical-components.md, review M-2): the AI-DLC plugin adoption
  // judgement (BR126.1-BR126.4), a new sub-path outside the U6 rules/** glob, so the u6-scoped
  // run's figures are unchanged. Owned by U16 only: its own tests cover the whole file.
  ['src/server/u6-governance/adoption/judge.ts', ['u16-plugin-adoption']],
  // U17 path targets (nfr-design/logical-components.md): the plugin-stage attribution on the
  // server and the gantt phase grouping on the screen, both new pure files. Owned by U17 only:
  // its own tests import and call each file directly (gantt-rows.ts keeps its U11 owner).
  ['src/server/u4-decisions-time/timeline/plugin-attribution.ts', ['u17-gantt-plugin-stages']],
  ['src/web/u4-decisions-time/timeline/gantt-groups.ts', ['u17-gantt-plugin-stages']],
  // U21 path target (nfr-design/logical-components.md): the plugin-spread fold, a new pure file
  // outside calc/** (its owner list is unchanged). Owned by U21 only: its own tests import and
  // call the file directly.
  ['src/server/u8-reports-analytics/plugin-spread.ts', ['u21-polish-spread']],
  // U22 path targets (NFR9.221, nfr-design/logical-components.md): the delta display
  // calculation and the two new value formats, both new pure visual-kit files. Owned by U22
  // only: its own tests import and call each file directly.
  ['src/web/app-shell/visual/delta-format.ts', ['u22-value-kit']],
  ['src/web/app-shell/visual/value-format.ts', ['u22-value-kit']],
  // U23 path targets (NFR9.231, nfr-design/logical-components.md): the five pure value
  // calculations of the derived metrics. Owned by U23 only: its own tests import and call each
  // file directly, so a U23-scoped run covers all five whole.
  ['src/server/u10-value-insights/leverage.ts', ['u23-value-server']],
  ['src/server/u10-value-insights/scale.ts', ['u23-value-server']],
  ['src/server/u10-value-insights/savings.ts', ['u23-value-server']],
  ['src/server/u10-value-insights/lead.ts', ['u23-value-server']],
  ['src/server/u10-value-insights/assurance.ts', ['u23-value-server']],
  // U27 path targets (NFR9.271, nfr-design/security-design.md): the feed run grouping and the
  // graph stage-label visibility, both new pure files. Owned by U27 only: its own tests import
  // and call each file directly, so a U27-scoped run covers both whole.
  ['src/web/u4-decisions-time/feed/feed-groups.ts', ['u27-feed-graph']],
  ['src/web/u4-decisions-time/graph/label-visibility.ts', ['u27-feed-graph']],
  // U24 path targets (NFR9.241, nfr-design/security-design.md): the lead-sentence assembly and
  // the card / line display calculation of the value screens, both new pure files. Owned by
  // U24 only: its own tests import and call each file directly, so a U24-scoped run covers
  // both whole.
  ['src/web/u10-value-insights/lead-template.ts', ['u24-value-dashboard']],
  ['src/web/u10-value-insights/insights-view.ts', ['u24-value-dashboard']],
  // U25 path targets (NFR9.251, nfr-design/security-design.md section 7): the hero delta
  // judgement and the good-direction tables on the server, the hero chip / leverage texts and
  // the report change decision table on the screen - four new pure files. Owned by U25 only:
  // its own tests import and call each file directly, so a U25-scoped run covers all four whole.
  ['src/server/u8-reports-analytics/value-metrics/hero-delta.ts', ['u25-report-chips']],
  ['src/server/u8-reports-analytics/value-metrics/good-direction.ts', ['u25-report-chips']],
  ['src/web/u8-reports-analytics/hero-chips.ts', ['u25-report-chips']],
  ['src/web/u8-reports-analytics/trend-view.ts', ['u25-report-chips']],
  // U28 path target (NFR9.281, nfr-design/security-design.md section 6): the empty-state place
  // table, a new pure file of the lazy `empty-states` chunk. Owned by U28 only: its own tests
  // import and call the file directly, so a U28-scoped run covers it whole.
  ['src/web/app-shell/empty-states/empty-state-places.ts', ['u28-visual-polish']],
  // U30 path targets (BR304.2, NFR9.301): the shared server retry helper, the screen request
  // hook and the lazy place component. Owned by U30 only: its own tests import and call each
  // file directly, so a U30-scoped run covers all three whole.
  ['src/server/snapshot/stable.ts', ['u30-shared-helpers']],
  ['src/web/app-shell/use-resource.ts', ['u30-shared-helpers']],
  ['src/web/app-shell/LazyPlace.tsx', ['u30-shared-helpers']],
  // U37 path targets (BR376.3, NFR9.371): the spacing / type token table and the style rule
  // judge of the static style test, both new pure files. Owned by U37 only: its own tests import
  // and call each file directly, so a U37-scoped run covers both whole.
  ['src/web/app-shell/visual/tokens.ts', ['u37-style-foundation']],
  ['src/web/app-shell/visual/style-rules.ts', ['u37-style-foundation']],
  // U32 path targets (AC1.5.3, NFR9.321, nfr-design/logical-components.md section 3): the pure
  // anomaly judgement and the pure deferred-backlog table parse. Owned by U32 only: its own
  // tests import and call each file directly, so a U32-scoped run covers both whole.
  ['src/server/u11-briefing/anomalies/detect.ts', ['u32-anomalies']],
  ['src/server/record-reader/deferred-backlog.ts', ['u32-anomalies']],
  // U38 path targets (NFR9.381, nfr-design/logical-components.md section 3): the pure table
  // cell helpers and the pure gauge cell text. Owned by U38 only: its own tests import and call
  // each file directly, so a U38-scoped run covers both whole.
  ['src/web/app-shell/visual/table-cells.ts', ['u38-shared-components']],
  ['src/web/app-shell/visual/gauge-text.ts', ['u38-shared-components']],
  // U31 path targets (NFR9.311, nfr-design/logical-components.md section 3): the status table,
  // the progress clock, the audit piece splitter, the cache codec and the error log fields - five
  // new pure files. Owned by U31 only: its own tests import and call each file directly, so a
  // U31-scoped run covers all five whole.
  ['src/server/snapshot/freshness.ts', ['u31-read-robustness']],
  ['src/server/record-reader/progress.ts', ['u31-read-robustness']],
  ['src/server/record-reader/audit-chunks.ts', ['u31-read-robustness']],
  ['src/server/reread/cache-codec.ts', ['u31-read-robustness']],
  ['src/server/error-fields.ts', ['u31-read-robustness']],
  // U33 path targets (BR331.7, BR333.4, NFR9.331, nfr-design/logical-components.md section 3): the
  // fact pack, the sentence numbers, the verifier, the key and the cache entry codec - five new
  // pure files. Owned by U33 only: its own tests import and call each file directly, so a
  // U33-scoped run covers all five whole.
  ['src/server/u11-briefing/briefing/fact-pack.ts', ['u33-briefing-thread']],
  ['src/server/u11-briefing/briefing/numbers.ts', ['u33-briefing-thread']],
  ['src/server/u11-briefing/briefing/verify.ts', ['u33-briefing-thread']],
  ['src/server/u11-briefing/briefing/key.ts', ['u33-briefing-thread']],
  ['src/server/u11-briefing/briefing/cache-codec.ts', ['u33-briefing-thread']],
  // U39 path targets (BR391.6, BR392.3, NFR9.391, nfr-design/logical-components.md section 2): the
  // top-bar item list and the sample notice flag - two new pure files. Owned by U39 only: its own
  // server tests import and call each file directly, so a U39-scoped run covers both whole.
  ['src/web/app-shell/top-bar-items.ts', ['u39-screens-shell-dashboard']],
  ['src/web/u7-demo/sample-notice-storage.ts', ['u39-screens-shell-dashboard']],
  // U40 path targets (NFR9.401, nfr-design/logical-components.md section 2): the shared phase
  // name match of the phase strip and the gantt groups, and the decision graph's axis ticks - two
  // new pure files. Owned by U40 only: its own tests import and call each file directly, so a
  // U40-scoped run covers both whole.
  ['src/web/app-shell/visual/phase-progress.ts', ['u40-screens-intent-detail']],
  ['src/web/u4-decisions-time/graph/axis-ticks.ts', ['u40-screens-intent-detail']],
  // U41 path target (NFR9.411, nfr-design/logical-components.md section 2): the cost screen's
  // cents, shell state and ranking share - one new pure file. Owned by U41 only: its own test
  // imports and calls the file directly, so a U41-scoped run covers it whole.
  ['src/web/u5-cost/cost-view.ts', ['u41-screens-reports-cost']],
  // U34 path target (NFR9.342, nfr-design/logical-components.md section 1): the name text gate,
  // the name index, the pseudonym numbers and the reverse step - one new pure file. Owned by U34
  // only: its own tests import and call the file directly, so a U34-scoped run covers it whole.
  ['src/server/u11-briefing/briefing/privacy.ts', ['u34-briefing-privacy']],
  // U35 path targets (NFR9.351, nfr-design/logical-components.md LC-16): the request body, the
  // prices, the result codes, the settings rules, the shared model names, the real client, the
  // real port and the settings door of the web UI - eight new files. Owned by U35 only: its own
  // tests import and call each file directly, so a U35-scoped run covers all eight whole.
  ['src/server/u11-briefing/briefing/wire-request.ts', ['u35-bedrock-client']],
  ['src/server/u11-briefing/briefing/model-prices.ts', ['u35-bedrock-client']],
  ['src/server/u11-briefing/briefing/gateway-errors.ts', ['u35-bedrock-client']],
  ['src/server/u11-briefing/briefing/settings-rules.ts', ['u35-bedrock-client']],
  ['src/shared/briefing-models.ts', ['u35-bedrock-client']],
  ['src/server/u11-briefing/briefing/bedrock-client.ts', ['u35-bedrock-client']],
  ['src/server/u11-briefing/briefing/real-port.ts', ['u35-bedrock-client']],
  ['src/web/u11-briefing/settings/boundary.tsx', ['u35-bedrock-client']],
  // U43 path targets (NFR9.431, nfr-design/logical-components.md LC-1, LC-5, LC-6): the pure team
  // status, the glossary table and the source -> term map - three new pure files. Owned by U43
  // only: its own tests import and call each file directly, so a U43-scoped run covers all three.
  ['src/server/u11-briefing/anomalies/space-status.ts', ['u43-space-status-glossary']],
  ['src/shared/glossary/glossary.ts', ['u43-space-status-glossary']],
  ['src/shared/glossary/term-of-source.ts', ['u43-space-status-glossary']],
  // U36 path targets (NFR9.361, nfr-design/reliability-design.md RD-6, logical-components.md
  // LC-1, LC-2, LC-3, LC-5, LC-6): the consent rules, the count window, the sample file, the mode
  // and the count ledger - five new files. Owned by U36 only: its own tests import and call each
  // file directly, so a U36-scoped run covers all five whole.
  ['src/server/u11-briefing/briefing/consent-rules.ts', ['u36-briefing-controls']],
  ['src/server/u11-briefing/briefing/usage-window.ts', ['u36-briefing-controls']],
  ['src/server/u11-briefing/briefing/sample-briefings.ts', ['u36-briefing-controls']],
  ['src/server/u11-briefing/briefing/mode.ts', ['u36-briefing-controls']],
  ['src/server/u11-briefing/briefing/usage-ledger.ts', ['u36-briefing-controls']],
  // U44 path targets (NFR9.441, nfr-design/logical-components.md LC-7a, LC-7, LC-20): the fact
  // drafts moved out of fact-pack.ts (owned by U33: its space and intent packs run every line of
  // it, so a U33-scoped run covers it whole), the organization layers and the dashboard line's
  // state choice (owned by U44: its own tests call both directly).
  ['src/server/u11-briefing/briefing/fact-drafts.ts', ['u33-briefing-thread']],
  ['src/server/u11-briefing/briefing/org-pack.ts', ['u44-org-briefing']],
  ['src/web/u11-briefing/briefing/org-line-state.ts', ['u44-org-briefing']],
  // U45 path targets (NFR9.451, nfr-design/logical-components.md LC-3, LC-13): the diff of the
  // previous briefing and the report section's lines - two new pure files owned by U45 (its own
  // tests call both directly, so a U45-scoped run covers them whole).
  ['src/server/u11-briefing/briefing/diff.ts', ['u45-briefing-export-diff']],
  ['src/web/u11-briefing/report/report-section.ts', ['u45-briefing-export-diff']],
];

/** U10 (BR83.3): the unit folder named by a test path, e.g. tests/u10-visual-kit/... */
export const UNIT_TEST_PATH = /^tests\/(u\d+-[a-z-]+)/;

/** The units named by the test paths among the command-line arguments. */
export function scopedUnits(argv: readonly string[]): string[] {
  return argv.flatMap((arg) => UNIT_TEST_PATH.exec(arg)?.slice(1) ?? []);
}

/**
 * Every path target applies to a full run (no unit named). A unit-scoped run
 * (`vitest run tests/<unit>`) checks only the targets whose owners include that unit: another
 * unit's path is not exercised by these tests, so its figure there says nothing (Build and
 * Test, per-unit evidence). No value is lowered.
 */
export function pathTargets(units: readonly string[]): Record<string, { lines: number }> {
  const scoped = new Set(units);
  return Object.fromEntries(
    PATH_TARGETS.filter(
      ([, owners]) => scoped.size === 0 || owners.some((owner) => scoped.has(owner)),
    ).map(([glob]) => [glob, { lines: 95 }]),
  );
}

export default defineConfig({
  test: {
    projects: [
      {
        test: {
          name: 'server',
          environment: 'node',
          include: [
            'tests/u1-walking-skeleton/server/**/*.test.ts',
            'tests/u2-ingestion/server/**/*.test.ts',
            'tests/u3-hierarchy-people/server/**/*.test.ts',
            'tests/u3-hierarchy-people/web/**/*.test.ts',
            'tests/u4-decisions-time/server/**/*.test.ts',
            'tests/u4-decisions-time/web/**/*.test.ts',
            'tests/u5-cost/server/**/*.test.ts',
            'tests/u5-cost/web/**/*.test.ts',
            'tests/u6-governance/server/**/*.test.ts',
            'tests/u6-governance/web/**/*.test.ts',
            'tests/u7-demo/server/**/*.test.ts',
            'tests/u7-demo/web/**/*.test.ts',
            'tests/u8-reports-analytics/server/**/*.test.ts',
            'tests/u8-reports-analytics/web/**/*.test.ts',
            'tests/u10-visual-kit/server/**/*.test.ts',
            'tests/u11-intent-detail/server/**/*.test.ts',
            'tests/u12-dashboard-hero/server/**/*.test.ts',
            'tests/u12-dashboard-hero/web/**/*.test.ts',
            'tests/u9-traceability/server/**/*.test.ts',
            'tests/u9-traceability/web/**/*.test.ts',
            'tests/u13-cost-report-charts/server/**/*.test.ts',
            'tests/u13-cost-report-charts/web/**/*.test.ts',
            'tests/u14-polish-fixes/server/**/*.test.ts',
            'tests/u14-polish-fixes/web/**/*.test.ts',
            'tests/u15-plugin-records/server/**/*.test.ts',
            'tests/u18-metric-cards-dashboard/server/**/*.test.ts',
            'tests/u19-explorer-master-detail/server/**/*.test.ts',
            'tests/u20-trace-chain/server/**/*.test.ts',
            'tests/u16-plugin-adoption/server/**/*.test.ts',
            'tests/u16-plugin-adoption/web/**/*.test.ts',
            'tests/u17-gantt-plugin-stages/server/**/*.test.ts',
            'tests/u17-gantt-plugin-stages/web/**/*.test.ts',
            'tests/u21-polish-spread/server/**/*.test.ts',
            'tests/u21-polish-spread/web/**/*.test.ts',
            // U22: the pure delta-format and value-format tests are plain .ts (no DOM).
            'tests/u22-value-kit/web/**/*.test.ts',
            'tests/u23-value-server/server/**/*.test.ts',
            'tests/u26-trace-before/server/**/*.test.ts',
            // U27: the pure feed-groups and label-visibility tests are plain .ts (no DOM).
            'tests/u27-feed-graph/web/**/*.test.ts',
            // U24: the pure lead-template and insights-view tests are plain .ts (no DOM).
            'tests/u24-value-dashboard/web/**/*.test.ts',
            // U25: server tests and the pure hero-chips / trend-view tests (plain .ts, no DOM);
            // the 16-week hero timings run in the perf group (excluded below).
            'tests/u25-report-chips/server/**/*.test.ts',
            'tests/u25-report-chips/web/**/*.test.ts',
            // U28: the colour, place-table, message-table and bundle tests and the pure
            // share-colour test are plain .ts (no DOM).
            'tests/u28-visual-polish/server/**/*.test.ts',
            'tests/u28-visual-polish/web/**/*.test.ts',
            // U30: the retry helper and the helper import tests are plain .ts (no DOM).
            'tests/u30-shared-helpers/server/**/*.test.ts',
            // U37: the token, style rule, colour, static scan and bundle tests are plain .ts.
            'tests/u37-style-foundation/server/**/*.test.ts',
            // U32: contract, parse, read, judgement, scope, service, route, log, lint and bundle
            // tests are plain .ts; the timings run in the perf group (excluded below).
            'tests/u32-anomalies/server/**/*.test.ts',
            // U38: the tint colour, contrast, table cell, gauge text and description tests are
            // plain .ts (no DOM).
            'tests/u38-shared-components/server/**/*.test.ts',
            // U31: record-reader, status table, cache, manager, route, log and lint tests are
            // plain .ts; the cache timings run in the perf group (excluded below).
            'tests/u31-read-robustness/server/**/*.test.ts',
            // U33: contract, fact pack, numbers, verify, key / codec, cache file, service, route,
            // log, fake flag and lint tests are plain .ts; the timings run in the perf group.
            'tests/u33-briefing-thread/server/**/*.test.ts',
            // U39: the top-bar item order, sample notice storage, bar contrast and wording tests
            // are plain .ts (no DOM).
            'tests/u39-screens-shell-dashboard/server/**/*.test.ts',
            // U40: the pure phase-progress, axis-tick, CSS split and wording tests are plain .ts
            // (no DOM), kept beside the screen tests in web/ (the U27 precedent).
            'tests/u40-screens-intent-detail/web/**/*.test.ts',
            // U41: the pure cost-view, contrast and wording tests are plain .ts (no DOM), kept
            // beside the screen tests in web/ (the U40 way).
            'tests/u41-screens-reports-cost/web/**/*.test.ts',
            // U34: privacy, fact pack, verifier, prompt, materials, people door, service, demo
            // world and lint tests are plain .ts; the timings run in the perf group.
            'tests/u34-briefing-privacy/server/**/*.test.ts',
            // U35: pure, codec, no-network helper, real SDK (injected handler), real port,
            // settings store, route, service, start-up, lint, bundle and document tests are
            // plain .ts; nothing of it is a timing test (the perf group is unchanged).
            'tests/u35-bedrock-client/server/**/*.test.ts',
            // U43: glossary, term map, team status, fact pack terms, service, route, evidence
            // terms, lint and bundle tests are plain .ts; its two timings join the U32 perf file.
            'tests/u43-space-status-glossary/server/**/*.test.ts',
            // U36: pure, stores, rollback, settings routes, preview, POST order, counting, samples,
            // simulation, log, lint and bundle tests are plain .ts; its three timings join the U33
            // perf file (the perf group keeps ten files).
            'tests/u36-briefing-controls/server/**/*.test.ts',
            // U42: the size token and static width tests are plain .ts (no DOM, no timing).
            'tests/u42-screens-lists-settings/server/**/*.test.ts',
            // U44: contracts, org pack, drafts, prompt, the web line state (pure, no DOM),
            // materials, codec, samples, routes, service and log tests are plain .ts; its three
            // timings join the U33 perf file (the perf group keeps ten files).
            'tests/u44-org-briefing/server/**/*.test.ts',
            // U45: contracts, the diff, the report section and Markdown section (pure, no DOM),
            // the service diff, the bundle and lint tests are plain .ts; its two timings join the
            // U33 perf file (the perf group keeps ten files).
            'tests/u45-briefing-export-diff/server/**/*.test.ts',
          ],
          exclude: [
            'tests/u2-ingestion/server/git/**',
            'tests/u2-ingestion/server/memory/**',
            'tests/u3-hierarchy-people/server/memory/**',
            'tests/u4-decisions-time/server/memory/**',
            'tests/u5-cost/server/memory/**',
            'tests/u6-governance/server/memory/**',
            'tests/u9-traceability/server/memory/**',
            'tests/u15-plugin-records/server/memory/**',
            'tests/u15-plugin-records/server/perf/**',
            'tests/u16-plugin-adoption/server/perf/**',
            'tests/u21-polish-spread/server/perf/**',
            // U23 (NFR1.231-NFR1.241, NFR1.236): the value-insights timings run in the perf
            // group and its cache memory measurement in the memory project (--expose-gc).
            'tests/u23-value-server/server/perf/**',
            'tests/u23-value-server/server/memory/**',
            // U25 (NFR1.251, performance-design.md section 2): the 16-week hero timings run in
            // the perf group, away from the busy server pool (U23 precedent).
            'tests/u25-report-chips/server/perf/**',
            // U32 (NFR1.321-NFR1.325, performance-design.md section 5): the anomaly timings run
            // in the perf group, away from the busy server pool (U23 precedent).
            'tests/u32-anomalies/server/perf/**',
            // U31 (NFR1.315, NFR1.316, performance-design.md section 5): the cache start and
            // 64 MiB parse / stringify timings run in the perf group (U23 precedent).
            'tests/u31-read-robustness/server/perf/**',
            // U33 (NFR1.331-NFR1.334, NFR1.338, performance-design.md section 5): the briefing
            // GET / POST, pure calculation and start index timings run in the perf group.
            'tests/u33-briefing-thread/server/perf/**',
            // U34 (NFR1.341-NFR1.343, performance-design.md section 3): the GET, pure pack and
            // cache hit timings with 2,000 people run in the perf group.
            'tests/u34-briefing-privacy/server/perf/**',
            // U16 (team.md "stabilise the measurement, never raise the limit"): the U9 scale
            // test reads 20,800 real files and timed out beside the busy server pool once the
            // suite grew (6.9 s against its unchanged 5 s limit, 4.2 s on its own). It joins
            // the perf group, which runs alone after every other project.
            'tests/u9-traceability/server/trace-scale.test.ts',
          ],
          env: SERVER_ENV,
        },
      },
      {
        // U15 (NFR1.152, team.md "split the test"): the plugin read timings measure real file
        // reads, so they run in their own group after every other project has finished instead
        // of beside a dozen busy workers. The limits are unchanged. U16 (NFR1.161, NFR1.162,
        // NFR1.164, cicd-pipeline.md item 1) adds its adoption timings to the same group.
        test: {
          name: 'perf',
          environment: 'node',
          include: [
            'tests/u15-plugin-records/server/perf/**/*.test.ts',
            'tests/u16-plugin-adoption/server/perf/**/*.test.ts',
            'tests/u21-polish-spread/server/perf/**/*.test.ts',
            'tests/u23-value-server/server/perf/**/*.test.ts',
            'tests/u25-report-chips/server/perf/**/*.test.ts',
            'tests/u32-anomalies/server/perf/**/*.test.ts',
            'tests/u31-read-robustness/server/perf/**/*.test.ts',
            'tests/u33-briefing-thread/server/perf/**/*.test.ts',
            'tests/u34-briefing-privacy/server/perf/**/*.test.ts',
            'tests/u9-traceability/server/trace-scale.test.ts',
          ],
          sequence: { groupOrder: 1 },
          // The group now holds more than one timing file, and running them beside each other
          // reintroduces exactly the contention this group exists to avoid. One file at a time
          // keeps every limit as written.
          fileParallelism: false,
          env: SERVER_ENV,
        },
      },
      {
        test: {
          name: 'git',
          environment: 'node',
          include: ['tests/u2-ingestion/server/git/**/*.test.ts'],
          pool: 'forks',
          globalSetup: ['tests/u2-ingestion/global-setup.ts'],
          env: SERVER_ENV,
        },
      },
      {
        test: {
          name: 'memory',
          environment: 'node',
          include: [
            'tests/u2-ingestion/server/memory/**/*.test.ts',
            'tests/u3-hierarchy-people/server/memory/**/*.test.ts',
            'tests/u4-decisions-time/server/memory/**/*.test.ts',
            'tests/u5-cost/server/memory/**/*.test.ts',
            'tests/u6-governance/server/memory/**/*.test.ts',
            'tests/u9-traceability/server/memory/**/*.test.ts',
            'tests/u15-plugin-records/server/memory/**/*.test.ts',
            'tests/u23-value-server/server/memory/**/*.test.ts',
          ],
          pool: 'forks',
          execArgv: ['--expose-gc'],
          globalSetup: ['tests/u2-ingestion/global-setup.ts'],
          env: SERVER_ENV,
          testTimeout: 120_000,
        },
      },
      {
        plugins: [react()],
        test: {
          name: 'web',
          environment: 'jsdom',
          include: [
            'tests/u1-walking-skeleton/web/**/*.test.tsx',
            'tests/u2-ingestion/web/**/*.test.tsx',
            'tests/u3-hierarchy-people/web/**/*.test.tsx',
            'tests/u4-decisions-time/web/**/*.test.tsx',
            'tests/u5-cost/web/**/*.test.tsx',
            'tests/u6-governance/web/**/*.test.tsx',
            'tests/u7-demo/web/**/*.test.tsx',
            'tests/u8-reports-analytics/web/**/*.test.tsx',
            'tests/u10-visual-kit/web/**/*.test.tsx',
            'tests/u11-intent-detail/web/**/*.test.tsx',
            'tests/u12-dashboard-hero/web/**/*.test.tsx',
            'tests/u9-traceability/web/**/*.test.tsx',
            'tests/u13-cost-report-charts/web/**/*.test.tsx',
            'tests/u14-polish-fixes/web/**/*.test.tsx',
            'tests/u15-plugin-records/web/**/*.test.tsx',
            'tests/u18-metric-cards-dashboard/web/**/*.test.tsx',
            'tests/u19-explorer-master-detail/web/**/*.test.tsx',
            'tests/u20-trace-chain/web/**/*.test.tsx',
            'tests/u16-plugin-adoption/web/**/*.test.tsx',
            'tests/u17-gantt-plugin-stages/web/**/*.test.tsx',
            'tests/u21-polish-spread/web/**/*.test.tsx',
            'tests/u22-value-kit/web/**/*.test.tsx',
            'tests/u26-trace-before/web/**/*.test.tsx',
            'tests/u27-feed-graph/web/**/*.test.tsx',
            'tests/u24-value-dashboard/web/**/*.test.tsx',
            'tests/u25-report-chips/web/**/*.test.tsx',
            'tests/u28-visual-polish/web/**/*.test.tsx',
            'tests/u30-shared-helpers/web/**/*.test.tsx',
            'tests/u37-style-foundation/web/**/*.test.tsx',
            'tests/u32-anomalies/web/**/*.test.tsx',
            'tests/u38-shared-components/web/**/*.test.tsx',
            // U46: the screen tests of the remaining empty states (jsdom).
            'tests/u46-empty-states/web/**/*.test.tsx',
            // U31: the reading notices, the lazy read settings and the stale anomaly badge.
            'tests/u31-read-robustness/web/**/*.test.tsx',
            // U33: the briefing card, slot, keyboard and wording tests (jsdom).
            'tests/u33-briefing-thread/web/**/*.test.tsx',
            // U39: the top bar, sample notice, dashboard, hero, recent decisions and savings
            // screen tests (jsdom).
            'tests/u39-screens-shell-dashboard/web/**/*.test.tsx',
            // U40: the intent detail header, KPI row, gantt, graph and feed screen tests (jsdom).
            'tests/u40-screens-intent-detail/web/**/*.test.tsx',
            // U41: the export dropdown, report numbers, heatmap, cost containers, ranking and
            // mark text screen tests (jsdom).
            'tests/u41-screens-reports-cost/web/**/*.test.tsx',
            // U34: the "names could not be restored" line of the briefing card (jsdom).
            'tests/u34-briefing-privacy/web/**/*.test.tsx',
            // U35: the card head cost and name, the failure guides and the settings part (jsdom).
            'tests/u35-bedrock-client/web/**/*.test.tsx',
            // U43: the explanation button, the hero / KPI / assurance places, the team status
            // cards and the evidence button (jsdom).
            'tests/u43-space-status-glossary/web/**/*.test.tsx',
            // U36: the card head and body order, the preview modal, the blocked warnings, the
            // settings controls and the consent modal (jsdom).
            'tests/u36-briefing-controls/web/**/*.test.tsx',
            // U42: the field width, plugin, explorer, settings and briefing save screen tests
            // (jsdom).
            'tests/u42-screens-lists-settings/web/**/*.test.tsx',
            // U44: the organization briefing line, the team link and the panel split (jsdom).
            'tests/u44-org-briefing/web/**/*.test.tsx',
            // U45: the report section's polling and life, the report Markdown wiring and the
            // card's diff lines (jsdom).
            'tests/u45-briefing-export-diff/web/**/*.test.tsx',
          ],
          setupFiles: ['tests/u1-walking-skeleton/web/setup.ts'],
        },
      },
    ],
    coverage: {
      provider: 'v8',
      include: ['src/**/*.{ts,tsx}'],
      // U8 (NFR9.15): the wrapper of the two drawing libraries is covered by the end-to-end
      // tests (jsdom cannot draw a canvas); it is left out of every coverage figure.
      exclude: ['src/web/u8-reports-analytics/export/render.ts'],
      reporter: ['text', 'html', 'json-summary'],
      reportsDirectory: 'coverage',
      thresholds: { lines: 80, ...pathTargets(scopedUnits(process.argv)) },
    },
  },
});
