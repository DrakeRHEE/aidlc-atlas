// U31 end to end (AC7.1.1, AC7.2.3, AC7.3.5, AC7.5.3; NFR3.311, NFR4.311; frontend-components.md
// section 4) on the sample records with made-up route answers only (`page.route`, no writes): the
// reading notice with its named meter and the shown time, the failed line with its last good
// time, and the settings screen of real mode with the large-file list and the two buttons, each
// with axe at zero findings of any impact in light and dark (dark through the [⚙ 설정] menu), the
// buttons used from the keyboard, and no console error, page error or 4xx/5xx answer. The real
// Chromium build runs this file (the U14 / U21 / U24-U28 precedent).
import { expect, test, type APIRequestContext, type Page, type Route } from '@playwright/test';
import { E2E_PORT } from '../../../playwright.config.ts';
import { axeViolations } from '../helpers/axe.ts';
import { watchProblems } from '../helpers/problems.ts';
import { chooseSetting } from '../helpers/settings.ts';

test.use({ channel: 'chromium' });

const ORIGIN = `http://127.0.0.1:${E2E_PORT}`;
const headers = { origin: ORIGIN };
const THEMES = ['light', 'dark'] as const;
type Theme = (typeof THEMES)[number];
const SOURCE = 'local-0000000000e7';
const BIG = 'aidlc/spaces/default/intents/261001-big/audit/clone-big.md';
const LAST_GOOD = '2026-11-13T09:00:00.000Z';

async function lightDemo(request: APIRequestContext): Promise<void> {
  await request.put('/api/v1/settings', {
    headers,
    data: { dataMode: 'demo', language: 'ko', theme: 'light', autoIntervalMinutes: 5 },
  });
}

test.beforeEach(async ({ request }) => lightDemo(request));
test.afterEach(async ({ request }) => lightDemo(request));

async function useTheme(page: Page, theme: Theme): Promise<void> {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  if (theme === 'light') return;
  await page.goto('/');
  await chooseSetting(page, 'top-bar-theme');
  await expect(page.locator('body.awsui-dark-mode')).toHaveCount(1);
}

type Body = { data: Record<string, unknown>; meta: Record<string, unknown> };

/** Playwright's errors for a poll that was still in flight when the page navigated or closed. */
const GONE = /Response has been disposed|Target page, context or browser has been closed/;

/** Answers GET /status with the real answer changed by `patch` (every poll). */
async function status(page: Page, patch: (body: Body) => Body): Promise<void> {
  await page.route(
    (url) => url.pathname === '/api/v1/status',
    async (route) => {
      try {
        const body = (await (await route.fetch()).json()) as Body;
        await route.fulfill({ status: 200, json: patch(body) });
      } catch (error) {
        // A background poll can still be in flight when the theme switch reloads the page
        // (CI run 43814210392, Node 24): that answer has no reader left, so drop it. Any
        // other failure still fails the test.
        if (!(error instanceof Error) || !GONE.test(error.message)) throw error;
      }
    },
  );
}

/** A made-up registered source with one large file (the sample records stay as they are). */
async function realSettings(page: Page): Promise<void> {
  await status(page, (b) => ({
    data: { ...b.data, settingsDataMode: 'real' },
    meta: { ...b.meta, dataMode: 'real' },
  }));
  await page.route(
    (url) => url.pathname === '/api/v1/sources',
    async (route: Route) => {
      await route.fulfill({
        status: 200,
        json: {
          data: [
            {
              sourceId: SOURCE,
              kind: 'local',
              location: '/work/demo-big',
              tokenEnvVar: null,
              projectKey: 'github.com/demo-u31/big',
              role: 'primary',
              status: 'ok',
              failureReason: null,
              failureMessage: null,
              lastReadAt: LAST_GOOD,
              registeredAt: '2026-11-01T00:00:00.000Z',
              largeFiles: [{ relPath: BIG, size: 70 * 1024 * 1024 }],
            },
          ],
          meta: {
            dataMode: 'real',
            snapshotId: 's',
            readAt: LAST_GOOD,
            partial: false,
            failedSources: [],
          },
        },
      });
    },
  );
  await page.route(
    (url) =>
      url.pathname === '/api/v1/read-cache/clear' ||
      url.pathname === `/api/v1/sources/${SOURCE}/large-files`,
    async (route) => {
      await route.fulfill({
        status: 202,
        json: {
          data: { accepted: true },
          meta: {
            dataMode: 'real',
            snapshotId: 's',
            readAt: LAST_GOOD,
            partial: false,
            failedSources: [],
          },
        },
      });
    },
  );
}

