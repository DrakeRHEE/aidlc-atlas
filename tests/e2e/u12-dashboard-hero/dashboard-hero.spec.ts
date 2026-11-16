// U12 end to end (cicd-pipeline.md section 2; logical-components.md section 5; NFR3.21, NFR3.22,
// NFR2.25): the dashboard hero numbers on the sample records (four cards, eight weekly values,
// the one-line meanings, no onboarding card with the nine sample intents), [표로 보기] with the
// keyboard, the onboarding card in real mode over a small temporary workspace of two made-up
// intents (three buttons, [닫기] holds after a reload), the hero error state with the rest of
// the dashboard unchanged, and axe with every impact counted over the state list in light and
// dark with no CSP violation. afterAll puts the settings back (data mode, theme and language
// read at the start), removes every source and, in finally, the temporary folder.
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { expect, test, type APIRequestContext, type Page } from '@playwright/test';
import { E2E_PORT } from '../../../playwright.config.ts';
import { buildWorkspace } from '../../u2-ingestion/fixtures/workspace-builder.ts';
import { axeViolations } from '../helpers/axe.ts';
import { watchCsp } from '../helpers/csp.ts';

const ORIGIN = `http://127.0.0.1:${E2E_PORT}`;
const headers = { origin: ORIGIN };
const LABELS = ['사람 차례', '비용 (추정)', '사람 결정 추적률', '자동화율'];

interface SettingsView {
  readonly dataMode: 'demo' | 'real';
  readonly theme: 'light' | 'dark';
  readonly language: 'ko' | 'en';
}

let tmp: string;
let workspaceRoot: string;
let initial: SettingsView = { dataMode: 'demo', theme: 'light', language: 'ko' };

async function settings(request: APIRequestContext, change: Partial<SettingsView>): Promise<void> {
  const answer = await request.put('/api/v1/settings', {
    headers,
    data: { ...initial, autoIntervalMinutes: 5, ...change },
  });
  expect(answer.status()).toBeLessThan(300);
  const mode = change.dataMode ?? initial.dataMode;
  await expect
    .poll(
      async () =>
        ((await (await request.get('/api/v1/status')).json()) as { meta: { dataMode: string } })
          .meta.dataMode,
      { timeout: 15_000 },
    )
    .toBe(mode);
}

async function removeSources(request: APIRequestContext): Promise<void> {
  const sources = (await (await request.get('/api/v1/sources')).json()) as {
    data: Array<{ sourceId: string }>;
  };
  for (const s of sources.data) await request.delete(`/api/v1/sources/${s.sourceId}`, { headers });
}

/** Real mode over the temporary workspace of two intents (the onboarding card shows). */
async function realTwoIntents(request: APIRequestContext, theme: 'light' | 'dark' = 'light') {
  const added = await request.post('/api/v1/sources', {
    headers,
    data: { kind: 'local', location: workspaceRoot },
  });
  expect(added.status()).toBeLessThan(300);
  await settings(request, { dataMode: 'real', theme });
  await expect
    .poll(
      async () =>
        (
          (await (await request.get('/api/v1/dashboard')).json()) as {
            data: { intentCount: number };
          }
        ).data.intentCount,
      { timeout: 20_000 },
    )
    .toBe(2);
}

test.beforeAll(async ({ request }) => {
  tmp = mkdtempSync(join(tmpdir(), 'atlas-e2e-u12-hero-'));
  workspaceRoot = buildWorkspace(
    tmp,
    'u12-small',
    [
      { slug: 'first', dirName: '261101-first' },
      { slug: 'second', dirName: '261102-second' },
    ],
    {
      marker: JSON.stringify({ schemaVersion: 1, remote: 'https://github.com/demo-e2e/u12-small' }),
    },
  );
  const view = (await (await request.get('/api/v1/settings')).json()) as { data: SettingsView };
  initial = {
    dataMode: view.data.dataMode,
    theme: view.data.theme,
    language: view.data.language,
  };
});

test.afterEach(async ({ request }) => {
  await settings(request, { dataMode: 'demo', theme: initial.theme, language: initial.language });
  await removeSources(request);
});

