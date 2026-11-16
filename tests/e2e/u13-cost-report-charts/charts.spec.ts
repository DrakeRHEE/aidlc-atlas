// U13 end to end (cicd-pipeline.md section 2; performance-design.md section 7; NFR1.44,
// NFR1.45, NFR3.41, NFR2.43) on the sample records: the cost charts (donuts and daily line)
// and the report charts (change lines and heatmap) within 1 s of opening the screen and of a
// period change, the time from the answer's arrival to the drawn heatmap (168 cells) and line
// (median of 3), the heatmap by keyboard only (cells, toggle, the remembered cell), and axe with
// every impact counted in light and dark over the chart states - the three cost empty states
// made with test answers (a route that changes the real answer) - with no CSP violation. Every
// test ends back in sample mode, light theme.
import { expect, test, type APIRequestContext, type Page } from '@playwright/test';
import { E2E_PORT } from '../../../playwright.config.ts';
import { axeViolations } from '../helpers/axe.ts';
import { watchCsp } from '../helpers/csp.ts';
import { ensureNavigationOpen } from '../helpers/navigation.ts';

const FACTOR = process.env.CI === 'true' ? 2 : 1;
const SCREEN_MS = 1_000 * FACTOR;
const DRAW_MS = 100 * FACTOR;
const ORIGIN = `http://127.0.0.1:${E2E_PORT}`;
const headers = { origin: ORIGIN };
const SAMPLE_URL = '/reports?preset=custom&from=2026-10-01&to=2026-10-31';
const EMPTY_REPORT_URL = '/reports?preset=custom&from=2026-01-01&to=2026-01-07';
const COST_URL = '/cost?period=custom&from=2026-08-01&to=2026-10-31';

async function settings(request: APIRequestContext, theme: 'light' | 'dark' = 'light') {
  await request.put('/api/v1/settings', {
    headers,
    data: { dataMode: 'demo', language: 'ko', theme, autoIntervalMinutes: 5 },
  });
  await expect
    .poll(
      async () =>
        ((await (await request.get('/api/v1/status')).json()) as { meta: { dataMode: string } })
          .meta.dataMode,
    )
    .toBe('demo');
}

test.beforeEach(async ({ request }) => settings(request));
test.afterEach(async ({ request }) => settings(request));

const heatCells = (page: Page) => page.getByTestId('u8-heat-cell');
const activeLabel = (page: Page) => page.evaluate(() => document.activeElement?.textContent ?? '');

/** Changes the JSON data of one API answer on its way to the page (test answers, NFR4.41). */
async function patchAnswer(
  page: Page,
  path: string,
  patch: (data: Record<string, unknown>) => Record<string, unknown>,
): Promise<void> {
  await page.route(`**/api/v1${path}?**`, async (route) => {
    const response = await route.fetch();
    const body = (await response.json()) as { data: Record<string, unknown> };
    await route.fulfill({ response, json: { ...body, data: patch(body.data) } });
  });
}

/** U18 (BR118.4): the dashboard cost card lives in the folded detailed numbers - expand first. */
async function expandDetailed(page: Page): Promise<void> {
  const header = page.getByTestId('dashboard-detailed-numbers').getByRole('button').first();
  await expect(header).toBeVisible({ timeout: 15_000 });
  await header.click();
  await expect(header).toHaveAttribute('aria-expanded', 'true');
}

