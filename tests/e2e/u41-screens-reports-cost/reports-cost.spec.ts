// U41 end to end (US9.7, US9.8; BR411-BR417; NFR3.411, NFR9.412, NFR9.414) on the sample records
// of the 4781 server with made-up route answers only. The server's settings are NEVER written:
// GET /settings is answered from the real answer with the test's theme, and PUT /settings is
// caught and echoed back (the U39 / U40 way). Covered:
//   B1 reports 1440 - the export menu (open, keyboard, the focus back after a CSV), the period
//      summary at 24 px and "직전 기간 대비" at 32 px, 20 px or more between the containers, the
//      five heatmap steps, the legend, the focus line and the table view, axe x 3 x 2 themes;
//   B2 another report tab has no export menu;
//   B3 cost 1440 - both donuts side by side, the daily line, the ranking's share column at 60%
//      or more of the table with no sideways scroll, axe x 2;
//   B4 cost table views - the share table's bar column at 60% or more, the daily table, axe x 2;
//   B5 cost 900 with long made-up names - the same ratios and no sideways scroll;
//   B6 cost with unpriced costs only (made up) - the chart words and the <synthetic> row, axe x 2.
// A width failure message holds the width, language, ratio, clientWidth and scrollWidth (the
// CI Linux fonts judge it, NFR9.414). The real Chromium build runs this file.
import { expect, test, type Page, type Route } from '@playwright/test';
import { axeViolations } from '../helpers/axe.ts';
import { watchProblems } from '../helpers/problems.ts';

test.use({ channel: 'chromium' });

type Theme = 'light' | 'dark';
type Body = { data: Record<string, unknown>; meta: Record<string, unknown> };

const REPORTS = '/reports?preset=custom&from=2026-10-01&to=2026-10-31';
const COST = '/cost';
let theme: Theme = 'light';

/** GET /settings with the test's theme; PUT /settings never reaches the server. */
async function fakeSettings(page: Page): Promise<void> {
  await page.route(
    (url) => url.pathname === '/api/v1/settings',
    async (route: Route) => {
      const request = route.request();
      const body = (await (await route.fetch({ method: 'GET' })).json()) as Body;
      if (request.method() === 'PUT') {
        const change = request.postDataJSON() as Partial<{ theme: Theme }>;
        if (change.theme) theme = change.theme;
      }
      await route.fulfill({
        json: { ...body, data: { ...body.data, language: 'ko', theme } },
      });
    },
  );
}

/** Changes the data of one API answer on its way to the page (made-up answers). */
async function patch(
  page: Page,
  pathname: string,
  change: (data: Record<string, unknown>) => Record<string, unknown>,
): Promise<void> {
  await page.route(
    (url) => url.pathname === `/api/v1${pathname}`,
    async (route) => {
      const response = await route.fetch();
      const body = (await response.json()) as Body;
      await route.fulfill({ response, json: { ...body, data: change(body.data) } });
    },
  );
}

test.beforeEach(async ({ page }) => {
  theme = 'light';
  await fakeSettings(page);
  await page.emulateMedia({ reducedMotion: 'reduce' });
});

async function open(page: Page, url: string, width = 1440): Promise<void> {
  await page.setViewportSize({ width, height: 900 });
  await page.goto(url);
  if (theme === 'dark') await expect(page.locator('body.awsui-dark-mode')).toHaveCount(1);
}

async function reportsReady(page: Page): Promise<void> {
  await expect(page.getByTestId('u8-report-area')).toBeVisible({ timeout: 15_000 });
  await expect(page.getByTestId('u8-heat-cell')).toHaveCount(168, { timeout: 15_000 });
  await expect(page.getByTestId('u8-trend-spark')).toHaveCount(6, { timeout: 15_000 });
}

async function costReady(page: Page): Promise<void> {
  await expect(page.getByTestId('u5-share-model-card')).toBeVisible({ timeout: 15_000 });
  await expect(page.getByTestId('u5-chart-daily-card')).toBeVisible({ timeout: 15_000 });
}

const trigger = (page: Page) => page.getByTestId('u8-export').getByRole('button').first();
const toggleIn = (page: Page, testId: string) =>
  page.getByTestId(testId).getByTestId('table-view-toggle-button');

/**
 * NFR9.414: the width of a table's column (its header) over the table's visible area
 * (clientWidth), and whether the area scrolls sideways (scrollWidth - clientWidth > 1).
 */
