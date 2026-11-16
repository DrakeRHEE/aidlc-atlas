// U7 end to end (cicd-pipeline.md item 6) on the sample records (ATLAS_DEMO_SELF=off): the eight
// scenes in order - each screen within 1 s, its highlight found within 3 s and its speaker
// notes (AC5.1.1, NFR1.60, NFR11.9) -, a mode switch on scene 3 keeps the scene and says this
// mode has no data (AC5.1.2), Esc closes the panel back to [시연 시작] while the tour keeps
// running (AC5.1.3; U19 BR121.5) but not from an open dropdown, the removed role box with an
// inert stored role (U19 AC14.1.1-AC14.1.3), the '샘플' wording (BR58.1) and axe in light and
// dark (NFR7.16). Every test starts and ends in sample mode.
import { expect, test, type APIRequestContext, type Page } from '@playwright/test';
import { E2E_PORT } from '../../../playwright.config.ts';
import { axeViolations } from '../helpers/axe.ts';
import { ensureNavigationOpen } from '../helpers/navigation.ts';
// U14 (BR99.1): the theme is an item of the [⚙ 설정] menu.
import { chooseSetting } from '../helpers/settings.ts';

const FACTOR = process.env.CI === 'true' ? 2 : 1;
const SCENE_MS = 1_000 * FACTOR;
const HIGHLIGHT_MS = 3_000 * FACTOR;
const SWITCH_MS = 3_000 * FACTOR;
const ORIGIN = `http://127.0.0.1:${E2E_PORT}`;
const headers = { origin: ORIGIN };
const ORDERS = 'github.com/demo-platform/orders';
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
}

test.beforeEach(async ({ request }) => reset(request));
test.afterEach(async ({ page, request }) => {
  await page.evaluate(() => window.localStorage.clear()).catch(() => undefined);
  await reset(request);
});

/** Scene screens and highlights (src/web/u7-demo/scenes.ts) on the sample data. */
const SCENES = [
  // U39 (BR393.2): the summary line is gone; scene 1 highlights the organization list.
  { title: '조직 전체를 한눈에', url: '/', highlight: '[data-testid="dashboard-org-table"]' },
  {
    title: '프로젝트와 팀',
    url: `/projects/${enc(ORDERS)}`,
    highlight: '[data-testid="project-space-table"]',
  },
  {
    // U11 (BR87.2): scenes 3, 4 and 6 open their intent detail tab.
    title: '누가 언제 무엇을 승인했나',
    url: `/intents/${enc(CHECKOUT)}?tab=decisions&focus=first-A`,
    highlight: '[data-testid="u4-graph-point"][data-letter="A"]',
  },
  {
    title: '단계별 경과와 대기',
    url: `/intents/${enc(CHECKOUT)}?tab=timeline`,
    highlight: '[data-testid="u4-timeline"]',
  },
  // U41 (BR416.2): the model share container (its table is the "표로 보기" view).
  { title: '비용은 어디에 쓰였나', url: '/cost', highlight: '[data-testid="u5-share-model-card"]' },
  {
    title: '단계마다 만든 것',
    url: `/intents/${enc(CHECKOUT)}?tab=outputs`,
    highlight: '[data-testid="u4-outputs"]',
  },
  {
    title: '사내 도구 플러그인 적용 현황',
    url: '/plugins?tab=status',
    highlight: '[data-testid="u6-status-table"]',
  },
  { title: '참고한 사내 문서', url: '/documents', highlight: '[data-testid="u6-documents-table"]' },
];

async function startGuide(page: Page): Promise<void> {
  await page.goto('/explore');
  await expect(page.getByTestId('intent-list-name-link').first()).toBeVisible();
  await page.getByTestId('u7-demo-start').click();
  await expect(page.getByTestId('u7-guide-panel')).toBeVisible();
}

const outlined = (page: Page, selector: string) =>
  page
    .locator(selector)
    .first()
    .evaluate((el) => (el as HTMLElement).style.outline);

test('plays the eight scenes: screen in 1 s, highlight in 3 s, speaker notes (AC5.1.1, NFR1.60)', async ({
  page,
}) => {
  await startGuide(page);
  for (let i = 0; i < SCENES.length; i += 1) {
    const scene = SCENES[i]!;
    const started = Date.now();
    if (i > 0) await page.getByTestId('u7-guide-next').click();
    await expect(page.getByTestId('u7-guide-title')).toHaveText(scene.title);
    await expect(page.locator(scene.highlight).first()).toBeVisible({ timeout: SCENE_MS });
    expect(Date.now() - started, `scene ${i + 1} screen`).toBeLessThan(SCENE_MS);
    expect(new URL(page.url()).pathname + new URL(page.url()).search).toBe(scene.url);
    const shown = Date.now();
    await expect
      .poll(() => outlined(page, scene.highlight), { timeout: HIGHLIGHT_MS })
      .toContain('solid');
    expect(Date.now() - shown, `scene ${i + 1} highlight`).toBeLessThan(HIGHLIGHT_MS);
    await expect(page.getByTestId('u7-guide-highlight-missing')).toHaveCount(0);
    expect((await page.getByTestId('u7-guide-notes').textContent())?.length ?? 0).toBeGreaterThan(
      20,
    );
  }
  await expect(page.getByTestId('u7-guide-position')).toHaveText('3막 거버넌스 · 2/2');
  await page.getByTestId('u7-guide-finish').click();
  await expect(page.getByTestId('u7-guide-panel')).toHaveCount(0);
});

