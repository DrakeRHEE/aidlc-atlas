// U9 end to end (cicd-pipeline.md section 2; logical-components.md section 5; NFR1.31-NFR1.33,
// NFR3.31, NFR2.36): on the sample records the trace tab of 260902-order-history-export shows
// its gauges, badges and first tree row within 1 s with a complete and a broken chain
// (AC1.1.1, AC1.5.1); the tree works with the keyboard only (AC1.2.4); a first-level and a
// second-level row open within 100 ms each; the menu "추적" list shows within 3 s and a row
// opens the trace tab (AC1.4.1, AC1.4.2); the summary tab shows the trace summary line; and axe
// counts every impact over the state list (gauges, badges, read issue box opened, tree opened,
// [더 보기], no trace information, the list) in light and dark with no CSP violation. The read
// issue and [더 보기] states come from a small temporary workspace read in real mode (made-up
// records, nothing committed); every test ends back in sample mode with no sources. Times are
// measured inside the page (performance.now() + MutationObserver); CI doubles them.
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { expect, test, type APIRequestContext, type Page } from '@playwright/test';
import { E2E_PORT } from '../../../playwright.config.ts';
import { buildWorkspace } from '../../u2-ingestion/fixtures/workspace-builder.ts';
import { axeViolations } from '../helpers/axe.ts';
import { watchCsp } from '../helpers/csp.ts';
import { ensureNavigationOpen } from '../helpers/navigation.ts';

const FACTOR = process.env.CI ? 2 : 1;
const ORIGIN = `http://127.0.0.1:${E2E_PORT}`;
const headers = { origin: ORIGIN };
const ORDER = 'github.com/demo-platform/orders/default/260902-order-history-export';
const CHECKOUT = 'github.com/demo-platform/orders/default/261015-checkout-redesign';
const SMALL = 'github.com/demo-e2e/u9-trace';
const ISSUES = `${SMALL}/default/261104-issues`;
const WIDE = `${SMALL}/default/261105-wide`;

const detailUrl = (key: string, query = '') => `/intents/${encodeURIComponent(key)}${query}`;
const row = (page: Page, path: string) =>
  page.locator(`[data-testid="u9-trace-row"][data-path="${path}"]`);

let tmp: string;
test.beforeAll(() => {
  tmp = mkdtempSync(join(tmpdir(), 'atlas-e2e-u9-trace-'));
});
test.afterAll(() => rmSync(tmp, { recursive: true, force: true }));

async function settings(
  request: APIRequestContext,
  dataMode: 'demo' | 'real',
  theme: 'light' | 'dark' = 'light',
) {
  await request.put('/api/v1/settings', {
    headers,
    data: { dataMode, language: 'ko', theme, autoIntervalMinutes: 5 },
  });
  await expect
    .poll(
      async () =>
        ((await (await request.get('/api/v1/status')).json()) as { meta: { dataMode: string } })
          .meta.dataMode,
      {
        timeout: 15_000,
      },
    )
    .toBe(dataMode);
}

async function reset(request: APIRequestContext): Promise<void> {
  await settings(request, 'demo');
  const sources = (await (await request.get('/api/v1/sources')).json()) as {
    data: Array<{ sourceId: string }>;
  };
  for (const s of sources.data) await request.delete(`/api/v1/sources/${s.sourceId}`, { headers });
}

test.beforeEach(async ({ request }) => reset(request));
test.afterEach(async ({ request }) => reset(request));

const json = (value: unknown) => JSON.stringify(value);

