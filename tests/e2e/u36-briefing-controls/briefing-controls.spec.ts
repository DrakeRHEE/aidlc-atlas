// U36 end to end (BR361.5, BR363.3, BR364.3, BR368.1-BR368.7, BR369.8; NFR3.361-NFR3.363;
// reliability-design.md RD-5; infrastructure-specification.md section 4) in the real Chromium build
// (console errors are watched, the U14 / U21 precedent). Nothing goes outside: the second server
// (4782) simulates the real-mode controls over the fake port, the first one (4781) is sample mode.
//   1. simulation: the settings part off, with a limit of 0 refused, and in needs-renewal - axe;
//   2. simulation: the consent modal (from [다시 동의]) keeps the focus, Esc closes it and gives the
//      focus back, axe light and dark, then [동의하고 켜기];
//   3. simulation: limit 200, [브리핑 만들기] -> the preview modal (focus, Esc, axe) -> [보내기] ->
//      the result card, axe;
//   4. simulation: the limit set to the current count blocks another scope with the count warning;
//   5. sample mode: the chosen intent's fixed sample with no modal, its head line and an open
//      evidence list; an intent without a sample says so.
import { expect, test, type APIRequestContext, type Page } from '@playwright/test';
import { E2E_PORT } from '../../../playwright.config.ts';
import { axeViolations } from '../helpers/axe.ts';
import {
  BRIEFING_ORIGIN,
  E2E_PROFILE,
  enableFakeBriefing,
  resetFakeBriefing,
} from '../helpers/briefing.ts';
import { watchProblems } from '../helpers/problems.ts';

test.use({ channel: 'chromium' });
// Cloudscape fades a modal and an error text in; axe reads the final colours with no motion
// (the U34 spec's way).
test.beforeEach(async ({ page }) => page.emulateMedia({ reducedMotion: 'reduce' }));

type Theme = 'light' | 'dark';
const ORDERS = 'github.com/demo-platform/orders/default';
const PAYMENTS = 'github.com/demo-platform/orders/payments';
const CHECKOUT = `${ORDERS}/261015-checkout-redesign`;
const PRD_PILOT = 'github.com/demo-platform/studio/default/261103-prd-pilot';
const spacePath = (key: string) => `/spaces/${encodeURIComponent(key)}`;
const intentPath = (key: string) => `/intents/${encodeURIComponent(key)}`;
const SINGLE = 'anthropic.claude-opus-5-5';

async function look(request: APIRequestContext, origin: string, theme: Theme = 'light') {
  const res = await request.put(`${origin}/api/v1/settings`, {
    headers: { origin },
    data: { dataMode: 'demo', language: 'ko', theme, autoIntervalMinutes: 5 },
  });
  expect(res.status()).toBe(200);
}

async function openSettings(page: Page) {
  await page.goto('/settings');
  const part = page.getByTestId('briefing-settings');
  await expect(part.getByTestId('briefing-settings-switch')).toBeVisible({ timeout: 15_000 });
  await part.scrollIntoViewIfNeeded();
  return part;
}

/** needs-renewal: a consent of the default model, then another model saved while off. */
async function renewal(request: APIRequestContext) {
  await enableFakeBriefing(request, { periodLimit: 200 });
  await resetFakeBriefing(request);
  // U42 (cicd-pipeline.md section 2): the reset now empties the profile too, so the consent's
  // profile is put back here - the model stays the only difference.
  const res = await request.put(`${BRIEFING_ORIGIN}/api/v1/briefings/settings`, {
    headers: { origin: BRIEFING_ORIGIN },
    data: { profileName: E2E_PROFILE, modelId: SINGLE },
  });
  expect(res.status()).toBe(200);
}

