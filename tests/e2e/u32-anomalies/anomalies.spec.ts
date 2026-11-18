// U32 end to end (AC1.1.4, AC1.3.1, AC1.4.1, AC1.4.2, AC1.4.6; BR326.1-BR326.3; NFR3.321) on the
// sample records: the orders team detail lists its open approval gate and its "결정 필요" row
// with no decision button; a detail link opens the intent detail (pointer and keyboard Enter);
// the summary tab of checkout-redesign lists the gate with the enable link; the dashboard shows
// the organization count line; the wording follows the language (ko, en); axe finds nothing of
// any impact on the three screens in light and dark. Only the fixed demo workspace's numbers
// are asserted (BR323.1: this repository's own records keep growing). No console error, page
// error or 4xx/5xx answer; the real Chromium build runs this file (the U14 / U21 precedent).
import { expect, test, type APIRequestContext, type Page } from '@playwright/test';
import { E2E_PORT } from '../../../playwright.config.ts';
import { axeViolations } from '../helpers/axe.ts';
import { BRIEFING_ORIGIN, resetFakeBriefing } from '../helpers/briefing.ts';
import { watchProblems } from '../helpers/problems.ts';

test.use({ channel: 'chromium' });

const headers = { origin: `http://127.0.0.1:${E2E_PORT}` };
const ORDERS = 'github.com/demo-platform/orders/default';
const CHECKOUT = `${ORDERS}/261015-checkout-redesign`;
const SPACE_PATH = `/spaces/${encodeURIComponent(ORDERS)}`;
const INTENT_PATH = `/intents/${encodeURIComponent(CHECKOUT)}`;
const GATE_LABEL = 'checkout-redesign / requirements-analysis';
const ROW_LABEL = '내보내기 파일 보관 기간';

async function reset(
  request: APIRequestContext,
  theme: 'light' | 'dark' = 'light',
  language: 'ko' | 'en' = 'ko',
): Promise<void> {
  await request.put('/api/v1/settings', {
    headers,
    data: { dataMode: 'demo', language, theme, autoIntervalMinutes: 5 },
  });
}
test.beforeEach(async ({ request }) => reset(request));
test.afterEach(async ({ request }) => reset(request));

/** The anomaly rows of the place, once they are drawn. */
async function rowsOf(page: Page) {
  const slot = page.getByTestId('anomaly-slot');
  await expect(slot.getByTestId('anomaly-row').first()).toBeVisible({ timeout: 15_000 });
  return slot.getByTestId('anomaly-row');
}

test('lists the orders team gate and its deferred decision with no decision button (AC1.4.1, AC1.4.2, AC1.4.6)', async ({
  page,
}) => {
  const problems = watchProblems(page);
  await page.goto(SPACE_PATH);
  const rows = await rowsOf(page);
  await expect(rows).toHaveCount(2);
  const gate = rows.filter({ hasText: GATE_LABEL });
  await expect(gate).toHaveAttribute('data-kind', 'decision-pending');
  await expect(gate.getByTestId('anomaly-kind')).toHaveText('결정 대기');
  const row = rows.filter({ hasText: ROW_LABEL });
  await expect(row).toHaveAttribute('data-severity', 'medium');
  await expect(row.getByTestId('anomaly-severity')).toHaveText('주의');
  // Links only: no decision button or proposal in either row.
  await expect(
    page.getByTestId('anomaly-slot').getByTestId('anomaly-row').getByRole('button'),
  ).toHaveCount(0);
  // U36 (BR368.3, infrastructure-specification.md section 4): sample mode shows the team's fixed
  // sample card (ready) above the list, with no enable link; the link moved to the 4782 test below.
  await expect(page.getByTestId('briefing-card')).toHaveAttribute('data-sample', 'true');
  // The place sits above the intent table.
  const slotBox = await page.getByTestId('anomaly-slot').boundingBox();
  const tableBox = await page.getByTestId('space-intents').boundingBox();
  expect(slotBox!.y).toBeLessThan(tableBox!.y);
  expect(problems()).toEqual([]);
});

test('opens the intent detail from a row link, with the pointer and with Enter (AC1.1.4)', async ({
  page,
}) => {
  const problems = watchProblems(page);
  await page.goto(SPACE_PATH);
  const rows = await rowsOf(page);
  await rows.filter({ hasText: GATE_LABEL }).getByTestId('anomaly-link').click();
  await expect(page).toHaveURL(/\/intents\/.+\?tab=timeline&stage=requirements-analysis$/);
  await page.goBack();
  const again = await rowsOf(page);
  await again.filter({ hasText: GATE_LABEL }).getByTestId('anomaly-link').focus();
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL(/\/intents\/.+\?tab=timeline&stage=requirements-analysis$/);
  expect(problems()).toEqual([]);
});