test('draws the cost charts within 1 s of opening the screen and of a period change (NFR1.44)', async ({
  page,
}) => {
  await page.goto('/');
  await expect(page.getByTestId('dashboard-org-table')).toBeVisible();
  await expandDetailed(page);
  const started = Date.now();
  await page.getByTestId('u5-slot-dashboard-link').click();
  await expect(page.getByTestId('u5-chart-model')).toBeVisible();
  await expect(page.getByTestId('u5-chart-agent')).toBeVisible();
  await expect(page.getByTestId('u5-chart-daily').locator('svg').first()).toBeVisible();
  expect(Date.now() - started).toBeLessThan(SCREEN_MS);
  // U15 (BR114.5): the studio intent's audit lines add $19.62 to the whole sample.
  await expect(page.getByTestId('u5-chart-model')).toContainText('$161.36');
  // U41 (BR414.1): the share table is the model container's "표로 보기" view.
  await page.getByTestId('u5-share-model-card').getByTestId('table-view-toggle-button').click();
  await expect(page.getByTestId('u5-share-model')).toBeVisible();
  const changed = Date.now();
  const daily = page.waitForResponse((r) => r.url().includes('/api/v1/cost/daily?level=org&from='));
  await page.getByTestId('u5-period').getByText('지난 달').click();
  await daily;
  await expect(page.getByTestId('u5-chart-daily').locator('svg').first()).toBeVisible();
  expect(Date.now() - changed).toBeLessThan(SCREEN_MS);
});

test('draws the report change lines and the heatmap within 1 s of opening the screen and of a period change (NFR1.44)', async ({
  page,
}) => {
  await page.goto('/');
  await expect(page.getByTestId('dashboard-org-table')).toBeVisible();
  // U21 (BR132.2): the navigation starts collapsed at the 1280 default width; open it first
  // (before the clock starts - the measured span stays "from the menu click").
  await ensureNavigationOpen(page);
  const started = Date.now();
  await page.getByRole('link', { name: '보고' }).click();
  await expect(page.getByTestId('u8-trend-spark')).toHaveCount(6);
  await expect(heatCells(page)).toHaveCount(168);
  expect(Date.now() - started).toBeLessThan(SCREEN_MS);
  // U25 (BR233.3; code-summary.md): the period words moved from the change line into the chip
  // ("(직전 31일)") in the card's secondary line; the value row is the current value.
  await expect(page.getByTestId('u8-trend-change').first()).toContainText('(직전 31일)');
  const changed = Date.now();
  await page.goto(EMPTY_REPORT_URL);
  // U46 (BR461.1): the sentence is the empty-state kit's title now.
  await expect(page.getByTestId('u8-heatmap-empty').getByTestId('empty-state-title')).toHaveText(
    '이 기간에는 활동이 없습니다',
  );
  await expect(page.getByTestId('u8-trend-text')).toHaveCount(6);
  expect(Date.now() - changed).toBeLessThan(SCREEN_MS * 2);
});

/**
 * NFR1.45: the page notes when the answer's fetch resolves and when the drawing is complete
 * (MutationObserver); both instants are the page's own performance.now().
 */
async function drawTimes(page: Page, url: string, answer: string, done: string): Promise<number> {
  await page.addInitScript(
    ({ answerPart, doneScript }) => {
      const w = window as unknown as { __u13: { answer?: number; drawn?: number } };
      w.__u13 = {};
      const original = window.fetch.bind(window);
      window.fetch = async (...args: Parameters<typeof fetch>) => {
        const response = await original(...args);
        const target = typeof args[0] === 'string' ? args[0] : String(args[0]);
        if (target.includes(answerPart) && w.__u13.answer === undefined) {
          w.__u13.answer = performance.now();
        }
        return response;
      };
      const isDone = new Function(`return (${doneScript})`) as () => boolean;
      new MutationObserver(() => {
        if (w.__u13.answer !== undefined && w.__u13.drawn === undefined && isDone()) {
          w.__u13.drawn = performance.now();
        }
      }).observe(document, { childList: true, subtree: true, attributes: true });
    },
    { answerPart: answer, doneScript: done },
  );
  await page.goto(url);
  await expect
    .poll(() =>
      page.evaluate(() => (window as unknown as { __u13: { drawn?: number } }).__u13.drawn),
    )
    .toBeDefined();
  return page.evaluate(() => {
    const t = (window as unknown as { __u13: { answer: number; drawn: number } }).__u13;
    return t.drawn - t.answer;
  });
}

const median = (values: number[]): number => [...values].sort((a, b) => a - b)[1]!;

