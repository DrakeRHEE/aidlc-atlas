// U31 test configuration (NFR9.311, NFR9.312; performance-design.md section 5): a U31-scoped run
// applies only the five U31 path targets at 95%; the unit's folders are in the server, web and
// perf projects, its timings are out of the server project, and the perf group has eight files.
import { describe, expect, it } from 'vitest';
import config, { pathTargets, scopedUnits } from '../../../vitest.config.ts';

type Project = { test: { name: string; include: string[]; exclude?: string[] } };
const projects = (config as unknown as { test: { projects: Project[] } }).test.projects;
const project = (name: string) => projects.find((p) => p.test.name === name)!.test;

describe('U31 vitest configuration', () => {
  it('applies only the five U31 targets to a U31-scoped run', () => {
    const units = scopedUnits(['tests/u31-read-robustness']);
    expect(units).toEqual(['u31-read-robustness']);
    expect(Object.keys(pathTargets(units))).toEqual([
      'src/server/snapshot/freshness.ts',
      'src/server/record-reader/progress.ts',
      'src/server/record-reader/audit-chunks.ts',
      'src/server/reread/cache-codec.ts',
      'src/server/error-fields.ts',
    ]);
  });

  // U33 (NFR9.331): the briefing timings make the perf group nine files.
  // U34 (NFR1.341-NFR1.343): the privacy timings with 2,000 people make it ten.
  it('registers the U31 folders and keeps the timings in the perf group (ten files)', () => {
    expect(project('server').include).toContain('tests/u31-read-robustness/server/**/*.test.ts');
    expect(project('server').exclude).toContain('tests/u31-read-robustness/server/perf/**');
    expect(project('web').include).toContain('tests/u31-read-robustness/web/**/*.test.tsx');
    expect(project('perf').include).toContain('tests/u31-read-robustness/server/perf/**/*.test.ts');
    expect(project('perf').include).toHaveLength(10);
  });
});
