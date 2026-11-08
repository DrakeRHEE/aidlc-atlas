// U2 end to end: demo audit logs, first run, adding a local source, mode switch, English,
// keyboard and axe in light and dark, and the alert region (AC1.1.1, AC1.7.1, NFR1.14,
// NFR7.3, NFR7.4, NFR10.4). The server is started by playwright.config.ts with a temporary
// ATLAS_DATA_DIR. Every test starts from demo mode, Korean, light theme and no sources.
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { expect, test, type APIRequestContext, type Page } from '@playwright/test';
import { E2E_PORT } from '../../../playwright.config.ts';
import { buildWorkspace } from '../../u2-ingestion/fixtures/workspace-builder.ts';
import { axeViolations } from '../helpers/axe.ts';
import { ensureNavigationOpen } from '../helpers/navigation.ts';
import { chooseSetting, chooseSettingWithKeyboard, openSettings } from '../helpers/settings.ts';

const FACTOR = process.env.CI === 'true' ? 2 : 1;
const SWITCH_MS = 3_000 * FACTOR;
const ORIGIN = `http://127.0.0.1:${E2E_PORT}`;
const headers = { origin: ORIGIN };

let tmp: string;
test.beforeAll(() => {
  tmp = mkdtempSync(join(tmpdir(), 'atlas-e2e-ws-'));
});
test.afterAll(() => rmSync(tmp, { recursive: true, force: true }));

async function reset(request: APIRequestContext): Promise<void> {
  await request.put('/api/v1/settings', {
    headers,
    data: { dataMode: 'demo', language: 'ko', theme: 'light', autoIntervalMinutes: 5 },
  });
  const sources = (await (await request.get('/api/v1/sources')).json()) as {
    data: Array<{ sourceId: string }>;
  };
  for (const s of sources.data) await request.delete(`/api/v1/sources/${s.sourceId}`, { headers });
  await expect
    .poll(
      async () =>
        ((await (await request.get('/api/v1/status')).json()) as { meta: { dataMode: string } })
          .meta.dataMode,
    )
    .toBe('demo');
}

test.beforeEach(async ({ request }) => reset(request));
test.afterEach(async ({ request }) => reset(request));

const rows = (page: Page) => page.getByTestId('intent-list-name-link');

/** A local workspace made by the test (outside the repository). */
function localWorkspace(name: string): string {
  return buildWorkspace(tmp, name, [{ slug: `${name}-intent`, dirName: `261101-${name}-intent` }], {
    marker: JSON.stringify({ schemaVersion: 1, remote: `https://github.com/demo-e2e/${name}` }),
  });
}

async function addSourceInUi(page: Page, location: string): Promise<void> {
  await page.goto('/settings');
  await page.getByTestId('settings-add-location').locator('input').fill(location);
  await page.getByTestId('settings-add-submit').click();
  await expect(page.getByTestId('settings-add-done')).toBeVisible();
}

// U15 (BR114.2, BR111.1): the sample plugin folder holds one deliberately broken manifest (the
// "read issue" state), so the sample now has exactly one unreadable record; the demo audit logs
// still have none.
test('reads the demo audit logs with no unreadable records; the one unreadable record is the broken sample plugin (BR14.1, U15 BR114.2)', async ({
  page,
  request,
}) => {
  await page.goto('/explore');
  await expect(rows(page)).toHaveCount(10);
  // U21 (BR132.1): the last-read line lives in the open [⚙ 설정] menu now (same wording; a
  // Cloudscape item takes no test id, so the open menu's text is what is read).
  await openSettings(page);
  await expect(page.getByTestId('top-bar-reload')).toContainText('마지막 읽기');
  await page.keyboard.press('Escape');
  await expect(page.getByTestId('top-bar-unreadable')).toHaveCount(1);
  const status = (await (await request.get('/api/v1/status')).json()) as {
    data: { unreadableLines: number };
  };
  expect(status.data.unreadableLines).toBe(1);
});

test('shows the first-run guide in real mode without sources (NFR10.4, AC1.8.1)', async ({
  page,
}) => {
  await page.goto('/explore');
  await expect(rows(page)).toHaveCount(10);
  await page.getByTestId('top-bar-mode-switch').click();
  await expect(page.getByTestId('u2-first-run')).toHaveText('아직 연결된 기록이 없습니다');
  await expect(page.getByTestId('top-bar-data-mode')).toHaveText('데이터: 실제');
  await page.getByTestId('u2-first-run-demo').click();
  await expect(page.getByTestId('top-bar-data-mode')).toHaveText('데이터: 샘플');
  await expect(rows(page)).toHaveCount(10);
});

test('adds a local source and shows its intents in real mode (AC1.1.1)', async ({ page }) => {
  await addSourceInUi(page, localWorkspace('alpha'));
  await page.getByTestId('top-bar-mode-switch').click();
  await page.goto('/explore');
  await expect(rows(page)).toHaveText(['alpha-intent']);
  await page.goto('/settings');
  await expect(page.getByTestId('settings-source-table')).toContainText('정상');
});

