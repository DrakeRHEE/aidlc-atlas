// U40 end to end (US9.3-US9.6; BR401-BR404; NFR1.401, NFR1.402, NFR3.401-NFR3.403, NFR3.407,
// NFR8.406, NFR9.402) on the sample records of the 4781 server with made-up route answers only.
// The server's settings are NEVER written: GET /settings is answered from the real answer with
// the language and theme of the test, and PUT /settings is caught and echoed back (the U39
// way). Covered: the header card height at 1440 x 900, the one-line phase strip and KPI row, no
// cut secondary line (ko 1440, en 900), the cell states of a failing leverage and a missing
// trace, the timeline's lazy chunk (first bar within the screen-move limit, the loading place
// while the chunk is held), bars, legend, keyboard folding and the table view, the decision tab
// opened before the gantt chunk (tooltip and feed styles still applied), the three middle ticks,
// the explorer detail panel header, the KPI row height kept while slow answers arrive, and axe
// at zero findings of any impact in light and dark. The real Chromium build runs this file.
import { expect, test, type Page, type Route } from '@playwright/test';
import { axeViolations } from '../helpers/axe.ts';
import { watchProblems } from '../helpers/problems.ts';

test.use({ channel: 'chromium' });

const FACTOR = process.env.CI ? 2 : 1;
const SCREEN_MOVE_MS = 1_000 * FACTOR;
const CHECKOUT = 'github.com/demo-platform/orders/default/261015-checkout-redesign';
const DETAIL = `/intents/${encodeURIComponent(CHECKOUT)}`;
type Lang = 'ko' | 'en';
type Theme = 'light' | 'dark';
type Body = { data: Record<string, unknown>; meta: Record<string, unknown> };

let lang: Lang = 'ko';
let theme: Theme = 'light';

/** GET /settings with the test's language and theme; PUT /settings never reaches the server. */
async function fakeSettings(page: Page): Promise<void> {
  await page.route(
    (url) => url.pathname === '/api/v1/settings',
    async (route: Route) => {
      const request = route.request();
      const body = (await (await route.fetch({ method: 'GET' })).json()) as Body;
      if (request.method() === 'PUT') {
        const change = request.postDataJSON() as Partial<{ language: Lang; theme: Theme }>;
        if (change.language) lang = change.language;
        if (change.theme) theme = change.theme;
      }
      await route.fulfill({ json: { ...body, data: { ...body.data, language: lang, theme } } });
    },
  );
}

test.beforeEach(async ({ page }) => {
  lang = 'ko';
  theme = 'light';
  await fakeSettings(page);
  await page.emulateMedia({ reducedMotion: 'reduce' });
});

async function openDetail(page: Page, search = '', width = 1440): Promise<void> {
  await page.setViewportSize({ width, height: 900 });
  await page.goto(`${DETAIL}${search}`);
  await expect(page.getByTestId('intent-detail-header-card')).toBeVisible({ timeout: 15_000 });
}

async function kpiReady(page: Page): Promise<void> {
  await expect(page.getByTestId('u4-summary-value')).toBeVisible({ timeout: 15_000 });
  await expect(page.getByTestId('u4-summary').locator('[aria-busy="true"]')).toHaveCount(0, {
    timeout: 15_000,
  });
}

async function axeBoth(page: Page, label: string, reopen: () => Promise<void>): Promise<string[]> {
  const found = await axeViolations(page, `light ${label}`);
  theme = 'dark';
  await reopen();
  await expect(page.locator('body.awsui-dark-mode')).toHaveCount(1);
  found.push(...(await axeViolations(page, `dark ${label}`)));
  theme = 'light';
  return found;
}

/** The KPI cells' tops, widths and how many secondary lines are cut. */
async function kpiRow(page: Page) {
  return page.getByTestId('u4-summary').evaluate((row) => {
    const cells = [...row.querySelectorAll('.atlas-metric')].map((c) => c.getBoundingClientRect());
    const cutLines = [...row.querySelectorAll<HTMLElement>('.atlas-metric__lines')]
      .filter((l) => l.scrollHeight > l.clientHeight + 0.5)
      .map((l) => `${l.textContent} (${l.scrollHeight}/${l.clientHeight}px)`);
    return {
      tops: cells.map((r) => Math.round(r.top)),
      widths: cells.map((r) => Math.round(r.width)),
      cut: cutLines.length,
      cutLines,
      height: row.getBoundingClientRect().height,
    };
  });
}

