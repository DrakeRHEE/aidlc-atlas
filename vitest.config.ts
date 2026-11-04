import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';

// Four projects share one coverage report (cicd-pipeline.md section 7; U7 adds its server and
// screen tests to the server and web projects without a path target, NFR9.14; U8 adds its
// tests the same way, with two path targets, NFR9.15). The line-coverage
// floor (80%) is the project-wide target from team.md Testing Posture and is never lowered
// to pass a step.
//   server - U1-U6 server tests (Git and memory tests run in their own projects), plus the
//            plain .ts screen-side tests under tests/u3-*/web/, tests/u4-*/web/,
//            tests/u5-*/web/ and tests/u6-*/web/ (no DOM)
//   git    - Git hosting tests against the fake HTTPS server; forks, so the test CA from the
//            global setup is trusted through NODE_EXTRA_CA_CERTS when each worker starts
//   memory - rss measurements; forks with --expose-gc so global.gc() exists
//   web    - U1 and U2 screen tests (jsdom + React Testing Library)
const SERVER_ENV = { ATLAS_DEMO_SELF: 'off' };

// Per-path line coverage targets and the unit that owns each one.
const PATH_TARGETS: ReadonlyArray<readonly [glob: string, owner: string]> = [
  // U4 path target (NFR9.10, ADR-002): the shared time rules.
  ['src/shared/time-rules/**', 'u4-decisions-time'],
  // U5 path target (NFR9.12): the cost ledger (money arithmetic).
  ['src/server/u5-cost/ledger/**', 'u5-cost'],
  // U6 path target (NFR9.13): the plugin status, version and document rules.
  ['src/server/u6-governance/rules/**', 'u6-governance'],
  // U8 path targets (NFR9.15): the report numbers and the export file formats.
  ['src/server/u8-reports-analytics/calc/**', 'u8-reports-analytics'],
  ['src/web/u8-reports-analytics/export/{csv,markdown,escape,pages}.ts', 'u8-reports-analytics'],
];

/**
 * Every path target applies to a full run. A unit-scoped run (`vitest run tests/<unit>`)
 * checks only the targets that unit owns: another unit's path is not exercised by these tests,
 * so its figure there says nothing (Build and Test, per-unit evidence). No value is lowered.
 */
function pathTargets(): Record<string, { lines: number }> {
  const scoped = new Set(
    process.argv.flatMap((arg) => /^tests\/(u\d-[a-z-]+)/.exec(arg)?.slice(1) ?? []),
  );
  return Object.fromEntries(
    PATH_TARGETS.filter(([, owner]) => scoped.size === 0 || scoped.has(owner)).map(([glob]) => [
      glob,
      { lines: 95 },
    ]),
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
          ],
          exclude: [
            'tests/u2-ingestion/server/git/**',
            'tests/u2-ingestion/server/memory/**',
            'tests/u3-hierarchy-people/server/memory/**',
            'tests/u4-decisions-time/server/memory/**',
            'tests/u5-cost/server/memory/**',
            'tests/u6-governance/server/memory/**',
          ],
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
      thresholds: { lines: 80, ...pathTargets() },
    },
  },
});