test('shows the gate with the sample card at the top of the summary tab (AC1.3.1)', async ({
  page,
}) => {
  const problems = watchProblems(page);
  await page.goto(INTENT_PATH);
  const rows = await rowsOf(page);
  await expect(rows.filter({ hasText: GATE_LABEL })).toHaveCount(1);
  // U36: the intent has a fixed sample, so [브리핑 만들기] shows instead of the enable link.
  await expect(page.getByTestId('briefing-create')).toBeVisible();
  const slotBox = await page.getByTestId('anomaly-slot').boundingBox();
  const numbersBox = await page.getByTestId('u4-summary').boundingBox();
  expect(slotBox!.y).toBeLessThan(numbersBox!.y);
  expect(problems()).toEqual([]);
});

test('shows the organization count under the lead sentence on the dashboard (BR326.1)', async ({
  page,
}) => {
  const problems = watchProblems(page);
  await page.goto('/');
  const text = page.getByTestId('anomaly-count-text');
  await expect(text).toHaveText(/^특이점 \d+건 · 높음 \d+/, { timeout: 15_000 });
  await expect(page.getByTestId('anomaly-count').getByRole('link')).toHaveAttribute(
    'href',
    '/explore',
  );
  // Right under the lead sentence, above the hero numbers.
  await expect(page.getByTestId('u10-lead')).toBeVisible();
  const lead = await page.getByTestId('u10-lead').boundingBox();
  const count = await page.getByTestId('anomaly-count').boundingBox();
  const hero = await page.getByTestId('slot-dashboard.hero').boundingBox();
  expect(count!.y).toBeGreaterThan(lead!.y);
  expect(count!.y).toBeLessThan(hero!.y);
  expect(problems()).toEqual([]);
});

test('follows the language: English wording on the team detail and the dashboard', async ({
  page,
  request,
}) => {
  await reset(request, 'light', 'en');
  const problems = watchProblems(page);
  await page.goto(SPACE_PATH);
  const rows = await rowsOf(page);
  await expect(rows.filter({ hasText: GATE_LABEL }).getByTestId('anomaly-kind')).toHaveText(
    'Decision pending',
  );
  await expect(
    page.getByTestId('anomaly-slot').getByRole('heading', { name: 'Anomalies' }),
  ).toBeVisible();
  await expect(page.getByTestId('briefing-create')).toHaveText('Create briefing');
  await page.goto('/');
  await expect(page.getByTestId('anomaly-count-text')).toHaveText(/^Anomalies \d+ · high \d+/, {
    timeout: 15_000,
  });
  expect(problems()).toEqual([]);
});

// U36 (BR369.6, infrastructure-specification.md section 4): the enable link shows where briefings
// are off in the real-mode sense - on the second server (4782) after resetFakeBriefing. The three
// enable-link assertions of the first server's tests above moved here (same targets and texts).
test.describe('enable link where briefings are off (4782 simulation)', () => {
  test.use({ baseURL: BRIEFING_ORIGIN });
  const briefingHeaders = { origin: BRIEFING_ORIGIN };
  const settingsOf = (request: APIRequestContext, language: 'ko' | 'en') =>
    request.put('/api/v1/settings', {
      headers: briefingHeaders,
      data: { dataMode: 'demo', language, theme: 'light', autoIntervalMinutes: 5 },
    });
  test.beforeEach(async ({ request }) => {
    await settingsOf(request, 'ko');
    await resetFakeBriefing(request);
  });
  test.afterEach(async ({ request }) => settingsOf(request, 'ko'));

  test('links the team detail and the summary tab to the settings, in ko and en (BR326.2)', async ({
    page,
    request,
  }) => {
    const problems = watchProblems(page);
    await page.goto(SPACE_PATH);
    await expect(page.getByTestId('anomaly-enable-link')).toHaveAttribute(
      'href',
      '/settings#briefing',
      { timeout: 15_000 },
    );
    await page.goto(INTENT_PATH);
    await expect(page.getByTestId('anomaly-enable-link')).toBeVisible({ timeout: 15_000 });
    await settingsOf(request, 'en');
    await page.goto(SPACE_PATH);
    await expect(page.getByTestId('anomaly-enable-link')).toHaveText(
      'Turn on briefings in settings',
      { timeout: 15_000 },
    );
    expect(problems()).toEqual([]);
  });
});

for (const theme of ['light', 'dark'] as const) {
  test(`finds no axe violation of any impact on the three screens, ${theme} (NFR3.321)`, async ({
    page,
    request,
  }) => {
    await reset(request, theme);
    const problems = watchProblems(page);
    const found: string[] = [];
    await page.goto(SPACE_PATH);
    await rowsOf(page);
    found.push(...(await axeViolations(page, `team detail ${theme}`)));
    await page.goto(INTENT_PATH);
    await rowsOf(page);
    found.push(...(await axeViolations(page, `summary tab ${theme}`)));
    await page.goto('/');
    await expect(page.getByTestId('anomaly-count-text')).toHaveText(/\d+/, { timeout: 15_000 });
    found.push(...(await axeViolations(page, `dashboard ${theme}`)));
    expect(found).toEqual([]);
    expect(problems()).toEqual([]);
  });
}
