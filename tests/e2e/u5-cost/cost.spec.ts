// U5 end to end (cicd-pipeline.md item 4) on the demo records: the cost screen in 1 s
// (NFR1.47), the dashboard card ($141.74*, two exclusions for an unknown harness, two intents
// in progress), all time and a custom period covering every demo cost record give the same
// total, this month / last month change the address and the period text without an error,
// the scope pickers and the table links by keyboard, the ranking into the intent detail, the
// demo's zero broken / shrinking cost counts, and axe in light and dark (NFR7.12). The demo
// cost records span 2026-08-10T00:30Z to 2026-10-23T22:07Z, so 2026-08-01 ~ 2026-10-31 covers
// them in any time zone; the presets depend on the clock, so only their shape is checked here.
import { expect, test, type APIRequestContext, type Page } from '@playwright/test';
import { E2E_PORT } from '../../../playwright.config.ts';
import { axeViolations } from '../helpers/axe.ts';
// U14 (BR99.1): the theme is an item of the [⚙ 설정] menu.
import { chooseSetting } from '../helpers/settings.ts';

const FACTOR = process.env.CI === 'true' ? 2 : 1;
const SCREEN_MS = 1_000 * FACTOR;
const ORIGIN = `http://127.0.0.1:${E2E_PORT}`;
const headers = { origin: ORIGIN };
// U8 (BR68.3) added the sample intent dashboard-filters ($23.63): $118.11 -> $141.74.
// U15 (BR114.3, BR114.5) added the studio intent prd-pilot ($19.62, 2026-11-03 ~ 2026-11-04):
// $141.74 -> $161.36, and the custom period covering every demo cost record now ends
// 2026-11-30 instead of 2026-10-31.
const DEMO_TOTAL = '$161.36*';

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
  const list = (await (await request.get('/api/v1/org-assignments')).json()) as {
    data: Array<{ projectKey: string }>;
  };
  for (const a of list.data) {
    await request.delete(`/api/v1/org-assignments/${encodeURIComponent(a.projectKey)}`, {
      headers,
    });
  }
}

test.beforeEach(async ({ request }) => reset(request));
test.afterEach(async ({ request }) => reset(request));

/** U18 (BR118.4): the dashboard cost card lives in the folded detailed numbers - expand first. */
async function expandDetailed(page: Page): Promise<void> {
  const header = page.getByTestId('dashboard-detailed-numbers').getByRole('button').first();
  await expect(header).toBeVisible({ timeout: 15_000 });
  await header.click();
  await expect(header).toHaveAttribute('aria-expanded', 'true');
}

test('opens the cost screen with total, table, ranking and bars within 1 s (NFR1.47)', async ({
  page,
}) => {
  await page.goto('/');
  await expect(page.getByTestId('dashboard-org-table')).toBeVisible();
  await expandDetailed(page);
  const started = Date.now();
  await page.getByTestId('u5-slot-dashboard-link').click();
  await expect(page.getByTestId('u5-total')).toContainText(DEMO_TOTAL);
  await expect(page.getByTestId('u5-table-link').first()).toBeVisible();
  await expect(page.getByTestId('u5-ranking-link').first()).toBeVisible();
  // U41 (BR416.2): the share bars are a table view now; the model share container is drawn.
  await expect(page.getByTestId('u5-share-model-card')).toBeVisible();
  expect(Date.now() - started).toBeLessThan(SCREEN_MS);
  // Changing the scope draws again within the same budget.
  const again = Date.now();
  await page.getByTestId('u5-table-link').filter({ hasText: 'demo-platform' }).click();
  await expect(page.getByTestId('u5-table-link').first()).toHaveText('orders');
  expect(Date.now() - again).toBeLessThan(SCREEN_MS);
});

// U15 (BR114.1, BR114.5): insights now has a .claude harness folder, so its weekly-digest
// intent (no cost fields) moves from "harness unknown" to "no cost record"; still 4 excluded.
test('shows $161.36* on the dashboard with one unknown-harness, two other-harness (U7 billing) and one no-cost-record exclusion and the intents in progress', async ({
  page,
}) => {
  await page.goto('/');
  await expect(page.getByTestId('u5-slot-dashboard-value')).toContainText(DEMO_TOTAL);
  await expect(page.getByTestId('u5-slot-dashboard-line')).toHaveText(
    '* 추정치 · Claude Code 작업만 · 4건 제외 (하니스 모름 1, 다른 하니스 2, 비용 기록 없음 1)',
  );
  // U15 (BR114.3): the studio intent prd-pilot is in flight with cost lines, so 2 -> 3.
  await expect(page.getByTestId('u5-slot-dashboard-note')).toHaveText(['진행 중 인텐트 3건 포함']);
});

test('gives the same total for all time and for 2026-08-01 ~ 2026-11-30', async ({ page }) => {
  await page.goto('/cost');
  await expect(page.getByTestId('u5-total')).toContainText(DEMO_TOTAL);
  await expect(page.getByTestId('u5-period-text')).toContainText('전체 기간');
  await page.getByTestId('u5-period').getByText('직접 고르기').click();
  await expect(page.getByTestId('u5-range-picker')).toBeVisible();
  await page.goto('/cost?period=custom&from=2026-08-01&to=2026-11-30');
  await expect(page.getByTestId('u5-period-text')).toContainText('2026-08-01 ~ 2026-11-30');
  await expect(page.getByTestId('u5-total')).toContainText(DEMO_TOTAL);
  await expect(page.getByTestId('u5-ranking-link')).toHaveText([
    'order-history-export',
    'usage-metrics-pipeline',
    'refund-automation',
    'dashboard-filters',
    'prd-pilot',
    'checkout-redesign',
  ]);
});

