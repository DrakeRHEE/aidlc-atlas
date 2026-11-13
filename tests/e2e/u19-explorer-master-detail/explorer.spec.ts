// U19 explorer master-detail end to end (AC1.1.1-AC1.4.2, NFR1.191, NFR3.191) on the sample
// records: the tree in the body pane with a menu-only sidebar, the split panel per level (side
// on wide screens, bottom on narrow), the full-detail links, URL / back / forward, unknown
// keys, F6, the 1-second panel assertions (first load with the lazy chunk, and warmed - two
// separate tests, PANEL_MS = 1 s with the CI x2 factor, limits unchanged), guide coexistence
// during a running tour, and axe (every impact, light AND dark, three explorer states).
import { expect, test, type Page } from '@playwright/test';
import { axeViolations } from '../helpers/axe.ts';
import { ensureNavigationOpen } from '../helpers/navigation.ts';
import { chooseSetting } from '../helpers/settings.ts';

const FACTOR = process.env.CI === 'true' ? 2 : 1;
/** NFR1.191: the panel shows within 1 s of the selection (the existing SCREEN_MS way). */
const PANEL_MS = 1_000 * FACTOR;

const PLATFORM = 'github.com/demo-platform';
const ORDERS = `${PLATFORM}/orders`;
const enc = encodeURIComponent;
const ORG_URL = `/explore?orgKey=${enc(PLATFORM)}`;
const PROJECT_URL = `${ORG_URL}&projectKey=${enc(ORDERS)}`;

const tree = (page: Page) => page.getByTestId('explorer-tree');
const panel = (page: Page) => page.getByTestId('explorer-detail-panel');
const rows = (page: Page) => page.getByTestId('intent-list-name-link');
const cardValue = (page: Page, id: string) => page.getByTestId(`${id}-value`);

test.afterEach(async ({ page }) => {
  await page.evaluate(() => window.localStorage.clear()).catch(() => undefined);
});

test('keeps the tree in a body pane with a menu-only sidebar and a no-selection line (AC1.1.1, AC1.1.6)', async ({
  page,
}) => {
  await page.goto('/explore');
  await expect(rows(page).first()).toBeVisible();
  // The tree is inside the body pane, not inside the sidebar navigation.
  await expect(page.getByTestId('explorer-tree-pane').getByTestId('explorer-tree')).toBeVisible();
  await expect(page.getByTestId('shell-navigation').getByTestId('explorer-tree')).toHaveCount(0);
  // No selection: the panel is closed and the guide sits above the list - since U28 (BR263.1)
  // the empty-state kit ("pick an organization" + one line) once its lazy chunk is in.
  await expect(panel(page)).toHaveCount(0);
  await expect(page.getByTestId('explorer-no-selection').getByTestId('empty-state')).toBeVisible();
});

test('opens the side panel on a wide screen with the project values and full-detail link (AC1.1.2, AC1.1.5, AC1.1.4)', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1600, height: 1000 });
  await page.goto(ORG_URL);
  await expect(rows(page).first()).toBeVisible();
  await tree(page).getByText('orders', { exact: true }).click();
  await expect(panel(page)).toBeVisible();
  // The values repeat their sources: teams = the tree's team links, intents = the list total.
  const spaceLinks = await tree(page).getByTestId('explorer-tree-space-link').count();
  await expect(cardValue(page, 'explorer-panel-spaces')).toHaveText(String(spaceLinks));
  // U38 (BR381.2): the list header is an h2 under the explorer's page head (was the h1).
  const counter = await page.locator('h2:has-text("인텐트")').textContent();
  const total = /\((\d+)\)/.exec(counter ?? '')?.[1] ?? '?';
  await expect(cardValue(page, 'explorer-panel-intents')).toHaveText(total);
  await expect(cardValue(page, 'explorer-panel-in-flight')).toHaveText(/^\d+$/);
  await expect(page.getByTestId('explorer-panel-team-list')).toBeVisible();
  // Wide screen: the panel opens to the side (its box sits in the right half).
  const box = (await panel(page).boundingBox())!;
  expect(box.x).toBeGreaterThan(800);
  // The full-detail link opens the existing project route unchanged (AC1.1.4).
  await page.getByTestId('explorer-project-detail-link').click();
  await expect(page).toHaveURL(`/projects/${enc(ORDERS)}`);
  await expect(page.getByTestId('project-space-table')).toBeVisible();
});

