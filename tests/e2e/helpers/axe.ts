// Shared axe check of the end-to-end tests (U10 BR83.4, NFR3.2, logical-components.md 2.5):
// every violation counts, whatever its impact (minor, moderate, serious, critical; team.md
// Testing Posture). Before U10 each spec kept its own copy filtered to serious and critical.
// Returns one line per violation - "label: rule id [impact] (targets) summary" - and asserts
// nothing; the specs gather the lines and expect none.
import AxeBuilder from '@axe-core/playwright';
import type { Page } from '@playwright/test';

export async function axeViolations(page: Page, label: string): Promise<string[]> {
  const result = await new AxeBuilder({ page }).analyze();
  return result.violations.map(
    (v) =>
      `${label}: ${v.id} [${v.impact ?? 'unknown'}] (${v.nodes
        .map((n) => `${n.target.join(' ')} ${n.failureSummary ?? ''}`.trim())
        .join(', ')})`,
  );
}