test.afterAll(async ({ request }) => {
  try {
    await settings(request, initial);
    await removeSources(request);
  } finally {
    rmSync(tmp, { recursive: true, force: true });
  }
});

const hero = (page: Page) => page.getByTestId('hero');

/** U18 (BR118.4): the count cards live in the folded detailed numbers - expand before reading. */
async function expandDetailed(page: Page): Promise<void> {
  const header = page.getByTestId('dashboard-detailed-numbers').getByRole('button').first();
  await expect(header).toBeVisible({ timeout: 15_000 });
  await header.click();
  await expect(header).toHaveAttribute('aria-expanded', 'true');
}

async function heroReady(page: Page): Promise<void> {
  await page.goto('/');
  await expect(hero(page)).toHaveAttribute('data-phase', 'ready', { timeout: 15_000 });
}

/** Presses Tab until the element with this test id (or inside it) has focus. */
async function tabTo(page: Page, testId: string): Promise<void> {
  for (let i = 0; i < 80; i += 1) {
    await page.keyboard.press('Tab');
    const focused = await page.evaluate(
      (id) => document.activeElement?.closest(`[data-testid="${id}"]`) !== null,
      testId,
    );
    if (focused) return;
  }
  throw new Error(`could not reach ${testId} with Tab`);
}

test('shows the four hero cards with eight weekly values and their meaning on the sample (AC2.1.1)', async ({
  page,
}) => {
  await heroReady(page);
  const cards = page.getByTestId('hero-metric-card');
  await expect(cards).toHaveCount(4);
  for (const [i, label] of LABELS.entries()) await expect(cards.nth(i)).toContainText(label);
  await expect(page.getByTestId('hero-metric-meaning')).toHaveCount(4);
  // U25 (BR234.6; code-summary.md): the sample answer carries a delta per metric, so the
  // period line names the comparison before the mode.
  await expect(page.getByTestId('hero-period')).toContainText(
    '최근 8주 · 변화는 직전 8주 대비 · 샘플 데이터',
  );
  // Every drawn sparkline names eight weeks, the last one "이번 주 진행 중" or "마지막 주".
  const labels = await page
    .getByTestId('sparkline')
    .evaluateAll((svgs) => svgs.map((s) => s.getAttribute('aria-label') ?? ''));
  expect(labels.length).toBeGreaterThan(0);
  for (const label of labels) {
    expect(label.split(': ')[1]!.split(', ')).toHaveLength(8);
    expect(label).toMatch(/(이번 주 진행 중|마지막 주) /);
  }
  // Ten sample intents (U15 studio added one): no onboarding card (AC2.2.3); the earlier cards
  // stay below (AC2.3.1).
  await expect(page.getByTestId('onboarding-card')).toHaveCount(0);
  await expandDetailed(page);
  await expect(page.getByTestId('dashboard-card-intents-value')).toHaveText('10');
});

// U39 (BR394.2): [표로 보기] is the U38 toggle - the table takes the cards' place and the focus
// stays on the toggle (was: the expandable section moved it to the table title).
test('switches [표로 보기] with the keyboard to the weekly table, the focus kept on the toggle', async ({
  page,
}) => {
  await heroReady(page);
  await tabTo(page, 'hero-table-toggle');
  await page.keyboard.press('Enter');
  await expect(page.getByTestId('hero-table-title')).toBeVisible();
  await expect(page.getByTestId('table-view-toggle-button')).toBeFocused();
  const rows = page.getByTestId('hero-table-section').getByRole('row');
  await expect(rows).toHaveCount(9);
  // The current week, or (at Monday 00:00 exactly) the week just finished.
  await expect(rows.nth(8)).toContainText(/이번 주\(진행 중\)|\d{4}-\d{2}-\d{2} 주/);
});

