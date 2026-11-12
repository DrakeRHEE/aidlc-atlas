// U16 end to end on the committed sample data (AC13.1.1, AC13.1.2, AC4.1.1-AC4.1.2,
// AC4.3.2, AC5.1.x, AC5.4.1; team.md axe rule): the sample plugin folder registers itself, the
// AI-DLC plugin cards and the two-axis table show every adoption state once, the in-house tool
// tab keeps the old values under its new selector, no install or compose control exists
// anywhere, and axe finds nothing of any impact on the four tabs and the settings form error in
// light and in dark. No sample data is changed here (U15 built the seven states).
import { expect, test, type APIRequestContext, type Page } from '@playwright/test';
import { E2E_PORT } from '../../../playwright.config.ts';
import { axeViolations } from '../helpers/axe.ts';
import { chooseSetting } from '../helpers/settings.ts';

const ORIGIN = `http://127.0.0.1:${E2E_PORT}`;
const headers = { origin: ORIGIN };
const ORDERS = 'github.com/demo-platform/orders';
const enc = encodeURIComponent;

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

const statusRow = (page: Page, label: string) =>
  page
    .getByTestId('u6-status-table')
    .locator('tr', { has: page.getByText(label, { exact: true }) });

/** The cell of one plugin column in one project row. */
const cellOf = (page: Page, project: string, column: number) =>
  statusRow(page, project).getByTestId('u6-adoption-cell').nth(column);

test('registers the sample plugin folder by itself and lists its plugins (AC13.1.2, AC4.2.1)', async ({
  page,
  request,
}) => {
  const sources = (await (await request.get('/api/v1/sources')).json()) as {
    data: Array<{ sourceId: string; kind: string; sample?: boolean }>;
  };
  expect(
    sources.data.some((s) => s.sourceId === 'demo:plugins' && s.kind === 'plugin-folder'),
  ).toBe(true);
  await page.goto('/plugins');
  await expect(page.getByTestId('u6-aidlc-card-name')).toHaveText([
    'design-handoff 0.1.0',
    'prd-doc 0.2.0',
    'review-kit 0.3.1',
  ]);
  await expect(page.getByTestId('u6-aidlc-folders')).toHaveText(
    // The sample folder's label is its base name, demo/plugins -> plugins (U15 BR112.1).
    '출처: 플러그인 폴더 1 (plugins)',
  );
  // The broken sample manifest is one read issue, the other plugins still show (BR125.2).
  await expect(page.getByTestId('u6-aidlc-read-issues')).toContainText('읽기 문제');
  await expect(page.getByTestId('u6-aidlc-read-issues')).toContainText('broken-plugin');
});

test('shows every adoption state of the sample data at least once (AC13.1.1)', async ({ page }) => {
  await page.goto('/plugins?tab=status');
  // Columns in name order: design-handoff, ghost-plugin?, prd-doc, review-kit. The sample has
  // no stamp of an unlisted name, so the columns are the three catalog plugins.
  await expect(page.getByRole('columnheader')).toHaveText([
    '프로젝트',
    'design-handoff',
    'prd-doc',
    'review-kit',
  ]);
  // orders: enabled through "no plugins key" with a version difference, an enabled overlay
  // plugin and review-kit not composed.
  await expect(cellOf(page, 'orders', 1)).toContainText('● 켜짐 0.1.0 (Claude Code)');
  // U37 (BR375.3): the version difference's sign is the status-warning icon, not text.
  await expect(cellOf(page, 'orders', 1)).toContainText('버전 다름(저작 0.2.0)');
  await expect(cellOf(page, 'orders', 1)).toContainText('더한 단계: prd-doc-generate (operation)');
  await expect(cellOf(page, 'orders', 0)).toContainText('● 켜짐 0.1.0 (Claude Code)');
  await expect(cellOf(page, 'orders', 0)).toContainText(
    'ⓘ 오버레이 효과는 기록에서 확인할 수 없음',
  );
  await expect(cellOf(page, 'orders', 2)).toContainText('○ 미합성 (Claude Code)');
  await expect(cellOf(page, 'orders', 2)).toContainText('ⓘ 효과는 기록에서 확인할 수 없음');
  // studio: enabled through the plugins list.
  await expect(cellOf(page, 'studio', 1)).toContainText('● 켜짐 0.2.0 (Claude Code)');
  // insights: composed but left out of the list.
  await expect(cellOf(page, 'insights', 1)).toContainText('◐ 합성됨·꺼짐 0.2.0 (Claude Code)');
  // billing: a Kiro harness only; sandbox: no harness folder at all.
  await expect(cellOf(page, 'billing', 1)).toContainText('? 확인 불가');
  await expect(cellOf(page, 'sandbox', 1)).toContainText('? 확인 불가');
  // The project cell of the detail screen says the same (FR9).
  await page.goto(`/projects/${enc(ORDERS)}`);
  await expect(page.getByTestId('u6-slot-plugins-value')).toHaveText(
    '적용 2개 · design-handoff 0.1.0, prd-doc 0.1.0 버전 다름(저작 0.2.0)',
  );
});