/** Real mode over two made-up intents: one with read issues, one FR with 250 sub FRs. */
async function smallWorkspace(request: APIRequestContext, theme: 'light' | 'dark') {
  const subs = Array.from({ length: 250 }, (_, i) => `FR1.${i + 1}`);
  const root = buildWorkspace(
    tmp,
    `u9-${Date.now()}`,
    [
      {
        slug: 'issues',
        dirName: '261104-issues',
        extraFiles: {
          'inception/requirements-analysis/traceability.json': json({
            ids: [{ id: 'FR1', kind: 'functional' }],
          }),
          'inception/user-stories/traceability.json': '{ broken json',
          'construction/build-and-test/build-and-test-summary.md':
            '## Target Verification Matrix\n\n| A | B | C | D | E | F | G |\n|---|---|---|---|---|---|---|\n| T-1 | s | e | a | v | st | Met |\n| T-2 | short |\n',
        },
      },
      {
        slug: 'wide',
        dirName: '261105-wide',
        extraFiles: {
          'inception/requirements-analysis/traceability.json': json({
            ids: [
              { id: 'FR1', kind: 'functional' },
              ...subs.map((id) => ({ id, kind: 'functional', of: 'FR1' })),
            ],
          }),
          'inception/user-stories/traceability.json': json({
            coverage: subs.map((id) => ({ id, status: 'N/A', target: 'later' })),
          }),
        },
      },
    ],
    { marker: JSON.stringify({ schemaVersion: 1, remote: `https://${SMALL}` }) },
  );
  const added = await request.post('/api/v1/sources', {
    headers,
    data: { kind: 'local', location: root },
  });
  expect(added.status()).toBeLessThan(300);
  await settings(request, 'real', theme);
  await expect
    .poll(
      async () => (await request.get(`/api/v1/intents/${encodeURIComponent(WIDE)}/trace`)).status(),
      { timeout: 20_000 },
    )
    .toBe(200);
}

/** Milliseconds from clicking `selector` to the first moment `done()` holds (in the page). */
function clickUntil(page: Page, selector: string, done: string): Promise<number> {
  return page.evaluate(
    ({ selector, done }) =>
      new Promise<number>((resolve, reject) => {
        const target = document.querySelector<HTMLElement>(selector);
        if (!target) {
          reject(new Error(`no ${selector}`));
          return;
        }
        const check = new Function(`return (${done})`) as () => boolean;
        let started = 0;
        const observer = new MutationObserver(() => {
          if (!check()) return;
          observer.disconnect();
          resolve(performance.now() - started);
        });
        observer.observe(document.body, { childList: true, subtree: true, attributes: true });
        started = performance.now();
        target.click();
      }),
    { selector, done },
  );
}

test('opens the trace tab with gauges, badges and the first row within 1 s, a complete and a broken chain (AC1.1.1, AC1.5.1, NFR1.31)', async ({
  page,
}) => {
  await page.goto(detailUrl(ORDER));
  await expect(page.getByTestId('u4-summary')).toBeVisible();
  await page
    .getByRole('tab', { name: '추적' })
    .evaluate((el) => el.setAttribute('data-u9-tab', '1'));
  const ms = await clickUntil(
    page,
    '[data-u9-tab="1"]',
    'document.querySelectorAll(\'[data-testid="trace-gauge"]\').length === 3 && document.querySelector(\'[data-testid="u9-trace-badges"]\') !== null && document.querySelector(\'[data-testid="u9-trace-row"]\') !== null',
  );
  process.stdout.write(`U9 e2e: trace tab ${ms.toFixed(0)} ms\n`);
  expect(ms).toBeLessThan(1_000 * FACTOR);
  await expect(page.getByTestId('trace-gauge-value')).toHaveText(['2 / 3', '4 / 7', '3 / 6']);
  await expect(page.getByTestId('u9-trace-badges')).toContainText('끊김 2');
  await expect(page.getByTestId('u9-trace-badges')).toContainText('충족 안 됨 1');
  // The complete chain: FR1.1 -> US1.1 -> AC1.1.1 -> the code file; the broken one: FR2.1.
  await row(page, 'fr:FR1').click();
  await expect(row(page, 'fr:FR1/sub-fr:FR1.1')).toContainText('이어짐');
  await row(page, 'fr:FR1/sub-fr:FR1.1').click();
  await row(page, 'fr:FR1/sub-fr:FR1.1/story:US1.1').click();
  await row(page, 'fr:FR1/sub-fr:FR1.1/story:US1.1/ac:AC1.1.1@u1-export-api').click();
  await expect(
    page.getByTestId('u9-trace-row').filter({ hasText: 'src/server/export/csv-writer.ts' }).first(),
  ).toBeVisible();
  await row(page, 'fr:FR2').click();
  await expect(row(page, 'fr:FR2/sub-fr:FR2.1')).toContainText('끊김');
});

