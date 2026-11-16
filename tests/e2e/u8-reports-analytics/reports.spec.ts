// U8 end to end (cicd-pipeline.md item 8) on the sample records (ATLAS_DEMO_SELF=off): the
// report screen from the menu with the sample reference period in 1 s (AC5.2.1, NFR1.65), an
// empty period (AC5.2.2), the four exports - file names, the CSV BOM / columns / total row,
// the PDF and PNG signatures, 5 s and 300 ms - with no CSP violation and no request leaving
// the app while exporting (AC5.3.1, AC5.3.2, NFR1.66, NFR2.45), the analytics tabs (AC5.5.1,
// AC5.6.1, AC5.7.1, AC5.8.1), tool-links 404 (US5.9 left for later), and axe in light and dark
// (NFR7.18). Times get twice the budget on GitHub Actions. Downloads are saved under
// test-results/ (git-ignored) through testInfo.outputPath. Requests to data: and blob: are not
// seen by page.on('request'); the CSP watcher is the check for those.
import { readFileSync } from 'node:fs';
import { expect, test, type APIRequestContext, type Page, type TestInfo } from '@playwright/test';
import { E2E_PORT } from '../../../playwright.config.ts';
import { axeViolations } from '../helpers/axe.ts';
import { watchCsp } from '../helpers/csp.ts';
import { ensureNavigationOpen } from '../helpers/navigation.ts';
// U14 (BR99.1): the theme is an item of the [⚙ 설정] menu.
import { chooseSetting } from '../helpers/settings.ts';

const FACTOR = process.env.CI === 'true' ? 2 : 1;
const SCREEN_MS = 1_000 * FACTOR;
const PICTURE_MS = 5_000 * FACTOR;
const TEXT_MS = 300 * FACTOR;
const ORIGIN = `http://127.0.0.1:${E2E_PORT}`;
const headers = { origin: ORIGIN };
const FILE_BASE = 'atlas-summary-2026-10-01_2026-10-31';
const SAMPLE_URL = '/reports?preset=custom&from=2026-10-01&to=2026-10-31';

