// U24 end to end (BR221-BR228; AC3.1.1, AC3.1.3, AC3.3.1, AC4.1.1, AC4.2.1, AC2.1.1-AC2.1.3,
// AC2.2.1-AC2.2.4, AC2.1.4, AC1.3.2, AC7.1.1, AC7.2.1, AC7.2.2, AC12.1.1; NFR3.241, NFR7.241,
// NFR10.241): on the sample records - the dashboard order (lead -> hero -> summary line -> recent
// decisions | assurance, savings, organization table -> folded numbers) with two columns at
// 1280 px, the 1440 px maximum width centred at 1920 px (and no maximum on another screen), the
// lead sentence in ko and en, the assurance links, the four savings states drawn from route
// substitutions (no writes) with axe finding nothing of any impact in light and dark, the
// summary-tab line, and the baseline saved in the settings and seen on the dashboard right
// after (cache invalidation), restored to the sample baseline at the end. In a small made-up
// real workspace (2 organizations, 2 projects; temporary folder, nothing committed) the first
// screen at 1600x1000 has no vertical empty band of 200 px or more once the value parts are
// shown. No console error, page error or 4xx/5xx answer on the screens checked; the real
// Chromium build runs this file (the U14 / U21 precedent).
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { expect, test, type APIRequestContext, type Page } from '@playwright/test';
import { E2E_PORT } from '../../../playwright.config.ts';
import type { SavingsEstimate } from '../../../src/shared/contracts/index.ts';
import { auditFile, buildWorkspace } from '../../u2-ingestion/fixtures/workspace-builder.ts';
import { axeViolations } from '../helpers/axe.ts';
import { ensureNavigationOpen } from '../helpers/navigation.ts';
import { watchProblems } from '../helpers/problems.ts';

test.use({ channel: 'chromium' });

const ORIGIN = `http://127.0.0.1:${E2E_PORT}`;
const headers = { origin: ORIGIN };
const DEMO_INTENT = 'github.com/demo-platform/orders/default/261015-checkout-redesign';
/** The sample-mode baseline of U23 (DEMO_BASELINE), restored after the save test. */
const SAMPLE_BASELINE = { hourlyRate: 150, currency: 'USD', hoursPerTopFr: 40 };

let tmp: string;
test.beforeAll(() => {
  tmp = mkdtempSync(join(tmpdir(), 'atlas-e2e-u24-value-'));
});
test.afterAll(() => rmSync(tmp, { recursive: true, force: true }));