async function columnShare(page: Page, testId: string, header: string) {
  return page.getByTestId(testId).evaluate((root, name) => {
    const th = [...root.querySelectorAll('th')].find((h) => h.textContent?.trim() === name)!;
    // The table's visible area: its nearest ancestor that scrolls sideways (Cloudscape's
    // wrapper), else the table's parent.
    let scroller: HTMLElement = th.closest('table')!.parentElement!;
    for (let el: HTMLElement | null = scroller; el && el !== root; el = el.parentElement) {
      if (['auto', 'scroll'].includes(getComputedStyle(el).overflowX)) {
        scroller = el;
        break;
      }
    }
    return {
      ratio: th.getBoundingClientRect().width / scroller.clientWidth,
      clientWidth: scroller.clientWidth,
      scrollWidth: scroller.scrollWidth,
    };
  }, header);
}

function widthProblems(
  label: string,
  width: number,
  m: { ratio: number; clientWidth: number; scrollWidth: number },
): string[] {
  const where = `${label} at ${width}px ko: ratio ${m.ratio.toFixed(3)}, clientWidth ${m.clientWidth}, scrollWidth ${m.scrollWidth}`;
  // The measure goes to the log for the code summary and the CI comparison (NFR9.414).
  process.stdout.write(`NFR9.414 ${where}\n`);
  const out: string[] = [];
  if (m.ratio < 0.6) out.push(`${where} (ratio under 0.6)`);
  if (m.scrollWidth - m.clientWidth > 1) out.push(`${where} (scrolls sideways)`);
  return out;
}

async function axeThemes(page: Page, label: string, redraw: () => Promise<void>) {
  const found = await axeViolations(page, `light ${label}`);
  theme = 'dark';
  await redraw();
  found.push(...(await axeViolations(page, `dark ${label}`)));
  theme = 'light';
  return found;
}

test('B1 reports at 1440: the export menu, the number steps, the gaps and the heatmap (AC9.7.1-AC9.7.4)', async ({
  page,
}) => {
  test.setTimeout(90_000);
  const problems = watchProblems(page);
  const findings: string[] = [];
  for (const mode of ['light', 'dark'] as const) {
    theme = mode;
    await open(page, REPORTS);
    await reportsReady(page);
    // The menu: four items in order; the keyboard opens and closes it.
    await trigger(page).click();
    await expect(page.getByRole('menuitem')).toHaveText(['PDF', 'PNG', 'Markdown', 'CSV']);
    findings.push(...(await axeViolations(page, `${mode} summary and export menu`)));
    await page.keyboard.press('Escape');
    await expect(page.getByRole('menuitem')).toHaveCount(0);
    await expect(trigger(page)).toBeFocused();
    // Heatmap: all five steps on the sample period, the legend and the focus line.
    for (const step of [1, 2, 3, 4, 5]) {
      expect(
        await page.locator(`[data-testid="u8-heat-cell"][data-step="${step}"]`).count(),
        `step ${step}`,
      ).toBeGreaterThan(0);
    }
    await expect(page.getByTestId('u8-heatmap-swatch')).toHaveCount(5);
    await page.getByTestId('u8-heat-cell').first().focus();
    await page.keyboard.press('ArrowRight');
    await expect(page.getByTestId('u8-heatmap-focus')).toHaveText(/^월요일 1시 \d+건$/);
    findings.push(...(await axeViolations(page, `${mode} heatmap grid and focus line`)));
    await toggleIn(page, 'u8-heatmap').click();
    await expect(page.getByTestId('u8-heatmap-table')).toBeVisible();
    await expect(page.getByTestId('u8-heatmap-grid')).toBeHidden();
    findings.push(...(await axeViolations(page, `${mode} heatmap table`)));
  }
  theme = 'light';
  await open(page, REPORTS);
  await reportsReady(page);
  // Number steps (2.2 table): the period summary 24 px, "직전 기간 대비" 32 px.
  // The first number of each card (a delta chip inside the secondary line has its own).
  const fonts = await page.evaluate(() => {
    const first = (sel: string) =>
      [...document.querySelectorAll(sel)].map((card) =>
        Number.parseFloat(getComputedStyle(card.querySelector('.atlas-number')!).fontSize),
      );
    return {
      summary: first('[data-testid="u8-report-area"] .atlas-metric'),
      trend: first('[data-testid="u8-trend-line"] .atlas-metric'),
    };
  });
  expect(fonts.summary).toEqual([24, 24, 24, 24, 24]);
  expect(fonts.trend).toEqual([32, 32, 32, 32, 32, 32]);
  // 20 px or more between the report area, "직전 기간 대비" and the heatmap containers.
  const gaps = await page.evaluate(() => {
    const ROOT = '[class*="awsui_root_14iqq"]';
    const boxOf = (sel: string) =>
      (document.querySelector(sel) as HTMLElement).closest(ROOT)!.getBoundingClientRect();
    const report = boxOf('[data-testid="u8-report-area"]');
    const trend = (
      document.querySelector(`[data-testid="u8-trend"] ${ROOT}`) as HTMLElement
    ).getBoundingClientRect();
    const heat = (
      document.querySelector(`[data-testid="u8-heatmap"] ${ROOT}`) as HTMLElement
    ).getBoundingClientRect();
    return [trend.top - report.bottom, heat.top - trend.bottom];
  });
  expect(
    gaps.filter((g) => g < 19.5),
    `gaps ${gaps.join(', ')}`,
  ).toEqual([]);
  // A CSV by keyboard: the download comes and the focus is back on the menu.
  await trigger(page).focus();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('menuitem', { name: 'CSV' })).toBeVisible();
  const csvHighlighted = page.locator('[class*="awsui_highlighted"]').filter({ hasText: 'CSV' });
  for (let i = 0; i < 5 && (await csvHighlighted.count()) === 0; i += 1) {
    await page.keyboard.press('ArrowDown');
  }
  await expect(csvHighlighted).toHaveCount(1);
  const [file] = await Promise.all([page.waitForEvent('download'), page.keyboard.press('Enter')]);
  expect(file.suggestedFilename()).toBe('atlas-summary-2026-10-01_2026-10-31.csv');
  await expect(page.getByTestId('u8-export-live')).toContainText('내려받았습니다');
  await expect(trigger(page)).toBeFocused();
  expect(findings).toEqual([]);
  expect(problems()).toEqual([]);
});