test('opens the panel beside the list on a 900px screen (AC1.1.3; placement moved by U21)', async ({
  page,
}) => {
  // U21 (BR132.2, BR133.2): the sidebar starts collapsed at 900px, so the full width is the
  // content's and Cloudscape no longer forces the split panel to the bottom - the panel now
  // opens to the side (its box in the right half). The old bottom-placement assertion checked a
  // layout that no longer exists at this width; the new one checks the new placement (the
  // assertion count is unchanged, the reason is in the U21 code summary).
  await page.setViewportSize({ width: 900, height: 900 });
  await page.goto(PROJECT_URL);
  await expect(panel(page)).toBeVisible();
  const box = (await panel(page).boundingBox())!;
  expect(box.x).toBeGreaterThan(450);
});

test('restores a keyed URL and follows back / forward; unknown keys degrade (AC1.2.1-AC1.2.3)', async ({
  page,
}) => {
  await page.goto(PROJECT_URL);
  // The keyed first load shows the same selection and panel (AC1.2.1).
  await expect(panel(page)).toBeVisible();
  await expect(page.getByTestId('explorer-panel-team-list')).toBeVisible();
  // Choose a team: the panel content swaps; back returns to the project content (AC1.2.2).
  await tree(page).getByText('default', { exact: true }).click();
  await expect(page.getByTestId('explorer-panel-intent-list')).toBeVisible();
  await page.goBack();
  await expect(page.getByTestId('explorer-panel-team-list')).toBeVisible();
  await page.goForward();
  await expect(page.getByTestId('explorer-panel-intent-list')).toBeVisible();
  // An unknown key: no error notice, the not-found line, a closed panel (AC1.2.3).
  await page.goto(`/explore?orgKey=${enc('github.com/nobody')}`);
  await expect(page.getByTestId('explorer-not-found')).toBeVisible();
  await expect(panel(page)).toHaveCount(0);
  await expect(page.getByTestId('shell-notices')).toHaveCount(0);
});

test('F6 moves the focus from the tree to the panel and back to the selected item (AC1.3.2)', async ({
  page,
}) => {
  await page.goto(PROJECT_URL);
  await expect(panel(page)).toBeVisible();
  // Focus the selected tree LINK (not its inner text span), then F6 into the panel and back.
  await tree(page).getByTestId('explorer-tree-project-link').filter({ hasText: 'orders' }).focus();
  await page.keyboard.press('F6');
  await expect(page.getByTestId('explorer-panel-root')).toBeFocused();
  await page.keyboard.press('F6');
  const active = await page.evaluate(() => document.activeElement?.getAttribute('href'));
  expect(active).toBe(`/explore?orgKey=${enc(PLATFORM)}&projectKey=${enc(ORDERS)}`);
});

test('shows the panel within 1 second on the FIRST load, lazy chunk included (NFR1.191)', async ({
  page,
}) => {
  await page.goto('/explore');
  await expect(rows(page).first()).toBeVisible();
  // The first user selection on a fresh page: the measure includes the explorer-panel chunk.
  const started = Date.now();
  await tree(page).getByText('demo-platform', { exact: true }).click();
  await expect(cardValue(page, 'explorer-panel-projects')).toBeVisible({ timeout: PANEL_MS });
  expect(Date.now() - started).toBeLessThan(PANEL_MS);
});

test('shows the panel within 1 second WARMED (median of 3, NFR1.191)', async ({ page }) => {
  await page.goto('/explore');
  await expect(rows(page).first()).toBeVisible();
  // Warm-up selection: the chunk and the caches load once.
  await tree(page).getByText('demo-platform', { exact: true }).click();
  await expect(cardValue(page, 'explorer-panel-projects')).toBeVisible();
  const targets = [
    { text: 'orders', probe: 'explorer-panel-team-list' },
    { text: 'default', probe: 'explorer-panel-intent-list' },
    { text: 'payments', probe: 'explorer-panel-intent-list' },
  ] as const;
  const samples: number[] = [];
  for (const target of targets) {
    const started = Date.now();
    await tree(page).getByText(target.text, { exact: true }).first().click();
    await expect(page.getByTestId(target.probe)).toBeVisible({ timeout: PANEL_MS });
    samples.push(Date.now() - started);
  }
  const median = samples.sort((a, b) => a - b)[1]!;
  expect(median, samples.join(', ')).toBeLessThan(PANEL_MS);
});