async function settings(
  request: APIRequestContext,
  dataMode: 'demo' | 'real',
  theme: 'light' | 'dark' = 'light',
  language: 'ko' | 'en' = 'ko',
) {
  await request.put('/api/v1/settings', {
    headers,
    data: { dataMode, language, theme, autoIntervalMinutes: 5 },
  });
  await expect
    .poll(
      async () =>
        ((await (await request.get('/api/v1/status')).json()) as { meta: { dataMode: string } })
          .meta.dataMode,
      { timeout: 15_000 },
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

/** The dashboard with every value part shown (the lead, both cards). */
async function dashboardReady(page: Page): Promise<void> {
  await page.goto('/');
  // U39 (BR393.2): the ready signal is the organization list (no summary line).
  await expect(page.getByTestId('dashboard-org-table')).toBeVisible({ timeout: 15_000 });
  await expect(page.getByTestId('u10-assurance')).toBeVisible({ timeout: 15_000 });
  await expect(page.getByTestId('u10-savings')).toBeVisible();
}

/**
 * axe once every running animation has finished: a check taken while a Cloudscape inline error
 * fades in measures a half-faded colour (seen once in verify: 4.11 for the error text) instead
 * of the colour the person reads. The measurement is stabilised; the bar is unchanged.
 */
async function settledAxe(page: Page, label: string): Promise<string[]> {
  await page.waitForFunction(() =>
    document.getAnimations().every((a) => a.playState !== 'running'),
  );
  return axeViolations(page, label);
}

const top = async (page: Page, testId: string): Promise<number> =>
  (await page.getByTestId(testId).first().boundingBox())!.y;

// U39 (BR393.1, BR393.4): lead -> hero -> folded numbers -> [recent decisions | assurance] ->
// [organization table | savings]; at 1280 px the assurance cell sits beside recent decisions and
// savings beside the table (the earlier right column split into the two rows' right cells).
test('orders lead, hero, folded numbers, recent decisions beside assurance, the table beside savings (AC7.1.1, BR225.1, BR393.1)', async ({
  page,
}) => {
  const problems = watchProblems(page);
  await dashboardReady(page);
  await expect(page.getByTestId('u10-lead')).toBeVisible();
  const order = [
    'u10-lead',
    'slot-dashboard.hero',
    'dashboard-detailed-numbers',
    'slot-dashboard.recentDecisions',
    'dashboard-org-table',
  ];
  const tops = [];
  for (const id of order) tops.push(await top(page, id));
  for (let i = 1; i < tops.length; i += 1) expect(tops[i]!).toBeGreaterThan(tops[i - 1]!);
  // Two cells at 1280 px: assurance sits beside recent decisions, top edges aligned.
  const left = (await page.getByTestId('slot-dashboard.recentDecisions').boundingBox())!;
  const right = (await page.getByTestId('slot-dashboard.assurance').boundingBox())!;
  expect(right.x).toBeGreaterThan(left.x + left.width - 1);
  expect(Math.abs(right.y - left.y)).toBeLessThan(2);
  const assurance = await top(page, 'u10-assurance');
  const savings = await top(page, 'u10-savings');
  const table = await top(page, 'dashboard-org-table');
  expect(assurance < savings && Math.abs(savings - table) < 2).toBe(true);
  expect(problems()).toEqual([]);
});

test('keeps the dashboard content at most 1440 px wide and centred, other screens unchanged (AC7.2.1, BR225.2)', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1920, height: 1080 });
  await dashboardReady(page);
  const box = (await page.getByTestId('dashboard').boundingBox())!;
  expect(box.width).toBeLessThanOrEqual(1440);
  expect(box.width).toBeGreaterThan(1300);
  // Centred in the area right of the (open, 1600 px and wider) navigation: equal side margins,
  // allowing for the layout's own content padding.
  const navigation = (await page.getByTestId('shell-navigation').boundingBox())!;
  const leftMargin = box.x - (navigation.x + navigation.width);
  const rightMargin = 1920 - (box.x + box.width);
  expect(leftMargin).toBeGreaterThan(40);
  expect(Math.abs(leftMargin - rightMargin)).toBeLessThan(60);
  // U38 (BR381.1, AC6.1.2): every screen now takes the same 1440 px maximum (the shell's
  // default; it was the dashboard's only, other screens at Cloudscape's 1280 px).
  await page.goto('/intents');
  const other = (await page.getByTestId('u3-intent-list').boundingBox({ timeout: 15_000 }))!;
  expect(other.width).toBeLessThanOrEqual(1440);
});

test('writes the lead sentence with strong figures in Korean and English, links the assurance rows (AC3.1.1, AC3.1.3, AC4.2.1)', async ({
  page,
  request,
}) => {
  const problems = watchProblems(page);
  await dashboardReady(page);
  const lead = page.getByTestId('u10-lead');
  await expect(lead).toContainText('최근 8주:');
  expect(await lead.locator('strong').count()).toBeGreaterThan(0);
  const rows = page.getByTestId('u10-assurance-row');
  await expect(rows).toHaveCount(4);
  const links = page.getByTestId('u10-assurance-link');
  expect(await links.evaluateAll((a) => a.map((l) => l.getAttribute('href')))).toEqual([
    '/decisions',
    '/decisions',
    '/decisions',
    '/trace',
  ]);
  await links.nth(3).click();
  await expect(page).toHaveURL(/\/trace$/);
  expect(problems()).toEqual([]);
  await settings(request, 'demo', 'light', 'en');
  await dashboardReady(page);
  await expect(page.getByTestId('u10-lead')).toContainText('Last 8 weeks:');
  await expect(page.getByTestId('u10-assurance')).toContainText('Auditability');
});

const ESTIMATED: SavingsEstimate = {
  state: 'estimated',
  amountCents: 412_300,
  currency: 'USD',
  basis: [
    { labelKey: 'savings.basis.topFrMet', raw: 12, unit: 'count' },
    { labelKey: 'savings.basis.hoursPerTopFr', raw: 30, unit: 'hours' },
    { labelKey: 'savings.basis.humanHours', raw: 100, unit: 'hours' },
    { labelKey: 'savings.basis.hourlyRate', raw: 15_000, unit: 'cents' },
    { labelKey: 'savings.basis.savedHours', raw: 260, unit: 'hours' },
    { labelKey: 'savings.scope.cumulative', raw: 0, unit: 'count' },
  ],
};
const STATES: ReadonlyArray<readonly [string, SavingsEstimate]> = [
  ['unset', { state: 'unset' }],
  ['estimated', ESTIMATED],
  ['currency-mismatch', { state: 'currency-mismatch', currency: 'KRW' }],
  ['non-positive', { ...ESTIMATED, state: 'non-positive', amountCents: undefined }],
];

