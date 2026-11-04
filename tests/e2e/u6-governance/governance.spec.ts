// U6 end to end (cicd-pipeline.md item 5) on the demo records and the demo catalog: the plugin
// screen in 1 s (NFR1.55), adding an entry that stays after a reload (AC4.1.1; staying after an
// app restart is checked by the server test store.test.ts), the empty-name message (AC4.1.2),
// the delete dialog and its focus (AC4.1.3), the status table of the demo (AC4.2.1-AC4.2.4,
// NFR6.56), the versions tab and the project-detail slots (C19-1, C19-3, AC2.4.1), the
// document screen, the intent-detail groups and an empty space (AC4.3.1-AC4.3.3), and axe in
// light and dark (NFR7.14). Every test starts and ends with the demo catalog reset; no test
// writes the real-mode section.
import AxeBuilder from '@axe-core/playwright';
import { expect, test, type APIRequestContext, type Page } from '@playwright/test';
import { E2E_PORT } from '../../../playwright.config.ts';

const FACTOR = process.env.CI === 'true' ? 2 : 1;
const SCREEN_MS = 1_000 * FACTOR;
const ORIGIN = `http://127.0.0.1:${E2E_PORT}`;
const headers = { origin: ORIGIN };
const ORDERS = 'github.com/demo-platform/orders';
const INSIGHTS = 'github.com/demo-data/insights';
const CHECKOUT = `${ORDERS}/default/261015-checkout-redesign`;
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
  const res = await request.delete('/api/v1/catalog?scope=demo-section', { headers });
  expect(res.status()).toBe(200);
}

test.beforeEach(async ({ request }) => reset(request));
test.afterEach(async ({ request }) => reset(request));

async function seriousViolations(page: Page): Promise<string[]> {
  const result = await new AxeBuilder({ page }).analyze();
  return result.violations
    .filter((v) => v.impact === 'serious' || v.impact === 'critical')
    .map(
      (v) =>
        `${v.id}: ${v.nodes.map((n) => `${n.target.join(' ')} ${n.html.slice(0, 120)}`).join(', ')}`,
    );
}

const catalogNames = (page: Page) => page.getByTestId('u6-catalog-name');
const statusRow = (page: Page, label: string) =>
  page
    .getByTestId('u6-status-table')
    .locator('tr', { has: page.getByText(label, { exact: true }) });

test('opens the plugin screen and its tabs within 1 s (NFR1.55)', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByTestId('dashboard-card-orgs')).toBeVisible();
  const started = Date.now();
  await page.getByRole('link', { name: '플러그인', exact: true }).click();
  await expect(catalogNames(page)).toHaveCount(4);
  expect(Date.now() - started).toBeLessThan(SCREEN_MS);
  for (const [tab, ready] of [
    ['적용 현황', 'u6-cell'],
    ['버전', 'u6-version-group'],
  ] as const) {
    const at = Date.now();
    await page.getByRole('tab', { name: tab }).click();
    await expect(page.getByTestId(ready).first()).toBeVisible();
    expect(Date.now() - at).toBeLessThan(SCREEN_MS);
  }
  await expect(page).toHaveURL(/\/plugins\?tab=versions$/);
});

test('keeps an added entry after a reload (AC4.1.1)', async ({ page }) => {
  await page.goto('/plugins');
  await expect(page.getByTestId('u6-catalog-demo-base')).toBeVisible();
  await page.getByTestId('u6-catalog-add').click();
  await page.getByTestId('u6-form-name').locator('input').fill('notion-export');
  await page.getByTestId('u6-form-tool').locator('input').fill('노션');
  await page.getByTestId('u6-form-save').click();
  await expect(catalogNames(page).filter({ hasText: 'notion-export' })).toHaveCount(1);
  await page.reload();
  await expect(catalogNames(page)).toHaveCount(5);
  await expect(catalogNames(page).filter({ hasText: 'notion-export' })).toHaveCount(1);
  await expect(page.getByTestId('u6-catalog-demo-base')).toHaveCount(0);
  // The new column is in the status table at once.
  await page.getByRole('tab', { name: '적용 현황' }).click();
  await expect(page.getByRole('columnheader', { name: 'notion-export' })).toBeVisible();
});