test('coexists with a running tour: user picks front the detail, the switch returns, all 8 scenes play (AC1.4.1, AC1.4.2)', async ({
  page,
}) => {
  await page.goto('/explore');
  await expect(rows(page).first()).toBeVisible();
  // The role box is gone (AC14.1.1).
  await expect(page.getByTestId('u7-role-select')).toHaveCount(0);
  await page.getByTestId('u7-demo-start').click();
  await expect(page.getByTestId('u7-guide-panel')).toBeVisible();
  // Scene 1 moved to the dashboard; return to the explorer IN-APP (a reload would end the
  // tour - the running state is memory only, NFR5.191) and choose a target during the tour:
  // the detail fronts, with [시연 가이드로] (AC1.4.1).
  // U21 (BR132.2): the navigation starts collapsed at the 1280 default width; open it first.
  await ensureNavigationOpen(page);
  await page.getByTestId('shell-navigation').getByRole('link', { name: '조직 탐색' }).click();
  await expect(page.getByTestId('u7-guide-panel')).toBeVisible();
  await tree(page).getByText('demo-platform', { exact: true }).click();
  await expect(panel(page)).toBeVisible();
  const switchButton = page.getByTestId('shell-panel-switch-button');
  await expect(switchButton).toHaveText('시연 가이드로');
  await switchButton.click();
  await expect(page.getByTestId('u7-guide-panel')).toBeVisible();
  // The tour then plays all 8 scenes with the guide staying in front (AC1.4.2).
  const titles = [
    '프로젝트와 팀',
    '누가 언제 무엇을 승인했나',
    '단계별 경과와 대기',
    '비용은 어디에 쓰였나',
    '단계마다 만든 것',
    '사내 도구 플러그인 적용 현황',
    '참고한 사내 문서',
  ];
  for (const title of titles) {
    await page.getByTestId('u7-guide-next').click();
    await expect(page.getByTestId('u7-guide-title')).toHaveText(title);
    await expect(page.getByTestId('u7-guide-panel')).toBeVisible();
  }
  await page.getByTestId('u7-guide-finish').click();
  await expect(page.getByTestId('u7-guide-panel')).toHaveCount(0);
});

test('has no axe findings of any impact: light and dark x three explorer states (NFR3.191)', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const findings: string[] = [];
  for (const theme of ['light', 'dark'] as const) {
    await page.goto('/explore');
    await expect(rows(page).first()).toBeVisible();
    if (theme === 'dark') {
      await chooseSetting(page, 'top-bar-theme');
      await expect(page.locator('body.awsui-dark-mode')).toHaveCount(1);
    }
    // State 1: no selection (panel closed, guide - the U28 empty-state kit, measured once drawn).
    await expect(
      page.getByTestId('explorer-no-selection').getByTestId('empty-state'),
    ).toBeVisible();
    findings.push(...(await axeViolations(page, `${theme} no-selection`)));
    // State 2: selected (the detail panel open, project level).
    await tree(page).getByText('demo-platform', { exact: true }).click();
    await tree(page).getByText('orders', { exact: true }).click();
    await expect(cardValue(page, 'explorer-panel-spaces')).toBeVisible();
    findings.push(...(await axeViolations(page, `${theme} selected`)));
    // State 3: the switch button visible (a running tour behind the detail). The tour moved
    // to scene 1 (the dashboard), so return to the explorer IN-APP and re-select.
    await page.getByTestId('u7-demo-start').click();
    await expect(page.getByTestId('u7-guide-panel')).toBeVisible();
    await ensureNavigationOpen(page);
    await page.getByTestId('shell-navigation').getByRole('link', { name: '조직 탐색' }).click();
    await tree(page).getByText('demo-platform', { exact: true }).click();
    await expect(page.getByTestId('shell-panel-switch-button')).toBeVisible();
    findings.push(...(await axeViolations(page, `${theme} switch-visible`)));
    // The next round's goto reloads the page, which already ends the memory-only tour state.
  }
  // Back to light for the suites that follow (the theme is saved in the shared app settings).
  await chooseSetting(page, 'top-bar-theme');
  await expect(page.locator('body.awsui-dark-mode')).toHaveCount(0);
  expect(findings).toEqual([]);
});
