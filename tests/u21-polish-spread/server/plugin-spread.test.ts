// U21 plugin-spread fold (BR131.1-BR131.2; NFR1.212, NFR1.216, NFR6.211): the two emit
// branches, every boundary input (total function), the sort, the stamp-sourced name, and the
// pure 2,000 x 50 fold inside the NFR1.211 limit. The file is imported and called directly
// (PATH_TARGETS [u21-polish-spread], 95%).
import { describe, expect, it } from 'vitest';
import type {
  AidlcAdoptionProject,
  AidlcAdoptionSummary,
} from '../../../src/shared/contracts/index.ts';
import { NO_ORG_NAME, spreadRows } from '../../../src/server/u8-reports-analytics/plugin-spread.ts';

const FACTOR = process.env.CI === 'true' ? 2 : 1;

function project(
  projectKey: string,
  orgKey: string,
  enabled: readonly string[],
  unknown = false,
): AidlcAdoptionProject {
  return { projectKey, orgKey, unknown, enabled };
}

function summaryOf(
  plugins: readonly string[],
  projects: readonly AidlcAdoptionProject[],
): AidlcAdoptionSummary {
  return { snapshotId: 'snap-u21', plugins, projects };
}

const NAMES = new Map([
  ['org/a', 'alpha'],
  ['org/b', 'beta'],
]);

describe('U21 spreadRows branches (BR131.1)', () => {
  it('emits only the pairs an organization uses, with its judgeable and unknown counts (Q2 A)', () => {
    const rows = spreadRows(
      summaryOf(
        ['prd', 'kit'],
        [
          project('org/a/p1', 'org/a', ['prd']),
          project('org/a/p2', 'org/a', ['prd', 'kit']),
          project('org/a/p3', 'org/a', []),
          project('org/a/p4', 'org/a', [], true),
          project('org/b/p1', 'org/b', []),
        ],
      ),
      NAMES,
    );
    // org/b enabled nothing -> no row at all (its judgeable is 1, not 0).
    expect(rows).toEqual([
      {
        orgKey: 'org/a',
        orgName: 'alpha',
        plugin: 'kit',
        adopted: 1,
        judgeable: 3,
        unknownCount: 1,
      },
      {
        orgKey: 'org/a',
        orgName: 'alpha',
        plugin: 'prd',
        adopted: 2,
        judgeable: 3,
        unknownCount: 1,
      },
    ]);
  });

  it('emits one row per column name for an organization whose every project is unknown (review R-1)', () => {
    const rows = spreadRows(
      summaryOf(
        ['prd', 'kit'],
        [project('org/a/p1', 'org/a', [], true), project('org/a/p2', 'org/a', [], true)],
      ),
      NAMES,
    );
    expect(rows).toEqual([
      {
        orgKey: 'org/a',
        orgName: 'alpha',
        plugin: 'kit',
        adopted: 0,
        judgeable: 0,
        unknownCount: 2,
      },
      {
        orgKey: 'org/a',
        orgName: 'alpha',
        plugin: 'prd',
        adopted: 0,
        judgeable: 0,
        unknownCount: 2,
      },
    ]);
  });

  it('counts a stamp-sourced name outside the column list as its own row (NFR6.211)', () => {
    const rows = spreadRows(
      summaryOf(['prd'], [project('org/a/p1', 'org/a', ['ghost', 'prd'])]),
      NAMES,
    );
    expect(rows.map((r) => r.plugin)).toEqual(['ghost', 'prd']);
    expect(rows.every((r) => r.adopted === 1 && r.judgeable === 1)).toBe(true);
  });
});

