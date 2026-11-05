// U10 test settings (BR83.3, NFR9.2, logical-components.md 2.4): the unit pattern takes
// two-digit unit numbers, a unit-scoped run applies only the path targets whose owner list
// names that unit, a full run applies all five, and the U10 test folders are included.
import { describe, expect, it } from 'vitest';
import config, { pathTargets, PATH_TARGETS, scopedUnits } from '../../../vitest.config.ts';

const TIME_RULES = 'src/shared/time-rules/**';
const U6_RULES = 'src/server/u6-governance/rules/**';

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

  it('applies all five targets at 95% to a full run', () => {
    const targets = pathTargets([]);
    expect(Object.keys(targets)).toEqual(PATH_TARGETS.map(([glob]) => glob));
    expect(Object.keys(targets)).toHaveLength(5);
    expect(Object.values(targets).every((t) => t.lines === 95)).toBe(true);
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
    const projects = (config.test?.projects ?? []) as Array<{
      test: { name: string; include: string[] };
    }>;
    const include = (name: string) => projects.find((p) => p.test.name === name)?.test.include;
    expect(include('server')).toContain('tests/u10-visual-kit/server/**/*.test.ts');
    expect(include('web')).toContain('tests/u10-visual-kit/web/**/*.test.tsx');
  });
});
