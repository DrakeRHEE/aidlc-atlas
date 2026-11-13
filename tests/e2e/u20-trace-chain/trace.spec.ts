// U20 end to end (BR124.1-BR124.5; AC7.1.1, AC7.1.2, AC7.2.1, AC7.3.1-AC7.3.4; NFR3.201): on
// the sample records the /trace list expands a row into the chain detail region below the table
// (gauges, broken count, full-detail link, tree), swaps to another row, collapses on re-select,
// works with the keyboard (Enter/Space on the native toggle), navigates only through the links,
// shows the sample not-yet intent (261020-refund-automation - in-flight, no code-generation
// traceability file) with the waiting wording and no broken count, keeps "끊김 n" on a completed
// intent, and has no axe findings of any impact in light and dark over {collapsed list,
// traced-row expanded, not-yet-row expanded}.
import { expect, test, type APIRequestContext, type Page } from '@playwright/test';
import { E2E_PORT } from '../../../playwright.config.ts';
import { axeViolations } from '../helpers/axe.ts';
import { watchCsp } from '../helpers/csp.ts';

const ORIGIN = `http://127.0.0.1:${E2E_PORT}`;
const headers = { origin: ORIGIN };
const ORDER_KEY = 'github.com/demo-platform/orders/default/260902-order-history-export';

async function settings(request: APIRequestContext, theme: 'light' | 'dark') {
  await request.put('/api/v1/settings', {
    headers,
    data: { dataMode: 'demo', language: 'ko', theme, autoIntervalMinutes: 5 },
  });
  await expect
    .poll(
      async () =>
        ((await (await request.get('/api/v1/status')).json()) as { meta: { dataMode: string } })
          .meta.dataMode,
      { timeout: 15_000 },
    )
    .toBe('demo');
}

const rowOf = (page: Page, label: string) =>
  page.getByTestId('u9-list-table').getByRole('row').filter({ hasText: label });
const toggleOf = (page: Page, label: string) => rowOf(page, label).getByTestId('u20-row-toggle');
const region = (page: Page) => page.getByTestId('u20-trace-detail');

async function openList(page: Page) {
  await page.goto('/trace');
  await expect(page.getByTestId('u9-list-link').first()).toBeVisible();
}

test('expands a row into the chain detail, swaps rows and collapses on re-select (AC7.1.1, AC7.2.1)', async ({
  page,
}) => {
  await openList(page);
  // Row click = toggle: the traced sample intent opens its detail below the table.
  await rowOf(page, 'order-history-export').getByRole('cell').last().click();
  await expect(region(page)).toBeVisible();
  await expect(toggleOf(page, 'order-history-export')).toHaveAttribute('aria-expanded', 'true');
  await expect(page).toHaveURL(/\/trace$/); // no navigation from the row click
  // The three gauges through the same VisualKit part, the broken count and the tree (BR124.3).
  await expect(region(page).getByTestId('trace-gauge')).toHaveCount(3);
  await expect(region(page).getByTestId('trace-gauge-value')).toHaveText([
    '2 / 3',
    '4 / 7',
    '3 / 6',
  ]);
  await expect(region(page).getByTestId('u20-detail-broken')).toHaveText('끊김 2');
  await expect(region(page).getByTestId('u9-trace-row').first()).toBeVisible();
  // Another row swaps the one region (usage-metrics-pipeline is the other traced sample).
  await toggleOf(page, 'usage-metrics-pipeline').click();
  await expect(region(page)).toHaveCount(1);
  await expect(toggleOf(page, 'order-history-export')).toHaveAttribute('aria-expanded', 'false');
  await expect(toggleOf(page, 'usage-metrics-pipeline')).toHaveAttribute('aria-expanded', 'true');
  // Re-selecting collapses.
  await toggleOf(page, 'usage-metrics-pipeline').click();
  await expect(region(page)).toHaveCount(0);
});

