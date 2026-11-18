// U33 end to end (AC3.1.1, AC3.1.2, AC3.1.4; BR335.1, BR337.2, BR339.1-BR339.3; NFR3.331) on the
// second e2e server (4782): sample records with the test-only fake briefing switch, so the
// deterministic fake port answers - nothing outside is called. On the orders team detail
// [브리핑 만들기] gives a card with a verdict badge, sentences and "fake" as the model; keeping the
// summary tab open without pressing anything leaves it ready; [근거] opens and closes with the
// keyboard; the wording follows the language; axe finds nothing of any impact on the ready,
// generating and done cards in light and dark. No console error, page error or 4xx/5xx answer;
// the real Chromium build runs this file (the U14 / U21 precedent). Only this spec talks to 4782.
import { expect, test, type APIRequestContext, type Page } from '@playwright/test';
import { E2E_BRIEFING_PORT } from '../../../playwright.config.ts';
import { axeViolations } from '../helpers/axe.ts';
import { enableFakeBriefing, resetFakeBriefing } from '../helpers/briefing.ts';
import { watchProblems } from '../helpers/problems.ts';

const ORIGIN = `http://127.0.0.1:${E2E_BRIEFING_PORT}`;
test.use({ channel: 'chromium', baseURL: ORIGIN });

const headers = { origin: ORIGIN };
const ORDERS = 'github.com/demo-platform/orders/default';
const CHECKOUT = `${ORDERS}/261015-checkout-redesign`;
const SPACE_PATH = `/spaces/${encodeURIComponent(ORDERS)}`;
const INTENT_PATH = `/intents/${encodeURIComponent(CHECKOUT)}`;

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
// U36 (BR368.8, infrastructure-specification.md section 4): the second server's simulation starts
// off, so each test switches it on (limit 200) and off again; [브리핑 만들기] opens the preview
// modal first, whose [보내기] the helpers below press (a changed first step, same assertions).
test.beforeEach(async ({ request }) => {
  await reset(request);
  await enableFakeBriefing(request, { periodLimit: 200 });
});
test.afterEach(async ({ request }) => {
  await reset(request);
  await resetFakeBriefing(request);
});

/** U36 (BR369.7): [브리핑 만들기] -> the preview modal -> [보내기]. */
async function createAndSend(page: Page): Promise<void> {
  await page.getByTestId('briefing-create').click();
  await page.getByTestId('briefing-preview-send').click();
}

async function stateOf(request: APIRequestContext, query: string): Promise<string> {
  const res = await request.get(`/api/v1/briefings?${query}`);
  expect(res.status()).toBe(200);
  return ((await res.json()) as { data: { state: string } }).data.state;
}

/** Makes the team briefing (ko) when it is not there yet, and waits for the done card. */
async function teamBriefing(page: Page) {
  await page.goto(SPACE_PATH);
  const card = page.getByTestId('briefing-card');
  await expect(card).toBeVisible({ timeout: 15_000 });
  if ((await card.getAttribute('data-state')) === 'ready') await createAndSend(page);
  await expect(card).toHaveAttribute('data-state', 'done', { timeout: 15_000 });
  return card;
}

test('makes a briefing on the team detail and shows the card with fake as the model (AC3.1.1)', async ({
  page,
}) => {
  const problems = watchProblems(page);
  const card = await teamBriefing(page);
  await expect(card.getByTestId('briefing-verdict')).toBeVisible();
  // U35 (BR357.1): the head adds the cost; the fake model has none ("비용 모름").
  await expect(card.getByTestId('briefing-meta')).toHaveText(/ · fake · 비용 모름$/);
  await expect(card.getByTestId('briefing-ai-badge')).toHaveText('AI 생성');
  expect(await card.getByTestId('briefing-sentence').count()).toBeGreaterThanOrEqual(4);
  // The anomaly list gave its place to the card.
  await expect(page.getByTestId('briefing-slot').getByTestId('anomaly-slot')).toHaveCount(0);
  expect(problems()).toEqual([]);
});