test.describe('simulation (4782)', () => {
  test.use({ baseURL: BRIEFING_ORIGIN });
  test.beforeEach(async ({ request }) => {
    await look(request, BRIEFING_ORIGIN);
    await resetFakeBriefing(request);
  });
  test.afterEach(async ({ request }) => {
    await look(request, BRIEFING_ORIGIN);
    await resetFakeBriefing(request);
  });

  test('settings: off, a refused limit of 0 and needs-renewal have no axe violation (BR361.5)', async ({
    page,
    request,
  }) => {
    const problems = watchProblems(page);
    const found: string[] = [];
    const part = await openSettings(page);
    await expect(part.getByLabel('꺼짐')).toBeChecked();
    found.push(...(await axeViolations(page, 'settings off')));
    await part.getByLabel('기간 생성 횟수 상한').fill('0');
    // U42 (BR425.3): the container's one [저장] saves the limit ([상한 저장] is gone).
    await part.getByTestId('briefing-settings-save').click();
    await expect(part).toContainText('1 이상의 정수를 넣으세요.');
    found.push(...(await axeViolations(page, 'settings limit 0')));
    await renewal(request);
    await openSettings(page);
    await expect(page.getByTestId('briefing-settings-consent')).toHaveText('다시 동의 필요 — 모델');
    found.push(...(await axeViolations(page, 'settings needs-renewal')));
    expect(found).toEqual([]);
    expect(problems()).toEqual([]);
  });

  test('consent modal: focus inside, Esc gives it back, axe light and dark, then on (BR363.3)', async ({
    page,
    request,
  }) => {
    const problems = watchProblems(page);
    const found: string[] = [];
    await renewal(request);
    for (const theme of ['light', 'dark'] as const) {
      await look(request, BRIEFING_ORIGIN, theme);
      await openSettings(page);
      const renew = page.getByTestId('briefing-settings-renew');
      await renew.click();
      const modal = page.getByRole('dialog');
      await expect(modal.getByTestId('briefing-consent-rows')).toBeVisible({ timeout: 15_000 });
      await expect(modal.getByTestId('briefing-consent-region')).toHaveAttribute(
        'data-routing',
        'single',
      );
      found.push(...(await axeViolations(page, `consent modal ${theme}`)));
      await page.keyboard.press('Tab');
      expect(await modal.evaluate((m) => m.contains(document.activeElement))).toBe(true);
      await page.keyboard.press('Escape');
      await expect(modal.getByTestId('briefing-consent-rows')).toHaveCount(0);
      await expect(renew).toBeFocused();
    }
    await page.getByTestId('briefing-settings-renew').click();
    await page.getByTestId('briefing-consent-accept').click();
    await expect(page.getByTestId('briefing-settings-consent')).toHaveText(/^동의함 · /);
    await expect(page.getByLabel('켜짐 (바깥 모델로 보냄)')).toBeChecked();
    expect(found).toEqual([]);
    expect(problems()).toEqual([]);
  });

  test('preview modal: focus, Esc, axe, then [보내기] gives the result card (BR364.3)', async ({
    page,
    request,
  }) => {
    await enableFakeBriefing(request, { periodLimit: 200 });
    const problems = watchProblems(page);
    const found: string[] = [];
    await page.goto(intentPath(CHECKOUT));
    const card = page.getByTestId('briefing-card');
    // No earlier spec makes this intent's briefing on 4782 (U33 keeps its summary tab ready).
    await expect(card).toHaveAttribute('data-state', 'ready', { timeout: 15_000 });
    // Review R-06: one made-up 400-character label in the shown pack (the answer is changed in the
    // browser only), so the JSON has a line longer than the modal is wide.
    const LONG = `long-${'x'.repeat(400)}`;
    await page.route('**/api/v1/briefings/preview?*', async (route) => {
      const res = await route.fetch();
      const body = (await res.json()) as { data: { pack?: { scope: { label: string } } } };
      if (body.data.pack) body.data.pack.scope.label = LONG;
      await route.fulfill({ response: res, json: body });
    });
    const create = page.getByTestId('briefing-create');
    await create.click();
    const modal = page.getByRole('dialog');
    await expect(modal.getByTestId('briefing-preview-lead')).toBeVisible({ timeout: 15_000 });
    await page.keyboard.press('Escape');
    await expect(modal.getByTestId('briefing-preview-lead')).toHaveCount(0);
    await expect(create).toBeFocused();
    await create.click();
    await expect(modal.getByTestId('briefing-preview-lead')).toContainText('fake');
    await page.keyboard.press('Tab');
    expect(await modal.evaluate((m) => m.contains(document.activeElement))).toBe(true);
    found.push(...(await axeViolations(page, 'preview modal')));
    await modal.getByText('보낼 내용 전체(JSON)').click();
    const pack = modal.getByTestId('briefing-preview-pack');
    await expect(pack).toContainText(LONG);
    // The long line stays inside the modal: nothing of it is drawn past the dialog's right edge.
    const inside = await pack.evaluate((el) => {
      const dialog = el.closest('[role="dialog"]')!.getBoundingClientRect();
      let node: Element | null = el;
      while (node && node.scrollWidth <= node.clientWidth) node = node.parentElement;
      const clip = node?.getBoundingClientRect();
      return {
        page: document.documentElement.scrollWidth <= window.innerWidth,
        clipped: clip !== undefined && clip.right <= dialog.right + 1,
      };
    });
    expect(inside).toEqual({ page: true, clipped: true });
    found.push(...(await axeViolations(page, 'preview modal with the pack open')));
    await modal.getByTestId('briefing-preview-send').click();
    await expect(card).toHaveAttribute('data-state', 'done', { timeout: 15_000 });
    await expect(page.getByTestId('briefing-head')).toBeFocused();
    await expect(card.getByTestId('briefing-meta')).toContainText('fake');
    found.push(...(await axeViolations(page, 'result card')));
    expect(found).toEqual([]);
    expect(problems()).toEqual([]);
  });

  test('count warning: a limit at the current count blocks another scope (BR369.8)', async ({
    page,
    request,
  }) => {
    await enableFakeBriefing(request, { periodLimit: 200 });
    const state = await request.get(
      `/api/v1/briefings?spaceKey=${encodeURIComponent(PAYMENTS)}&lang=ko`,
    );
    const data = ((await state.json()) as { data: { usage?: { used: number } } }).data;
    // The earlier specs and the preview test above sent at least one call on this server run.
    const used = data.usage?.used ?? 0;
    expect(used).toBeGreaterThan(0);
    await enableFakeBriefing(request, { periodLimit: used });
    const problems = watchProblems(page);
    await page.goto(spacePath(PAYMENTS));
    const card = page.getByTestId('briefing-card');
    await expect(card).toHaveAttribute('data-state', 'ready', { timeout: 15_000 });
    await page.getByTestId('briefing-create').click();
    const warning = page.getByTestId('briefing-blocked');
    await expect(warning).toHaveAttribute('data-code', 'count-limit', { timeout: 15_000 });
    await expect(warning).toContainText(`이번 기간 생성 ${used}/${used}회를 모두 썼습니다.`);
    await expect(page.getByTestId('briefing-preview-lead')).toHaveCount(0);
    await expect(page.getByTestId('anomaly-slot')).toBeVisible();
    expect(await axeViolations(page, 'count warning')).toEqual([]);
    expect(problems()).toEqual([]);
  });
});