test('changes the address and the period text for this month and last month without an error', async ({
  page,
}) => {
  await page.goto('/cost');
  await expect(page.getByTestId('u5-total')).toContainText(DEMO_TOTAL);
  for (const [label, value] of [
    ['이번 달', 'thisMonth'],
    ['지난 달', 'lastMonth'],
  ] as const) {
    const answered = page.waitForResponse(
      (r) => r.url().includes('/api/v1/cost/summary') && r.url().includes('from='),
    );
    await page.getByTestId('u5-period').getByText(label).click();
    expect((await answered).status()).toBe(200);
    await expect(page).toHaveURL(new RegExp(`period=${value}`));
    await expect(page.getByTestId('u5-period-text')).toHaveText(
      /^기간: \d{4}-\d{2}-01 ~ \d{4}-\d{2}-\d{2} · 시간대 /,
    );
    const empty = page.getByTestId('u5-empty-period');
    const ranking = page.getByTestId('u5-ranking');
    // Either an empty period with $0.00* or a total with its ranking, consistently drawn.
    await expect
      .poll(async () => {
        const total = (await page.getByTestId('u5-total').textContent()) ?? '';
        if (await empty.isVisible()) {
          return (
            (await empty.textContent()) === '이 기간에는 비용이 없습니다' &&
            total.startsWith('$0.00*')
          );
        }
        return /^\$[\d,]+\.\d{2}\*/.test(total) && (await ranking.isVisible());
      })
      .toBe(true);
    await expect(page.getByText('데이터를 불러오지 못했습니다')).toHaveCount(0);
  }
});

test('narrows organization -> project -> team and follows a table row with the keyboard', async ({
  page,
}) => {
  await page.goto('/cost');
  await expect(page.getByTestId('u5-total')).toContainText(DEMO_TOTAL);
  await page.getByTestId('u5-scope-org').getByRole('button').click();
  await page.getByRole('option', { name: 'demo-platform' }).click();
  await expect(page).toHaveURL(/orgKey=github\.com%2Fdemo-platform/);
  await page.getByTestId('u5-scope-project').getByRole('button').click();
  await page.getByRole('option', { name: 'orders' }).click();
  // Teams by cost: default ($39.35 + ...) before payments ($26.74).
  await expect(page.getByTestId('u5-table-link')).toHaveText(['default', 'payments']);
  await page.getByTestId('u5-scope-space').getByRole('button').click();
  await page.getByRole('option', { name: 'payments' }).click();
  await expect(page).toHaveURL(/spaceKey=/);
  await expect(page.getByTestId('u5-table-link')).toHaveText(['refund-automation']);
  await expect(page.getByTestId('u5-table-cost')).toContainText(['$26.74* (추정치) 진행 중']);
  // Keyboard: back to the organization level, Tab onto a row link and Enter.
  await page.goto('/cost');
  const first = page.getByTestId('u5-table-link').first();
  await expect(first).toBeVisible();
  await first.focus();
  await page.keyboard.press('Shift+Tab');
  await page.keyboard.press('Tab');
  await expect(first).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL(/\/cost\?orgKey=/);
});

test('opens the intent detail from the ranking, and the demo has no broken or shrinking cost record', async ({
  page,
  request,
}) => {
  const answer = (await (await request.get('/api/v1/cost/summary?level=org')).json()) as {
    data: { totalUsd: string };
    meta: { brokenCostFields: number; nonMonotonicCostStages: number; timeZone: string };
  };
  expect(answer.data.totalUsd).toBe('161.36');
  expect(answer.meta.brokenCostFields).toBe(0);
  expect(answer.meta.nonMonotonicCostStages).toBe(0);
  expect(answer.meta.timeZone.length).toBeGreaterThan(0);
  await page.goto('/cost');
  await expect(page.getByTestId('u5-ranking-link').first()).toHaveText('order-history-export');
  await page.getByTestId('u5-ranking-link').first().click();
  await expect(page).toHaveURL(
    /\/intents\/github\.com%2Fdemo-platform%2Forders%2Fdefault%2F260902-order-history-export/,
  );
  await expect(page.getByTestId('u5-unreadable')).toHaveCount(0);
});

// U10 (BR83.4, NFR3.2): every axe impact counts now, through the shared helper.
test('has no axe findings of any impact on the cost screens in light and dark (NFR7.12)', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const screens: Array<[string, string]> = [
    // U41 (BR416.2): the model share container (the share bars are its table view).
    ['/cost', 'u5-share-model-card'],
    [
      '/cost?period=custom&from=2026-08-01&to=2026-10-31&orgKey=github.com%2Fdemo-platform',
      'u5-ranking-link',
    ],
    ['/', 'u5-slot-dashboard-value'],
    ['/intents', 'u5-slot-intent-cost'],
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
      // U18 (BR118.4): the dashboard cost card is inside the folded detailed numbers.
      if (url === '/') await expandDetailed(page);
      await expect(page.getByTestId(ready).first()).toBeVisible();
      if (theme === 'dark') await expect(page.locator('body.awsui-dark-mode')).toHaveCount(1);
      findings.push(...(await axeViolations(page, `${theme} ${url}`)));
    }
  }
  expect(findings).toEqual([]);
});
