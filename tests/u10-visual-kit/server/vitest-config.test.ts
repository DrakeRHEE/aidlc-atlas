// U10 test settings (BR83.3, NFR9.2, logical-components.md 2.4): the unit pattern takes
// two-digit unit numbers, a unit-scoped run applies only the path targets whose owner list
// names that unit, a full run applies all eight, and the U10 test folders are included.
// U11 (NFR9.11, NFR9.12): the full run now has eight targets (U11 added three), and a
// U11-scoped run applies the time rules and the three U11 files; the U11 folders are included.
// U12 (NFR9.21, NFR9.22): eleven targets in a full run (U12 added three); a U12-scoped run
// applies them with the earlier targets that already named U12; the three U12 globs are included.
// U9 (NFR9.31, NFR9.32): fourteen targets in a full run (U9 added three); a U9-scoped run
// applies only those three; the U9 globs are included and its memory tests excluded from server.
// U13 (NFR9.41, NFR9.42): seventeen targets in a full run (U13 added three); a U13-scoped run
// applies them with the earlier targets that already named U13 (value-metrics/ now does too).
// U14 (NFR9.51, NFR9.52): twenty targets in a full run (U14 added three); a U14-scoped run
// applies only those three; the three U14 globs are included.
// Build and Test (2026-11-07): an owner is a unit whose own tests cover the whole path, so
// U11-U13 no longer own the shared time rules, ledger and calc paths, and value-metrics/** is
// checked in full runs with U12 and U13 owning their own value-metrics files (22 targets).
// U15 (NFR9.152): twenty-four targets in a full run (U15 added its two record-reader files).
// U18 (NFR9.183): twenty-five targets in a full run (U18 added MetricCard.tsx).
// U17: thirty-one targets in a full run (U17 added the plugin-stage attribution and the gantt
// phase grouping), and its test folders are included - server for both its .test.ts folders
// (the pure grouping test has no DOM) and web for its .test.tsx screen tests.
// U21: thirty-two targets in a full run (U21 added the plugin-spread fold, outside calc/**),
// and its test folders are included the same way (server, web and a perf group entry).
// U23: thirty-nine targets in a full run (U23 added its five pure value calculations), and its
// test folder is registered in the server, perf and memory projects - a path target alone does
// not run a test (nfr-design review R-05).
// U27: forty-one targets in a full run (U27 added its two pure files, feed-groups.ts and
// label-visibility.ts), and its test folder is registered in the server and web projects.
// U34: seventy-three targets in a full run (U34 added privacy.ts), and its test folder is
// registered in the server (perf excluded), perf and web projects.
// U35: eighty-one targets in a full run (U35 added its eight files), and its test folder is
// registered in the server and web projects (no timing test, the perf group keeps ten files).
import { describe, expect, it } from 'vitest';
import config, { pathTargets, PATH_TARGETS, scopedUnits } from '../../../vitest.config.ts';

const TIME_RULES = 'src/shared/time-rules/**';
const U6_RULES = 'src/server/u6-governance/rules/**';
const U11_FILES = [
  'src/web/u4-decisions-time/graph/cluster.ts',
  'src/web/u4-decisions-time/graph/viewport.ts',
  'src/web/u4-decisions-time/timeline/gantt-rows.ts',
];
const U5_LEDGER = 'src/server/u5-cost/ledger/**';
const U8_CALC = 'src/server/u8-reports-analytics/calc/**';
const U12_FILES = [
  'src/server/u8-reports-analytics/value-metrics/{metrics,weeks}.ts',
  'src/web/u8-reports-analytics/hero-format.ts',
  'src/web/u3-hierarchy-people/onboarding.ts',
];

const U9_FILES = [
  'src/server/record-reader/trace.ts',
  'src/server/u9-traceability/chain/**',
  'src/web/u9-traceability/tree-model.ts',
];

const U13_VALUE_METRICS = 'src/server/u8-reports-analytics/value-metrics/{trend,activity}.ts';
const U13_FILES = [
  'src/web/u5-cost/charts/donut-slices.ts',
  'src/web/u8-reports-analytics/trend-format.ts',
  'src/web/u8-reports-analytics/heatmap/heat-model.ts',
];

const U14_FILES = [
  'src/server/u3-hierarchy-people/directory/progress.ts',
  'src/web/app-shell/title.ts',
  'src/web/u3-hierarchy-people/list-model.ts',
];

