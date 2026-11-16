// U37 end to end (US5.1 AC5.1.4, BR372.4, NFR3.374) on the sample records: the dashboard, cost
// and people screens keep at least 20px (the l spacing step) between vertically stacked page
// containers, in light and dark; axe finds nothing of any impact on those screens in light and
// dark; no console error, page error or 4xx/5xx answer. The screens are reached through the
// shell navigation (opened below 1600px), the dark theme through the [설정] menu. The real
// Chromium build runs this file (the U14 / U21 / U24-U28 precedent).
import { expect, test, type APIRequestContext, type Page } from '@playwright/test';
import { E2E_PORT } from '../../../playwright.config.ts';
import { axeViolations } from '../helpers/axe.ts';
import { ensureNavigationOpen } from '../helpers/navigation.ts';
import { watchProblems } from '../helpers/problems.ts';
import { chooseSetting } from '../helpers/settings.ts';

test.use({ channel: 'chromium' });

/** The l spacing step (tokens.css --atlas-space-l). */
const PAGE_GAP = 20;
const headers = { origin: `http://127.0.0.1:${E2E_PORT}` };

/** Sample mode, Korean, light - before and after every test (a failed dark test resets too). */
async function reset(request: APIRequestContext): Promise<void> {
  await request.put('/api/v1/settings', {
    headers,
    data: { dataMode: 'demo', language: 'ko', theme: 'light', autoIntervalMinutes: 5 },
  });
}
test.beforeEach(async ({ request }) => reset(request));
test.afterEach(async ({ request }) => reset(request));

const SCREENS = [
  { name: 'dashboard', href: '/', ready: 'dashboard-org-table' },
  // U41 (BR416.2): the share tables are table views; the daily cost container is the last part
  // the lazy chunk adds, so the gaps are measured once it is there.
  { name: 'cost', href: '/cost', ready: 'u5-chart-daily-card' },
  { name: 'people', href: '/people', ready: 'people-suggestions' },
] as const;

/** Opens a screen through the shell navigation and waits for its last section. */
async function openScreen(page: Page, screen: (typeof SCREENS)[number]): Promise<void> {
  if (screen.href === '/') {
    await page.goto('/');
  } else {
    await ensureNavigationOpen(page);
    await page.getByTestId('shell-navigation').locator(`a[href="${screen.href}"]`).first().click();
  }
  await expect(page.getByTestId(screen.ready).first()).toBeVisible({ timeout: 15_000 });
}

/**
 * The vertical gaps between the page's top-level Cloudscape containers (Container and the
 * container of a Table) that stack one above the other and overlap sideways; containers side
 * by side in a grid row are not a vertical pair.
 */
async function containerGaps(page: Page): Promise<Array<{ gap: number; between: string }>> {
  return page.evaluate(() => {
    const ROOT = '[class*="awsui_root_14iqq"]';
    const main = document.querySelector('main') ?? document.body;
    const all = [...main.querySelectorAll<HTMLElement>(ROOT)].filter(
      (el) => el.parentElement?.closest(ROOT) === null && el.getBoundingClientRect().height > 0,
    );
    const boxes = all
      .map((el) => ({ el, r: el.getBoundingClientRect() }))
      .sort((a, b) => a.r.top - b.r.top || a.r.left - b.r.left);
    const label = (el: HTMLElement) =>
      el.querySelector('[data-testid]')?.getAttribute('data-testid') ??
      el.textContent?.trim().slice(0, 24) ??
      '?';
    const out: Array<{ gap: number; between: string }> = [];
    boxes.forEach((a, i) => {
      // The nearest container below this one that overlaps it sideways.
      const below = boxes
        .slice(i + 1)
        .find((b) => b.r.top >= a.r.bottom - 1 && b.r.left < a.r.right && b.r.right > a.r.left);
      if (below) {
        out.push({
          gap: Math.round((below.r.top - a.r.bottom) * 10) / 10,
          between: `${label(a.el)} -> ${label(below.el)}`,
        });
      }
    });
    return out;
  });
}

for (const theme of ['light', 'dark'] as const) {
  test(`keeps ${PAGE_GAP}px or more between stacked page containers, ${theme} (AC5.1.4, BR372.4)`, async ({
    page,
  }) => {
    const problems = watchProblems(page);
    await page.goto('/');
    await expect(page.getByTestId('dashboard-org-table')).toBeVisible({ timeout: 15_000 });
    if (theme === 'dark') await chooseSetting(page, 'top-bar-theme');
    if (theme === 'dark') await expect(page.locator('body')).toHaveClass(/awsui-dark-mode/);
    else await expect(page.locator('body')).not.toHaveClass(/awsui-dark-mode/);
    const tight: string[] = [];
    for (const screen of SCREENS) {
      await openScreen(page, screen);
      const gaps = await containerGaps(page);
      expect(gaps.length, `${screen.name}: stacked container pairs`).toBeGreaterThan(0);
      for (const g of gaps) {
        if (g.gap < PAGE_GAP - 0.5) tight.push(`${screen.name} ${theme}: ${g.gap}px ${g.between}`);
      }
    }
    expect(tight).toEqual([]);
    expect(problems()).toEqual([]);
  });

  test(`finds no axe violation of any impact on the three screens, ${theme} (NFR3.374)`, async ({
    page,
  }) => {
    const problems = watchProblems(page);
    await page.goto('/');
    await expect(page.getByTestId('dashboard-org-table')).toBeVisible({ timeout: 15_000 });
    if (theme === 'dark') await chooseSetting(page, 'top-bar-theme');
    const findings: string[] = [];
    for (const screen of SCREENS) {
      await openScreen(page, screen);
      findings.push(...(await axeViolations(page, `${screen.name} ${theme}`)));
    }
    expect(findings).toEqual([]);
    expect(problems()).toEqual([]);
  });
}