test('stays on scene 3 after switching to real mode and says there is no data (AC5.1.2)', async ({
  page,
}) => {
  await startGuide(page);
  await page.getByTestId('u7-guide-next').click();
  await page.getByTestId('u7-guide-next').click();
  await expect(page.getByTestId('u7-guide-title')).toHaveText(SCENES[2]!.title);
  await page.getByTestId('top-bar-mode-switch').click();
  await expect(page.getByTestId('top-bar-data-mode')).toHaveText('데이터: 실제', {
    timeout: SWITCH_MS,
  });
  await expect(page.getByTestId('u7-guide-no-data')).toHaveText(
    '이 모드에는 보여줄 데이터가 없습니다',
    { timeout: SWITCH_MS },
  );
  await expect(page.getByTestId('u7-guide-title')).toHaveText(SCENES[2]!.title);
  await expect(page.getByTestId('u7-guide-position')).toHaveText('1막 추적 · 3/3');
});

test('closes with Esc and puts the focus back on [시연 시작] (AC5.1.3; U19 BR121.5)', async ({
  page,
}) => {
  await startGuide(page);
  await expect(page.getByTestId('u7-guide-title')).toBeFocused();
  await page.getByTestId('u7-guide-next').click();
  await expect(page.getByTestId('u7-guide-title')).toHaveText(SCENES[1]!.title);
  await page.keyboard.press('Escape');
  await expect(page.getByTestId('u7-guide-panel')).toHaveCount(0);
  await expect(page.getByTestId('u7-demo-start')).toBeFocused();
  // U19 (BR121.5): Esc closed the PANEL only - the tour keeps running, so the button says so.
  await expect(page.getByTestId('u7-demo-start')).toHaveText('시연 중');
});

test('keeps the panel open when Esc closes an open dropdown', async ({ page }) => {
  // U19 (BR122.1): the role select is gone; the settings menu is the open dropdown instead.
  await startGuide(page);
  await page.getByTestId('top-bar-settings').getByRole('button').click();
  await expect(page.getByTestId('top-bar-reload')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.getByTestId('top-bar-reload')).toHaveCount(0);
  await expect(page.getByTestId('u7-guide-panel')).toBeVisible();
});

test('shows no role box and ignores a stored role: "/" opens the dashboard (AC14.1.1-AC14.1.3)', async ({
  page,
}) => {
  // A screen without its own extra navigation (the explorer adds its tree in the body).
  await page.goto('/cost');
  // U21 (BR132.2): the navigation starts collapsed at the 1280 default width; open it first.
  await ensureNavigationOpen(page);
  const menu = page.getByTestId('shell-navigation').getByRole('link');
  await expect(menu.first()).toBeVisible();
  const count = await menu.count();
  // The role box left the top bar; the remaining controls keep working (AC14.1.1).
  await expect(page.getByTestId('u7-role-select')).toHaveCount(0);
  await expect(page.getByTestId('u7-demo-start')).toBeVisible();
  // A leftover stored role changes nothing: '/' always opens the dashboard (AC14.1.2).
  await page.evaluate(() => window.localStorage.setItem('atlas.role', 'adoption'));
  await page.goto('/');
  await expect(page).toHaveURL(/\/$/);
  await expect(page.getByTestId('dashboard-org-table')).toBeVisible();
  // The menu is unchanged, and the stored value is neither deleted nor overwritten.
  await page.goto('/cost');
  await ensureNavigationOpen(page);
  await expect(menu).toHaveCount(count);
  expect(await page.evaluate(() => window.localStorage.getItem('atlas.role'))).toBe('adoption');
});

test("calls the sample data '샘플' in the top bar", async ({ page }) => {
  await page.goto('/');
  await expect(page.getByTestId('top-bar-data-mode')).toHaveText('데이터: 샘플');
  await expect(page.getByTestId('u7-demo-start')).toHaveText('시연 시작'); // U37: the play sign is an icon
  // ATLAS_DEMO_SELF=off: this repository is not a source, so there is no notice (U39: neither
  // the closable notice nor the top bar's info button).
  await expect(page.getByTestId('dashboard-org-table')).toBeVisible();
  await expect(page.getByTestId('u7-sample-notice')).toHaveCount(0);
  await expect(page.getByTestId('u7-sample-info')).toHaveCount(0);
});

// U10 (BR83.4, NFR3.2): every axe impact counts now, through the shared helper.
test('has no axe findings of any impact with the guide open in light and dark (NFR7.16)', async ({
  page,
}) => {
  // No colour transitions while axe measures contrast (as in the U3 axe test).
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const findings: string[] = [];
  await startGuide(page);
  for (const theme of ['light', 'dark'] as const) {
    if (theme === 'dark') {
      await chooseSetting(page, 'top-bar-theme');
      await expect(page.locator('body.awsui-dark-mode')).toHaveCount(1);
    }
    await expect.poll(() => outlined(page, SCENES[0]!.highlight)).toContain('solid');
    findings.push(...(await axeViolations(page, theme)));
  }
  expect(findings).toEqual([]);
});