test('keeps the in-house tool tab with its old values under the new selector (AC4.3.2)', async ({
  page,
}) => {
  await page.goto('/plugins?tab=internal');
  // The hand-kept catalog form and table are here (the old 카탈로그 tab).
  await expect(page.getByTestId('u6-catalog-name')).toHaveCount(4);
  await expect(page.getByTestId('u6-catalog-add')).toBeVisible();
  const internal = page.getByTestId('u6-internal-status-table');
  await expect(internal).toBeVisible();
  const orders = internal.locator('tr', { has: page.getByText('orders', { exact: true }) });
  await expect(orders.getByTestId('u6-cell')).toHaveText([
    '○ 미적용 (Claude Code)',
    '◐ 설치됨·꺼짐 (Claude Code)',
    '● 켜짐 (Claude Code)',
    '○ 미적용 (Claude Code)',
  ]);
  await expect(page.getByTestId('u6-status-unknown-summary')).toHaveText(
    '확인 불가 5칸: 하니스 폴더 없음 4 · 아직 읽지 않는 하니스 1',
  );
  // An old ?tab=catalog link lands here too (BR128.1).
  await page.goto('/plugins?tab=catalog');
  await expect(page.getByTestId('u6-catalog-table')).toBeVisible();
  await expect(page.getByRole('tab', { selected: true })).toHaveText('사내 도구');
});

test('has no install, compose or enable control on any tab (AC5.4.1, FR5.6)', async ({ page }) => {
  for (const [url, ready] of [
    ['/plugins', 'u6-aidlc-cards'],
    ['/plugins?tab=status', 'u6-status-table'],
    ['/plugins?tab=internal', 'u6-catalog-table'],
    ['/plugins?tab=versions', 'u6-version-group'],
  ] as const) {
    await page.goto(url);
    await expect(page.getByTestId(ready).first()).toBeVisible();
    const buttons = await page.getByTestId('u6-plugins-page').getByRole('button').allTextContents();
    expect(
      buttons.filter((b) => /설치|합성하기|켜기|끄기/.test(b)),
      url,
    ).toEqual([]);
  }
  // There is no write route either (the server test checks the route table as well).
  const post = await page.request.post('/api/v1/aidlc-plugins', { headers, data: {} });
  expect(post.status()).toBe(404);
});

test('registers a plugin folder from the settings form and says why a bad path is refused (AC4.1.1, AC4.1.2)', async ({
  page,
}) => {
  await page.goto('/settings');
  await page.getByTestId('settings-add-kind').getByRole('button').click();
  await page.getByRole('option', { name: '플러그인 폴더' }).click();
  await expect(page.getByTestId('settings-add-form')).toContainText('.aidlc-plugin/plugin.json');
  // An empty path never reaches the server.
  await page.getByTestId('settings-add-submit').click();
  await expect(page.getByText('경로를 입력하세요.')).toBeVisible();
  // A relative path is refused as outside the source root.
  await page.getByTestId('settings-add-location').locator('input').fill('plugins');
  await page.getByTestId('settings-add-submit').click();
  await expect(page.getByText('출처 루트 밖이라 추가할 수 없습니다.')).toBeVisible();
  // Esc clears the draft and gives the focus back to [추가].
  await page.keyboard.press('Escape');
  await expect(page.getByTestId('settings-add-location').locator('input')).toHaveValue('');
  await expect(page.getByTestId('settings-add-submit')).toBeFocused();
});

// team.md: every axe impact counts, light and dark, on all four tabs and the form error state.
for (const shade of ['light', 'dark'] as const) {
  test(`has no axe finding of any impact on the four plugin tabs in ${shade} theme (NFR3.2)`, async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    if (shade === 'dark') {
      await page.goto('/');
      await chooseSetting(page, 'top-bar-theme');
      await expect(page.locator('body.awsui-dark-mode')).toHaveCount(1);
    }
    const findings: string[] = [];
    for (const [url, ready] of [
      ['/plugins', 'u6-aidlc-cards'],
      ['/plugins?tab=status', 'u6-status-table'],
      ['/plugins?tab=internal', 'u6-internal-status-table'],
      ['/plugins?tab=versions', 'u6-version-group'],
    ] as const) {
      await page.goto(url);
      await expect(page.getByTestId(ready).first()).toBeVisible();
      if (shade === 'dark') await expect(page.locator('body.awsui-dark-mode')).toHaveCount(1);
      findings.push(...(await axeViolations(page, `${shade} ${url}`)));
    }
    // The settings form in its error state (BR128.2).
    await page.goto('/settings');
    await page.getByTestId('settings-add-kind').getByRole('button').click();
    await page.getByRole('option', { name: '플러그인 폴더' }).click();
    await page.getByTestId('settings-add-submit').click();
    await expect(page.getByText('경로를 입력하세요.')).toBeVisible();
    findings.push(...(await axeViolations(page, `${shade} /settings plugin-folder error`)));
    expect(findings).toEqual([]);
  });
}