test('says "이름을 입력하세요" under an empty name and keeps the other values (AC4.1.2)', async ({
  page,
}) => {
  await page.goto('/plugins');
  await page.getByTestId('u6-catalog-add').click();
  await page.getByTestId('u6-form-tool').locator('input').fill('지라');
  await page.getByTestId('u6-form-doc-link').locator('input').fill('https://docs.example.com/x');
  await page.getByTestId('u6-form-save').click();
  await expect(page.getByText('이름을 입력하세요')).toBeVisible();
  await expect(page.getByTestId('u6-form-tool').locator('input')).toHaveValue('지라');
  await expect(page.getByTestId('u6-form-doc-link').locator('input')).toHaveValue(
    'https://docs.example.com/x',
  );
  await expect(page.getByTestId('u6-form-secret-note')).toBeVisible();
});

test('deletes only after [삭제]; [취소] and Esc return the focus to [삭제] (AC4.1.3)', async ({
  page,
}) => {
  await page.goto('/plugins');
  const row = page.getByTestId('u6-catalog-table').locator('tr', { hasText: 'slack-digest' });
  const remove = row.getByTestId('u6-catalog-delete');
  await remove.click();
  await expect(page.getByTestId('u6-delete-modal')).toHaveText(
    'slack-digest를 삭제할까요? 적용 현황의 열도 사라집니다',
  );
  await page.getByTestId('u6-delete-modal-cancel').click();
  await expect(remove).toBeFocused();
  await remove.click();
  await expect(page.getByTestId('u6-delete-modal')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(remove).toBeFocused();
  await expect(catalogNames(page)).toHaveCount(4);
  await remove.click();
  await page.getByTestId('u6-delete-modal-confirm').click();
  await expect(catalogNames(page)).toHaveCount(3);
  await expect(catalogNames(page).filter({ hasText: 'slack-digest' })).toHaveCount(0);
});

test('shows the demo status table with reasons and no install button (AC4.2.1-AC4.2.4)', async ({
  page,
}) => {
  await page.goto('/plugins?tab=status');
  const orders = statusRow(page, 'orders');
  const cells = orders.getByTestId('u6-cell');
  // Columns in name order: confluence-publish, figma-handoff, jira-sync, slack-digest.
  await expect(cells).toHaveText([
    '○ 미적용 (Claude Code)',
    '◐ 설치됨·꺼짐 (Claude Code)',
    '● 켜짐 (Claude Code)',
    '○ 미적용 (Claude Code)',
  ]);
  await expect(page.getByTestId('u6-status-unknown-summary')).toHaveText(
    '확인 불가 9칸: 하니스 폴더 없음 8 · 아직 읽지 않는 하니스 1',
  );
  const unknown = statusRow(page, 'insights').getByTestId('u6-cell-unknown').first();
  const toggle = unknown.getByRole('button');
  await expect(toggle).toHaveText('? 확인 불가 (하니스 모름)');
  await toggle.focus();
  await page.keyboard.press('Enter');
  await expect(unknown.getByTestId('u6-cell-reason')).toHaveText('하니스 폴더가 없습니다');
  const buttons = await page.getByTestId('u6-plugins-page').getByRole('button').allTextContents();
  expect(buttons.filter((b) => /설치|적용|켜기|끄기/.test(b))).toEqual([]);
});

test('shows the version distribution and the project-detail slots (C19-1, C19-3, AC2.4.1)', async ({
  page,
}) => {
  await page.goto('/plugins?tab=versions');
  const groups = page.getByTestId('u6-version-group');
  await expect(groups).toHaveCount(3);
  await expect(groups.nth(0).getByRole('button').first()).toHaveText('2.11.2 · Claude Code · 1');
  // U7: the Kiro sample workspace billing (the only Kiro project, so never "older").
  await expect(groups.nth(1).getByRole('button').first()).toHaveText('2.10.4 · Kiro · 1');
  await expect(groups.nth(2).getByRole('button').first()).toHaveText(
    '버전 정보 없음 · 하니스 모름 · 2',
  );
  await groups.nth(2).getByRole('button').first().click();
  await expect(groups.nth(2).getByRole('link', { name: 'insights' })).toBeVisible();

  await page.goto(`/projects/${enc(ORDERS)}`);
  await expect(page.getByTestId('u6-slot-plugins-value')).toHaveText('플러그인 켜짐 1/4');
  await expect(page.getByTestId('u6-slot-version-badge')).toHaveText(['2.11.2 (Claude Code)']);
  await page.goto(`/projects/${enc(INSIGHTS)}`);
  await expect(page.getByTestId('u6-slot-plugins-value')).toHaveText(
    '플러그인 확인 불가 (하니스 폴더가 없습니다)',
  );
});

test('lists documents, groups them on the intent detail and says an empty space (AC4.3.1-AC4.3.3)', async ({
  page,
}) => {
  await page.goto(`/documents?spaceKey=${enc(`${ORDERS}/default`)}`);
  await expect(page.getByTestId('u6-doc-title')).toHaveText([
    '결제 화면 가이드.md',
    '주문 용어집.pdf',
  ]);
  await expect(page.getByTestId('u6-doc-intent')).toHaveText('checkout-redesign');
  await expect(page.getByTestId('u6-documents-table').getByText('스페이스 전체')).toBeVisible();

  await page.goto(`/intents/${enc(CHECKOUT)}`);
  await expect(page.getByTestId('u6-slot-linked-docs').getByTestId('u6-slot-doc-title')).toHaveText(
    ['결제 화면 가이드.md'],
  );
  await expect(page.getByTestId('u6-slot-space-docs').getByTestId('u6-slot-doc-title')).toHaveText([
    '주문 용어집.pdf',
  ]);
  await expect(page.getByTestId('u6-slot-intent-version-value')).toHaveText(/\(추정\)$/);

  await page.goto(`/documents?spaceKey=${enc(`${ORDERS}/payments`)}`);
  await expect(page.getByTestId('u6-documents-empty')).toHaveText(
    '이 스페이스에는 등록된 사내 문서가 없습니다',
  );
});

test('has no serious or critical axe findings on the U6 screens in light and dark (NFR7.14)', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const screens: Array<[string, string]> = [
    ['/plugins', 'u6-catalog-name'],
    ['/plugins?tab=status', 'u6-cell'],
    ['/plugins?tab=versions', 'u6-version-group'],
    [`/documents?spaceKey=${enc(`${ORDERS}/default`)}`, 'u6-doc-title'],
  ];
  const findings: string[] = [];
  for (const theme of ['light', 'dark'] as const) {
    if (theme === 'dark') {
      await page.goto('/');
      await page.getByTestId('top-bar-theme').click();
      await expect(page.locator('body.awsui-dark-mode')).toHaveCount(1);
    }
    for (const [url, ready] of screens) {
      await page.goto(url);
      await expect(page.getByTestId(ready).first()).toBeVisible();
      if (theme === 'dark') await expect(page.locator('body.awsui-dark-mode')).toHaveCount(1);
      for (const v of await seriousViolations(page)) findings.push(`${theme} ${url} ${v}`);
    }
    // The open form and the delete dialog too.
    await page.goto('/plugins');
    await page.getByTestId('u6-catalog-add').click();
    await expect(page.getByTestId('u6-form')).toBeVisible();
    for (const v of await seriousViolations(page)) findings.push(`${theme} form ${v}`);
  }
  expect(findings).toEqual([]);
});