async function settled(page: Page): Promise<void> {
  await page.waitForFunction(() =>
    document.getAnimations().every((a) => a.playState !== 'running'),
  );
}

for (const theme of THEMES) {
  test(`the reading notice shows a named meter and the shown time, axe 0 in ${theme} (AC7.2.3)`, async ({
    page,
  }) => {
    await useTheme(page, theme);
    await status(page, (b) => ({
      data: {
        ...b.data,
        progress: [
          {
            sourceId: 'demo:orders',
            phase: 'continuing',
            filesSeen: 4,
            filesDone: 1,
            bytesSeen: 400,
            bytesDone: 100,
          },
        ],
      },
      meta: {
        ...b.meta,
        partial: true,
        staleSources: [{ sourceId: 'demo:orders', lastGoodAt: LAST_GOOD, cause: 'reading' }],
      },
    }));
    const problems = watchProblems(page);
    await page.goto('/');
    await expect(page.getByTestId('u2-notice-reading')).toHaveText('기록을 읽는 중입니다');
    const rows = page.getByTestId('u2-reading-rows');
    await expect(rows.getByRole('meter', { name: 'demo:orders' })).toHaveAttribute(
      'aria-valuenow',
      '25',
    );
    await expect(rows.getByTestId('u2-reading-files')).toHaveText('파일 1/4');
    await expect(rows.getByTestId('u2-reading-shown')).toContainText('지금 보이는 데이터:');
    await settled(page);
    expect(await axeViolations(page, `${theme} reading notice`)).toEqual([]);
    expect(problems()).toEqual([]);
  });

  test(`a failed line ends with its last good time, axe 0 in ${theme} (AC7.1.1)`, async ({
    page,
  }) => {
    await useTheme(page, theme);
    await status(page, (b) => ({
      data: b.data,
      meta: {
        ...b.meta,
        partial: true,
        failedSources: [{ sourceId: 'demo:orders', reason: 'timeout' }],
        staleSources: [{ sourceId: 'demo:orders', lastGoodAt: LAST_GOOD, cause: 'failed' }],
      },
    }));
    const problems = watchProblems(page);
    await page.goto('/');
    const line = page.getByTestId('shell-partial-sources');
    await expect(line).toContainText('demo:orders — 시간 초과 · 마지막 정상 데이터');
    await expect(line).toContainText('기준');
    await settled(page);
    expect(await axeViolations(page, `${theme} failed line`)).toEqual([]);
    expect(problems()).toEqual([]);
  });

  test(`settings lists the large file and both buttons work from the keyboard, axe 0 in ${theme} (AC7.3.5, AC7.5.3)`, async ({
    page,
  }) => {
    await useTheme(page, theme);
    await realSettings(page);
    const problems = watchProblems(page);
    await page.goto('/settings');
    const large = page.getByTestId('read-settings-large');
    await expect(large).toContainText('읽지 않은 큰 파일', { timeout: 15_000 });
    await expect(large.getByTestId('read-settings-large-file')).toContainText(BIG);
    await expect(large.getByTestId('read-settings-large-file')).toContainText('70.0 MiB');
    await settled(page);
    expect(await axeViolations(page, `${theme} read settings`)).toEqual([]);
    const read = large.getByRole('button', { name: '이 파일 읽기' });
    await read.focus();
    const asked = page.waitForRequest((r) => r.url().endsWith(`/sources/${SOURCE}/large-files`));
    await page.keyboard.press('Enter');
    expect((await asked).postDataJSON()).toEqual({ relPath: BIG });
    await expect(page.getByTestId('read-settings-result')).toHaveText('읽기를 시작했습니다');
    const clear = page.getByRole('button', { name: '읽기 캐시 지우기' });
    await clear.focus();
    const cleared = page.waitForRequest((r) => r.url().endsWith('/read-cache/clear'));
    await page.keyboard.press('Space');
    await cleared;
    await expect(page.getByTestId('read-settings-result')).toHaveText(
      '읽기 캐시를 지웠습니다. 처음부터 다시 읽습니다',
    );
    await settled(page);
    expect(await axeViolations(page, `${theme} read settings result`)).toEqual([]);
    expect(problems()).toEqual([]);
  });
}
