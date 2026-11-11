// Walking skeleton end to end: demo records -> reader -> hierarchy -> API -> browser.
// (NFR9.3, AC2.2.1, NFR1.1, NFR1.2, NFR1.3, NFR2.5, NFR7.1, NFR7.2)
// The server is started by playwright.config.ts (build, then `npm run serve` on port 4781
// with ATLAS_DEMO_SELF=off). Time limits double when CI=true (performance-requirements.md).
import { spawn } from 'node:child_process';
import { expect, test, type Page } from '@playwright/test';
import { SEMANTIC_COLORS } from '../../../src/web/app-shell/visual/theme-values.ts';
import { axeViolations } from '../helpers/axe.ts';
// U14 (BR99.1): the theme is an item of the [⚙ 설정] menu.
import { chooseSetting } from '../helpers/settings.ts';

const FACTOR = process.env.CI === 'true' ? 2 : 1;
const FIRST_SCREEN_MS = 3_000 * FACTOR;
const TRANSITION_MS = 1_000 * FACTOR;
const SERVE_START_MS = 3_000 * FACTOR;

const rows = (page: Page) => page.getByTestId('intent-list-name-link');
const tree = (page: Page) => page.getByTestId('explorer-tree');
const crumbs = (page: Page) => page.getByTestId('explorer-breadcrumbs');

/** Records CSP violations from both the console and securitypolicyviolation events. */
async function watchCsp(page: Page): Promise<() => Promise<string[]>> {
  const consoleViolations: string[] = [];
  page.on('console', (msg) => {
    if (/Content[- ]Security[- ]Policy/i.test(msg.text())) consoleViolations.push(msg.text());
  });
  await page.addInitScript(() => {
    const store: string[] = [];
    (window as unknown as { __csp: string[] }).__csp = store;
    document.addEventListener('securitypolicyviolation', (e) => {
      store.push(`${e.violatedDirective} ${e.blockedURI}`);
    });
  });
  return async () => [
    ...consoleViolations,
    ...(await page.evaluate(() => (window as unknown as { __csp?: string[] }).__csp ?? [])),
  ];
}

/** Clicks and measures until `done` resolves. */
async function timed(action: () => Promise<void>, done: () => Promise<void>): Promise<number> {
  const started = Date.now();
  await action();
  await done();
  return Date.now() - started;
}

// U15 (BR114.1, BR114.5): the studio sample workspace (demo-platform) adds one intent, so the
// list shows 10 sample intents and demo-platform 6; only these counts changed.
test('shows the 10 sample intents on the first screen within 3 seconds (NFR1.2)', async ({
  page,
}) => {
  const started = Date.now();
  await page.goto('/explore');
  await expect(rows(page)).toHaveCount(10);
  expect(Date.now() - started).toBeLessThan(FIRST_SCREEN_MS);
  await expect(page.getByTestId('top-bar-data-mode')).toHaveText('데이터: 샘플');
  await expect(tree(page).getByTestId('explorer-tree-org-link')).toHaveText([
    'demo-data',
    'demo-platform',
    '미분류',
  ]);
});

test('narrows org -> project -> team -> intent with a growing breadcrumb, each within 1 second (AC2.2.1, NFR1.3)', async ({
  page,
}) => {
  await page.goto('/explore');
  await expect(rows(page)).toHaveCount(10);
  const steps: number[] = [];
  steps.push(
    await timed(
      () => tree(page).getByText('demo-platform', { exact: true }).click(),
      async () => {
        await expect(rows(page)).toHaveCount(6);
        await expect(crumbs(page)).toContainText('demo-platform');
      },
    ),
  );
  steps.push(
    await timed(
      () => tree(page).getByText('orders', { exact: true }).click(),
      () => expect(crumbs(page)).toContainText('orders'),
    ),
  );
  steps.push(
    await timed(
      () => tree(page).getByText('default', { exact: true }).click(),
      async () => {
        await expect(rows(page)).toHaveCount(2);
        await expect(crumbs(page)).toContainText('default');
      },
    ),
  );
  steps.push(
    await timed(
      () => rows(page).filter({ hasText: 'checkout-redesign' }).click(),
      async () => {
        await expect(page.getByTestId('intent-detail-header')).toContainText('checkout-redesign');
        await expect(page.getByTestId('intent-detail-header')).toContainText(
          'requirements-analysis',
        );
        await expect(crumbs(page)).toContainText('checkout-redesign');
      },
    ),
  );
  for (const ms of steps) expect(ms).toBeLessThan(TRANSITION_MS);
  await expect(crumbs(page)).toHaveText(/전체.*demo-platform.*orders.*default.*checkout-redesign/);
});

