// U14 end to end (cicd-pipeline.md section 2; BR99.1-BR105.1; NFR1.52, NFR1.55, NFR2.54,
// NFR3.51, NFR7.51) on the sample records: the first screen with no console error, page error
// or 4xx/5xx answer (in the full Chromium, which asks for the favicon like a browser tab), the
// hashed favicon answering 200, the document titles, the [⚙ 설정] menu with the keyboard (open
// within 100 ms, Esc gives the focus back), the intent list name and path links, the filter
// section opening within 100 ms, the progress cells within 1 s of opening the list, axe with
// every impact counted over the U14 state list in light and in dark (one test per theme) and no
// CSP violation. Each test leaves the sample mode in light theme, Korean.
import { expect, test, type APIRequestContext, type Page } from '@playwright/test';
import { E2E_PORT } from '../../../playwright.config.ts';
import { axeViolations } from '../helpers/axe.ts';
import { watchCsp } from '../helpers/csp.ts';
import { ensureNavigationOpen } from '../helpers/navigation.ts';
import { watchProblems } from '../helpers/problems.ts';
import { openSettings, settingsButton } from '../helpers/settings.ts';

const FACTOR = process.env.CI === 'true' ? 2 : 1;
const OPEN_MS = 100 * FACTOR;
const PROGRESS_MS = 1_000 * FACTOR;
const ORIGIN = `http://127.0.0.1:${E2E_PORT}`;
const headers = { origin: ORIGIN };
const COMPLETE_INTENT = 'github.com/demo-platform/orders/default/260902-order-history-export';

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

// U21 (BR133.1): watchProblems moved whole to tests/e2e/helpers/problems.ts so the U21 specs
// extend the same watcher; this file keeps using it unchanged.

/**
 * Milliseconds in the page from the next `trigger` event on the document (capture) until an
 * element matching `selector` is there.
 */
async function timeInPage(page: Page, trigger: string, selector: string): Promise<void> {
  await page.evaluate(
    ([type, wanted]) => {
      const w = window as unknown as { __u14Start?: number; __u14End?: number };
      w.__u14Start = undefined;
      w.__u14End = undefined;
      document.addEventListener(type!, () => (w.__u14Start ??= performance.now()), {
        capture: true,
        once: true,
      });
      const seen = () => {
        if (w.__u14End === undefined && document.querySelector(wanted!)) {
          w.__u14End = performance.now();
          observer.disconnect();
        }
      };
      const observer = new MutationObserver(seen);
      observer.observe(document.body, { subtree: true, childList: true, attributes: true });
    },
    [trigger, selector],
  );
}