test('keeps the summary tab ready while it is only left open (AC3.1.2, BR335.1)', async ({
  page,
  request,
}) => {
  const problems = watchProblems(page);
  await page.goto(INTENT_PATH);
  await expect(page.getByTestId('briefing-create')).toBeVisible({ timeout: 15_000 });
  await page.waitForTimeout(2_500);
  await expect(page.getByTestId('briefing-card')).toHaveAttribute('data-state', 'ready');
  expect(await stateOf(request, `intentKey=${encodeURIComponent(CHECKOUT)}&lang=ko`)).toBe('ready');
  expect(problems()).toEqual([]);
});

test('opens and closes the evidence of a sentence with the keyboard (NFR3.331)', async ({
  page,
}) => {
  const problems = watchProblems(page);
  const card = await teamBriefing(page);
  const toggle = card.getByTestId('briefing-evidence-toggle').first();
  await expect(toggle).toHaveAttribute('aria-expanded', 'false');
  await toggle.focus();
  await page.keyboard.press('Enter');
  await expect(toggle).toHaveAttribute('aria-expanded', 'true');
  await expect(card.getByTestId('briefing-evidence-row').first()).toBeVisible();
  await page.keyboard.press('Space');
  await expect(toggle).toHaveAttribute('aria-expanded', 'false');
  await expect(card.getByTestId('briefing-evidence-row')).toHaveCount(0);
  expect(problems()).toEqual([]);
});

test('follows the language: an English briefing with English wording', async ({
  page,
  request,
}) => {
  await reset(request, 'light', 'en');
  const problems = watchProblems(page);
  await page.goto(SPACE_PATH);
  const card = page.getByTestId('briefing-card');
  await expect(card).toBeVisible({ timeout: 15_000 });
  await expect(card.getByRole('heading', { name: 'Situation briefing' })).toBeVisible();
  if ((await card.getAttribute('data-state')) === 'ready') {
    await expect(page.getByTestId('briefing-create')).toHaveText('Create briefing');
    await createAndSend(page);
  }
  await expect(card).toHaveAttribute('data-state', 'done', { timeout: 15_000 });
  await expect(card.getByTestId('briefing-sentence-text').first()).toHaveText(/^Summary/);
  expect(problems()).toEqual([]);
});

for (const theme of ['light', 'dark'] as const) {
  test(`finds no axe violation of any impact on the ready, generating and done cards, ${theme}`, async ({
    page,
    request,
  }) => {
    await reset(request, theme);
    const problems = watchProblems(page);
    const found: string[] = [];
    // Ready: the summary tab's briefing is never made by this file.
    await page.goto(INTENT_PATH);
    await expect(page.getByTestId('briefing-create')).toBeVisible({ timeout: 15_000 });
    found.push(...(await axeViolations(page, `ready ${theme}`)));
    // Generating: the state answer is held at generating (a made-up answer of the same shape).
    await page.route('**/api/v1/briefings?*', async (route) => {
      const res = await route.fetch();
      const body = (await res.json()) as { data: Record<string, unknown> };
      await route.fulfill({
        response: res,
        json: { ...body, data: { ...body.data, state: 'generating', regenerateAllowed: false } },
      });
    });
    await page.reload();
    await expect(page.getByTestId('briefing-generating')).toBeVisible({ timeout: 15_000 });
    found.push(...(await axeViolations(page, `generating ${theme}`)));
    await page.unroute('**/api/v1/briefings?*');
    // Done: the team briefing, with one evidence list open.
    const card = await teamBriefing(page);
    await card.getByTestId('briefing-evidence-toggle').first().click();
    found.push(...(await axeViolations(page, `done ${theme}`)));
    expect(found).toEqual([]);
    expect(problems()).toEqual([]);
  });
}