const projects = (config.test?.projects ?? []) as Array<{
  test: { name: string; include: string[]; exclude?: string[] };
}>;
const include = (name: string) => projects.find((p) => p.test.name === name)?.test.include;
const exclude = (name: string) => projects.find((p) => p.test.name === name)?.test.exclude;

describe('vitest.config.ts path targets (BR83.3)', () => {
  it('applies the time-rules target to a U10-scoped run', () => {
    const targets = pathTargets(['u10-visual-kit']);
    expect(targets[TIME_RULES]).toEqual({ lines: 95 });
    expect(Object.keys(targets)).toEqual([TIME_RULES]);
  });

  it('still applies the time-rules target to a U4-scoped run', () => {
    expect(pathTargets(['u4-decisions-time'])[TIME_RULES]).toEqual({ lines: 95 });
  });

  it('applies no other unit target (U6 rules) to a U10-scoped run', () => {
    expect(pathTargets(['u10-visual-kit'])[U6_RULES]).toBeUndefined();
    expect(pathTargets(['u6-governance'])[U6_RULES]).toEqual({ lines: 95 });
  });

  // U11: five -> eight targets, because U11 added three path targets (NFR9.11).
  // U12: eight -> eleven targets, because U12 added three path targets (NFR9.22).
  // U9: eleven -> fourteen targets, because U9 added three path targets (NFR9.32).
  // U13: fourteen -> seventeen targets, because U13 added three path targets (NFR9.42).
  // U14: seventeen -> twenty targets, because U14 added three path targets (NFR9.52).
  // Build and Test: twenty -> twenty-two, value-metrics/ split into the U12 and U13 files.
  // U15: twenty-two -> twenty-four, because U15 added two path targets (NFR9.152).
  // U18: twenty-four -> twenty-five, because U18 added MetricCard.tsx (NFR9.183).
  // U19: twenty-five -> twenty-seven, because U19 added the explorer panel store and the split
  // panel owner rules (NFR9.192; both measured at 95%+ in a U19-scoped run).
  // U20: twenty-seven -> twenty-eight, because U20 added trace-state.ts (NFR9.202).
  // U16: twenty-eight -> twenty-nine, because U16 added adoption/judge.ts (nfr-design M-2).
  // U17: twenty-nine -> thirty-one, because U17 added plugin-attribution.ts and gantt-groups.ts
  // (nfr-design/logical-components.md; both measured at 95%+ in a U17-scoped run).
  // U21: thirty-one -> thirty-two, because U21 added plugin-spread.ts (outside calc/**, so the
  // U8 owner list is unchanged; measured at 95%+ in a U21-scoped run).
  // U22: thirty-two -> thirty-four, because U22 added delta-format.ts and value-format.ts
  // (NFR9.221; both measured at 95%+ in a U22-scoped run).
  // U23: thirty-four -> thirty-nine, because U23 added its five pure value calculations
  // (NFR9.231; all five measured at 100% in a U23-scoped run).
  // U27: thirty-nine -> forty-one, because U27 added feed-groups.ts and label-visibility.ts
  // (NFR9.271; both measured at 100% in a U27-scoped run).
  // U24: forty-one -> forty-three, because U24 added lead-template.ts and insights-view.ts
  // (NFR9.241; both measured at 100% in a U24-scoped run).
  // U25: forty-three -> forty-seven, because U25 added hero-delta.ts, good-direction.ts,
  // hero-chips.ts and trend-view.ts (NFR9.251; all four measured at 100% in a U25-scoped run).
  // U28: forty-seven -> forty-eight, because U28 added empty-state-places.ts (NFR9.281).
  // U30: forty-eight -> fifty-one, because U30 added stable.ts, use-resource.ts and
  // LazyPlace.tsx (BR304.2, NFR9.301).
  // U37: fifty-one -> fifty-three, because U37 added tokens.ts and style-rules.ts (BR376.3,
  // NFR9.371).
  // U32: fifty-three -> fifty-five, because U32 added anomalies/detect.ts and
  // record-reader/deferred-backlog.ts (AC1.5.3, NFR9.321).
  // U38: fifty-five -> fifty-seven, because U38 added table-cells.ts and gauge-text.ts
  // (NFR9.381).
  // U31: fifty-seven -> sixty-two, because U31 added freshness.ts, progress.ts,
  // audit-chunks.ts, cache-codec.ts and error-fields.ts (NFR9.311).
  // U33: sixty-two -> sixty-seven, because U33 added fact-pack.ts, numbers.ts, verify.ts, key.ts
  // and cache-codec.ts of u11-briefing/briefing (NFR9.331).
  // U39: sixty-seven -> sixty-nine, because U39 added top-bar-items.ts and
  // sample-notice-storage.ts (NFR9.391).
  // U40: sixty-nine -> seventy-one, because U40 added phase-progress.ts and axis-ticks.ts
  // (NFR9.401).
  // U41: seventy-one -> seventy-two, because U41 added cost-view.ts (NFR9.411).
  // U34: seventy-two -> seventy-three, because U34 added privacy.ts (NFR9.342).
  // U35: seventy-three -> eighty-one, because U35 added wire-request.ts, model-prices.ts,
  // gateway-errors.ts, settings-rules.ts, briefing-models.ts, bedrock-client.ts, real-port.ts and
  // the settings door boundary.tsx (NFR9.351).
  // U43: eighty-one -> eighty-four, because U43 added space-status.ts, glossary.ts and
  // term-of-source.ts (NFR9.431).
  // U36: eighty-four -> eighty-nine, because U36 added consent-rules.ts, usage-window.ts,
  // sample-briefings.ts, mode.ts and usage-ledger.ts (NFR9.361, RD-6).
  // U44: eighty-nine -> ninety-two, because U44 added fact-drafts.ts, org-pack.ts and
  // org-line-state.ts (NFR9.441).
  // U45: ninety-two -> ninety-four, because U45 added briefing/diff.ts and report/report-section.ts
  // (NFR9.451).
  it('applies all ninety-four targets at 95% to a full run', () => {
    const targets = pathTargets([]);
    expect(Object.keys(targets)).toEqual(PATH_TARGETS.map(([glob]) => glob));
    expect(Object.keys(targets)).toHaveLength(94);
    expect(Object.values(targets).every((t) => t.lines === 95)).toBe(true);
  });

  it('applies only the three U43 targets to a U43-scoped run and includes the U43 globs (NFR9.431)', () => {
    const U43_FILES = [
      'src/server/u11-briefing/anomalies/space-status.ts',
      'src/shared/glossary/glossary.ts',
      'src/shared/glossary/term-of-source.ts',
    ];
    const targets = pathTargets(scopedUnits(['run', 'tests/u43-space-status-glossary']));
    expect(Object.keys(targets)).toEqual(U43_FILES);
    expect(Object.values(targets).every((t) => t.lines === 95)).toBe(true);
    // The owners of the U32 and U33 paths U43 changes (detect.ts, fact-pack.ts) keep them.
    expect(targets['src/server/u11-briefing/briefing/fact-pack.ts']).toBeUndefined();
    expect(pathTargets(['u32-anomalies'])[U43_FILES[0]!]).toBeUndefined();
    expect(include('server')).toContain('tests/u43-space-status-glossary/server/**/*.test.ts');
    expect(include('web')).toContain('tests/u43-space-status-glossary/web/**/*.test.tsx');
    // Its two timings join the U32 perf file: the perf group stays at ten files.
    expect(include('perf')).toHaveLength(10);
  });

  it('applies only the eight U35 targets to a U35-scoped run and includes the U35 globs (NFR9.351)', () => {
    const U35_FILES = [
      'src/server/u11-briefing/briefing/wire-request.ts',
      'src/server/u11-briefing/briefing/model-prices.ts',
      'src/server/u11-briefing/briefing/gateway-errors.ts',
      'src/server/u11-briefing/briefing/settings-rules.ts',
      'src/shared/briefing-models.ts',
      'src/server/u11-briefing/briefing/bedrock-client.ts',
      'src/server/u11-briefing/briefing/real-port.ts',
      'src/web/u11-briefing/settings/boundary.tsx',
    ];
    const targets = pathTargets(scopedUnits(['run', 'tests/u35-bedrock-client']));
    expect(Object.keys(targets)).toEqual(U35_FILES);
    expect(Object.values(targets).every((t) => t.lines === 95)).toBe(true);
    // The owner of the U33 paths U35 changes (cache-codec.ts, service.ts) keeps them; U35 does not.
    expect(targets['src/server/u11-briefing/briefing/cache-codec.ts']).toBeUndefined();
    expect(pathTargets(['u33-briefing-thread'])[U35_FILES[0]!]).toBeUndefined();
    expect(include('server')).toContain('tests/u35-bedrock-client/server/**/*.test.ts');
    expect(include('web')).toContain('tests/u35-bedrock-client/web/**/*.test.tsx');
    // No timing test: the perf group stays at ten files.
    expect(include('perf')).toHaveLength(10);
  });

  it('applies only the one U34 target to a U34-scoped run and includes the U34 globs (NFR9.342)', () => {
    const U34_FILES = ['src/server/u11-briefing/briefing/privacy.ts'];
    const targets = pathTargets(scopedUnits(['run', 'tests/u34-briefing-privacy']));
    expect(Object.keys(targets)).toEqual(U34_FILES);
    expect(targets[U34_FILES[0]!]?.lines).toBe(95);
    // The owner of the U33 paths U34 changes (fact-pack.ts, verify.ts) keeps them; U34 does not.
    expect(pathTargets(['u33-briefing-thread'])[U34_FILES[0]!]).toBeUndefined();
    expect(targets['src/server/u11-briefing/briefing/fact-pack.ts']).toBeUndefined();
    expect(include('server')).toContain('tests/u34-briefing-privacy/server/**/*.test.ts');
    expect(exclude('server')).toContain('tests/u34-briefing-privacy/server/perf/**');
    expect(include('perf')).toContain('tests/u34-briefing-privacy/server/perf/**/*.test.ts');
    expect(include('web')).toContain('tests/u34-briefing-privacy/web/**/*.test.tsx');
  });

  it('applies only the one U41 target to a U41-scoped run and includes the U41 globs (NFR9.411)', () => {
    const U41_FILES = ['src/web/u5-cost/cost-view.ts'];
    const targets = pathTargets(scopedUnits(['run', 'tests/u41-screens-reports-cost']));
    expect(Object.keys(targets)).toEqual(U41_FILES);
    expect(targets[U41_FILES[0]!]?.lines).toBe(95);
    // The owner of the shared paths U41 touches (U13 heat model and donut slices) keeps them.
    expect(pathTargets(['u13-cost-report-charts'])[U41_FILES[0]!]).toBeUndefined();
    expect(include('server')).toContain('tests/u41-screens-reports-cost/web/**/*.test.ts');
    expect(include('web')).toContain('tests/u41-screens-reports-cost/web/**/*.test.tsx');
  });

  it('applies only the two U40 targets to a U40-scoped run and includes the U40 globs (NFR9.401)', () => {
    const U40_FILES = [
      'src/web/app-shell/visual/phase-progress.ts',
      'src/web/u4-decisions-time/graph/axis-ticks.ts',
    ];
    const targets = pathTargets(scopedUnits(['run', 'tests/u40-screens-intent-detail']));
    expect(Object.keys(targets)).toEqual(U40_FILES);
    expect(U40_FILES.every((f) => targets[f]?.lines === 95)).toBe(true);
    // The owners of the paths U40 touches (U17 gantt groups, U27 label visibility) keep theirs.
    expect(U40_FILES.some((f) => pathTargets(['u17-gantt-plugin-stages'])[f] !== undefined)).toBe(
      false,
    );
    expect(U40_FILES.some((f) => pathTargets(['u27-feed-graph'])[f] !== undefined)).toBe(false);
    expect(include('server')).toContain('tests/u40-screens-intent-detail/web/**/*.test.ts');
    expect(include('web')).toContain('tests/u40-screens-intent-detail/web/**/*.test.tsx');
  });

  it('applies only the two U39 targets to a U39-scoped run and includes the U39 globs (NFR9.391)', () => {
    const U39_FILES = [
      'src/web/app-shell/top-bar-items.ts',
      'src/web/u7-demo/sample-notice-storage.ts',
    ];
    const targets = pathTargets(scopedUnits(['run', 'tests/u39-screens-shell-dashboard']));
    expect(Object.keys(targets)).toEqual(U39_FILES);
    expect(U39_FILES.every((f) => targets[f]?.lines === 95)).toBe(true);
    // No other unit's scoped run applies the new U39 targets.
    expect(U39_FILES.some((f) => pathTargets(['u7-demo'])[f] !== undefined)).toBe(false);
    expect(include('server')).toContain('tests/u39-screens-shell-dashboard/server/**/*.test.ts');
    expect(include('web')).toContain('tests/u39-screens-shell-dashboard/web/**/*.test.tsx');
  });

  it('applies only the five U23 targets to a U23-scoped run and includes the U23 folders (NFR9.231)', () => {
    const U23_FILES = [
      'src/server/u10-value-insights/leverage.ts',
      'src/server/u10-value-insights/scale.ts',
      'src/server/u10-value-insights/savings.ts',
      'src/server/u10-value-insights/lead.ts',
      'src/server/u10-value-insights/assurance.ts',
    ];
    const targets = pathTargets(scopedUnits(['run', 'tests/u23-value-server', '--coverage']));
    expect(Object.keys(targets)).toEqual(U23_FILES);
    expect(U23_FILES.every((f) => targets[f]?.lines === 95)).toBe(true);
    // No other unit's scoped run applies the new U23 targets.
    expect(U23_FILES.some((f) => pathTargets(['u8-reports-analytics'])[f] !== undefined)).toBe(
      false,
    );
    // Missing registrations would leave the whole unit's tests silently not run (R-05).
    expect(include('server')).toContain('tests/u23-value-server/server/**/*.test.ts');
    expect(include('perf')).toContain('tests/u23-value-server/server/perf/**/*.test.ts');
    expect(include('memory')).toContain('tests/u23-value-server/server/memory/**/*.test.ts');
    expect(exclude('server')).toContain('tests/u23-value-server/server/perf/**');
    expect(exclude('server')).toContain('tests/u23-value-server/server/memory/**');
  });

  it('applies only the two U27 targets to a U27-scoped run and includes the U27 folders (NFR9.271)', () => {
    const U27_FILES = [
      'src/web/u4-decisions-time/feed/feed-groups.ts',
      'src/web/u4-decisions-time/graph/label-visibility.ts',
    ];
    const targets = pathTargets(scopedUnits(['run', 'tests/u27-feed-graph', '--coverage']));
    expect(Object.keys(targets)).toEqual(U27_FILES);
    expect(U27_FILES.every((f) => targets[f]?.lines === 95)).toBe(true);
    // A U4- or U11-scoped run does not apply the new U27 targets.
    expect(U27_FILES.some((f) => pathTargets(['u4-decisions-time'])[f] !== undefined)).toBe(false);
    expect(U27_FILES.some((f) => pathTargets(['u11-intent-detail'])[f] !== undefined)).toBe(false);
    // Missing registrations would leave the unit's tests silently not run.
    expect(include('server')).toContain('tests/u27-feed-graph/web/**/*.test.ts');
    expect(include('web')).toContain('tests/u27-feed-graph/web/**/*.test.tsx');
  });

  it('applies only the two U24 targets to a U24-scoped run and includes the U24 folders (NFR9.241)', () => {
    const U24_FILES = [
      'src/web/u10-value-insights/lead-template.ts',
      'src/web/u10-value-insights/insights-view.ts',
    ];
    const targets = pathTargets(scopedUnits(['run', 'tests/u24-value-dashboard', '--coverage']));
    expect(Object.keys(targets)).toEqual(U24_FILES);
    expect(U24_FILES.every((f) => targets[f]?.lines === 95)).toBe(true);
    // The U23 server unit's scoped run does not apply the new U24 screen targets.
    expect(U24_FILES.some((f) => pathTargets(['u23-value-server'])[f] !== undefined)).toBe(false);
    expect(U24_FILES.some((f) => pathTargets(['u22-value-kit'])[f] !== undefined)).toBe(false);
    // Missing registrations would leave the unit's tests silently not run.
    expect(include('server')).toContain('tests/u24-value-dashboard/web/**/*.test.ts');
    expect(include('web')).toContain('tests/u24-value-dashboard/web/**/*.test.tsx');
  });

  it('applies only the four U25 targets to a U25-scoped run and includes the U25 folders (NFR9.251)', () => {
    const U25_FILES = [
      'src/server/u8-reports-analytics/value-metrics/hero-delta.ts',
      'src/server/u8-reports-analytics/value-metrics/good-direction.ts',
      'src/web/u8-reports-analytics/hero-chips.ts',
      'src/web/u8-reports-analytics/trend-view.ts',
    ];
    const targets = pathTargets(scopedUnits(['run', 'tests/u25-report-chips', '--coverage']));
    expect(Object.keys(targets)).toEqual(U25_FILES);
    expect(U25_FILES.every((f) => targets[f]?.lines === 95)).toBe(true);
    // The owners of the paths U25 touches keep their own targets; theirs do not gain U25's.
    expect(U25_FILES.some((f) => pathTargets(['u12-dashboard-hero'])[f] !== undefined)).toBe(false);
    expect(U25_FILES.some((f) => pathTargets(['u13-cost-report-charts'])[f] !== undefined)).toBe(
      false,
    );
    // Missing registrations would leave the unit's tests silently not run.
    expect(include('server')).toContain('tests/u25-report-chips/server/**/*.test.ts');
    expect(include('server')).toContain('tests/u25-report-chips/web/**/*.test.ts');
    expect(include('web')).toContain('tests/u25-report-chips/web/**/*.test.tsx');
    expect(include('perf')).toContain('tests/u25-report-chips/server/perf/**/*.test.ts');
    expect(exclude('server')).toContain('tests/u25-report-chips/server/perf/**');
  });

  it('applies only the U28 target to a U28-scoped run and includes the U28 folders (NFR9.281)', () => {
    const U28_FILE = 'src/web/app-shell/empty-states/empty-state-places.ts';
    const targets = pathTargets(scopedUnits(['run', 'tests/u28-visual-polish', '--coverage']));
    expect(Object.keys(targets)).toEqual([U28_FILE]);
    expect(targets[U28_FILE]).toEqual({ lines: 95 });
    // The owner of the donut path U28 touches keeps its own target set without U28's file.
    expect(pathTargets(['u13-cost-report-charts'])[U28_FILE]).toBeUndefined();
    // Missing registrations would leave the unit's tests silently not run.
    expect(include('server')).toContain('tests/u28-visual-polish/server/**/*.test.ts');
    expect(include('server')).toContain('tests/u28-visual-polish/web/**/*.test.ts');
    expect(include('web')).toContain('tests/u28-visual-polish/web/**/*.test.tsx');
  });

  it('reads one- and two-digit unit folders from the arguments and includes the U10 folders', () => {
    expect(
      scopedUnits([
        'run',
        'tests/u10-visual-kit/server/x.test.ts',
        'tests/u4-decisions-time/server',
        '--coverage',
        'src/u10-visual-kit',
      ]),
    ).toEqual(['u10-visual-kit', 'u4-decisions-time']);
    expect(include('server')).toContain('tests/u10-visual-kit/server/**/*.test.ts');
    expect(include('web')).toContain('tests/u10-visual-kit/web/**/*.test.tsx');
  });

  it('applies the three U11 files to a U11-scoped run and includes the U11 folders (NFR9.12)', () => {
    const targets = pathTargets(scopedUnits(['run', 'tests/u11-intent-detail', '--coverage']));
    expect(Object.keys(targets)).toEqual(U11_FILES);
    expect(U11_FILES.every((f) => targets[f]?.lines === 95)).toBe(true);
    // A U4-scoped run does not exercise the new U11 files, so their targets are not applied.
    expect(U11_FILES.some((f) => pathTargets(['u4-decisions-time'])[f] !== undefined)).toBe(false);
    expect(include('server')).toContain('tests/u11-intent-detail/server/**/*.test.ts');
    expect(include('web')).toContain('tests/u11-intent-detail/web/**/*.test.tsx');
  });

  it('applies the three U12 targets to a U12-scoped run and includes the three U12 globs (NFR9.21, NFR9.22)', () => {
    const targets = pathTargets(scopedUnits(['run', 'tests/u12-dashboard-hero', '--coverage']));
    expect(U12_FILES.every((f) => targets[f]?.lines === 95)).toBe(true);
    // U12 owns no shared path (time rules, ledger, calc): its tests cover only part of them.
    expect(Object.keys(targets)).toEqual(U12_FILES);
    expect(pathTargets(['u5-cost'])[U5_LEDGER]).toEqual({ lines: 95 });
    expect(pathTargets(['u8-reports-analytics'])[U8_CALC]).toEqual({ lines: 95 });
    // No other unit's scoped run applies the new U12 targets.
    expect(U12_FILES.some((f) => pathTargets(['u8-reports-analytics'])[f] !== undefined)).toBe(
      false,
    );
    // Missing globs would leave the plain .ts screen-side tests silently not run.
    expect(include('server')).toContain('tests/u12-dashboard-hero/server/**/*.test.ts');
    expect(include('server')).toContain('tests/u12-dashboard-hero/web/**/*.test.ts');
    expect(include('web')).toContain('tests/u12-dashboard-hero/web/**/*.test.tsx');
  });

  it('applies only the three U9 targets to a U9-scoped run and includes the U9 globs (NFR9.31, NFR9.32)', () => {
    const targets = pathTargets(scopedUnits(['run', 'tests/u9-traceability', '--coverage']));
    expect(Object.keys(targets)).toEqual(U9_FILES);
    expect(U9_FILES.every((f) => targets[f]?.lines === 95)).toBe(true);
    // No other unit's scoped run applies the new U9 targets.
    expect(U9_FILES.some((f) => pathTargets(['u12-dashboard-hero'])[f] !== undefined)).toBe(false);
    expect(include('server')).toContain('tests/u9-traceability/server/**/*.test.ts');
    expect(include('server')).toContain('tests/u9-traceability/web/**/*.test.ts');
    expect(include('web')).toContain('tests/u9-traceability/web/**/*.test.tsx');
    // The memory tests run only in the memory project (forks, --expose-gc).
    expect(exclude('server')).toContain('tests/u9-traceability/server/memory/**');
    expect(include('memory')).toContain('tests/u9-traceability/server/memory/**/*.test.ts');
  });

  it('applies the U13 value-metrics files and the three U13 screen files to a U13-scoped run and includes the U13 globs (NFR9.41, NFR9.42)', () => {
    const targets = pathTargets(scopedUnits(['run', 'tests/u13-cost-report-charts', '--coverage']));
    expect(Object.keys(targets)).toEqual([U13_VALUE_METRICS, ...U13_FILES]);
    expect(U13_FILES.every((f) => targets[f]?.lines === 95)).toBe(true);
    // No other unit's scoped run applies the new U13 targets.
    expect(U13_FILES.some((f) => pathTargets(['u12-dashboard-hero'])[f] !== undefined)).toBe(false);
    expect(include('server')).toContain('tests/u13-cost-report-charts/server/**/*.test.ts');
    expect(include('server')).toContain('tests/u13-cost-report-charts/web/**/*.test.ts');
    expect(include('web')).toContain('tests/u13-cost-report-charts/web/**/*.test.tsx');
  });

  it('applies only the two U19 targets to a U19-scoped run and includes the U19 globs (NFR9.192)', () => {
    const U19_FILES = [
      'src/web/u1-walking-skeleton/explorer-panel-state.ts',
      'src/web/app-shell/split-panel-owner.ts',
    ];
    const targets = pathTargets(scopedUnits(['run', 'tests/u19-explorer-master-detail']));
    expect(Object.keys(targets)).toEqual(U19_FILES);
    expect(U19_FILES.every((f) => targets[f]?.lines === 95)).toBe(true);
    // No other unit's scoped run applies the new U19 targets.
    expect(U19_FILES.some((f) => pathTargets(['u1-walking-skeleton'])[f] !== undefined)).toBe(
      false,
    );
    expect(include('server')).toContain('tests/u19-explorer-master-detail/server/**/*.test.ts');
    expect(include('web')).toContain('tests/u19-explorer-master-detail/web/**/*.test.tsx');
  });

  it('applies only the three U14 targets to a U14-scoped run and includes the U14 globs (NFR9.51, NFR9.52)', () => {
    const targets = pathTargets(scopedUnits(['run', 'tests/u14-polish-fixes', '--coverage']));
    expect(Object.keys(targets)).toEqual(U14_FILES);
    expect(U14_FILES.every((f) => targets[f]?.lines === 95)).toBe(true);
    // No other unit's scoped run applies the new U14 targets.
    expect(U14_FILES.some((f) => pathTargets(['u3-hierarchy-people'])[f] !== undefined)).toBe(
      false,
    );
    expect(include('server')).toContain('tests/u14-polish-fixes/server/**/*.test.ts');
    expect(include('server')).toContain('tests/u14-polish-fixes/web/**/*.test.ts');
    expect(include('web')).toContain('tests/u14-polish-fixes/web/**/*.test.tsx');
  });
});