/** The organization insights answer with its savings replaced (a route substitution, no write). */
async function substituteSavings(page: Page, savings: SavingsEstimate): Promise<void> {
  await page.unroute('**/api/v1/value/insights');
  await page.route('**/api/v1/value/insights', async (route) => {
    const response = await route.fetch();
    const body = (await response.json()) as { data: { savings: SavingsEstimate } };
    body.data.savings = savings;
    await route.fulfill({ response, json: body });
  });
}

test('draws the four savings states and axe finds nothing in light and dark (AC2.2.1-AC2.2.4, AC2.1.4, NFR3.241)', async ({
  page,
  request,
}) => {
  test.setTimeout(120_000);
  const found: string[] = [];
  for (const theme of ['light', 'dark'] as const) {
    await settings(request, 'demo', theme);
    for (const [state, savings] of STATES) {
      await substituteSavings(page, savings);
      const problems = watchProblems(page);
      await dashboardReady(page);
      const card = page.getByTestId('u10-savings');
      await expect(card).toHaveAttribute('data-state', state);
      const badge = card.getByTestId('u10-savings-badge');
      await expect(badge).toHaveCount(state === 'estimated' || state === 'non-positive' ? 1 : 0);
      if (state === 'estimated')
        await expect(card.getByTestId('u10-savings-amount')).toHaveText('$4,123');
      if (state === 'non-positive')
        await expect(card.getByTestId('u10-savings-amount')).toHaveCount(0);
      if (state === 'unset') {
        await expect(card.getByTestId('u10-savings-to-settings')).toHaveAttribute(
          'href',
          '/settings',
        );
      }
      const basis = card.getByRole('button', { name: '계산 근거 보기' });
      if ((await basis.count()) > 0) {
        await basis.click();
        await expect(card.getByTestId('u10-savings-basis')).toBeVisible();
      }
      found.push(...(await settledAxe(page, `dashboard ${state} ${theme}`)));
      expect(problems()).toEqual([]);
    }
  }
  expect(found).toEqual([]);
});

test('shows the summary-tab line of the intent itself under the existing numbers (AC1.3.2, BR226.1)', async ({
  page,
  request,
}) => {
  const answer = (await (
    await request.get(`/api/v1/value/insights?intentKey=${encodeURIComponent(DEMO_INTENT)}`)
  ).json()) as { data: { leverage: { available: boolean } } };
  const problems = watchProblems(page);
  await page.goto(`/intents/${encodeURIComponent(DEMO_INTENT)}`);
  await expect(page.getByTestId('u4-summary')).toBeVisible({ timeout: 15_000 });
  // U40 (BR402.3 change line): the leverage is a KPI cell (multiplier number, hours line) inside
  // the row, and the scale line place sits right under the row.
  const place = page.getByTestId('slot-intent-summary.extra-line');
  await expect(place).toBeAttached();
  const summary = (await page.getByTestId('u4-summary').boundingBox())!;
  if (answer.data.leverage.available) {
    const cell = page.getByTestId('u4-summary').getByTestId('u10-leverage-cell');
    await expect(cell.getByTestId('u10-leverage-hours')).toContainText('→');
    await expect(cell.getByTestId('u10-leverage')).toContainText('×');
    expect((await place.boundingBox())!.y).toBeGreaterThan(summary.y);
  }
  expect(await settledAxe(page, 'summary tab')).toEqual([]);
  expect(problems()).toEqual([]);
});

test('saves the baseline in the settings and the dashboard card follows at once (AC2.1.1-AC2.1.3, AC2.2.3, NFR1.242)', async ({
  page,
  request,
}) => {
  try {
    await dashboardReady(page);
    const before = (await page.getByTestId('u10-savings').textContent()) ?? '';
    const problems = watchProblems(page);
    await page.goto('/settings');
    const section = page.getByTestId('u10-baseline');
    await expect(section).toBeVisible({ timeout: 15_000 });
    const rate = section.getByTestId('u10-baseline-rate').locator('input');
    const hours = section.getByTestId('u10-baseline-hours').locator('input');
    await expect(rate).toBeEnabled();
    await expect(rate).toHaveValue('150');
    // A non-positive value is refused on blur and keeps [저장] disabled (AC2.1.2).
    await hours.fill('0');
    await rate.focus();
    await expect(section).toContainText('양수 숫자를 입력하세요');
    await expect(section.getByTestId('u10-baseline-save')).toBeDisabled();
    expect(await settledAxe(page, 'settings baseline')).toEqual([]);
    await hours.fill('80');
    await rate.fill('300');
    await rate.blur();
    const saved = page.waitForResponse(
      (res) => res.request().method() === 'PUT' && res.url().endsWith('/api/v1/value/baseline'),
    );
    await section.getByTestId('u10-baseline-save').click();
    expect((await saved).status()).toBe(200);
    await expect(section.getByTestId('u10-baseline-saved')).toBeVisible();
    // The card link opens the dashboard, whose savings card asks again (cache invalidation).
    const asked = page.waitForResponse((res) => res.url().endsWith('/api/v1/value/insights'));
    await section.getByTestId('u10-baseline-to-card').click();
    await expect(page).toHaveURL(/\/$/);
    await asked;
    const card = page.getByTestId('u10-savings');
    await expect(card).toBeVisible();
    await expect.poll(async () => (await card.textContent()) ?? '').not.toBe(before);
    expect(problems()).toEqual([]);
  } finally {
    // Back to the sample baseline (the demo zone holds exactly these values again).
    const restored = await request.put('/api/v1/value/baseline', {
      headers,
      data: SAMPLE_BASELINE,
    });
    expect(restored.status()).toBe(200);
  }
});