describe('U21 spreadRows boundaries (NFR6.211 - total function)', () => {
  it('returns an empty list for no projects (and so for no organizations)', () => {
    expect(spreadRows(summaryOf(['prd'], []), NAMES)).toEqual([]);
    expect(spreadRows(summaryOf([], []), new Map())).toEqual([]);
  });

  it('returns no rows for an all-unknown organization when the column list is empty', () => {
    expect(spreadRows(summaryOf([], [project('org/a/p1', 'org/a', [], true)]), NAMES)).toEqual([]);
  });

  it('answers every organization unknown with column rows per organization', () => {
    const rows = spreadRows(
      summaryOf(
        ['prd'],
        [project('org/a/p1', 'org/a', [], true), project('org/b/p1', 'org/b', [], true)],
      ),
      NAMES,
    );
    expect(rows).toHaveLength(2);
    expect(rows.map((r) => [r.orgName, r.judgeable, r.unknownCount])).toEqual([
      ['alpha', 0, 1],
      ['beta', 0, 1],
    ]);
  });

  it("falls back to the '조직 없음' label for an organization key the directory does not name", () => {
    const rows = spreadRows(summaryOf(['prd'], [project('x/p1', 'org/x', ['prd'])]), NAMES);
    expect(rows).toEqual([
      {
        orgKey: 'org/x',
        orgName: NO_ORG_NAME,
        plugin: 'prd',
        adopted: 1,
        judgeable: 1,
        unknownCount: 0,
      },
    ]);
  });

  it('counts a plugin enabled by several projects once per project (duplicate names)', () => {
    const rows = spreadRows(
      summaryOf(
        ['prd'],
        [
          project('org/a/p1', 'org/a', ['prd']),
          project('org/a/p2', 'org/a', ['prd']),
          project('org/a/p3', 'org/a', ['prd']),
        ],
      ),
      NAMES,
    );
    expect(rows).toEqual([
      {
        orgKey: 'org/a',
        orgName: 'alpha',
        plugin: 'prd',
        adopted: 3,
        judgeable: 3,
        unknownCount: 0,
      },
    ]);
  });

  it('sorts by orgName, then orgKey, then plugin (code units)', () => {
    const names = new Map([
      ['org/z', 'same'],
      ['org/y', 'same'],
      ['org/a', 'zz-last'],
    ]);
    const rows = spreadRows(
      summaryOf(
        [],
        [
          project('a/p', 'org/a', ['b', 'a']),
          project('z/p', 'org/z', ['a']),
          project('y/p', 'org/y', ['a']),
        ],
      ),
      names,
    );
    expect(rows.map((r) => `${r.orgName}|${r.orgKey}|${r.plugin}`)).toEqual([
      'same|org/y|a',
      'same|org/z|a',
      'zz-last|org/a|a',
      'zz-last|org/a|b',
    ]);
  });
});

describe('U21 spreadRows at the design limit (NFR1.212, NFR1.216, NFR1.217)', () => {
  it('folds 2,000 projects x 50 columns within the NFR1.211 limit and emits no unused pair', () => {
    const plugins = Array.from({ length: 50 }, (_, i) => `plugin-${String(i).padStart(2, '0')}`);
    const names = new Map(
      Array.from({ length: 10 }, (_, o) => [`github.com/org-${o}`, `org-${o}`] as const),
    );
    const projects: AidlcAdoptionProject[] = [];
    for (let p = 0; p < 2_000; p += 1) {
      const org = `github.com/org-${p % 10}`;
      // org-9 is all unknown; the rest enable a deterministic half of the columns.
      const unknown = p % 10 === 9;
      const enabled = unknown ? [] : plugins.filter((_, i) => (i + Math.floor(p / 10)) % 2 === 0);
      projects.push(project(`${org}/repo-${p}`, org, enabled, unknown));
    }
    const started = performance.now();
    const rows = spreadRows(summaryOf(plugins, projects), names);
    const ms = performance.now() - started;
    // 9 judged organizations x 50 used pairs + 50 column rows of the unknown organization.
    expect(rows).toHaveLength(9 * 50 + 50);
    expect(rows.every((r) => r.adopted >= 1 || (r.judgeable === 0 && r.unknownCount > 0))).toBe(
      true,
    );
    const unknownRows = rows.filter((r) => r.orgKey === 'github.com/org-9');
    expect(unknownRows).toHaveLength(50);
    expect(unknownRows.every((r) => r.adopted === 0 && r.unknownCount === 200)).toBe(true);
    expect(ms).toBeLessThan(1_000 * FACTOR);
  });
});