test('shows the onboarding card with three buttons in real mode and keeps it closed after a reload (AC2.2.1, AC2.2.2)', async ({
  page,
  request,
}) => {
  await realTwoIntents(request);
  await page.goto('/');
  const card = page.getByTestId('onboarding-card');
  await expect(card).toBeVisible({ timeout: 15_000 });
  await expect(card.getByTestId('onboarding-settings')).toBeVisible();
  await expect(card.getByTestId('onboarding-demo-mode')).toBeVisible();
  await expect(card.getByTestId('u7-onboarding-demo-start')).toBeVisible();
  await card.getByRole('button', { name: '안내 닫기' }).click();
  await expect(card).toHaveCount(0);
  // U39 (A-4): the visible hero section takes the focus (its heading is visually hidden).
  await expect(hero(page)).toBeFocused();
  expect(((await hero(page).boundingBox())?.height ?? 0) > 0).toBe(true);
  await page.reload();
  await expect(hero(page)).toBeVisible();
  await expandDetailed(page);
  await expect(page.getByTestId('dashboard-card-intents-value')).toHaveText('2');
  await expect(page.getByTestId('onboarding-card')).toHaveCount(0);
});

test('shows the hero error with [다시 시도] and leaves the rest of the dashboard (NFR6.23)', async ({
  page,
}) => {
  await page.route('**/api/v1/metrics/hero', (route) =>
    route.fulfill({
      status: 409,
      contentType: 'application/json',
      body: JSON.stringify({ error: { code: 'READ_IN_PROGRESS', message: 'reading' } }),
    }),
  );
  await page.goto('/');
  await expect(hero(page)).toHaveAttribute('data-phase', 'error', { timeout: 15_000 });
  await expect(page.getByTestId('hero-retry')).toBeVisible();
  await expandDetailed(page);
  await expect(page.getByTestId('dashboard-card-intents-value')).toHaveText('10'); // U15: + studio
  await expect(page.getByTestId('dashboard-org-table')).toBeVisible();
  await page.unroute('**/api/v1/metrics/hero');
  await page.getByTestId('hero-retry').click();
  await expect(hero(page)).toHaveAttribute('data-phase', 'ready', { timeout: 15_000 });
});

test('has no axe findings of any impact over the hero states in light and dark, and no CSP violation (NFR3.21)', async ({
  page,
  request,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const csp = await watchCsp(page);
  const findings: string[] = [];
  const check = async (label: string) => findings.push(...(await axeViolations(page, label)));
  for (const theme of ['light', 'dark'] as const) {
    // Sample records, then the table opened.
    await settings(request, { dataMode: 'demo', theme });
    await heroReady(page);
    if (theme === 'dark') await expect(page.locator('body.awsui-dark-mode')).toHaveCount(1);
    await check(`${theme} hero`);
    await page.getByRole('button', { name: '표로 보기' }).click();
    // U39 (BR394.2): the table shows in the cards' place; the focus stays on the toggle.
    await expect(page.getByTestId('hero-table-title')).toBeVisible();
    await check(`${theme} hero table`);
    // The hero error state.
    await page.route('**/api/v1/metrics/hero', (route) =>
      route.fulfill({
        status: 409,
        contentType: 'application/json',
        body: JSON.stringify({ error: { code: 'READ_IN_PROGRESS', message: 'reading' } }),
      }),
    );
    await page.goto('/');
    await expect(hero(page)).toHaveAttribute('data-phase', 'error', { timeout: 15_000 });
    await check(`${theme} hero error`);
    await page.unroute('**/api/v1/metrics/hero');
    // Real mode with two intents: the hero (empty numbers) and the onboarding card.
    await realTwoIntents(request, theme);
    await page.goto('/');
    await expect(page.getByTestId('onboarding-card')).toBeVisible({ timeout: 15_000 });
    await expect(hero(page)).toHaveAttribute('data-phase', 'ready', { timeout: 15_000 });
    await check(`${theme} onboarding card`);
    // Real mode without sources: the empty dashboard with the onboarding card only.
    await removeSources(request);
    await page.goto('/');
    await expect(page.getByTestId('onboarding-card')).toContainText('아직 연결된 기록이 없습니다', {
      timeout: 15_000,
    });
    await check(`${theme} empty dashboard`);
  }
  expect(findings).toEqual([]);
  expect(await csp()).toEqual([]);
});