test.describe('sample mode (4781)', () => {
  test.use({ baseURL: `http://127.0.0.1:${E2E_PORT}` });
  test.beforeEach(async ({ request }) => look(request, `http://127.0.0.1:${E2E_PORT}`));

  test('shows the fixed sample without a modal and says when a scope has none (BR368.2, BR368.3)', async ({
    page,
  }) => {
    const problems = watchProblems(page);
    await page.goto(intentPath(CHECKOUT));
    const card = page.getByTestId('briefing-card');
    await expect(card).toHaveAttribute('data-sample', 'true', { timeout: 15_000 });
    await expect(card).toHaveAttribute('data-state', 'ready');
    await page.getByTestId('briefing-create').click();
    await expect(card).toHaveAttribute('data-state', 'done', { timeout: 15_000 });
    await expect(page.getByTestId('briefing-preview-lead')).toHaveCount(0);
    await expect(card.getByTestId('briefing-meta')).toHaveText('샘플 브리핑 · 바깥 호출 없음');
    await expect(card.getByTestId('briefing-dropped')).toHaveText('검증에서 버린 문장 0개');
    const toggle = card.getByTestId('briefing-evidence-toggle').first();
    await toggle.click();
    await expect(card.getByTestId('briefing-evidence-row').first()).toBeVisible();
    await page.goto(intentPath(PRD_PILOT));
    await expect(page.getByTestId('anomaly-no-sample')).toHaveText(
      '이 범위에는 샘플 브리핑이 없습니다',
      { timeout: 15_000 },
    );
    await expect(page.getByTestId('anomaly-enable-link')).toHaveCount(0);
    expect(problems()).toEqual([]);
  });
});
