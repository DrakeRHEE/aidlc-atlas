// U21 end to end (BR131-BR133; AC10.1.1-AC10.1.2, AC11.1.1-AC11.1.2, AC12.1.1; NFR3.213-214,
// NFR6.215) on the sample records: the plugin-spread tab (both emit branches, the dash for a
// zero denominator, the empty state, the address kept over a reload), the 900px narrow screen
// (no document sideways scroll on four screens, the table scrolling only inside itself, the
// start button on one line, the collapsed sidebar), zero console errors / page errors / 4xx-5xx
// on every screen this intent changed (the shared watcher, in the full Chromium which asks for
// the favicon like a browser tab; warnings are logged for the code summary, never a bar - Q3
// A), and axe with every impact counted in light and dark. The viewport of a 900px test is set
// BEFORE goto: the width judgement runs once at mount.
import { expect, test, type APIRequestContext, type Page } from '@playwright/test';
import { E2E_PORT } from '../../../playwright.config.ts';
import { axeViolations } from '../helpers/axe.ts';
import { ensureNavigationOpen } from '../helpers/navigation.ts';
import { watchProblems, watchWarnings } from '../helpers/problems.ts';

const ORIGIN = `http://127.0.0.1:${E2E_PORT}`;
const headers = { origin: ORIGIN };
const SPREAD_TAB = '/reports?tab=plugin-spread';
const GANTT =
  '/intents/github.com%2Fdemo-platform%2Fstudio%2Fdefault%2F261103-prd-pilot?tab=timeline';

async function theme(request: APIRequestContext, value: 'light' | 'dark'): Promise<void> {
  const answer = await request.put('/api/v1/settings', {
    headers,
    data: { dataMode: 'demo', language: 'ko', theme: value, autoIntervalMinutes: 5 },
  });
  expect(answer.status()).toBeLessThan(300);
}

test.afterEach(async ({ request }) => {
  await theme(request, 'light');
});

// The headless shell never asks for /favicon.ico; the full Chromium does, like a browser tab
// (the polish.spec.ts reason). The channel holds for the whole file.
test.use({ channel: 'chromium' });

const spreadReady = async (page: Page) => {
  await expect(page.getByTestId('u8-spread-table')).toBeVisible({ timeout: 15_000 });
};

test.describe('plugin-spread tab (AC10.1.1, AC10.1.2)', () => {
  test('shows both emit branches of the sample, the dash for a zero denominator, and keeps the address', async ({
    page,
  }) => {
    await page.goto(SPREAD_TAB);
    await spreadReady(page);
    const rows = await page.evaluate(() => {
      const of = (row: Element, id: string) =>
        row.querySelector(`[data-testid="u8-spread-${id}"]`)?.textContent ?? '';
      return [...document.querySelectorAll('[data-testid="u8-spread-table"] tbody tr')].map(
        (row) => [of(row, 'org'), of(row, 'plugin'), of(row, 'rate'), of(row, 'unknown')],
      );
    });
    // Branch (a): demo-platform judges orders and studio (billing is unknown - Kiro only);
    // orders enables design-handoff and prd-doc, studio enables prd-doc. demo-data's insights
    // composed prd-doc but disabled it, so demo-data has NO row (Q2 A). Branch (b): sandbox has
    // no judgeable harness, so its group shows one row per catalog column with the dash.
    const platform = rows.filter((r) => r[0] === 'demo-platform');
    expect(platform).toEqual([
      ['demo-platform', 'design-handoff', '1/2 (50%)', '확인 불가 1'],
      ['demo-platform', 'prd-doc', '2/2 (100%)', '확인 불가 1'],
    ]);
    expect(rows.some((r) => r[0] === 'demo-data')).toBe(false);
    const dashed = rows.filter((r) => r[2] === '— (분모 0)');
    expect(dashed.map((r) => r[1])).toEqual(['design-handoff', 'prd-doc', 'review-kit']);
    expect(new Set(dashed.map((r) => r[0])).size).toBe(1);
    // The tab survives a reload (BR131.4).
    await page.reload();
    await spreadReady(page);
    await expect(page).toHaveURL(/tab=plugin-spread/);
  });

  test('shows the empty state when no plugin is composed (C39)', async ({ page }) => {
    // The server's real empty answer shape, with the rows emptied (the screen under test is the
    // tab body, not the server, which the u21 server tests cover).
    await page.route('**/api/v1/analytics/plugin-spread*', async (route) => {
      const answer = await route.fetch();
      const body = (await answer.json()) as { data: { rows: unknown[] } };
      body.data.rows = [];
      await route.fulfill({ response: answer, json: body });
    });
    await page.goto(SPREAD_TAB);
    // U46 (BR461.1): the sentence is the empty-state kit's title now.
    await expect(page.getByTestId('u8-spread-empty').getByTestId('empty-state-title')).toHaveText(
      '합성된 플러그인 없음',
      { timeout: 15_000 },
    );
    await page.unroute('**/api/v1/analytics/plugin-spread*');
  });
});

