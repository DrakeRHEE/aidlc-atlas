// U35 end to end (BR357.1-BR357.3, BR355.1, BR356.1; AC3.5.1, AC4.3.1, AC4.3.4; NFR3.351) in the
// real Chromium build (console errors are watched, the U14 / U21 precedent). Nothing outside is
// called: the settings answers are made up with page.route (the real routes are unit-tested), and
// the briefing card comes from the second e2e server's test-only fake (4782), changed with
// page.route where a real model, a cost or a failure is needed.
//   1. the settings screen's briefing part in real mode: three fields, `default` refused with its
//      wording, a save that says so, and no axe violation of any impact in light and dark;
//   2. the card head: `fake · 비용 모름` from the fake, then a model name and an estimated cost;
//   3. the credentials guide's link opens the settings screen.
import { expect, test, type APIRequestContext, type Page } from '@playwright/test';
import { E2E_BRIEFING_PORT } from '../../../playwright.config.ts';
import { axeViolations } from '../helpers/axe.ts';
import { enableFakeBriefing, resetFakeBriefing } from '../helpers/briefing.ts';
import { watchProblems } from '../helpers/problems.ts';

test.use({ channel: 'chromium' });

const SETTINGS_API = '/api/v1/briefings/settings';
const META = { dataMode: 'real', snapshotId: 's', readAt: '2026-11-17T00:00:00.000Z' };
const META_FULL = { ...META, partial: false, failedSources: [] };
const SAVED = {
  sampleMode: false,
  profileName: 'atlas-e2e',
  region: 'us-east-1',
  modelId: 'global.anthropic.claude-opus-5-5',
};

async function reset(
  request: APIRequestContext,
  theme: 'light' | 'dark' = 'light',
  origin?: string,
): Promise<void> {
  await request.put(`${origin ?? ''}/api/v1/settings`, {
    headers: { origin: origin ?? 'http://127.0.0.1:4781' },
    data: { dataMode: 'demo', language: 'ko', theme, autoIntervalMinutes: 5 },
  });
}

/** Made-up C53 answers: GET the saved view; PUT refuses `default`, otherwise saves. */
async function fakeSettings(page: Page): Promise<{ puts: unknown[] }> {
  const puts: unknown[] = [];
  let saved = { ...SAVED };
  await page.route(
    (url) => url.pathname === SETTINGS_API,
    async (route) => {
      if (route.request().method() === 'GET') {
        await route.fulfill({ status: 200, json: { data: saved, meta: META_FULL } });
        return;
      }
      const body = route.request().postDataJSON() as Record<string, string>;
      puts.push(body);
      if (body.profileName?.trim() === 'default') {
        await route.fulfill({
          status: 400,
          json: {
            error: {
              code: 'INVALID_INPUT',
              message: 'invalid input',
              details: { fields: [{ field: 'profileName', reason: 'invalid' }] },
            },
          },
        });
        return;
      }
      saved = { ...saved, ...body };
      await route.fulfill({ status: 200, json: { data: saved, meta: META_FULL } });
    },
  );
  return { puts };
}

test.describe('settings briefing part (BR357.3)', () => {
  test.beforeEach(async ({ request }) => reset(request));
  test.afterEach(async ({ request }) => reset(request));

  test('shows three fields, refuses default with its wording and saves (AC4.3.1)', async ({
    page,
  }) => {
    const { puts } = await fakeSettings(page);
    const problems = watchProblems(page);
    await page.goto('/settings');
    const part = page.getByTestId('briefing-settings');
    await expect(part.getByTestId('briefing-settings-form')).toBeVisible({ timeout: 15_000 });
    await expect(part.getByRole('heading', { name: '브리핑' })).toBeVisible();
    // U36 (BR361.5): the switch and the limit came in. U42 (BR425.3): they are inside the one
    // form now - two switch radios, the three named fields and the limit; still no key field.
    await expect(part.getByTestId('briefing-settings-form').locator('input')).toHaveCount(6);
    await expect(part.getByLabel('프로필 이름')).toHaveValue('atlas-e2e');
    await part.getByLabel('프로필 이름').fill('default');
    await part.getByTestId('briefing-settings-save').click();
    await expect(part).toContainText('기본 프로필(default)은 쓰지 않습니다', { timeout: 10_000 });
    await part.getByLabel('프로필 이름').fill('atlas-briefing');
    await part.getByTestId('briefing-settings-save').click();
    await expect(part.getByTestId('briefing-settings-saved')).toHaveText('저장했습니다');
    const sent = { region: SAVED.region, modelId: SAVED.modelId };
    expect(puts).toEqual([
      { profileName: 'default', ...sent },
      { profileName: 'atlas-briefing', ...sent },
    ]);
    // The one 400 is the refusal this test provoked on purpose (its answer and the browser's
    // console line for it); nothing else.
    const provoked = (p: string) =>
      p.includes(SETTINGS_API) &&
      (p.startsWith('response 400: ') || (p.startsWith('console: ') && p.includes('400')));
    expect(problems().filter((p) => !provoked(p))).toEqual([]);
    expect(problems().filter(provoked)).toHaveLength(2);
  });

  for (const theme of ['light', 'dark'] as const) {
    test(`finds no axe violation of any impact on the briefing part, ${theme}`, async ({
      page,
      request,
    }) => {
      await reset(request, theme);
      await fakeSettings(page);
      const problems = watchProblems(page);
      await page.goto('/settings');
      const part = page.getByTestId('briefing-settings');
      await expect(part.getByTestId('briefing-settings-form')).toBeVisible({ timeout: 15_000 });
      await part.scrollIntoViewIfNeeded();
      expect(await axeViolations(page, `settings briefing ${theme}`)).toEqual([]);
      expect(problems()).toEqual([]);
    });
  }
});

