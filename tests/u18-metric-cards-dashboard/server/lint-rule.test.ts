// U18 lint rule self-test (NFR9.181, security-design.md section 4): the real eslint.config.js -
// not a copy - bans the hand-drawn big-number literal in src/web/ and exempts VisualKit. The
// ESLint class reads the repository config, so block order and the exception block are
// exercised exactly as `npm run lint` runs them ("works in this config", not "the rule
// exists"). The rule guards only the value-large literal; the key-label card replacements are
// asserted by the U18 web tests and the code-summary table.
import { ESLint } from 'eslint';
import { describe, expect, it } from 'vitest';

const VIOLATION = [
  "import Box from '@cloudscape-design/components/box';",
  'export const Probe = () => <Box variant="awsui-value-large">1</Box>;',
  '',
].join('\n');

const RULE = 'no-restricted-syntax';
const eslint = new ESLint({ cwd: process.cwd() });

async function ruleErrors(filePath: string): Promise<string[]> {
  const [result] = await eslint.lintText(VIOLATION, { filePath, warnIgnored: true });
  return (result?.messages ?? []).filter((m) => m.ruleId === RULE).map((m) => m.message);
}

describe('U18 value-large ban (NFR9.181)', () => {
  it('flags the literal in ordinary web code', async () => {
    const errors = await ruleErrors('src/web/foo/Bar.tsx');
    expect(errors.length).toBeGreaterThanOrEqual(1);
    expect(errors[0]).toContain('MetricCard');
  });

  it('exempts VisualKit, where MetricCard itself draws the variant', async () => {
    expect(await ruleErrors('src/web/app-shell/visual/Probe.tsx')).toEqual([]);
  });
});
