// U11 end to end (cicd-pipeline.md section 2, security-design.md section 6): the intent detail
// tabs on the sample records - each tab's first content within 1 s (NFR1.13), the keyboard-only
// scenario (tabs, unit rows, Gantt bars, graph buttons, a cluster, a point detail, the minimap;
// NFR3.12), axe with every impact counted over the state list in light and dark with no CSP
// violation (NFR3.11, NFR2.13), the decision search opening the decisions tab at its feed row
// (AC2.11.3, BR84.1) and the trace tab address (U9 fills it). The unit rows and the empty intent come from a
// small temporary workspace read in real mode (made-up records; nothing committed); every test
// ends back in sample mode with no sources.
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { expect, test, type APIRequestContext, type Page } from '@playwright/test';
import { E2E_PORT } from '../../../playwright.config.ts';
import { buildWorkspace } from '../../u2-ingestion/fixtures/workspace-builder.ts';
import { readFixture } from '../../u4-decisions-time/fixtures/timeline-builder.ts';
import { axeViolations } from '../helpers/axe.ts';
import { watchCsp } from '../helpers/csp.ts';

const FACTOR = process.env.CI ? 2 : 1;
const TAB_MS = 1_000 * FACTOR;
const ORIGIN = `http://127.0.0.1:${E2E_PORT}`;
const headers = { origin: ORIGIN };
const DEMO_INTENT = 'github.com/demo-platform/orders/default/261015-checkout-redesign';
const SMALL_PROJECT = 'github.com/demo-e2e/u11-small';
const UNITS_INTENT = `${SMALL_PROJECT}/default/261102-units`;
const EMPTY_INTENT = `${SMALL_PROJECT}/default/261103-empty`;

let tmp: string;
test.beforeAll(() => {
  tmp = mkdtempSync(join(tmpdir(), 'atlas-e2e-u11-tabs-'));
});
test.afterAll(() => rmSync(tmp, { recursive: true, force: true }));

