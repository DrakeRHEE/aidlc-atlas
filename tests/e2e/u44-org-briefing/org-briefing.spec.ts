// U44 end to end (US3.8 AC3.8.1-AC3.8.3; BR446.1, BR446.3, BR446.4; NFR3.441, NFR2.443;
// infrastructure-specification.md section 3) in the real Chromium build (console errors, page
// errors and 4xx/5xx answers are watched, the U14 / U21 / U36 precedent). Nothing goes outside.
// The first server (4781, sample data) is READ ONLY here: [만들기] is never pressed on it, so the
// specs after this one find its dashboard as they always did (the org line in its 'make' state);
// the theme is changed by answering GET /settings in the page only. The second server (4782)
// simulates the real-mode controls over the fake port and is reset before and after each test.
//   1. 1440 px: the lead sentence, then the org line, then the anomaly count;
//   2. [브리핑 보기] opens the org card (a region with an h2 head - requester choice A, since an h3
//      under the page h1 broke axe heading-order) right under the line and closes it; axe at
//      zero findings of any impact, closed and open, light and dark;
//   3. '팀별 브리핑 보기' moves the focus to the team status head;
//   4. simulation off: the line is the team link only;
//   5. simulation on: open -> [만들기] -> the preview modal of '조직 전체' -> [보내기] -> the line
//      says '조직 브리핑: ...'; axe light and dark.
import { expect, test, type Page, type Route } from '@playwright/test';
import { axeViolations } from '../helpers/axe.ts';
import { BRIEFING_ORIGIN, enableFakeBriefing, resetFakeBriefing } from '../helpers/briefing.ts';
import { watchProblems } from '../helpers/problems.ts';

test.use({ channel: 'chromium' });
test.beforeEach(async ({ page }) => page.emulateMedia({ reducedMotion: 'reduce' }));

type Theme = 'light' | 'dark';

/** Answers GET /settings with the given theme in this page only (the server keeps its own). */
async function theme(page: Page, value: Theme): Promise<void> {
  await page.unroute((url) => url.pathname === '/api/v1/settings');
  await page.route(
    (url) => url.pathname === '/api/v1/settings',
    async (route: Route) => {
      if (route.request().method() !== 'GET') return route.continue();
      const body = (await (await route.fetch()).json()) as { data: Record<string, unknown> };
      return route.fulfill({ json: { ...body, data: { ...body.data, theme: value } } });
    },
  );
}

async function dashboard(page: Page): Promise<void> {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/');
  await expect(page.getByTestId('u10-lead')).toBeVisible({ timeout: 15_000 });
  await expect(page.getByTestId('org-briefing')).toBeVisible({ timeout: 15_000 });
  const count = page.getByTestId('anomaly-count-text');
  await expect(count).toHaveAttribute('data-state', /complete|partial/, { timeout: 15_000 });
}