test('B2 another report tab has no export menu and an empty head place (BR411.1)', async ({
  page,
}) => {
  const problems = watchProblems(page);
  await open(page, '/reports?tab=quality&preset=custom&from=2026-10-01&to=2026-10-31');
  await expect(page.getByTestId('u8-header-actions')).toBeAttached({ timeout: 15_000 });
  await expect(page.getByRole('tab', { name: '품질', selected: true })).toBeVisible();
  await expect(page.getByTestId('u8-export')).toHaveCount(0);
  expect(problems()).toEqual([]);
});

test('B3 cost at 1440: two donuts side by side, the daily line, the ranking share column (AC9.8.2, AC9.8.4)', async ({
  page,
}) => {
  const problems = watchProblems(page);
  await open(page, COST);
  await costReady(page);
  await expect(page.getByTestId('u5-chart-model')).toBeVisible({ timeout: 15_000 });
  await expect(page.getByTestId('u5-chart-agent')).toBeVisible();
  await expect(page.getByTestId('u5-chart-daily').locator('svg').first()).toBeVisible();
  const tops = await Promise.all(
    ['u5-share-model-card', 'u5-share-agent-card'].map(
      async (id) => (await page.getByTestId(id).boundingBox())!.y,
    ),
  );
  expect(Math.abs(tops[0]! - tops[1]!)).toBeLessThan(1);
  const ranking = await columnShare(page, 'u5-ranking', '비중');
  const width = widthProblems('ranking share', 1440, ranking);
  // The sample names at 900 px too (B5 checks long made-up names there).
  await page.setViewportSize({ width: 900, height: 900 });
  width.push(...widthProblems('ranking share', 900, await columnShare(page, 'u5-ranking', '비중')));
  expect(width).toEqual([]);
  await page.setViewportSize({ width: 1440, height: 900 });
  const findings = await axeThemes(page, 'cost donuts and ranking', async () => {
    await open(page, COST);
    await costReady(page);
    await expect(page.getByTestId('u5-chart-agent')).toBeVisible({ timeout: 15_000 });
  });
  expect(findings).toEqual([]);
  expect(problems()).toEqual([]);
});

async function tableViews(page: Page): Promise<void> {
  for (const id of ['u5-share-model-card', 'u5-share-agent-card', 'u5-chart-daily-card']) {
    await expect(toggleIn(page, id)).toBeVisible({ timeout: 15_000 });
    await toggleIn(page, id).click();
  }
  await expect(page.getByTestId('u5-share-model')).toBeVisible();
  await expect(page.getByTestId('u5-chart-daily-table')).toBeVisible();
}

