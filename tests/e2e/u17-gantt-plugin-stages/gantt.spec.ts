// U17 end to end (BR129.1-BR129.2, BR130.1-BR130.4, BR130.6; AC6.1.1, AC6.2.1, AC6.2.2,
// AC8.1.1, AC8.1.2, AC13.1.3; NFR3.171, NFR3.172): on the sample studio intent 261103-prd-pilot
// the timeline tab groups its rows under one head per phase, draws the plugin stage that ran
// (prd-doc-generate) with the ⬢ badge and the planned one (prd-doc-review) as a row with no bar,
// keeps each row to one line, folds a group by click and by keyboard, folds every group with
// [모두 접기], and has no axe finding of any impact in light and dark over {every group open,
// one group folded, every group folded}. The sample records are not changed by any of this.
import { expect, test, type APIRequestContext, type Page } from '@playwright/test';
import { E2E_PORT } from '../../../playwright.config.ts';
import { axeViolations } from '../helpers/axe.ts';
import { watchCsp } from '../helpers/csp.ts';

const ORIGIN = `http://127.0.0.1:${E2E_PORT}`;
const headers = { origin: ORIGIN };
const PRD_PILOT = 'github.com/demo-platform/studio/default/261103-prd-pilot';
const TIMELINE = `/intents/${encodeURIComponent(PRD_PILOT)}?tab=timeline`;

async function settings(request: APIRequestContext, theme: 'light' | 'dark') {
  await request.put('/api/v1/settings', {
    headers,
    data: { dataMode: 'demo', language: 'ko', theme, autoIntervalMinutes: 5 },
  });
  await expect
    .poll(
      async () =>
        ((await (await request.get('/api/v1/status')).json()) as { meta: { dataMode: string } })
          .meta.dataMode,
      { timeout: 15_000 },
    )
    .toBe('demo');
}

const heads = (page: Page) => page.getByTestId('u4-gantt-group-head');
const toggles = (page: Page) => page.getByTestId('u4-gantt-group-toggle');
const rowHeads = (page: Page) => page.getByTestId('u4-gantt-row-head');
const rowOf = (page: Page, stage: string) => rowHeads(page).filter({ hasText: stage });

async function openTimeline(page: Page) {
  await page.goto(TIMELINE);
  await expect(page.getByTestId('u4-timeline')).toBeVisible();
  await expect(heads(page).first()).toBeVisible();
}

test('groups the sample rows by phase and marks the plugin stages (AC6.1.1, AC8.1.1, AC13.1.3)', async ({
  page,
  request,
}) => {
  await settings(request, 'light');
  await openTimeline(page);
  // The sample state file has runs in four phases; initialization has none, so it is not drawn.
  await expect(heads(page)).toHaveCount(4);
  await expect(toggles(page)).toHaveText([
    /아이디어 \(1\)/,
    /인셉션 \(1\)/,
    /구축 \(2\)/,
    /운영 \(2\)/,
  ]);
  // The plugin stage that ran: ⬢ + the words, and its bar is drawn as before (AC6.2.1).
  const generate = rowOf(page, 'prd-doc-generate');
  await expect(generate.getByTestId('plugin-stage-badge-text')).toHaveText(
    'prd-doc 플러그인이 추가한 단계',
  );
  await expect(generate.getByTestId('plugin-stage-badge-icon')).toHaveText('⬢');
  await expect(
    page.locator('[data-testid="u4-gantt-bar"][data-stage="prd-doc-generate"]'),
  ).toHaveCount(1);
  // The planned plugin stage: a row with the same badge, the word 예정 and no bar (AC6.2.2).
  const review = rowOf(page, 'prd-doc-review');
  await expect(review.getByTestId('u4-gantt-planned')).toHaveText('예정');
  await expect(review.getByTestId('plugin-stage-badge-text')).toHaveText(
    'prd-doc 플러그인이 추가한 단계',
  );
  await expect(
    page.locator('[data-testid="u4-gantt-bar"][data-stage="prd-doc-review"]'),
  ).toHaveCount(0);
  // One-line rows: the per-row phase chip is gone everywhere (BR130.4).
  await expect(page.getByTestId('u4-gantt-phase')).toHaveCount(0);
  await expect(rowOf(page, 'intent-capture')).toHaveText('intent-capture');
  // An ordinary stage of the same phase group carries no badge (AC6.2.4).
  await expect(rowOf(page, 'qa-pack-smoke-check').getByTestId('plugin-stage-badge')).toHaveCount(0);
});

test('folds a group by click and by keyboard, and every group with [모두 접기] (AC8.1.2)', async ({
  page,
  request,
}) => {
  await settings(request, 'light');
  await openTimeline(page);
  const operation = toggles(page).nth(3);
  const axis = await page.getByTestId('u4-gantt-list').locator('xpath=..').innerText();
  await operation.click();
  await expect(operation).toHaveAttribute('aria-expanded', 'false');
  await expect(rowOf(page, 'prd-doc-generate')).toHaveCount(0);
  await expect(operation).toContainText('경과');
  // Folding never moves the time axis (review R-3).
  expect(await page.getByTestId('u4-gantt-list').locator('xpath=..').innerText()).toContain(
    axis.split('\n')[0]!,
  );
  // The keyboard works the head: Enter opens it again, Space folds it.
  await operation.focus();
  await page.keyboard.press('Enter');
  await expect(operation).toHaveAttribute('aria-expanded', 'true');
  await page.keyboard.press(' ');
  await expect(operation).toHaveAttribute('aria-expanded', 'false');
  await page.keyboard.press('Enter');
  await expect(rowOf(page, 'prd-doc-review')).toHaveCount(1);
  // [모두 접기] folds every group and its label flips.
  const all = page.getByTestId('u4-gantt-fold-all');
  await all.click();
  await expect(rowHeads(page)).toHaveCount(0);
  await expect(page.getByTestId('u4-gantt-bar')).toHaveCount(0);
  await expect(all).toContainText('모두 펼치기');
  await all.click();
  await expect(all).toContainText('모두 접기');
  await expect(rowHeads(page).first()).toBeVisible();
});

async function axeFoldStates(
  page: Page,
  request: APIRequestContext,
  theme: 'light' | 'dark',
): Promise<void> {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const violations = await watchCsp(page);
  const findings: string[] = [];
  await settings(request, theme);
  await page.goto(TIMELINE);
  if (theme === 'dark') await expect(page.locator('body.awsui-dark-mode')).toHaveCount(1);
  await expect(heads(page).first()).toBeVisible();
  findings.push(...(await axeViolations(page, `${theme} every group open`)));
  await toggles(page).nth(3).click();
  await expect(toggles(page).nth(3)).toHaveAttribute('aria-expanded', 'false');
  findings.push(...(await axeViolations(page, `${theme} one group folded`)));
  await page.getByTestId('u4-gantt-fold-all').click();
  await expect(rowHeads(page)).toHaveCount(0);
  findings.push(...(await axeViolations(page, `${theme} every group folded`)));
  expect(findings).toEqual([]);
  expect(await violations()).toEqual([]);
}

for (const theme of ['light', 'dark'] as const) {
  test(`has no axe finding of any impact over the three fold states in ${theme} (NFR3.171)`, async ({
    page,
    request,
  }) => axeFoldStates(page, request, theme));
}