test('draws the 168 heatmap cells and the daily line within 100 ms of the answer (median of 3, NFR1.45)', async ({
  browser,
}) => {
  const heat: number[] = [];
  const line: number[] = [];
  for (let i = 0; i < 3; i += 1) {
    const context = await browser.newContext();
    const page = await context.newPage();
    heat.push(
      await drawTimes(
        page,
        SAMPLE_URL,
        '/reports/activity',
        'document.querySelectorAll(\'[data-testid="u8-heat-cell"]\').length === 168',
      ),
    );
    await context.close();
    const second = await browser.newContext();
    const costPage = await second.newPage();
    // The line is one SVG path; drawn = the series path has its d attribute.
    line.push(
      await drawTimes(
        costPage,
        '/cost',
        '/cost/daily',
        "Array.from(document.querySelectorAll('[data-testid=\"u5-chart-daily\"] svg path')).some((p) => (p.getAttribute('d') || '').length > 20)",
      ),
    );
    await second.close();
  }
  process.stdout.write(
    `NFR1.45 heatmap ${heat.map((v) => v.toFixed(1)).join(', ')} ms; line ${line.map((v) => v.toFixed(1)).join(', ')} ms\n`,
  );
  expect(median(heat)).toBeLessThan(DRAW_MS);
  expect(median(line)).toBeLessThan(DRAW_MS);
});

test('works the heatmap with the keyboard only: one Tab stop, arrows, the toggle, the remembered cell (NFR3.41)', async ({
  page,
}) => {
  await page.goto(SAMPLE_URL);
  await expect(heatCells(page)).toHaveCount(168);
  const toggle = page.getByTestId('u8-heatmap-toggle').getByRole('checkbox');
  await toggle.focus();
  // From the toggle, Tab reaches the grid's one stop (Monday 0:00).
  for (let i = 0; i < 5 && !(await activeLabel(page)).startsWith('월요일 0시'); i += 1) {
    await page.keyboard.press('Tab');
  }
  expect(await activeLabel(page)).toMatch(/^월요일 0시 \d+건$/);
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('End');
  expect(await activeLabel(page)).toMatch(/^화요일 23시 \d+건$/);
  // Back to the toggle with Shift+Tab, turn it on with Space: the focus stays on it.
  for (let i = 0; i < 5 && !(await toggle.evaluate((e) => e === document.activeElement)); i += 1) {
    await page.keyboard.press('Shift+Tab');
  }
  await expect(toggle).toBeFocused();
  const human = page.waitForResponse((r) => r.url().includes('humanOnly=true'));
  await page.keyboard.press('Space');
  await human;
  await expect(page.getByTestId('u8-heatmap-live')).toContainText('사람 활동만 보는 중 — 합계');
  await expect(toggle).toBeFocused();
  // Off again: the live line says the total of all activity.
  const all = page.waitForResponse((r) => r.url().includes('humanOnly=false'));
  await page.keyboard.press('Space');
  await all;
  await expect(page.getByTestId('u8-heatmap-live')).toContainText('전체 활동 — 합계');
  await expect(toggle).toBeFocused();
  // Into the grid again: the cell left last.
  for (let i = 0; i < 5 && !(await activeLabel(page)).startsWith('화요일 23시'); i += 1) {
    await page.keyboard.press('Tab');
  }
  expect(await activeLabel(page)).toMatch(/^화요일 23시 \d+건$/);
});