test('can be used with the keyboard only: tree, list and breadcrumb (NFR7.2)', async ({ page }) => {
  await page.goto('/explore');
  await expect(rows(page)).toHaveCount(10);
  const active = () =>
    page.evaluate(() => {
      const el = document.activeElement;
      return `${el?.getAttribute('aria-label') ?? ''}|${el?.textContent?.trim() ?? ''}`;
    });
  const focusOn = async (target: string, key = 'Tab') => {
    for (let i = 0; i < 60; i += 1) {
      await page.keyboard.press(key);
      if ((await active()).split('|').includes(target)) return;
    }
    throw new Error(`could not reach "${target}" with ${key}`);
  };
  // The tree follows the ARIA tree pattern: Tab enters at the item toggle, ArrowRight moves
  // to the item's link, Enter follows it.
  await focusOn('펼치기 demo-data');
  await page.keyboard.press('ArrowRight');
  expect(await active()).toBe('|demo-data');
  await page.keyboard.press('Enter');
  await expect(rows(page)).toHaveCount(3);
  await focusOn('weekly-digest');
  await page.keyboard.press('Enter');
  await expect(page.getByTestId('intent-detail-header')).toContainText('weekly-digest');
  await focusOn('전체', 'Shift+Tab');
  await page.keyboard.press('Enter');
  await expect(rows(page)).toHaveCount(10);
});

// U10 (BR83.4, NFR3.2): every axe impact counts now, through the shared helper; the three checks
// stay three assertions.
test('has no axe violations of any impact (NFR7.1)', async ({ page }) => {
  await page.goto('/explore');
  await expect(rows(page)).toHaveCount(10);
  expect(await axeViolations(page, '/explore')).toEqual([]);
  await tree(page).getByText('demo-platform', { exact: true }).click();
  await expect(rows(page)).toHaveCount(6);
  expect(await axeViolations(page, '/explore demo-platform')).toEqual([]);
  await rows(page).first().click();
  await expect(page.getByTestId('intent-detail-header')).toBeVisible();
  expect(await axeViolations(page, 'intent detail')).toEqual([]);
});

// U10 (BR80.5, NFR2.1, AC3.2.2): the semantic colour variables arrive in the entry CSS and
// switch with the theme on body - checked on three representative variables in light and dark.
test('serves the semantic colour variables in the entry CSS and switches them with the theme (BR80.5)', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const violations = await watchCsp(page);
  await page.goto('/explore');
  await expect(rows(page)).toHaveCount(10);
  const stylesheets = await page
    .locator('link[rel="stylesheet"]')
    .evaluateAll((links) => links.map((l) => (l as HTMLLinkElement).href));
  const bodies = await Promise.all(
    stylesheets.map(async (href) => (await page.request.get(href)).text()),
  );
  expect(bodies.some((css) => css.includes('--atlas-g-phase-inception'))).toBe(true);
  const wanted = ['trace.broken', 'phase.inception', 'kind.A'] as const;
  const graphic = wanted.map((m) => SEMANTIC_COLORS.find((c) => c.meaning === m)!.graphic);
  const computed = () =>
    page.evaluate(
      (names) =>
        names.map((n) => getComputedStyle(document.body).getPropertyValue(n).trim().toLowerCase()),
      graphic.map((g) => g.cssVar),
    );
  expect(await computed()).toEqual(graphic.map((g) => g.light));
  await chooseSetting(page, 'top-bar-theme');
  await expect(page.locator('body.awsui-dark-mode')).toHaveCount(1);
  expect(await computed()).toEqual(graphic.map((g) => g.dark));
  // Back to light (the theme is saved in the app settings the other specs share).
  await chooseSetting(page, 'top-bar-theme');
  await expect(page.locator('body.awsui-dark-mode')).toHaveCount(0);
  await expect.poll(async () => (await computed())[0]).toBe(graphic[0]!.light);
  expect(await violations()).toEqual([]);
});

test('produces no Content-Security-Policy violations (NFR2.5)', async ({ page }) => {
  const violations = await watchCsp(page);
  const response = await page.goto('/explore');
  expect(response?.headers()['content-security-policy']).toContain("script-src 'self'");
  await expect(rows(page)).toHaveCount(10);
  await tree(page).getByText('미분류', { exact: true }).click();
  await expect(rows(page)).toHaveCount(1);
  await rows(page).first().click();
  await expect(page.getByTestId('intent-detail-header')).toBeVisible();
  expect(await violations()).toEqual([]);
});

test('`npm run serve` accepts requests within 3 seconds of starting (NFR1.1)', async () => {
  const port = 4782;
  const started = Date.now();
  const child = spawn(process.execPath, ['dist/server/main.js'], {
    env: {
      ...process.env,
      ATLAS_PORT: String(port),
      ATLAS_DEMO_SELF: 'off',
      ATLAS_LOG_FORMAT: 'json',
      UV_THREADPOOL_SIZE: '16',
    },
    stdio: 'ignore',
  });
  try {
    let healthy = false;
    while (!healthy && Date.now() - started < SERVE_START_MS * 3) {
      try {
        healthy = (await fetch(`http://127.0.0.1:${port}/api/v1/health`)).status === 200;
      } catch {
        await new Promise((r) => setTimeout(r, 20));
      }
    }
    expect(healthy).toBe(true);
    expect(Date.now() - started).toBeLessThan(SERVE_START_MS);
  } finally {
    child.kill('SIGTERM');
  }
});
