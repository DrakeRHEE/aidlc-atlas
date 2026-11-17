// U43 end to end (AC10.1.1-AC10.1.3, AC11.1.1, AC11.1.3; BR435, BR437; NFR3.431, NFR3.432) on
// the sample records: the dashboard's last container "팀 상황" draws one card per space in the
// order of GET /api/v1/anomalies/spaces, a card's name link opens that team's detail with its
// anomaly list, the space without anomalies shows the positive line; a hero card's explanation
// button opens with the keyboard, shows the glossary line, closes with Esc back to the button
// and opens again without "불러오는 중"; axe finds nothing of any impact with the cards and with
// an open explanation, in light and dark. No console error, page error or 4xx/5xx answer; the
// real Chromium build runs this file (the U14 / U21 precedent).
import { expect, test, type APIRequestContext, type Page } from '@playwright/test';
import { E2E_PORT } from '../../../playwright.config.ts';
import { axeViolations } from '../helpers/axe.ts';
import { watchProblems } from '../helpers/problems.ts';

test.use({ channel: 'chromium' });

const headers = { origin: `http://127.0.0.1:${E2E_PORT}` };

async function reset(request: APIRequestContext, theme: 'light' | 'dark' = 'light'): Promise<void> {
  await request.put('/api/v1/settings', {
    headers,
    data: { dataMode: 'demo', language: 'ko', theme, autoIntervalMinutes: 5 },
  });
}
test.beforeEach(async ({ request }) => reset(request));
test.afterEach(async ({ request }) => reset(request));

/** The team status cards, once drawn. */
async function cardsOf(page: Page) {
  const place = page.getByTestId('team-status');
  await expect(place.getByTestId('team-status-card').first()).toBeVisible({ timeout: 15_000 });
  return place.getByTestId('team-status-card');
}

/** The first hero card's explanation button, once the hero has data. */
async function heroButton(page: Page) {
  await expect(page.getByTestId('hero')).toHaveAttribute('data-phase', 'ready', {
    timeout: 15_000,
  });
  return page.getByTestId('hero-metric-card').first().getByTestId('glossary-trigger');
}

test('shows every team as a card in the answer order, last on the dashboard (AC10.1.1, AC10.1.3)', async ({
  page,
  request,
}) => {
  const problems = watchProblems(page);
  const answer = await request.get('/api/v1/anomalies/spaces');
  expect(answer.headers()['cache-control']).toBe('no-store');
  const items = ((await answer.json()) as { data: { items: Array<Record<string, unknown>> } }).data
    .items;
  expect(items.length).toBeGreaterThanOrEqual(2);
  await page.goto('/');
  const cards = await cardsOf(page);
  await expect(cards).toHaveCount(items.length);
  const drawn = await cards.evaluateAll((nodes) => nodes.map((n) => n.getAttribute('data-space')));
  expect(drawn).toEqual(items.map((i) => i.spaceKey));
  await expect(
    page.getByTestId('team-status').getByRole('heading', { level: 2, name: '팀 상황' }),
  ).toBeVisible();
  await expect(cards.first().getByTestId('team-status-counts')).toHaveText(
    /^진행 중 \d+ · 완료 \d+ · 막힘 \d+$/,
  );
  // The space without anomalies says the positive line (sandbox/experiments of the demo).
  const calm = items.findIndex((i) => i.top === null);
  expect(calm).toBeGreaterThanOrEqual(0);
  await expect(cards.nth(calm).getByTestId('team-status-none')).toHaveText(
    '눈에 띄는 특이점이 없습니다',
  );
  // Last on the dashboard: below the organization row.
  const orgs = await page.getByTestId('dashboard-row-orgs').boundingBox();
  const place = await page.getByTestId('slot-dashboard.team-status').boundingBox();
  expect(place!.y).toBeGreaterThan(orgs!.y + orgs!.height - 1);
  expect(problems()).toEqual([]);
});

test('opens the team detail from a card name, with its anomaly list (AC10.1.2)', async ({
  page,
}) => {
  const problems = watchProblems(page);
  await page.goto('/');
  const cards = await cardsOf(page);
  const card = cards.filter({ has: page.getByTestId('team-status-severity') }).first();
  const key = await card.getAttribute('data-space');
  await card.getByTestId('team-status-link').click();
  await expect(page).toHaveURL(`/spaces/${encodeURIComponent(key!)}`);
  await expect(page.getByTestId('anomaly-slot').getByTestId('anomaly-row').first()).toBeVisible({
    timeout: 15_000,
  });
  expect(problems()).toEqual([]);
});

test('opens a hero explanation with the keyboard, closes it with Esc and reopens at once (AC11.1.1, NFR3.432)', async ({
  page,
}) => {
  const problems = watchProblems(page);
  await page.goto('/');
  const button = await heroButton(page);
  await expect(button).toHaveAttribute('aria-label', '사람 차례 풀이');
  await button.focus();
  await page.keyboard.press('Enter');
  const text = page.getByTestId('glossary-text');
  await expect(text).toHaveText('전체 경과 시간 가운데 사람의 승인·답을 기다린 시간의 몫입니다.');
  await page.keyboard.press('Escape');
  await expect(text).toBeHidden();
  await expect(button).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.getByTestId('glossary-loading')).toHaveCount(0);
  await expect(text).toBeVisible();
  // The hero frame keeps its fixed 136px with the button in its label line and the content fits
  // (the U38 measurement, taken with the explanation closed).
  await page.keyboard.press('Escape');
  const frame = await page.evaluate(() => {
    const el = document.querySelector('[data-testid="hero-metric-card"] .atlas-metric')!;
    return {
      height: el.getBoundingClientRect().height,
      overflow: el.scrollHeight - el.clientHeight,
    };
  });
  expect(frame.height).toBeLessThanOrEqual(136);
  expect(frame.overflow).toBeLessThanOrEqual(0);
  expect(problems()).toEqual([]);
});

for (const theme of ['light', 'dark'] as const) {
  test(`finds no axe violation of any impact with the cards and an open explanation, ${theme} (NFR3.431, NFR3.432)`, async ({
    page,
    request,
  }) => {
    await reset(request, theme);
    const problems = watchProblems(page);
    const found: string[] = [];
    await page.goto('/');
    await cardsOf(page);
    found.push(...(await axeViolations(page, `team status ${theme}`)));
    const button = await heroButton(page);
    await button.click();
    await expect(page.getByTestId('glossary-text')).toBeVisible();
    found.push(...(await axeViolations(page, `explanation ${theme}`)));
    expect(found).toEqual([]);
    expect(problems()).toEqual([]);
  });
}