test('moves, opens and closes the tree with the keyboard only (AC1.2.4)', async ({ page }) => {
  await page.goto(detailUrl(ORDER, '?tab=trace'));
  await expect(page.getByTestId('u9-trace-tree')).toBeVisible();
  await page.getByTestId('u9-trace-collapse-all').focus();
  await page.keyboard.press('Tab');
  const focused = () =>
    page.evaluate(() => (document.activeElement as HTMLElement | null)?.dataset.path ?? null);
  await expect.poll(focused).toBe('fr:FR1');
  await page.keyboard.press('ArrowRight');
  await expect(row(page, 'fr:FR1')).toHaveAttribute('aria-expanded', 'true');
  await page.keyboard.press('ArrowRight');
  await expect.poll(focused).toBe('fr:FR1/sub-fr:FR1.1');
  await page.keyboard.press('ArrowDown');
  await expect.poll(focused).toBe('fr:FR1/sub-fr:FR1.2');
  await page.keyboard.press('ArrowLeft');
  await expect.poll(focused).toBe('fr:FR1');
  await page.keyboard.press('Enter');
  await expect(row(page, 'fr:FR1')).toHaveAttribute('aria-expanded', 'false');
  await page.keyboard.press('End');
  await expect.poll(focused).toBe('group:unknown-story-ac');
  await page.keyboard.press('Home');
  await expect.poll(focused).toBe('fr:FR1');
  await page.keyboard.press(' ');
  await expect(row(page, 'fr:FR1')).toHaveAttribute('aria-expanded', 'true');
});

test('opens a first-level row and a second-level row within 100 ms each (NFR1.32)', async ({
  page,
}) => {
  await page.goto(detailUrl(ORDER, '?tab=trace'));
  await expect(page.getByTestId('u9-trace-tree')).toBeVisible();
  // Warm-up on FR3 (its first level and one C16 row), then the measured rows of FR1.
  await row(page, 'fr:FR3').click();
  await row(page, 'fr:FR3/story:US3.1').click();
  await expect(row(page, 'fr:FR3/story:US3.1/ac:AC3.1.1@u1-export-api')).toBeVisible();
  const first = await clickUntil(
    page,
    '[data-testid="u9-trace-row"][data-path="fr:FR1"]',
    'document.querySelector(\'[data-testid="u9-trace-row"][data-path="fr:FR1/sub-fr:FR1.1"]\') !== null',
  );
  const second = await clickUntil(
    page,
    '[data-testid="u9-trace-row"][data-path="fr:FR1/sub-fr:FR1.1"]',
    'document.querySelector(\'[data-testid="u9-trace-row"][data-path="fr:FR1/sub-fr:FR1.1/story:US1.1"]\') !== null',
  );
  process.stdout.write(
    `U9 e2e: first level ${first.toFixed(0)} ms, second level ${second.toFixed(0)} ms\n`,
  );
  expect(first).toBeLessThan(100 * FACTOR);
  expect(second).toBeLessThan(100 * FACTOR);
});

test('shows the menu "추적" list within 3 s and opens a row on its trace tab (AC1.4.1, AC1.4.2, NFR1.33)', async ({
  page,
}) => {
  await page.goto('/');
  // U21 (BR132.2): the navigation starts collapsed at the 1280 default width; open it first.
  await ensureNavigationOpen(page);
  const menu = page.getByTestId('shell-navigation').getByRole('link', { name: '추적' });
  await expect(menu).toBeVisible();
  await menu.evaluate((el) => el.setAttribute('data-u9-menu', '1'));
  // U15 (BR114.1): the studio sample workspace adds one intent, so the list shows 10 rows.
  const ms = await clickUntil(
    page,
    '[data-u9-menu="1"]',
    'document.querySelectorAll(\'[data-testid="u9-list-link"]\').length === 10',
  );
  process.stdout.write(`U9 e2e: list ${ms.toFixed(0)} ms\n`);
  expect(ms).toBeLessThan(3_000 * FACTOR);
  const table = page.getByTestId('u9-list-table');
  await expect(table.getByTestId('u9-list-link').first()).toBeVisible();
  // The sample intents without trace records say so instead of numbers.
  await expect(table.getByRole('row').filter({ hasText: 'checkout-redesign' })).toContainText(
    '추적 정보 없음',
  );
  const order = table.getByRole('row').filter({ hasText: 'order-history-export' });
  await expect(order).toContainText('✓ 완료');
  // U20 (BR124.1, FD section 4): a row click now toggles the expansion; the navigation moved to
  // the intent link - same destination, value-only migration.
  await order.getByTestId('u9-list-link').click();
  await expect(page).toHaveURL(/tab=trace/);
  await expect(page.getByRole('tab', { name: '추적', selected: true })).toBeVisible();
  await expect(page.getByTestId('trace-gauge-value').first()).toHaveText('2 / 3');
});

