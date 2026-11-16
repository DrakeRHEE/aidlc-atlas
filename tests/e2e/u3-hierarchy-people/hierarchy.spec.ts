// U3 end to end: dashboard, navigation, tree keyboard, search combobox, three-hop reach,
// organization assignment, mapping-table link and axe on the U3 screens in light and dark
// (NFR1.22, NFR1.28, NFR7.5, NFR7.6, BR23.1, AC2.1.2, AC2.2.1, AC2.2.2, AC2.3.3, AC2.7.1,
// AC2.7.3, AC2.9.1). The server is started by playwright.config.ts (demo data, temporary
// ATLAS_DATA_DIR shared with the U1/U2 specs), so every save goes to the demo sections only
// and is undone at the end of each test (cicd-pipeline.md item 2).
import { expect, test, type APIRequestContext, type Page } from '@playwright/test';
import { E2E_PORT } from '../../../playwright.config.ts';
import { axeViolations } from '../helpers/axe.ts';
import { ensureNavigationOpen } from '../helpers/navigation.ts';
// U14 (BR99.1): the theme is an item of the [⚙ 설정] menu.
import { chooseSetting } from '../helpers/settings.ts';

const FACTOR = process.env.CI === 'true' ? 2 : 1;
const DASHBOARD_MS = 3_000 * FACTOR;
const STEP_MS = 1_000 * FACTOR;
const ORIGIN = `http://127.0.0.1:${E2E_PORT}`;
const headers = { origin: ORIGIN };
const ORDERS = 'github.com/demo-platform/orders';

/** Demo mode, Korean, light theme; no demo assignments; the repository demo mapping table. */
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
  await request.delete('/api/v1/people/mapping', { headers });
}

test.beforeEach(async ({ request }) => reset(request));
test.afterEach(async ({ request }) => reset(request));

const crumbs = (page: Page) => page.getByTestId('explorer-breadcrumbs');
const cardValue = (page: Page, id: string) => page.getByTestId(`dashboard-card-${id}-value`);

/** U18 (BR118.4): the count cards live in the folded detailed numbers - expand before reading. */
async function expandDetailed(page: Page): Promise<void> {
  const header = page.getByTestId('dashboard-detailed-numbers').getByRole('button').first();
  await expect(header).toBeVisible({ timeout: 15_000 });
  await header.click();
  await expect(header).toHaveAttribute('aria-expanded', 'true');
}

async function timed(action: () => Promise<void>, done: () => Promise<void>): Promise<number> {
  const started = Date.now();
  await action();
  await done();
  return Date.now() - started;
}

test('shows the hierarchy numbers and the organization list within 3 seconds (NFR1.22, AC2.1.2)', async ({
  page,
}) => {
  const started = Date.now();
  await page.goto('/');
  await expect(page.getByTestId('dashboard-org-link')).toHaveText([
    'demo-data',
    'demo-platform',
    '미분류',
  ]);
  expect(Date.now() - started).toBeLessThan(DASHBOARD_MS);
  // U15 (BR114.1): + the studio intent (in flight). U18: the same values in the folded section.
  await expandDetailed(page);
  await expect(cardValue(page, 'orgs')).toHaveText('2');
  await expect(cardValue(page, 'intents')).toHaveText('10');
  await expect(cardValue(page, 'in-flight')).toHaveText('6');
  await expect(cardValue(page, 'unassigned')).toHaveText('1');
});

test('goes dashboard -> organization -> project -> team -> intent, each within 1 second, with the path shown (NFR1.28, AC2.2.1)', async ({
  page,
}) => {
  await page.goto('/');
  await expect(page.getByTestId('dashboard-org-link')).toHaveCount(3);
  const steps: number[] = [];
  steps.push(
    await timed(
      () => page.getByTestId('dashboard-org-link').filter({ hasText: 'demo-platform' }).click(),
      () => expect(crumbs(page)).toContainText('demo-platform'),
    ),
  );
  await page.getByTestId('explorer-tree').getByText('orders', { exact: true }).click();
  steps.push(
    await timed(
      () => page.getByTestId('explorer-project-detail-link').click(),
      () => expect(page.getByTestId('project-org-source')).toHaveText('자동(저장소 위치)'),
    ),
  );
  await expect(crumbs(page)).toHaveText(/대시보드.*demo-platform.*orders/);
  steps.push(
    await timed(
      () => page.getByTestId('project-space-link').filter({ hasText: 'payments' }).click(),
      () => expect(page.getByTestId('space-title')).toHaveText('payments (orders)'),
    ),
  );
  await expect(crumbs(page)).toHaveText(/대시보드.*demo-platform.*orders.*payments/);
  steps.push(
    await timed(
      () =>
        page.getByTestId('u3-intent-name-link').filter({ hasText: 'refund-automation' }).click(),
      () => expect(page.getByTestId('intent-detail-header')).toContainText('refund-automation'),
    ),
  );
  await expect(crumbs(page)).toHaveText(
    /대시보드.*demo-platform.*orders.*payments.*refund-automation/,
  );
  for (const ms of steps) expect(ms).toBeLessThan(STEP_MS);
});