test.describe('sample data (4781, read only)', () => {
  test('puts the org line between the lead sentence and the anomaly count at 1440 px (BR446.1)', async ({
    page,
  }) => {
    const problems = watchProblems(page);
    await dashboard(page);
    await expect(page.getByTestId('org-briefing-text')).toHaveText('조직 브리핑 만들기');
    await expect(page.getByTestId('org-briefing-teams')).toHaveText('팀별 브리핑 보기');
    const lead = (await page.getByTestId('u10-lead').boundingBox())!;
    const line = (await page.getByTestId('org-briefing').boundingBox())!;
    const count = (await page.getByTestId('anomaly-count').boundingBox())!;
    expect(lead.y < line.y && line.y < count.y).toBe(true);
    expect(problems()).toEqual([]);
  });

  for (const value of ['light', 'dark'] as const) {
    test(`opens and closes the org card under the line, axe 0 closed and open, ${value} (BR446.4)`, async ({
      page,
    }) => {
      await theme(page, value);
      const problems = watchProblems(page);
      const found: string[] = [];
      await dashboard(page);
      found.push(...(await axeViolations(page, `org line closed ${value}`)));
      const toggle = page.getByRole('button', { name: '브리핑 보기' });
      await expect(toggle).toHaveAttribute('aria-expanded', 'false');
      await toggle.click();
      const region = page.getByRole('region', { name: '조직 브리핑' });
      await expect(region.getByRole('heading', { level: 2, name: /조직 브리핑/ })).toBeVisible();
      await expect(region.getByTestId('briefing-create')).toBeVisible();
      await expect(region.getByTestId('anomaly-slot')).toBeVisible({ timeout: 15_000 });
      await expect(page.getByRole('button', { name: '브리핑 접기' })).toHaveAttribute(
        'aria-expanded',
        'true',
      );
      found.push(...(await axeViolations(page, `org card open ${value}`)));
      await page.getByRole('button', { name: '브리핑 접기' }).click();
      await expect(region).toHaveCount(0);
      expect(found).toEqual([]);
      expect(problems()).toEqual([]);
    });
  }

  test('moves the focus to the team status head from the team link (BR446.3)', async ({ page }) => {
    const problems = watchProblems(page);
    await dashboard(page);
    await expect(page.getByTestId('team-status-head')).toBeAttached({ timeout: 15_000 });
    await page.getByTestId('org-briefing-teams').click();
    await expect(page.getByTestId('team-status-head')).toBeFocused();
    await expect(page.getByTestId('team-status-head')).toHaveText('팀 상황');
    expect(new URL(page.url()).pathname).toBe('/');
    expect(problems()).toEqual([]);
  });
});

test.describe('simulation (4782)', () => {
  test.use({ baseURL: BRIEFING_ORIGIN });
  test.beforeEach(async ({ request }) => resetFakeBriefing(request));
  test.afterEach(async ({ request }) => resetFakeBriefing(request));

  test('shows only the team link while briefings are off (AC3.8.3)', async ({ page }) => {
    const problems = watchProblems(page);
    await dashboard(page);
    await expect(page.getByTestId('org-briefing')).toHaveAttribute('data-state', 'hidden');
    await expect(page.getByTestId('org-briefing-teams')).toBeVisible();
    await expect(page.getByTestId('org-briefing-toggle')).toHaveCount(0);
    await expect(page.getByTestId('org-briefing-text')).toHaveCount(0);
    expect(problems()).toEqual([]);
  });

  test('makes the org briefing through the preview of the whole organization, axe light and dark', async ({
    page,
    request,
  }) => {
    await enableFakeBriefing(request);
    const found: string[] = [];
    await theme(page, 'light');
    const problems = watchProblems(page);
    await dashboard(page);
    await expect(page.getByTestId('org-briefing-text')).toHaveText('조직 브리핑 만들기');
    await page.getByTestId('org-briefing-toggle').click();
    const region = page.getByRole('region', { name: '조직 브리핑' });
    await region.getByTestId('briefing-create').click();
    const modal = page.getByRole('dialog');
    await expect(modal.getByTestId('briefing-preview-lead')).toBeVisible({ timeout: 15_000 });
    await expect(modal).toContainText('보낼 내용 확인 — 조직 전체');
    await modal.getByTestId('briefing-preview-send').click();
    await expect(page.getByTestId('org-briefing')).toHaveAttribute('data-state', /summary/, {
      timeout: 15_000,
    });
    await expect(page.getByTestId('org-briefing-text')).toContainText('조직 브리핑:');
    await expect(page.getByTestId('org-briefing-ai')).toHaveText('AI 생성');
    await expect(page.getByTestId('org-briefing-teams')).toHaveCount(0);
    await expect(region.getByTestId('briefing-verdict')).toBeVisible();
    found.push(...(await axeViolations(page, 'org result light')));
    await theme(page, 'dark');
    await dashboard(page);
    await expect(page.getByTestId('org-briefing')).toHaveAttribute('data-state', /summary/);
    found.push(...(await axeViolations(page, 'org result dark')));
    expect(found).toEqual([]);
    expect(problems()).toEqual([]);
  });
});