test.describe('900px narrow screen (AC11.1.1, AC11.1.2)', () => {
  test.use({ viewport: { width: 900, height: 900 } });

  const SCREENS: ReadonlyArray<[path: string, ready: string]> = [
    // U39 (BR393.2): the dashboard's ready signal is the organization list (no summary line).
    ['/', 'dashboard-org-table'],
    ['/explore', 'intent-list-name-link'],
    ['/plugins?tab=status', 'u6-status-table'],
    [SPREAD_TAB, 'u8-spread-table'],
  ];

  test('keeps the document from scrolling sideways on all four screens; a table scrolls inside itself', async ({
    page,
  }) => {
    for (const [path, ready] of SCREENS) {
      await page.goto(path);
      await expect(page.getByTestId(ready).first()).toBeVisible({ timeout: 15_000 });
      const overflow = await page.evaluate(() => {
        const root = document.scrollingElement!;
        return root.scrollWidth - root.clientWidth;
      });
      expect(overflow, path).toBeLessThanOrEqual(0);
    }
    // The intent table keeps all six columns inside its own scroll container (Q1 A).
    await page.goto('/explore');
    await expect(page.getByTestId('intent-list-name-link').first()).toBeVisible({
      timeout: 15_000,
    });
    expect(await page.getByRole('columnheader').count()).toBe(6);
  });

  test('keeps [시연 시작] on one line and starts with the sidebar collapsed', async ({ page }) => {
    await page.goto('/');
    await expect(page.getByTestId('dashboard-org-table')).toBeVisible({ timeout: 15_000 });
    const start = page.getByTestId('u7-demo-start');
    await expect(start).toHaveText('시연 시작'); // U37: the play sign is an icon
    const box = (await start.boundingBox())!;
    // One line: the baseline measured 38 px when the text wrapped to two 16 px lines; a single
    // line inside the 28 px min-height control stays close to that height.
    expect(box.height).toBeLessThanOrEqual(32);
    // The sidebar starts collapsed between 900 and 1599 (BR132.2) and the person can open it.
    await expect(page.getByTestId('shell-navigation')).toBeHidden();
    await ensureNavigationOpen(page);
    await expect(page.getByTestId('shell-navigation')).toBeVisible();
  });
});

const CHANGED_SCREENS: ReadonlyArray<[label: string, path: string, ready: string]> = [
  ['plugins-aidlc', '/plugins', 'u6-aidlc-card-name'],
  ['plugins-status', '/plugins?tab=status', 'u6-status-table'],
  ['plugins-internal', '/plugins?tab=internal', 'u6-internal-status-table'],
  ['plugins-versions', '/plugins?tab=versions', 'u6-versions'],
  ['explore', '/explore', 'intent-list-name-link'],
  ['intent-gantt', GANTT, 'u4-gantt-row-head'],
  ['reports-spread', SPREAD_TAB, 'u8-spread-table'],
];

test('keeps console errors, page errors and failed answers at zero on every changed screen (AC12.1.1)', async ({
  page,
}) => {
  test.setTimeout(120_000);
  const warningsOf: string[] = [];
  for (const [label, path, ready] of CHANGED_SCREENS) {
    // A fresh watcher per screen: watching starts right before moving there (NFR6.215).
    const problems = watchProblems(page);
    const warnings = watchWarnings(page);
    await page.goto(path);
    await expect(page.getByTestId(ready).first()).toBeVisible({ timeout: 15_000 });
    await page.waitForLoadState('networkidle');
    expect(problems(), label).toEqual([]);
    warningsOf.push(...warnings().map((w) => `${label}: ${w}`));
    page.removeAllListeners('console');
    page.removeAllListeners('pageerror');
    page.removeAllListeners('response');
  }
  // Q3 A: warnings are recorded for the code summary only, never a pass/fail bar.
  console.log(
    warningsOf.length === 0
      ? 'U21 console warnings: none'
      : `U21 console warnings (${warningsOf.length}):\n${warningsOf.join('\n')}`,
  );
});

for (const shade of ['light', 'dark'] as const) {
  test(`has no axe finding of any impact over the U21 states in ${shade} theme (NFR3.214)`, async ({
    page,
    request,
  }) => {
    test.setTimeout(120_000);
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await theme(request, shade);
    const found: string[] = [];
    // Spread tab with rows.
    await page.goto(SPREAD_TAB);
    await spreadReady(page);
    if (shade === 'dark') await expect(page.locator('body.awsui-dark-mode')).toHaveCount(1);
    found.push(...(await axeViolations(page, `${shade} spread rows`)));
    // Spread tab empty state.
    await page.route('**/api/v1/analytics/plugin-spread*', async (route) => {
      const answer = await route.fetch();
      const body = (await answer.json()) as { data: { rows: unknown[] } };
      body.data.rows = [];
      await route.fulfill({ response: answer, json: body });
    });
    await page.goto(SPREAD_TAB);
    // U46: wait for the lazy empty-state kit, so axe measures the kit.
    await expect(page.getByTestId('u8-spread-empty').getByTestId('empty-state-title')).toBeVisible({
      timeout: 15_000,
    });
    found.push(...(await axeViolations(page, `${shade} spread empty`)));
    await page.unroute('**/api/v1/analytics/plugin-spread*');
    // 900px dashboard and intent list with the collapsed sidebar (a fresh page, width BEFORE goto).
    await page.setViewportSize({ width: 900, height: 900 });
    await page.goto('/');
    await expect(page.getByTestId('dashboard-org-table')).toBeVisible({ timeout: 15_000 });
    found.push(...(await axeViolations(page, `${shade} 900px dashboard`)));
    await page.goto('/explore');
    await expect(page.getByTestId('intent-list-name-link').first()).toBeVisible({
      timeout: 15_000,
    });
    found.push(...(await axeViolations(page, `${shade} 900px intent list`)));
    expect(found).toEqual([]);
  });
}