async function costStates(
  page: Page,
  theme: 'light' | 'dark',
  check: (l: string) => Promise<void>,
) {
  await page.goto(COST_URL);
  if (theme === 'dark') await expect(page.locator('body.awsui-dark-mode')).toHaveCount(1);
  await expect(page.getByTestId('u5-chart-daily').locator('svg').first()).toBeVisible();
  await expect(page.getByTestId('u5-chart-model')).toBeVisible();
  await check(`${theme} cost donuts and line`);
  // U41 (BR414.1): [표로 보기] is the daily cost container's TableViewToggle.
  await page.getByTestId('u5-chart-daily-card').getByTestId('table-view-toggle-button').click();
  await expect(page.getByTestId('u5-chart-daily-table')).toBeVisible();
  await check(`${theme} cost daily table`);
  await page.goto('/cost?period=custom&from=2020-01-01&to=2020-01-31');
  await expect(page.getByTestId('u5-charts-zero')).toBeVisible();
  await check(`${theme} cost zero`);
  // Test answers: the same scope with no record at all, then with unknown amounts only.
  await patchAnswer(page, '/cost/summary', (d) => ({ ...d, hasCostEver: false, totalUsd: '0.00' }));
  await page.goto(COST_URL);
  await expect(page.getByTestId('u5-charts-no-record')).toBeVisible();
  await check(`${theme} cost no record`);
  await page.unrouteAll();
  await patchAnswer(page, '/cost/summary', (d) => ({ ...d, totalUsd: '0.00', hasUnpriced: true }));
  await patchAnswer(page, '/cost/daily', (d) => ({
    ...d,
    points: (d.points as Array<Record<string, unknown>>).map((p) => ({
      ...p,
      usd: '0.00',
      unknownCount: 1,
    })),
  }));
  await page.goto(COST_URL);
  await expect(page.getByTestId('u5-charts-unpriced-only')).toBeVisible();
  await check(`${theme} cost unpriced only`);
  await page.unrouteAll();
}

async function reportStates(
  page: Page,
  theme: 'light' | 'dark',
  check: (l: string) => Promise<void>,
) {
  // Loading: the heatmap answer is held until the check is done.
  let release: () => void = () => undefined;
  const held = new Promise<void>((resolve) => {
    release = resolve;
  });
  await page.route('**/api/v1/reports/activity?**', async (route) => {
    await held;
    await route.continue();
  });
  await page.goto(SAMPLE_URL);
  if (theme === 'dark') await expect(page.locator('body.awsui-dark-mode')).toHaveCount(1);
  await expect(page.getByTestId('u8-heatmap-live')).toHaveText('불러오는 중');
  await check(`${theme} report loading`);
  release();
  await expect(heatCells(page)).toHaveCount(168);
  await expect(page.getByTestId('u8-trend-spark')).toHaveCount(6);
  await page.unrouteAll();
  await check(`${theme} report change lines and heatmap`);
  await page.getByTestId('u8-heatmap-toggle').getByRole('checkbox').click();
  await expect(page.getByTestId('u8-heatmap-live')).toContainText('사람 활동만 보는 중');
  await check(`${theme} report human only`);
  // U41 (BR413.4): [표로 보기] is the heatmap container's TableViewToggle.
  await page.getByTestId('u8-heatmap').getByTestId('table-view-toggle-button').click();
  await expect(page.getByTestId('u8-heatmap-table')).toBeVisible();
  await check(`${theme} report heatmap table`);
  // A failed heatmap answer (test answer): the failure written once in the live line.
  await page.route('**/api/v1/reports/activity?**', (route) =>
    route.fulfill({ status: 500, json: { error: { code: 'INTERNAL' } } }),
  );
  await page.goto(SAMPLE_URL);
  await expect(page.getByTestId('u8-heatmap-live').getByTestId('u8-heatmap-failed')).toBeVisible();
  await check(`${theme} report heatmap failed`);
  await page.unrouteAll();
  await page.goto(EMPTY_REPORT_URL);
  // U46: wait for the lazy empty-state kit, so axe measures the kit.
  await expect(page.getByTestId('u8-heatmap-empty').getByTestId('empty-state-title')).toBeVisible();
  await check(`${theme} report empty`);
}

for (const theme of ['light', 'dark'] as const) {
  test(`has no axe findings of any impact over the chart states in ${theme}, and no CSP violation (NFR3.41, NFR2.43)`, async ({
    page,
    request,
  }) => {
    test.setTimeout(60_000 * FACTOR);
    await settings(request, theme);
    await page.emulateMedia({ reducedMotion: 'reduce' });
    const violations = await watchCsp(page);
    const findings: string[] = [];
    const check = async (label: string) => {
      findings.push(...(await axeViolations(page, label)));
    };
    await costStates(page, theme, check);
    await reportStates(page, theme, check);
    expect(findings).toEqual([]);
    expect(await violations()).toEqual([]);
  });
}