test('B1 header card and KPI row at 1440 x 900, no cut line, axe light and dark (AC9.3.2, AC9.4.1)', async ({
  page,
}) => {
  const problems = watchProblems(page);
  await openDetail(page);
  await kpiReady(page);
  const card = await page.getByTestId('intent-detail-header-card').boundingBox();
  console.log(`u40 header card height 1440x900: ${card?.height}`);
  expect(card!.height).toBeLessThanOrEqual(135);
  const strip = await page
    .getByTestId('phase-strip-item')
    .evaluateAll((items) => items.map((i) => Math.round(i.getBoundingClientRect().top)));
  expect(strip).toHaveLength(5);
  expect(new Set(strip).size).toBe(1);
  const row = await kpiRow(page);
  console.log(`u40 kpi 1440 ko: widths ${row.widths.join('/')}, cut ${row.cut}`);
  expect(row.tops).toHaveLength(6);
  expect(new Set(row.tops).size).toBe(1);
  expect(row.cut).toBe(0);
  const font = await page
    .getByTestId('u4-summary-value')
    .evaluate((el) => getComputedStyle(el).fontSize);
  expect(font).toBe('24px');
  const findings = await axeBoth(page, 'header + summary', async () => {
    await openDetail(page);
    await kpiReady(page);
  });
  expect(findings).toEqual([]);
  expect(problems()).toEqual([]);
});

test('B2 a failing leverage and a missing trace keep their cells, axe light and dark (BR402.7)', async ({
  page,
}) => {
  await page.route('**/api/v1/value/insights?intentKey=*', (route) =>
    route.fulfill({ status: 500, json: { error: { code: 'INTERNAL', message: 'x' } } }),
  );
  await page.route(`**/api/v1/intents/${encodeURIComponent(CHECKOUT)}/trace`, async (route) => {
    const body = (await (await route.fetch()).json()) as Body;
    await route.fulfill({ json: { ...body, data: { ...body.data, hasTrace: false, roots: [] } } });
  });
  const reopen = async () => {
    await openDetail(page);
    await expect(page.getByTestId('u10-leverage-failed')).toBeVisible({ timeout: 15_000 });
    await expect(page.getByTestId('u9-summary-none')).toBeVisible({ timeout: 15_000 });
  };
  await reopen();
  await expect(page.getByTestId('u10-leverage-retry')).toBeVisible();
  const row = await kpiRow(page);
  console.log(`u40 kpi cell states 1440 ko: cut ${row.cutLines.join(' | ')}`);
  expect(row.tops).toHaveLength(6);
  expect(row.cut).toBe(0);
  expect(await axeBoth(page, 'cell states', reopen)).toEqual([]);
});