test('switches the data mode within 3 seconds and shows "switching" meanwhile (NFR1.14, BR7.3)', async ({
  page,
}) => {
  await addSourceInUi(page, localWorkspace('beta'));
  await page.goto('/explore');
  await expect(rows(page)).toHaveCount(10);
  await page.evaluate(() => {
    const w = window as unknown as { __sawSwitching: boolean };
    w.__sawSwitching = false;
    new MutationObserver(() => {
      if (document.querySelector('[data-testid="top-bar-switching"]')) w.__sawSwitching = true;
    }).observe(document.body, { subtree: true, childList: true });
  });
  const started = Date.now();
  await page.getByTestId('top-bar-mode-switch').click();
  await expect(page.getByTestId('top-bar-data-mode')).toHaveText('데이터: 실제', {
    timeout: SWITCH_MS,
  });
  await expect(rows(page)).toHaveText(['beta-intent'], { timeout: SWITCH_MS });
  expect(Date.now() - started).toBeLessThan(SWITCH_MS);
  expect(
    await page.evaluate(() => (window as unknown as { __sawSwitching: boolean }).__sawSwitching),
  ).toBe(true);
});

test('switches the screen to English (AC1.7.1)', async ({ page }) => {
  await page.goto('/explore');
  await expect(rows(page)).toHaveCount(10);
  const names = await rows(page).allTextContents();
  // U14 (BR99.1): language and re-read are items of the [⚙ 설정] menu.
  await chooseSetting(page, 'top-bar-lang-en');
  await openSettings(page);
  // U21 (BR132.1): the item also carries the last-read secondary text now, so contains.
  await expect(page.getByTestId('top-bar-reload')).toContainText('Re-read');
  await page.keyboard.press('Escape');
  await expect(page.getByTestId('top-bar-data-mode')).toHaveText('Data: Sample');
  // U21 (BR132.2): the navigation starts collapsed at the 1280 default width; open it first.
  await ensureNavigationOpen(page);
  await expect(page.getByTestId('shell-navigation')).toContainText('Settings');
  expect(await rows(page).allTextContents()).toEqual(names);
  await page.reload();
  await openSettings(page);
  // U21 (BR132.1): the item also carries the last-read secondary text now, so contains.
  await expect(page.getByTestId('top-bar-reload')).toContainText('Re-read');
});

/** Presses Tab until the element with this test id has focus. */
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

/** Waits until Cloudscape's color transition after a theme change has finished. */
async function settleTheme(page: Page, dark: boolean): Promise<void> {
  await expect(page.locator('body.awsui-dark-mode')).toHaveCount(dark ? 1 : 0);
  const sample = () =>
    page.evaluate(() => {
      const link = document.querySelector('[data-testid="intent-list-name-link"]');
      return link ? getComputedStyle(link).color : 'none';
    });
  let previous = await sample();
  await expect
    .poll(
      async () => {
        const now = await sample();
        const stable = now === previous;
        previous = now;
        return stable;
      },
      { intervals: [400] },
    )
    .toBe(true);
}

// U10 (BR83.4, NFR3.2): every axe impact counts now, through the shared helper; the four checks
// stay four assertions.
test('works with the keyboard only and has no axe findings of any impact in light or dark (NFR7.3)', async ({
  page,
}) => {
  // Colors are checked after the theme change settles; reduced motion removes Cloudscape's
  // color transitions so axe never samples a half-way color.
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/explore');
  await expect(rows(page)).toHaveCount(10);
  expect(await axeViolations(page, 'light /explore')).toEqual([]);
  // U14 (BR99.1): Tab reaches [⚙ 설정]; the arrows reach [다시 읽기] and the dark theme.
  await tabTo(page, 'top-bar-settings');
  await chooseSettingWithKeyboard(page, 'top-bar-reload');
  await chooseSettingWithKeyboard(page, 'top-bar-theme');
  await settleTheme(page, true);
  expect(await axeViolations(page, 'dark /explore')).toEqual([]);
  await page.goto('/settings');
  await tabTo(page, 'settings-add-location');
  await page.keyboard.type(localWorkspace('gamma'));
  await page.keyboard.press('Enter');
  await expect(page.getByTestId('settings-add-done')).toBeVisible();
  await expect(page.getByTestId('settings-source-table')).toContainText('gamma');
  await tabTo(page, 'settings-source-remove');
  await page.keyboard.press('Enter');
  await expect(page.getByTestId('settings-remove-body')).toBeVisible();
  expect(await axeViolations(page, 'dark /settings remove dialog')).toEqual([]);
  await page.keyboard.press('Escape');
  await tabTo(page, 'top-bar-settings');
  await chooseSettingWithKeyboard(page, 'top-bar-theme');
  await settleTheme(page, false);
  expect(await axeViolations(page, 'light /settings')).toEqual([]);
});

test('puts notices in the screen reader alert region (NFR7.4)', async ({ page }) => {
  await page.goto('/explore');
  await expect(rows(page)).toHaveCount(10);
  await page.getByTestId('top-bar-mode-switch').click();
  const guide = page.getByRole('status').filter({ hasText: '아직 연결된 기록이 없습니다' });
  await expect(guide).toHaveCount(1);
});