test('moves through the tree with the seven keys of BR23.1 (AC2.2.2, NFR7.5)', async ({ page }) => {
  await page.goto('/explore');
  await expect(page.getByTestId('explorer-tree-org-link')).toHaveCount(3);
  const active = () =>
    page.evaluate(() => {
      const el = document.activeElement;
      return `${el?.getAttribute('aria-label') ?? ''}|${el?.textContent?.trim() ?? ''}`;
    });
  for (let i = 0; i < 60 && !(await active()).startsWith('펼치기 demo-data'); i += 1) {
    await page.keyboard.press('Tab');
  }
  expect(await active()).toMatch(/^펼치기 demo-data/);
  await page.keyboard.press('ArrowDown');
  expect(await active()).toMatch(/^펼치기 demo-platform/);
  await page.keyboard.press('ArrowUp');
  expect(await active()).toMatch(/^펼치기 demo-data/);
  await page.keyboard.press('End');
  expect(await active()).toMatch(/^펼치기 미분류/);
  await page.keyboard.press('Home');
  expect(await active()).toMatch(/^펼치기 demo-data/);
  await page.keyboard.press('ArrowRight');
  expect(await active()).toBe('|demo-data');
  await page.keyboard.press('ArrowLeft');
  expect(await active()).toMatch(/^펼치기 demo-data/);
  // Enter on the toggle opens the item; Space on the item's link chooses it.
  await page.keyboard.press('Enter');
  await expect(page.getByTestId('explorer-tree-project-link')).toHaveText(['insights']);
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('Space');
  await expect(page).toHaveURL(new RegExp(`orgKey=${encodeURIComponent('github.com/demo-data')}`));
  await expect(page.getByTestId('intent-list-name-link')).toHaveCount(3);
});

test('works as a combobox: arrows, Enter opens the hit, Esc closes (NFR7.6, AC2.7.1)', async ({
  page,
}) => {
  await page.goto('/');
  const box = page.getByRole('combobox', { name: '검색' });
  await box.click();
  await page.keyboard.type('orders');
  await expect(page.getByRole('option').filter({ hasText: 'demo-platform' }).first()).toBeVisible();
  await expect(box).toHaveAttribute('aria-expanded', 'true');
  await page.keyboard.press('Escape');
  await expect(box).toHaveAttribute('aria-expanded', 'false');
  await page.keyboard.press('ArrowDown');
  await expect(box).toHaveAttribute('aria-expanded', 'true');
  await page.keyboard.press('ArrowDown');
  await expect(box).toHaveAttribute('aria-activedescendant', /.+/);
  await page.keyboard.press('Enter');
  await expect(page.getByTestId('project-detail')).toBeVisible();
  await expect(page).toHaveURL(
    new RegExp(`/projects/${encodeURIComponent(ORDERS).replace(/\./g, '\\.')}`),
  );
});

test('reaches every screen within three steps from the dashboard (AC2.7.3, BR23.2)', async ({
  page,
}) => {
  const from = async () => {
    await page.goto('/');
    await expect(page.getByTestId('dashboard-org-link')).toHaveCount(3);
  };
  // Explore: 1 step (U18: the first-screen explore link; U39 BR393.2: it heads the organization
  // list now that the summary line is gone).
  await from();
  await page.getByTestId('dashboard-org-explore').click();
  await expect(page.getByTestId('explorer-tree')).toBeVisible();
  // Project and team detail: organization row (1), choose in the tree (same screen), detail (2), team (3).
  await from();
  await page.getByTestId('dashboard-org-link').filter({ hasText: 'demo-platform' }).click();
  await page.getByTestId('explorer-tree').getByText('orders', { exact: true }).click();
  await page.getByTestId('explorer-project-detail-link').click();
  await expect(page.getByTestId('project-detail')).toBeVisible();
  await page.getByTestId('project-space-link').filter({ hasText: 'default' }).click();
  await expect(page.getByTestId('space-detail')).toBeVisible();
  // Intent detail (U18): expand the detailed numbers (1), intents card (2), the intent (3).
  await from();
  await expandDetailed(page);
  await page.getByTestId('dashboard-card-intents-link').click();
  await page.getByTestId('u3-intent-name-link').filter({ hasText: 'checkout-redesign' }).click();
  await expect(page.getByTestId('intent-detail-header')).toContainText('checkout-redesign');
  // People: the menu (1).
  await from();
  // U21 (BR132.2): the navigation starts collapsed at the 1280 default width; open it first.
  await ensureNavigationOpen(page);
  await page.getByTestId('shell-navigation').getByRole('link', { name: '사람' }).click();
  await expect(page.getByTestId('people-page')).toBeVisible();
  // Organization assignments (U18): expand (1), the unassigned card (2).
  await from();
  await expandDetailed(page);
  await page.getByTestId('dashboard-card-unassigned-link').click();
  await expect(page.getByTestId('orgs-unassigned')).toBeVisible();
});