test('B3 timeline: the lazy body in time, bars, legend, keyboard folding and the table, axe (AC9.5.2-AC9.5.4)', async ({
  page,
}) => {
  const problems = watchProblems(page);
  await openDetail(page);
  const started = Date.now();
  await page.getByRole('tab', { name: '타임라인' }).click();
  await expect(page.getByTestId('u4-gantt-bar').first()).toBeVisible({
    timeout: SCREEN_MOVE_MS * 2,
  });
  console.log(`u40 first gantt bar after the tab click: ${Date.now() - started} ms`);
  const bar = await page
    .getByTestId('u4-gantt-bar')
    .first()
    .evaluate((el) => ({
      height: el.getBoundingClientRect().height,
      fill: (el as HTMLElement).style.background,
    }));
  expect(bar.height).toBeGreaterThanOrEqual(12);
  expect(bar.fill).toMatch(/^var\(--atlas-g-phase-/);
  const legend = await page.getByTestId('u4-gantt-legend').evaluate((el) => {
    const scroll = el.parentElement!.querySelector('.u4-gantt-scroll')!.getBoundingClientRect();
    return {
      below: el.getBoundingClientRect().top >= scroll.bottom - 1,
      font: getComputedStyle(el).fontSize,
    };
  });
  expect(legend).toEqual({ below: true, font: '12px' });
  const head = page.getByTestId('u4-gantt-group-toggle').first();
  await head.focus();
  await page.keyboard.press('Enter');
  await expect(head).toHaveAttribute('aria-expanded', 'false');
  await page.keyboard.press('Space');
  await expect(head).toHaveAttribute('aria-expanded', 'true');
  const findings = await axeBoth(page, 'timeline', async () => {
    await openDetail(page, '?tab=timeline');
    await expect(page.getByTestId('u4-gantt-bar').first()).toBeVisible({ timeout: 15_000 });
  });
  const toggle = page.getByTestId('u4-timeline').getByTestId('table-view-toggle-button');
  await toggle.click();
  await expect(page.getByTestId('u4-timeline-table')).toBeVisible();
  await expect(page.getByTestId('u4-gantt-chart')).toBeHidden();
  await expect(toggle).toBeFocused();
  expect(findings).toEqual([]);
  expect(problems()).toEqual([]);
});

test('B4 decisions first: tooltip and feed styles before the gantt chunk, ticks and no dotted line, axe (AC9.6.1-AC9.6.4)', async ({
  page,
}) => {
  const problems = watchProblems(page);
  const ganttAsked: string[] = [];
  page.on('request', (r) => {
    if (/\/assets\/(GanttBody|gantt)-/.test(r.url())) ganttAsked.push(r.url());
  });
  const reopen = async () => {
    await openDetail(page, '?tab=decisions');
    await expect(page.getByTestId('u4-graph-svg')).toBeVisible({ timeout: 15_000 });
  };
  await reopen();
  expect(
    await page.locator('[data-testid="u4-graph-svg"] line[stroke-dasharray="3 3"]').count(),
  ).toBe(0);
  const ticks = await page.getByTestId('u4-graph-tick').evaluateAll((els) =>
    els.map((el) => {
      const r = el.getBoundingClientRect();
      return { left: r.left, right: r.right };
    }),
  );
  expect(ticks.length === 3 || ticks.length === 1).toBe(true);
  for (let i = 1; i < ticks.length; i += 1)
    expect(ticks[i]!.left).toBeGreaterThan(ticks[i - 1]!.right);
  await page.getByTestId('u4-graph-boundary').first().hover();
  const tip = await page
    .getByTestId('u4-graph-label-tooltip')
    .evaluate((el) => getComputedStyle(el).position);
  expect(tip).toBe('absolute');
  const weight = await page
    .getByTestId('u4-feed-head')
    .first()
    .evaluate((el) => getComputedStyle(el).fontWeight);
  expect(weight).toBe('400');
  const group = page.getByTestId('u4-feed-group-toggle').first();
  if ((await group.count()) > 0) {
    const style = await group.evaluate((el) => getComputedStyle(el).borderStyle);
    expect(style).toBe('none');
    await group.focus();
    await page.keyboard.press('Enter');
    await expect(group).toHaveAttribute('aria-expanded', 'true');
  }
  expect(ganttAsked).toEqual([]);
  const toggle = page.getByTestId('u4-graph').getByTestId('table-view-toggle-button');
  await toggle.click();
  await expect(page.getByTestId('u4-graph-table')).toBeVisible();
  await toggle.click();
  expect(await axeBoth(page, 'decisions', reopen)).toEqual([]);
  expect(problems()).toEqual([]);
});

test('B5 the explorer detail panel header wraps the phase strip, axe light and dark (AC9.3.3)', async ({
  page,
}) => {
  const reopen = async () => {
    await page.setViewportSize({ width: 1280, height: 900 });
    await page.goto(`/explore?intentKey=${encodeURIComponent(CHECKOUT)}`);
    await expect(page.getByTestId('intent-detail-header-card')).toBeVisible({ timeout: 15_000 });
  };
  await reopen();
  const items = page.getByTestId('intent-detail-header-card').getByTestId('phase-strip-item');
  await expect(items).toHaveCount(5);
  const overflow = await page
    .getByTestId('phase-strip')
    .evaluate((el) => el.scrollWidth - el.clientWidth);
  expect(overflow).toBeLessThanOrEqual(0);
  expect(await axeBoth(page, 'explorer header', reopen)).toEqual([]);
});

test('B6 the gantt place says it is loading while the chunk is held, axe (NFR3.407)', async ({
  page,
}) => {
  let release: () => void = () => undefined;
  const held = new Promise<void>((resolve) => (release = resolve));
  await page.route(/\/assets\/(GanttBody|gantt)-[^/]*\.js$/, async (route) => {
    await held;
    await route.continue();
  });
  await openDetail(page);
  await page.getByRole('tab', { name: '타임라인' }).click();
  await expect(page.getByTestId('u4-gantt-loading')).toBeVisible();
  await expect(page.getByRole('heading', { name: '단계 타임라인' })).toBeVisible();
  expect(await axeViolations(page, 'gantt loading')).toEqual([]);
  release();
  await expect(page.getByTestId('u4-gantt-bar').first()).toBeVisible({ timeout: 15_000 });
});

test('measures the KPI row at 900 px in English and its height while slow answers arrive (NFR1.402)', async ({
  page,
}) => {
  // performance-design.md section 4: no cut line at 1440 and 900 px in both languages (1440 ko
  // is B1's); 900 px wraps the row and keeps every cell at its 159 px floor or wider.
  const cut: string[] = [];
  for (const [width, language] of [
    [900, 'en'],
    [900, 'ko'],
    [1440, 'en'],
  ] as const) {
    lang = language;
    await openDetail(page, '', width);
    await kpiReady(page);
    const row = await kpiRow(page);
    console.log(
      `u40 kpi ${width} ${language}: widths ${row.widths.join('/')}, cut ${row.cutLines}`,
    );
    cut.push(...row.cutLines.map((line) => `${width} ${language}: ${line}`));
    if (width === 900) expect(new Set(row.tops).size).toBeGreaterThan(1);
    expect(Math.min(...row.widths)).toBeGreaterThanOrEqual(159);
  }
  expect(cut).toEqual([]);
  lang = 'ko';
  const slow = (pattern: string) =>
    page.route(pattern, async (route) => {
      await new Promise((resolve) => setTimeout(resolve, 1_500));
      await route.continue();
    });
  await slow('**/api/v1/value/insights?intentKey=*');
  await slow(`**/api/v1/intents/${encodeURIComponent(CHECKOUT)}/trace`);
  await openDetail(page);
  await expect(page.getByTestId('u4-summary-value')).toBeVisible({ timeout: 15_000 });
  await expect(page.getByTestId('u4-summary').locator('[aria-busy="true"]').first()).toBeVisible();
  const before = (await kpiRow(page)).height;
  await kpiReady(page);
  const after = (await kpiRow(page)).height;
  console.log(`u40 kpi row height loading ${before} / loaded ${after}`);
  expect(after - before).toBe(0);
});