async function reset(request: APIRequestContext): Promise<void> {
  await request.put('/api/v1/settings', {
    headers,
    data: { dataMode: 'demo', language: 'ko', theme: 'light', autoIntervalMinutes: 5 },
  });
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

/** Requests that leave the app (data: and blob: are not reported by Playwright). */
function watchOutside(page: Page): string[] {
  const outside: string[] = [];
  page.on('request', (r) => {
    const url = r.url();
    if (!url.startsWith(ORIGIN) && !url.startsWith('data:') && !url.startsWith('blob:')) {
      outside.push(url);
    }
  });
  return outside;
}

/** U41 (BR411.1): the export menu's item text of each format. */
const ITEM: Readonly<Record<string, string>> = {
  pdf: 'PDF',
  png: 'PNG',
  markdown: 'Markdown',
  csv: 'CSV',
};

/** The export menu's trigger (U41: one ButtonDropdown in the page head). */
const exportTrigger = (page: Page) => page.getByTestId('u8-export').getByRole('button').first();

/**
 * Chooses a format in the export menu and saves the download; returns the bytes, the name and
 * the time (from choosing the item, as it was from pressing the button).
 */
async function download(page: Page, testInfo: TestInfo, format: string) {
  await exportTrigger(page).click();
  const item = page.getByRole('menuitem', { name: ITEM[format] });
  await expect(item).toBeVisible();
  const started = Date.now();
  const [file] = await Promise.all([page.waitForEvent('download'), item.click()]);
  const ms = Date.now() - started;
  const name = file.suggestedFilename();
  const path = testInfo.outputPath(name);
  await file.saveAs(path);
  return { bytes: readFileSync(path), name, ms };
}

test('opens the summary for the sample reference period from the menu within 1 s (AC5.2.1, NFR1.65)', async ({
  page,
}) => {
  await page.goto('/');
  await expect(page.getByTestId('dashboard-org-table')).toBeVisible();
  // U21 (BR132.2): the navigation starts collapsed at the 1280 default width; open it first
  // (before the clock starts - the measured span stays "from the menu click").
  await ensureNavigationOpen(page);
  const started = Date.now();
  await page.getByRole('link', { name: '보고' }).click();
  await expect(page.getByTestId('u8-report-area')).toBeVisible();
  expect(Date.now() - started).toBeLessThan(SCREEN_MS);
  await expect(page).toHaveURL(/preset=custom&from=2026-10-01&to=2026-10-31/);
  await expect(page.getByTestId('u8-period-sample')).toHaveText('샘플 기준 기간');
  await expect(page.getByTestId('u8-report-mode')).toHaveText('샘플');
  const completed = Number(await page.getByTestId('u8-card-completed-value').textContent());
  expect(completed).toBeGreaterThanOrEqual(1);
  await expect(page.getByTestId('u8-org-name')).toHaveText([
    'demo-data',
    'demo-platform',
    '미분류',
  ]);
  await expect(page.getByTestId('u8-card-cost-value')).toContainText('$');
});

test('shows the empty state and turns the exports off for a period without activity (AC5.2.2)', async ({
  page,
}) => {
  await page.goto('/reports?preset=custom&from=2026-01-01&to=2026-01-07');
  await expect(page.getByTestId('u8-empty')).toHaveText('이 기간에는 활동이 없습니다');
  // U41: the one export menu is off (the four buttons are gone).
  await expect(exportTrigger(page)).toBeDisabled();
  await expect(page.getByTestId('u8-export-buttons')).toHaveCount(0);
});

test('downloads the CSV and the Markdown with the same numbers within 300 ms (AC5.3.1, AC5.3.2)', async ({
  page,
}, testInfo) => {
  await page.goto(SAMPLE_URL);
  await expect(page.getByTestId('u8-report-area')).toBeVisible();
  const csv = await download(page, testInfo, 'csv');
  expect(csv.name).toBe(`${FILE_BASE}.csv`);
  expect([...csv.bytes.subarray(0, 3)]).toEqual([0xef, 0xbb, 0xbf]);
  const lines = csv.bytes.toString('utf8').slice(1).split('\r\n');
  expect(lines[0]).toBe(
    'row_type,org,completed_intents,in_flight_intents,elapsed_hours,wait_hours,cost_usd,cost_excluded_intents,decisions',
  );
  expect(lines.filter((l) => l.startsWith('org,'))).toHaveLength(3);
  expect(lines.at(-2)?.startsWith('total,합계,')).toBe(true);
  expect(csv.ms).toBeLessThan(TEXT_MS);
  const md = await download(page, testInfo, 'markdown');
  expect(md.name).toBe(`${FILE_BASE}.md`);
  const text = md.bytes.toString('utf8');
  const completed = await page.getByTestId('u8-card-completed-value').textContent();
  expect(text).toContain(`- 완료 인텐트: ${completed}`);
  expect(text).toContain('- 데이터: 샘플');
  expect(md.ms).toBeLessThan(TEXT_MS);
});

test('downloads the PDF and the PNG within 5 s with no CSP violation and nothing sent outside (AC5.3.1, NFR2.45)', async ({
  page,
}, testInfo) => {
  const violations = await watchCsp(page);
  const outside = watchOutside(page);
  await page.goto(SAMPLE_URL);
  await expect(page.getByTestId('u8-report-area')).toBeVisible();
  const pdf = await download(page, testInfo, 'pdf');
  expect(pdf.name).toBe(`${FILE_BASE}.pdf`);
  expect(pdf.bytes.subarray(0, 5).toString('latin1')).toBe('%PDF-');
  expect(pdf.ms).toBeLessThan(PICTURE_MS);
  const png = await download(page, testInfo, 'png');
  expect(png.name).toBe(`${FILE_BASE}.png`);
  expect([...png.bytes.subarray(0, 8)]).toEqual([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  expect(png.ms).toBeLessThan(PICTURE_MS);
  await expect(page.getByTestId('u8-export-live')).toContainText(
    `내려받았습니다: ${FILE_BASE}.png`,
  );
  await expect(page.getByTestId('u8-export-error')).toHaveCount(0);
  expect(await violations()).toEqual([]);
  expect(outside).toEqual([]);
});

test('exports a PNG from dark mode and puts dark mode back afterwards (BR63.1, NFR2.45)', async ({
  page,
}, testInfo) => {
  const violations = await watchCsp(page);
  await page.goto('/');
  await chooseSetting(page, 'top-bar-theme');
  await expect(page.locator('body.awsui-dark-mode')).toHaveCount(1);
  await page.goto(SAMPLE_URL);
  await expect(page.getByTestId('u8-report-area')).toBeVisible();
  await expect(page.locator('body.awsui-dark-mode')).toHaveCount(1);
  const png = await download(page, testInfo, 'png');
  expect([...png.bytes.subarray(0, 8)]).toEqual([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  await expect(page.getByTestId('u8-export-live')).toContainText(
    `내려받았습니다: ${FILE_BASE}.png`,
  );
  await expect(page.locator('body.awsui-dark-mode')).toHaveCount(1);
  expect(await violations()).toEqual([]);
});

test('shows the bottleneck ranking and the quality signals of the sample (AC5.5.1, AC5.6.1)', async ({
  page,
}) => {
  await page.goto(`${SAMPLE_URL}&tab=bottleneck`);
  const stages = page.getByTestId('u8-bottleneck-stage');
  await expect(stages.getByTestId('u8-bottleneck-name').first()).toBeVisible();
  const changes = await stages.getByTestId('u8-bottleneck-changes').allTextContents();
  expect(changes.map(Number).reduce((a, b) => a + b, 0)).toBeGreaterThanOrEqual(1);
  await page.getByRole('tab', { name: '품질' }).click();
  await expect(page.getByTestId('u8-quality-coverage')).toHaveText('커버리지 정보 없음');
  const sum = async (testId: string) =>
    (await page.getByTestId(testId).allTextContents()).map(Number).reduce((a, b) => a + b, 0);
  await expect(page.getByTestId('u8-quality-major').first()).toBeVisible();
  expect(await sum('u8-quality-not-ready')).toBeGreaterThanOrEqual(1);
  expect(await sum('u8-quality-major')).toBe(1);
  expect(await sum('u8-quality-minor')).toBe(2);
  await expect(page).toHaveURL(/tab=quality/);
  await expect(page).toHaveURL(/from=2026-10-01&to=2026-10-31/);
});

test('compares the organizations and finds the rule shared by two spaces (AC5.7.1, AC5.8.1)', async ({
  page,
}) => {
  await page.goto('/reports?tab=org-comparison');
  await expect(page.getByTestId('u8-org-comparison-name')).toHaveText([
    'demo-data',
    'demo-platform',
    '미분류',
  ]);
  await expect(page.getByTestId('u8-org-adoption').first()).toBeVisible();
  await page.getByRole('tab', { name: '규칙 확산' }).click();
  await expect(page.getByTestId('u8-rule-spaces').first()).toHaveText('2개 스페이스');
  await expect(page.getByTestId('u8-rules-by-space')).toContainText('orders / default');
});

test('has no tool-links analytics in this version (US5.9 left for the next intent)', async ({
  request,
}) => {
  const res = await request.get('/api/v1/analytics/tool-links');
  expect(res.status()).toBe(404);
  expect(((await res.json()) as { error: { code: string } }).error.code).toBe('NOT_FOUND');
});

// U10 (BR83.4, NFR3.2): every axe impact counts now, through the shared helper.
test('has no axe findings of any impact on the report tabs in light and dark (NFR7.18)', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const screens: Array<[string, string]> = [
    [SAMPLE_URL, 'u8-report-area'],
    [`${SAMPLE_URL}&tab=bottleneck`, 'u8-bottleneck-stage'],
    [`${SAMPLE_URL}&tab=quality`, 'u8-quality-coverage'],
    ['/reports?tab=org-comparison', 'u8-org-comparison'],
    ['/reports?tab=rule-spread', 'u8-rules-by-space'],
  ];
  const findings: string[] = [];
  for (const theme of ['light', 'dark'] as const) {
    if (theme === 'dark') {
      await page.goto('/');
      await chooseSetting(page, 'top-bar-theme');
      await expect(page.locator('body.awsui-dark-mode')).toHaveCount(1);
    }
    for (const [url, ready] of screens) {
      await page.goto(url);
      await expect(page.getByTestId(ready).first()).toBeVisible();
      if (theme === 'dark') await expect(page.locator('body.awsui-dark-mode')).toHaveCount(1);
      findings.push(...(await axeViolations(page, `${theme} ${url}`)));
    }
  }
  expect(findings).toEqual([]);
});