async function settings(
  request: APIRequestContext,
  dataMode: 'demo' | 'real',
  theme: 'light' | 'dark' = 'light',
): Promise<void> {
  await request.put('/api/v1/settings', {
    headers,
    data: { dataMode, language: 'ko', theme, autoIntervalMinutes: 5 },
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

/** A workspace with a Construction intent (unit rows) and an intent without any record. */
async function smallWorkspace(request: APIRequestContext, theme: 'light' | 'dark' = 'light') {
  const root = buildWorkspace(
    tmp,
    `small-${Date.now()}`,
    [
      {
        slug: 'units',
        dirName: '261102-units',
        audit: { 'e2e0000000u11-0000000000aa': readFixture('construction-units.md') },
      },
      { slug: 'empty', dirName: '261103-empty' },
    ],
    { marker: JSON.stringify({ schemaVersion: 1, remote: `https://${SMALL_PROJECT}` }) },
  );
  const added = await request.post('/api/v1/sources', {
    headers,
    data: { kind: 'local', location: root },
  });
  expect(added.status()).toBeLessThan(300);
  await settings(request, 'real', theme);
  await expect
    .poll(
      async () =>
        (await request.get(`/api/v1/intents/${encodeURIComponent(UNITS_INTENT)}`)).status(),
      { timeout: 15_000 },
    )
    .toBe(200);
}

const detailUrl = (key: string, query = '') => `/intents/${encodeURIComponent(key)}${query}`;
const tabParam = (page: Page) => new URL(page.url()).searchParams.get('tab');
const graphMarks = (page: Page) =>
  page.locator('[data-testid="u4-graph-point"], [data-testid="u4-graph-cluster"]');
const activeTestId = (page: Page) =>
  page.evaluate(() => document.activeElement?.getAttribute('data-testid') ?? '');

async function tabTo(page: Page, testId: string, max = 150): Promise<void> {
  for (let i = 0; i < max; i += 1) {
    await page.keyboard.press('Tab');
    const found = await page.evaluate(
      (id) => document.activeElement?.closest(`[data-testid="${id}"]`) !== null,
      testId,
    );
    if (found) return;
  }
  throw new Error(`could not reach ${testId} with Tab`);
}

/** Tab (or Shift+Tab) until one of the detail's tabs (role tab) has the focus. */
async function tabToTabList(page: Page, key = 'Tab', max = 150): Promise<void> {
  for (let i = 0; i < max; i += 1) {
    await page.keyboard.press(key);
    const onTab = await page.evaluate(
      () =>
        document.activeElement?.getAttribute('role') === 'tab' &&
        document.activeElement.closest('[data-testid="u4-tabs"]') !== null,
    );
    if (onTab) return;
  }
  throw new Error('could not reach the detail tabs');
}

/**
 * U27 (BR252.4): Tab into the drawing, whose first stop is now the stage-label group (one Tab
 * stop of its own), then one Tab more to the point area - the same point area as before.
 */
async function tabToMarks(page: Page): Promise<void> {
  await tabTo(page, 'u4-graph-svg');
  expect(await activeTestId(page)).toBe('u4-graph-boundary');
  await page.keyboard.press('Tab');
}

/** Moves right inside the graph (roving) until a point - not a cluster - has the focus. */
async function focusPoint(page: Page, max = 40): Promise<void> {
  for (let i = 0; i < max; i += 1) {
    if ((await activeTestId(page)) === 'u4-graph-point') return;
    await page.keyboard.press('ArrowRight');
  }
  throw new Error('no graph point reached with the arrow keys');
}

test('opens each of the four tabs with its first content within 1 s (NFR1.13)', async ({
  page,
}) => {
  await page.goto('/');
  await expect(page.getByTestId('dashboard-org-link')).toHaveCount(3);
  let started = Date.now();
  await page.goto(detailUrl(DEMO_INTENT));
  await expect(page.getByTestId('u4-summary')).toBeVisible();
  expect(Date.now() - started, 'summary').toBeLessThan(TAB_MS);
  for (const [name, first] of [
    ['타임라인', page.getByTestId('u4-gantt-bar').first()],
    ['의사결정', graphMarks(page).first()],
    ['산출물', page.getByTestId('u4-outputs')],
  ] as const) {
    started = Date.now();
    await page.getByRole('tab', { name }).click();
    await expect(first).toBeVisible();
    expect(Date.now() - started, name).toBeLessThan(TAB_MS);
  }
});

test('works the tabs, the Gantt and the graph with the keyboard only (NFR3.12)', async ({
  page,
  request,
}) => {
  await smallWorkspace(request);
  await page.goto(detailUrl(UNITS_INTENT));
  await expect(page.getByTestId('u4-summary')).toBeVisible();
  // Tabs: the arrow keys move along summary, timeline, decisions, outputs.
  await tabToTabList(page);
  for (const [key, tab] of [
    ['ArrowRight', 'timeline'],
    ['ArrowRight', 'decisions'],
    ['ArrowRight', 'outputs'],
    ['ArrowLeft', 'decisions'],
    ['ArrowLeft', 'timeline'],
  ] as const) {
    await page.keyboard.press(key);
    await expect.poll(() => tabParam(page)).toBe(tab);
  }
  // Gantt: open the unit rows, move over the bars, choose a stage and clear it again. The
  // gantt body comes in the lazy `gantt` chunk (U40), so wait for it before tabbing: under a
  // full local run the Tab walk could pass the place while it still said "loading".
  await expect(page.getByTestId('u4-gantt-expand').first()).toBeVisible();
  await tabTo(page, 'u4-gantt-expand');
  await page.keyboard.press('Enter');
  await expect(page.getByTestId('u4-gantt-expand').first()).toHaveAttribute(
    'aria-expanded',
    'true',
  );
  await tabTo(page, 'u4-gantt-list');
  await expect(page.getByTestId('u4-gantt-tooltip')).toBeVisible();
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('ArrowRight');
  await expect(page.getByTestId('u4-gantt-tooltip')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.getByTestId('u4-gantt-tooltip')).toHaveCount(0);
  await page.keyboard.press('Enter');
  await expect.poll(() => new URL(page.url()).searchParams.get('stage')).not.toBeNull();
  await page.keyboard.press('Enter');
  await expect.poll(() => new URL(page.url()).searchParams.get('stage')).toBeNull();
  // Decisions: the buttons, a cluster or point, the detail and back, the minimap handle.
  await tabToTabList(page, 'Shift+Tab');
  await page.keyboard.press('ArrowRight');
  await expect.poll(() => tabParam(page)).toBe('decisions');
  await expect(graphMarks(page).first()).toBeVisible();
  await tabTo(page, 'u4-graph-zoom-in');
  await page.keyboard.press('Enter');
  await expect(page.getByTestId('u4-graph-range')).toBeFocused();
  await expect(page.getByTestId('u4-graph-range')).not.toContainText('(전체)');
  await tabTo(page, 'u4-graph-left');
  await page.keyboard.press('Enter');
  await tabTo(page, 'u4-graph-reset');
  await page.keyboard.press('Enter');
  await expect(page.getByTestId('u4-graph-range')).toContainText('(전체)');
  await tabToMarks(page);
  if ((await activeTestId(page)) === 'u4-graph-cluster') {
    await page.keyboard.press('Enter');
    await expect(page.getByTestId('u4-graph-range')).toBeFocused();
    await tabToMarks(page);
  }
  await focusPoint(page);
  const point = await page.evaluate(() => document.activeElement?.getAttribute('aria-label'));
  await page.keyboard.press('Enter');
  await expect(page.getByTestId('u4-graph-detail')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.getByTestId('u4-graph-detail')).toHaveCount(0);
  expect(await page.evaluate(() => document.activeElement?.getAttribute('aria-label'))).toBe(point);
  await tabTo(page, 'u4-graph-handle-start');
  const handle = page.getByTestId('u4-graph-handle-start');
  const before = Number(await handle.getAttribute('aria-valuenow'));
  await page.keyboard.press('PageUp');
  await page.keyboard.press('ArrowLeft');
  expect(Number(await handle.getAttribute('aria-valuenow'))).toBeGreaterThan(before);
});

// The axe walk over the tab states, once per theme. It ran light and dark in one test (10.5 s
// locally), which hit the 30 s default timeout once on CI Node 22; each theme is now its own
// test with the same states and the same checks (U13 cicd-pipeline.md section 2).
async function axeTabStates(
  page: Page,
  request: APIRequestContext,
  theme: 'light' | 'dark',
): Promise<void> {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const violations = await watchCsp(page);
  const findings: string[] = [];
  const check = async (label: string) => findings.push(...(await axeViolations(page, label)));
  await settings(request, 'demo', theme);
  await page.goto(detailUrl(DEMO_INTENT));
  if (theme === 'dark') await expect(page.locator('body.awsui-dark-mode')).toHaveCount(1);
  await expect(page.getByTestId('u4-summary')).toBeVisible();
  await check(`${theme} summary`);
  await page.getByRole('tab', { name: '타임라인' }).click();
  const bar = page.getByTestId('u4-gantt-bar').first();
  await bar.focus();
  await expect(page.getByTestId('u4-gantt-tooltip')).toBeVisible();
  await check(`${theme} timeline + tooltip`);
  await page.getByRole('tab', { name: '의사결정' }).click();
  await expect(graphMarks(page).first()).toBeVisible();
  await check(`${theme} decisions`);
  await page.getByTestId('u4-graph-zoom-in').click();
  await expect(page.getByTestId('u4-graph-range')).not.toContainText('(전체)');
  await check(`${theme} decisions zoomed`);
  await page.goto(detailUrl(DEMO_INTENT, '?tab=decisions&focus=first-A'));
  await page.getByTestId('u4-graph-point').first().click();
  await expect(page.getByTestId('u4-graph-detail')).toBeVisible();
  await check(`${theme} point detail`);
  await page.getByRole('button', { name: '전체 보기' }).click();
  await check(`${theme} feed all`);
  await page.getByRole('tab', { name: '산출물' }).click();
  await expect(page.getByTestId('u4-outputs')).toBeVisible();
  await check(`${theme} outputs`);

  await smallWorkspace(request, theme);
  await page.goto(detailUrl(UNITS_INTENT, '?tab=timeline'));
  if (theme === 'dark') await expect(page.locator('body.awsui-dark-mode')).toHaveCount(1);
  await page.getByTestId('u4-gantt-expand').first().click();
  await expect(page.getByTestId('u4-gantt-expand').first()).toHaveAttribute(
    'aria-expanded',
    'true',
  );
  await check(`${theme} unit rows`);
  await page.goto(detailUrl(EMPTY_INTENT, '?tab=decisions'));
  // U46 (BR461.1): wait for the lazy empty-state kit, so axe measures the kit.
  await expect(page.getByTestId('u4-graph-empty').getByTestId('empty-state-title')).toBeVisible();
  await check(`${theme} no decisions`);
  await page.getByRole('tab', { name: '타임라인' }).click();
  await expect(page.getByTestId('u4-gantt-empty').getByTestId('empty-state-title')).toBeVisible();
  await check(`${theme} no runs`);
  expect(findings).toEqual([]);
  expect(await violations()).toEqual([]);
}

for (const theme of ['light', 'dark'] as const) {
  test(`has no axe findings of any impact over the tab states in ${theme}, and no CSP violation (NFR3.11, NFR2.13)`, async ({
    page,
    request,
  }) => axeTabStates(page, request, theme));
}

test('opens a decision search hit on the decisions tab at its feed row (AC2.11.3, BR84.1)', async ({
  page,
}) => {
  await page.goto('/decisions?kind=R');
  await page.getByTestId('u4-search-hit').first().click();
  await expect(page).toHaveURL(/event=/);
  expect(tabParam(page)).toBeNull();
  await expect(page.getByRole('tab', { name: '의사결정', selected: true })).toBeVisible();
  const eventId = new URL(page.url()).searchParams.get('event')!;
  await expect(
    page.locator(`[data-testid="u4-feed-row"][data-event-id="${eventId}"]`),
  ).toBeVisible();
});

// U9 fills the trace slot now (values only: the fifth tab exists and ?tab=trace opens it; the
// unknown tab still opens the summary).
test('opens the trace tab for ?tab=trace now that U9 fills the trace slot, and the summary for an unknown tab', async ({
  page,
}) => {
  for (const [query, selected] of [
    ['?tab=trace', '추적'],
    ['?tab=nope', '요약'],
  ] as const) {
    await page.goto(detailUrl(DEMO_INTENT, query));
    await expect(page.getByRole('tab')).toHaveText([
      '요약',
      '타임라인',
      '의사결정',
      '산출물',
      '추적',
    ]);
    await expect(page.getByRole('tab', { name: selected, selected: true })).toBeVisible();
  }
});