test('shows the trace summary line on the summary tab and opens the trace tab from it (AC5.1.2)', async ({
  page,
}) => {
  await page.goto(detailUrl(ORDER));
  // U40 (BR402.4): the KPI cell - the top FR ratio as the number, the other three as its line,
  // and the cell label "추적" as the tab link.
  await expect(page.getByTestId('u9-summary-text')).toHaveText(
    '하위 FR 4/7 · NFR Met 3/6 · 끊김 2',
  );
  await expect(page.getByTestId('u9-summary-top')).toHaveText('2/3');
  await page.getByTestId('u9-summary-link').click();
  await expect(page.getByRole('tab', { name: '추적', selected: true })).toBeVisible();
  await page.goto(detailUrl(CHECKOUT));
  await expect(page.getByTestId('u9-summary-none')).toHaveText('추적 정보 없음');
});

test('has no axe findings of any impact over the trace states in light and dark, and no CSP violation (NFR3.31, NFR2.36)', async ({
  page,
  request,
}) => {
  test.setTimeout(120_000);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const violations = await watchCsp(page);
  const findings: string[] = [];
  const check = async (label: string) => findings.push(...(await axeViolations(page, label)));
  for (const theme of ['light', 'dark'] as const) {
    await settings(request, 'demo', theme);
    await page.goto(detailUrl(ORDER, '?tab=trace'));
    if (theme === 'dark') await expect(page.locator('body.awsui-dark-mode')).toHaveCount(1);
    await expect(page.getByTestId('u9-trace-badges')).toBeVisible();
    await expect(page.getByTestId('u9-trace-issues')).toBeVisible();
    await check(`${theme} gauges, badges, read issue box`);
    await row(page, 'fr:FR1').click();
    await row(page, 'fr:FR2').click();
    await row(page, 'fr:FR1/sub-fr:FR1.1').click();
    await expect(row(page, 'fr:FR1/sub-fr:FR1.1/story:US1.1')).toBeVisible();
    await check(`${theme} tree opened`);
    await page.goto(detailUrl(CHECKOUT, '?tab=trace'));
    await expect(page.getByTestId('u9-trace-none')).toBeVisible();
    await check(`${theme} no trace information`);
    await page.goto('/trace');
    await expect(page.getByTestId('u9-list-link').first()).toBeVisible();
    await check(`${theme} list`);
  }
  for (const theme of ['light', 'dark'] as const) {
    if (theme === 'light') await smallWorkspace(request, theme);
    else await settings(request, 'real', theme);
    await page.goto(detailUrl(ISSUES, '?tab=trace'));
    if (theme === 'dark') await expect(page.locator('body.awsui-dark-mode')).toHaveCount(1);
    const box = page.getByTestId('u9-trace-issues');
    await expect(box).toContainText('읽기 문제 2');
    await box.getByText('자세히').click();
    await expect(page.getByTestId('u9-trace-issues-list')).toContainText(
      'inception/user-stories/traceability.json',
    );
    await check(`${theme} read issue box opened`);
    await page.goto(detailUrl(WIDE, '?tab=trace'));
    await row(page, 'fr:FR1').click();
    await expect(page.getByTestId('u9-trace-more')).toHaveText('더 보기 (100 / 250)');
    await check(`${theme} more`);
  }
  expect(findings).toEqual([]);
  expect(await violations()).toEqual([]);
});