test('works with the keyboard: Enter and Space on the toggle; the tree keeps its keys (AC7.1.2)', async ({
  page,
}) => {
  await openList(page);
  await toggleOf(page, 'order-history-export').focus();
  await page.keyboard.press('Enter');
  await expect(region(page)).toBeVisible();
  await expect(toggleOf(page, 'order-history-export')).toHaveAttribute('aria-expanded', 'true');
  // The tree inside keeps the existing keyboard behaviour (BR124.2).
  const treeRow = (path: string) =>
    region(page).locator(`[data-testid="u9-trace-row"][data-path="${path}"]`);
  await treeRow('fr:FR1').click();
  await page.keyboard.press('ArrowRight');
  await expect(treeRow('fr:FR1')).toHaveAttribute('aria-expanded', 'true');
  await page.keyboard.press('ArrowLeft');
  await page.keyboard.press('Enter');
  await expect(treeRow('fr:FR1')).toHaveAttribute('aria-expanded', 'false');
  // Space on the toggle collapses the row again.
  await toggleOf(page, 'order-history-export').focus();
  await page.keyboard.press(' ');
  await expect(region(page)).toHaveCount(0);
});

test('navigates through the full-detail link and the intent link only (AC1.4.2 moved)', async ({
  page,
}) => {
  await openList(page);
  await toggleOf(page, 'order-history-export').click();
  await expect(region(page)).toBeVisible();
  await region(page).getByTestId('u20-detail-link').click();
  await expect(page).toHaveURL(/tab=trace/);
  await expect(page.getByRole('tab', { name: '추적', selected: true })).toBeVisible();
  expect(decodeURIComponent(page.url())).toContain(ORDER_KEY);
});

test('shows the sample not-yet intent with the waiting wording and no broken count (AC7.3.1, AC7.3.4)', async ({
  page,
}) => {
  await openList(page);
  // The sample 261020-refund-automation is in-flight without a code-generation traceability
  // file: its ratio columns carry the wording and its broken column is empty (FD section 2).
  const refund = rowOf(page, 'refund-automation');
  await expect(refund).toContainText('아직 추적 전');
  const cells = refund.getByRole('cell');
  // U38 (BR384.3, BR384.4): the broken column is the empty mark "—" (read "값 없음"); the
  // waiting wording is said once, by the badge beside the name.
  await expect(cells.last()).toHaveText('—값 없음');
  // A completed intent keeps its broken count (AC7.3.2).
  await expect(rowOf(page, 'order-history-export').getByRole('cell').last()).toHaveText('2');
  // The expanded area shows the waiting message instead of the gauges, and no broken count.
  await toggleOf(page, 'refund-automation').click();
  await expect(region(page).getByTestId('u20-detail-not-yet')).toHaveText(
    '아직 추적 전 — 코드 생성이 시작되면 사슬이 채워집니다',
  );
  await expect(region(page).getByTestId('trace-gauge')).toHaveCount(0);
  await expect(region(page).getByTestId('u20-detail-broken')).toHaveCount(0);
  // The tree nodes render unchanged (node statuses are not counts).
  await expect(region(page).getByTestId('u9-trace-row').first()).toBeVisible();
  await expect(region(page).getByTestId('u20-detail-link')).toBeVisible();
});

test('has no axe findings of any impact over the three states in light and dark, no CSP violation (NFR3.201)', async ({
  page,
  request,
}) => {
  test.setTimeout(120_000);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const violations = await watchCsp(page);
  const findings: string[] = [];
  const check = async (label: string) => findings.push(...(await axeViolations(page, label)));
  try {
    for (const theme of ['light', 'dark'] as const) {
      await settings(request, theme);
      await openList(page);
      if (theme === 'dark') await expect(page.locator('body.awsui-dark-mode')).toHaveCount(1);
      await check(`${theme} collapsed list`);
      await toggleOf(page, 'order-history-export').click();
      await expect(region(page).getByTestId('trace-gauge')).toHaveCount(3);
      await expect(region(page).getByTestId('u9-trace-row').first()).toBeVisible();
      await check(`${theme} traced row expanded`);
      await toggleOf(page, 'refund-automation').click();
      await expect(region(page).getByTestId('u20-detail-not-yet')).toBeVisible();
      await expect(region(page).getByTestId('u9-trace-row').first()).toBeVisible();
      await check(`${theme} not-yet row expanded`);
    }
    expect(findings).toEqual([]);
    expect(await violations()).toEqual([]);
  } finally {
    await settings(request, 'light');
  }
});