/** One made-up project in its own organization, read as a real source. */
function project(org: string, name: string, dir: string): string {
  const audit = auditFile([
    { event: 'WORKFLOW_STARTED', timestamp: '2026-11-02T01:00:00Z' },
    { event: 'STAGE_STARTED', timestamp: '2026-11-02T01:05:00Z' },
    {
      event: 'GATE_APPROVED',
      timestamp: '2026-11-02T02:00:00Z',
      fields: { Approver: 'made-up person' },
    },
    { event: 'STAGE_COMPLETED', timestamp: '2026-11-02T02:10:00Z' },
  ]);
  return buildWorkspace(
    tmp,
    `${name}-${Date.now()}`,
    [{ slug: dir.slice(7), dirName: dir, audit: { 'aaaaaaaaaaaa-bbbbbbbbbbbb': audit } }],
    { marker: JSON.stringify({ schemaVersion: 1, remote: `https://github.com/${org}/${name}` }) },
  );
}

test('has no vertical empty band of 200 px on the first real-mode screen at 1600x1000 (AC7.2.2, BR225.2)', async ({
  page,
  request,
}) => {
  for (const root of [
    project('demo-e2e-u24-a', 'alpha', '261101-made-up-alpha'),
    project('demo-e2e-u24-b', 'beta', '261102-made-up-beta'),
  ]) {
    const added = await request.post('/api/v1/sources', {
      headers,
      data: { kind: 'local', location: root },
    });
    expect(added.status()).toBeLessThan(300);
  }
  await settings(request, 'real');
  await expect
    .poll(
      async () =>
        ((await (await request.get('/api/v1/dashboard')).json()) as { data: { orgCount: number } })
          .data.orgCount,
      { timeout: 20_000 },
    )
    .toBe(2);
  await page.setViewportSize({ width: 1600, height: 1000 });
  await dashboardReady(page);
  // 1600 px opens the navigation by itself (U21); the helper leaves an open one alone.
  await ensureNavigationOpen(page);
  // Measured once the value parts are shown (performance-design.md: after the u10 parts).
  await expect(page.getByTestId('skeleton')).toHaveCount(0, { timeout: 15_000 });
  const gap = await page.evaluate(() => {
    const root = document.querySelector('[data-testid="dashboard"]')!;
    const start = root.getBoundingClientRect().top;
    const end = window.innerHeight;
    const spans: Array<[number, number]> = [];
    for (const el of Array.from(root.querySelectorAll('*'))) {
      const r = el.getBoundingClientRect();
      if (r.width === 0 || r.height === 0 || r.bottom <= start || r.top >= end) continue;
      const style = getComputedStyle(el);
      if (style.visibility === 'hidden') continue;
      const text = el.children.length === 0 && (el.textContent ?? '').trim() !== '';
      const graphic = ['svg', 'img', 'input', 'button'].includes(el.tagName.toLowerCase());
      const framed =
        Number.parseFloat(style.borderTopWidth) > 0 ||
        style.boxShadow !== 'none' ||
        !['rgba(0, 0, 0, 0)', 'transparent'].includes(style.backgroundColor);
      if (text || graphic || framed) spans.push([Math.max(r.top, start), Math.min(r.bottom, end)]);
    }
    spans.sort((a, b) => a[0] - b[0]);
    let covered = start;
    let largest = 0;
    for (const [from, to] of spans) {
      largest = Math.max(largest, from - covered);
      covered = Math.max(covered, to);
    }
    return Math.max(largest, end - covered);
  });
  expect(gap).toBeLessThan(200);
  expect(await settledAxe(page, 'real dashboard')).toEqual([]);
});