async function measured(page: Page): Promise<number> {
  await expect
    .poll(() =>
      page.evaluate(() => (window as unknown as { __u14End?: number }).__u14End !== undefined),
    )
    .toBe(true);
  return page.evaluate(() => {
    const w = window as unknown as { __u14Start: number; __u14End: number };
    return w.__u14End - w.__u14Start;
  });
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

// The headless shell never asks for /favicon.ico; the full Chromium (the installed Playwright
// build in its new headless mode) does, like a browser tab. The channel can only be chosen for
// the whole file, so every U14 test runs in it.
test.use({ channel: 'chromium' });

test.describe('first screen', () => {
  test('has no console error, page error or failed answer, and the favicon answers 200 (AC8.4.1)', async ({
    page,
  }) => {
    const problems = watchProblems(page);
    const icons: number[] = [];
    page.on('response', (res) => {
      if (/\/assets\/favicon-[\w-]+\.svg$/.test(res.url())) icons.push(res.status());
    });
    await page.goto('/');
    await expect(page.getByTestId('dashboard-org-table')).toBeVisible({ timeout: 15_000 });
    await page.waitForLoadState('networkidle');
    expect(problems()).toEqual([]);
    const href = await page.locator('link[rel="icon"]').getAttribute('href');
    expect(href).toMatch(/^\/assets\/favicon-[\w-]+\.svg$/);
    const icon = await page.request.get(href!);
    expect(icon.status()).toBe(200);
    expect(icon.headers()['content-type']).toContain('image/svg+xml');
    expect(icons.every((s) => s === 200)).toBe(true);
  });
});

test('titles the intent detail and the menu screens (AC7.3.2, AC7.3.4)', async ({ page }) => {
  await page.goto(`/intents/${encodeURIComponent(COMPLETE_INTENT)}`);
  await expect(page).toHaveTitle('order-history-export · 인텐트 — AIDLC Atlas');
  // U21 (BR132.2): the navigation starts collapsed at the 1280 default width; open it first.
  await ensureNavigationOpen(page);
  await page.getByTestId('shell-navigation').getByRole('link', { name: '추적' }).click();
  await expect(page).toHaveTitle('추적 — AIDLC Atlas');
  await page.getByTestId('top-bar-app-name').click();
  await expect(page).toHaveTitle('대시보드 — AIDLC Atlas');
});

test('opens [⚙ 설정] with the keyboard within 100 ms and Esc gives the focus back (AC7.3.1)', async ({
  page,
}) => {
  await page.goto('/');
  await expect(page.getByTestId('dashboard-org-table')).toBeVisible({ timeout: 15_000 });
  await tabTo(page, 'top-bar-settings');
  await timeInPage(page, 'keydown', '[data-testid="top-bar-lang-ko"]');
  await page.keyboard.press('Enter');
  const ms = await measured(page);
  console.log(`U14 settings menu open: ${ms.toFixed(1)} ms (limit ${OPEN_MS} ms)`);
  expect(ms).toBeLessThanOrEqual(OPEN_MS);
  // The menu is drawn whole inside the viewport (nothing clips it in the top bar).
  const width = page.viewportSize()!.width;
  for (const id of ['top-bar-lang-ko', 'top-bar-lang-en', 'top-bar-theme', 'top-bar-reload']) {
    await expect(page.getByTestId(id)).toBeVisible();
    const box = (await page.getByTestId(id).boundingBox())!;
    expect(box.x >= 0 && box.x + box.width <= width, id).toBe(true);
  }
  await expect(page.getByTestId('top-bar-mode-switch')).toBeVisible();
  await expect(page.getByTestId('u7-demo-start')).toHaveText('시연 시작'); // U37: the play sign is an icon
  await page.keyboard.press('Escape');
  await expect(page.getByTestId('top-bar-lang-ko')).toHaveCount(0);
  await expect(settingsButton(page)).toBeFocused();
});

test('opens the intent detail from the name and a scope from the path links (AC8.1.1)', async ({
  page,
}) => {
  await page.goto('/intents');
  const name = page.getByTestId('u3-intent-name-link').filter({ hasText: 'order-history-export' });
  await expect(name).toHaveAttribute('href', `/intents/${encodeURIComponent(COMPLETE_INTENT)}`);
  const row = page.getByRole('row').filter({ has: name });
  await expect(row.getByTestId('u3-intent-path-project')).toHaveAttribute(
    'href',
    /\/explore\?orgKey=.+&projectKey=/,
  );
  await name.click();
  await expect(page.getByTestId('intent-detail-header')).toContainText('order-history-export');
  await page.goBack();
  await row.getByTestId('u3-intent-path-space').click();
  await expect(page).toHaveURL(/\/explore\?orgKey=.+&projectKey=.+&spaceKey=/);
});

test('opens the filters within 100 ms and shows the progress within 1 s (AC8.1.2, AC8.2.1)', async ({
  page,
}) => {
  await page.goto('/');
  await expect(page.getByTestId('dashboard-org-table')).toBeVisible({ timeout: 15_000 });
  await ensureNavigationOpen(page);
  const started = Date.now();
  await page.getByTestId('shell-navigation').getByRole('link', { name: '인텐트' }).click();
  await expect(
    page.getByTestId('intent-progress').filter({ hasText: '끝난 단계' }).first(),
  ).toBeVisible({
    timeout: PROGRESS_MS,
  });
  const progressMs = Date.now() - started;
  console.log(`U14 list progress after opening: ${progressMs} ms (limit ${PROGRESS_MS} ms)`);
  expect(progressMs).toBeLessThanOrEqual(PROGRESS_MS);
  const header = page.getByTestId('u3-filter-section').getByRole('button').first();
  await expect(header).toHaveAttribute('aria-expanded', 'false');
  await timeInPage(page, 'click', '[data-testid="u3-filter-section"] [aria-expanded="true"]');
  await header.click();
  const ms = await measured(page);
  console.log(`U14 filter section open: ${ms.toFixed(1)} ms (limit ${OPEN_MS} ms)`);
  expect(ms).toBeLessThanOrEqual(OPEN_MS);
  await expect(page.getByTestId('filter-status')).toBeVisible();
});

/** U14 states: menu open, filters closed and open, list progress and tooltip, feed badges and
 * avatars, people, a skeleton (a held /dashboard answer) and the cost bars. */
async function stateViolations(page: Page, label: string): Promise<string[]> {
  const found: string[] = [];
  await page.goto('/intents');
  await expect(
    page.getByTestId('intent-progress').filter({ hasText: '끝난 단계' }).first(),
  ).toBeVisible();
  found.push(...(await axeViolations(page, `${label} list, filters closed, progress`)));
  await openSettings(page);
  await expect(page.getByTestId('top-bar-theme')).toBeVisible();
  found.push(...(await axeViolations(page, `${label} settings menu open`)));
  await page.keyboard.press('Escape');
  await page.getByTestId('u3-filter-section').getByRole('button').first().click();
  await expect(page.getByTestId('filter-status')).toBeVisible();
  const started = page.getByTestId('u3-intent-started').first();
  await started.hover();
  await expect(page.getByTestId('relative-time-tooltip')).toBeVisible();
  // Right under the cell (2 px over it), not clipped by the table.
  const cell = (await started.boundingBox())!;
  const tip = (await page.getByTestId('relative-time-tooltip').boundingBox())!;
  expect(Math.abs(tip.y - (cell.y + cell.height - 2)) <= 1).toBe(true);
  found.push(...(await axeViolations(page, `${label} filters open, time tooltip`)));
  await page.goto(`/intents/${encodeURIComponent(COMPLETE_INTENT)}?tab=decisions`);
  await expect(page.getByTestId('u4-feed-head').first()).toBeVisible({ timeout: 15_000 });
  found.push(...(await axeViolations(page, `${label} feed badges and avatars`)));
  await page.goto('/people');
  await expect(page.getByTestId('people-table')).toBeVisible();
  await expect(page.getByTestId('avatar').first()).toBeVisible();
  found.push(...(await axeViolations(page, `${label} people`)));
  await page.goto('/cost');
  // U41 (BR416.2): wait for the model share container (the share bars are its table view).
  await expect(page.getByTestId('u5-share-model-card')).toBeVisible({ timeout: 15_000 });
  found.push(...(await axeViolations(page, `${label} cost bars`)));
  // A held /dashboard answer keeps the card skeletons on screen.
  let release: () => void = () => undefined;
  const held = new Promise<void>((resolve) => (release = resolve));
  await page.route('**/api/v1/dashboard', async (route) => {
    await held;
    await route.continue();
  });
  await page.goto('/');
  await expect(page.getByTestId('dashboard-loading').getByTestId('skeleton').first()).toBeVisible();
  found.push(...(await axeViolations(page, `${label} dashboard skeleton`)));
  release();
  await expect(page.getByTestId('dashboard-org-table')).toBeVisible({ timeout: 15_000 });
  await page.unroute('**/api/v1/dashboard');
  return found;
}

for (const shade of ['light', 'dark'] as const) {
  test(`has no axe finding of any impact over the U14 states in ${shade} theme and no CSP violation (NFR3.51)`, async ({
    page,
    request,
  }) => {
    test.setTimeout(60_000 * FACTOR);
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await theme(request, shade);
    const csp = await watchCsp(page);
    const found = await stateViolations(page, shade);
    if (shade === 'dark') await expect(page.locator('body.awsui-dark-mode')).toHaveCount(1);
    expect(found).toEqual([]);
    expect(await csp()).toEqual([]);
  });
}