test('B4 cost table views: the share table bar column and the daily table (AC9.8.2, AC9.8.4)', async ({
  page,
}) => {
  const problems = watchProblems(page);
  await open(page, COST);
  await costReady(page);
  await tableViews(page);
  await expect(page.getByTestId('u5-chart-model')).toHaveCount(0);
  const bars = await columnShare(page, 'u5-share-model', '막대');
  const width = widthProblems('share bars', 1440, bars);
  await page.setViewportSize({ width: 900, height: 900 });
  // Below the s breakpoint the two share containers stack (wait for the grid to follow).
  await expect
    .poll(async () => {
      const [m, a] = await Promise.all(
        ['u5-share-model-card', 'u5-share-agent-card'].map((id) =>
          page.getByTestId(id).boundingBox(),
        ),
      );
      return Math.abs(m!.y - a!.y) > 1;
    })
    .toBe(true);
  width.push(
    ...widthProblems('share bars', 900, await columnShare(page, 'u5-share-model', '막대')),
  );
  expect(width).toEqual([]);
  await page.setViewportSize({ width: 1440, height: 900 });
  const findings = await axeThemes(page, 'cost table views', async () => {
    await open(page, COST);
    await costReady(page);
    await tableViews(page);
  });
  expect(findings).toEqual([]);
  expect(problems()).toEqual([]);
});

/** Made-up long names (NFR2.415): a 60-character intent, a 40-character context and model. */
const LONG_INTENT = 'intent-very-long-name-for-the-width-check-of-the-ranking-row';
const LONG_CONTEXT = 'project-alpha-long-name · team-beta-long';
const LONG_MODEL = 'model-alpha-with-a-very-long-made-up-nam';

test('B5 cost at 900 with long names: the share columns hold 60% with no sideways scroll (NFR9.414)', async ({
  page,
}) => {
  const problems = watchProblems(page);
  await patch(page, '/cost/summary', (d) => {
    const ranking = (d.ranking as Array<Record<string, unknown>>).map((r, i) =>
      i === 0
        ? { ...r, label: LONG_INTENT, context: LONG_CONTEXT, usd: '12345.67', hasUnpriced: true }
        : r,
    );
    const byModel = (d.byModel as Array<Record<string, unknown>>).map((r, i) =>
      i === 0 ? { ...r, name: LONG_MODEL } : r,
    );
    return { ...d, ranking, byModel };
  });
  await open(page, COST, 900);
  await costReady(page);
  await expect(page.getByTestId('u5-ranking-link').first()).toHaveText(LONG_INTENT);
  await expect(page.getByTestId('u5-ranking-cost').first()).toContainText('$12,345.67');
  const found = widthProblems('ranking share', 900, await columnShare(page, 'u5-ranking', '비중'));
  await toggleIn(page, 'u5-share-model-card').click();
  await expect(page.getByTestId('u5-share-name').first()).toHaveText(LONG_MODEL);
  found.push(
    ...widthProblems('share bars', 900, await columnShare(page, 'u5-share-model', '막대')),
  );
  expect(found).toEqual([]);
  expect(problems()).toEqual([]);
});

/** Made-up answers: the period's costs all have unknown amounts, <synthetic> on the model side. */
async function unpricedOnly(page: Page): Promise<void> {
  await patch(page, '/cost/summary', (d) => ({
    ...d,
    totalUsd: '0.00',
    hasUnpriced: true,
    byModel: [{ name: '<synthetic>', usd: null, percent: null, partlyUnpriced: false }],
  }));
  await patch(page, '/cost/daily', (d) => ({
    ...d,
    points: (d.points as Array<Record<string, unknown>>).map((p) => ({
      ...p,
      usd: '0.00',
      unknownCount: 1,
    })),
  }));
}

test('B6 cost with unpriced costs only: the chart words and the <synthetic> row (AC9.8.3)', async ({
  page,
}) => {
  const problems = watchProblems(page);
  await unpricedOnly(page);
  const draw = async () => {
    await open(page, COST);
    await costReady(page);
    await expect(
      page.getByTestId('u5-share-model-card').getByTestId('u5-charts-unpriced-only'),
    ).toContainText('금액을 알 수 없습니다', { timeout: 15_000 });
    await toggleIn(page, 'u5-share-model-card').click();
    await expect(page.getByTestId('u5-share-name')).toHaveText(['기타(가격 모름)']);
  };
  await draw();
  await expect(page.getByTestId('u5-share-amount').first()).toHaveText('가격 모름');
  const findings = await axeThemes(page, 'cost unpriced only', draw);
  expect(findings).toEqual([]);
  expect(problems()).toEqual([]);
});