test.describe('briefing card head and credentials link (BR357.1, BR357.2)', () => {
  const ORIGIN = `http://127.0.0.1:${E2E_BRIEFING_PORT}`;
  const ORDERS = 'github.com/demo-platform/orders/default';
  const SPACE_PATH = `/spaces/${encodeURIComponent(ORDERS)}`;
  test.use({ baseURL: ORIGIN });
  // U36 (BR368.8, infrastructure-specification.md section 4): the simulation starts off, so each
  // test switches it on and off again; [브리핑 만들기] goes through the preview modal's [보내기].
  test.beforeEach(async ({ request }) => {
    await reset(request, 'light', ORIGIN);
    await enableFakeBriefing(request, { periodLimit: 200 });
  });
  test.afterEach(async ({ request }) => {
    await reset(request, 'light', ORIGIN);
    await resetFakeBriefing(request);
  });

  /** The team detail's card in the done state (made by the fake when it is not there yet). */
  async function doneCard(page: Page) {
    await page.goto(SPACE_PATH);
    const card = page.getByTestId('briefing-card');
    await expect(card).toBeVisible({ timeout: 15_000 });
    if ((await card.getAttribute('data-state')) === 'ready') {
      await page.getByTestId('briefing-create').click();
      await page.getByTestId('briefing-preview-send').click();
    }
    await expect(card).toHaveAttribute('data-state', 'done', { timeout: 15_000 });
    return card;
  }

  test('shows fake with an unknown cost, then a model name and an estimated cost (AC3.5.1)', async ({
    page,
  }) => {
    const problems = watchProblems(page);
    const card = await doneCard(page);
    await expect(card.getByTestId('briefing-meta')).toHaveText(/ · fake · 비용 모름$/);
    await page.route('**/api/v1/briefings?*', async (route) => {
      const res = await route.fetch();
      const body = (await res.json()) as { data: { briefing?: Record<string, unknown> } };
      const briefing = {
        ...body.data.briefing,
        model: 'global.anthropic.claude-opus-5-5',
        estimatedCostCents: 15,
      };
      await route.fulfill({ response: res, json: { ...body, data: { ...body.data, briefing } } });
    });
    await page.reload();
    await expect(page.getByTestId('briefing-meta')).toHaveText(
      / · Claude Opus 5\.5 · \$0\.15 \(추정\)$/,
      { timeout: 15_000 },
    );
    expect(problems()).toEqual([]);
  });

  for (const theme of ['light', 'dark'] as const) {
    test(`opens the settings screen from the credentials guide, no axe violation, ${theme} (AC4.3.4)`, async ({
      page,
      request,
    }) => {
      await reset(request, theme, ORIGIN);
      await page.route('**/api/v1/briefings?*', async (route) => {
        const res = await route.fetch();
        const body = (await res.json()) as { data: Record<string, unknown> };
        const data = { ...body.data, state: 'failed', outcome: { code: 'credentials' } };
        delete (data as { briefing?: unknown }).briefing;
        await route.fulfill({ response: res, json: { ...body, data } });
      });
      const problems = watchProblems(page);
      await page.goto(SPACE_PATH);
      const guide = page.getByTestId('briefing-guide-credentials');
      await expect(guide).toBeVisible({ timeout: 15_000 });
      await expect(guide).toContainText('설정에서 프로필 이름을 확인하세요.');
      expect(await axeViolations(page, `credentials guide ${theme}`)).toEqual([]);
      // The link is reached with the keyboard (NFR3.351) and opens the settings screen.
      await guide.getByTestId('briefing-settings-link').focus();
      await page.keyboard.press('Enter');
      await expect(page).toHaveURL(/\/settings$/);
      await expect(page.getByTestId('briefing-settings')).toBeVisible({ timeout: 15_000 });
      expect(problems()).toEqual([]);
    });
  }
});