test('assigns the unassigned project, sees the count drop, and reverts it (AC2.3.3)', async ({
  page,
}) => {
  await page.goto('/settings/orgs');
  await page.getByTestId('orgs-assign').first().click();
  await page.getByTestId('u3-change-modal').getByText('새 조직 이름').click();
  await page.getByTestId('u3-change-name').locator('input').fill('E2E Sandbox Team');
  await page.getByTestId('u3-change-save').click();
  await expect(page.getByTestId('orgs-assignments')).toContainText('E2E Sandbox Team');
  await page.goto('/');
  await expandDetailed(page);
  await expect(cardValue(page, 'unassigned')).toHaveText('0');
  await expect(page.getByTestId('dashboard-org-link')).toContainText(['E2E Sandbox Team']);
  await page.getByTestId('dashboard-org-link').filter({ hasText: 'E2E Sandbox Team' }).click();
  await page.getByTestId('explorer-tree').getByText('sandbox', { exact: true }).click();
  await page.getByTestId('explorer-project-detail-link').click();
  await expect(page.getByTestId('project-org-source')).toHaveText('관리자 지정');
  await page.getByTestId('project-revert-org').click();
  await expect(page.getByTestId('project-org-source')).toHaveText('미분류 — 저장소 위치가 없음');
  await page.goto('/');
  await expandDetailed(page);
  await expect(cardValue(page, 'unassigned')).toHaveText('1');
});

test('links an unresolved clone through the mapping table, then resets the demo table (AC2.9.1)', async ({
  page,
  request,
}) => {
  // U15 (BR114.1): the studio clone is a fourth unresolved clone of the sample.
  await page.goto('/people');
  await expect(page.getByTestId('people-counts')).toHaveText('미확인 클론 4개(봇 0개)');
  const unresolved = page.getByTestId('people-unresolved');
  await expect(unresolved.getByTestId('u3-attribution')).toHaveText([
    '미확인',
    '미확인',
    '미확인',
    '미확인',
  ]);
  await unresolved.getByTestId('people-link').first().click();
  await page.getByTestId('people-link-person').getByRole('button').click();
  await page.getByRole('option', { name: /Kim Minji/ }).click();
  await page.getByTestId('people-link-save').click();
  await expect(page.getByTestId('people-counts')).toHaveText('미확인 클론 3개(봇 0개)');
  const view = (await (await request.get('/api/v1/people')).json()) as {
    data: { attributions: Array<{ displayName: string | null; basis: string }> };
  };
  expect(
    view.data.attributions.filter((a) => a.displayName === 'Kim Minji' && a.basis === 'mapping'),
  ).toHaveLength(3);
  await page.getByTestId('people-reset-demo').click();
  await expect(page.getByTestId('people-counts')).toHaveText('미확인 클론 4개(봇 0개)');
});

// U10 (BR83.4, NFR3.2): every axe impact counts now, through the shared helper.
test('has no axe findings of any impact on the U3 screens in light and dark (NFR7.5)', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const screens: Array<[string, string]> = [
    ['/', 'dashboard-org-table'],
    ['/explore', 'explorer-tree'],
    [`/projects/${encodeURIComponent(ORDERS)}`, 'project-org-source'],
    [`/spaces/${encodeURIComponent(`${ORDERS}/payments`)}`, 'space-title'],
    ['/intents', 'u3-intent-range'],
    ['/people', 'people-counts'],
    ['/settings/orgs', 'orgs-unassigned'],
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
      await expect(page.getByTestId(ready).first()).toBeVisible();
      if (theme === 'dark') await expect(page.locator('body.awsui-dark-mode')).toHaveCount(1);
      findings.push(...(await axeViolations(page, `${theme} ${url}`)));
    }
  }
  expect(findings).toEqual([]);
});
