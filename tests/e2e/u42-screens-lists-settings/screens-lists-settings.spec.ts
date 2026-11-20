// U42 end to end (US9.9-US9.13; BR421.2, BR422.1, BR424.1-BR424.3, BR425.1-BR425.3; NFR3.421-
// NFR3.423, NFR6.421, NFR9.421; infrastructure-specification.md section 3; cicd-pipeline.md
// section 2) in the real Chromium build (console errors are watched, the U14 / U21 precedent).
// Nothing goes outside: the first server (4781) is sample mode, the second (4782) simulates the
// real-mode briefing settings over the fake port.
//   First server - the theme comes from the settings answer changed in the browser only, so the
//   server's settings never change (review R-03, the U39 way):
//     1. the plugin tab: one h2 head on the full-page cards, axe light and dark;
//     2. the explorer's first screen: the notice inside the intent table container, axe light
//        and dark;
//     3. at 1440px: the tree pane 320px with a 1px divider the height of the body row, and the
//        last column head inside the table;
//     4. the trace list: a row without a denominator shows the empty mark and no gauge bar;
//     5. settings (sample): every wrapped input 480px at 1440px, inside its container at 600px.
//   Second server - the shared reset before and after each test (SD-5); the start state is
//   'none or needs-renewal':
//     6. settings (simulation): the field widths at 1440 / 600px and one [저장] in the briefing
//        container;
//     7. off, on and a refused limit of 0 - axe light and dark;
//     8. the controls chunk blocked: the notice and [저장], axe light and dark, then [다시 시도]
//        with the keyboard once the block is lifted.
import { expect, test, type Page, type Route } from '@playwright/test';
import { E2E_PORT } from '../../../playwright.config.ts';
import { axeViolations } from '../helpers/axe.ts';
import { BRIEFING_ORIGIN, enableFakeBriefing, resetFakeBriefing } from '../helpers/briefing.ts';
import { watchProblems } from '../helpers/problems.ts';

test.use({ channel: 'chromium' });
// Cloudscape fades a modal and an error text in; axe reads the final colours with no motion.
test.beforeEach(async ({ page }) => page.emulateMedia({ reducedMotion: 'reduce' }));

type Theme = 'light' | 'dark';
const THEMES: readonly Theme[] = ['light', 'dark'];
const FIELD = 480;
const TREE = 320;

/** The settings answer of this page says `theme`; the server's settings stay as they are. */
async function answerTheme(page: Page, theme: Theme): Promise<void> {
  await page.unroute((url) => url.pathname === '/api/v1/settings');
  await page.route(
    (url) => url.pathname === '/api/v1/settings',
    async (route: Route) => {
      if (route.request().method() !== 'GET') return route.continue();
      const res = await route.fetch();
      const body = (await res.json()) as { data: Record<string, unknown> };
      await route.fulfill({ response: res, json: { ...body, data: { ...body.data, theme } } });
    },
  );
}

async function themed(page: Page, theme: Theme, href: string): Promise<void> {
  await answerTheme(page, theme);
  await page.goto(href);
  if (theme === 'dark') await expect(page.locator('body')).toHaveClass(/awsui-dark-mode/);
}

/** Every field width block: its width, the width of its first child, and its container's right. */
async function fieldWidths(page: Page) {
  return page.evaluate(() =>
    [...document.querySelectorAll('[data-testid="field-width"]')].map((el) => {
      const own = el.getBoundingClientRect();
      const child = el.firstElementChild!.getBoundingClientRect();
      const content = el.closest('[class*="awsui_content-inner"], form')!.getBoundingClientRect();
      return { width: own.width, child: child.width, right: own.right, limit: content.right };
    }),
  );
}

async function checkWidths(page: Page, ready: () => Promise<void>, count: number) {
  await page.setViewportSize({ width: 1440, height: 900 });
  await ready();
  const wide = await fieldWidths(page);
  expect(wide.length).toBeGreaterThanOrEqual(count);
  for (const f of wide) {
    expect(f.width).toBeGreaterThanOrEqual(FIELD - 2);
    expect(f.width).toBeLessThanOrEqual(FIELD + 2);
    expect(Math.abs(f.child - f.width)).toBeLessThanOrEqual(2);
  }
  await page.setViewportSize({ width: 600, height: 900 });
  await ready();
  // Build and Test Loop-back 1: the 600px checks poll the same conditions until the layout after
  // the resize settles (Playwright's default 5 s), instead of reading it once right away.
  await expect
    .poll(async () => (await fieldWidths(page)).filter((f) => f.right > f.limit + 1))
    .toEqual([]);
  await expect
    .poll(() => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth))
    .toBe(true);
}

test.describe('sample mode (4781)', () => {
  test.use({ baseURL: `http://127.0.0.1:${E2E_PORT}` });

  test('plugin tab: one h2 head on the full-page cards, no axe violation (BR422.1)', async ({
    page,
  }) => {
    const problems = watchProblems(page);
    const found: string[] = [];
    for (const theme of THEMES) {
      await themed(page, theme, '/plugins');
      const cards = page.getByTestId('u6-aidlc-cards');
      await expect(cards.getByTestId('u6-aidlc-card-name').first()).toBeVisible({
        timeout: 15_000,
      });
      await expect(cards.getByRole('heading', { level: 2 })).toHaveCount(1);
      await expect(cards.getByRole('heading', { level: 2 })).toContainText('AI-DLC 플러그인');
      found.push(...(await axeViolations(page, `plugins ${theme}`)));
    }
    expect(found).toEqual([]);
    expect(problems()).toEqual([]);
  });

  test('explorer first screen: the notice inside the intent table, no axe violation (BR424.1)', async ({
    page,
  }) => {
    const problems = watchProblems(page);
    const found: string[] = [];
    for (const theme of THEMES) {
      await themed(page, theme, '/explore');
      const list = page.getByTestId('intent-list');
      const notice = list.getByTestId('explorer-no-selection').getByTestId('empty-state');
      await expect(notice).toBeVisible({ timeout: 15_000 });
      await expect(page.getByTestId('explorer-no-selection')).toHaveCount(1);
      const order = await page.evaluate(() => {
        const root = document.querySelector('[data-testid="intent-list"]')!;
        const head = root.querySelector('h2')!;
        const note = root.querySelector('[data-testid="explorer-no-selection"]')!;
        const row = root.querySelector('tbody tr')!;
        const after = (a: Node, b: Node) =>
          (a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING) !== 0;
        return after(head, note) && after(note, row);
      });
      expect(order).toBe(true);
      found.push(...(await axeViolations(page, `explorer first screen ${theme}`)));
    }
    expect(found).toEqual([]);
    expect(problems()).toEqual([]);
  });

  test('explorer at 1440px: the 320px tree pane with its divider, the table fits (BR424.2, BR424.3)', async ({
    page,
  }) => {
    const problems = watchProblems(page);
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/explore');
    const list = page.getByTestId('intent-list');
    await expect(list.locator('tbody tr').first()).toBeVisible({ timeout: 15_000 });
    await expect(page.getByTestId('explorer-tree')).toBeVisible({ timeout: 15_000 });
    const m = await page.evaluate(() => {
      const pane = document.querySelector('[data-testid="explorer-tree-pane"]')!;
      const main = document.querySelector('.u1-explorer-main')!;
      const style = getComputedStyle(pane);
      const table = document.querySelector('[data-testid="intent-list"] table')!;
      const area = table.parentElement!.getBoundingClientRect();
      const last = [...table.querySelectorAll('thead th')].at(-1)!.getBoundingClientRect();
      return {
        width: pane.getBoundingClientRect().width,
        border: style.borderRightWidth,
        borderStyle: style.borderRightStyle,
        paneHeight: pane.getBoundingClientRect().height,
        mainHeight: main.getBoundingClientRect().height,
        lastRight: last.right,
        areaRight: area.right,
      };
    });
    expect(Math.abs(m.width - TREE)).toBeLessThanOrEqual(2);
    expect(m.border).toBe('1px');
    expect(m.borderStyle).toBe('solid');
    expect(Math.abs(m.paneHeight - m.mainHeight)).toBeLessThanOrEqual(2);
    expect(m.lastRight).toBeLessThanOrEqual(m.areaRight + 1);
    expect(problems()).toEqual([]);
  });

  test('trace list: a row without a denominator shows the empty mark and no bar (BR421.2)', async ({
    page,
  }) => {
    const problems = watchProblems(page);
    await page.goto('/trace');
    const table = page.getByTestId('u9-list-table');
    await expect(table.locator('tbody tr').first()).toBeVisible({ timeout: 15_000 });
    const cells = await page.evaluate(() => {
      const root = document.querySelector('[data-testid="u9-list-table"]')!;
      const heads = [...root.querySelectorAll('thead th')].map((th) => th.textContent ?? '');
      const at = heads.findIndex((h) => h.includes('NFR Met'));
      return [...root.querySelectorAll('tbody tr')].map((tr) => {
        const cell = tr.querySelectorAll('td, th')[at]!;
        return {
          empty: cell.querySelector('[data-testid="empty-cell"]') !== null,
          mark: cell.querySelector('[data-testid="empty-cell"] [aria-hidden="true"]')?.textContent,
          bar: cell.querySelector('[data-testid="gauge-cell-fill"]') !== null,
        };
      });
    });
    const empty = cells.filter((c) => c.empty);
    expect(empty.length).toBeGreaterThan(0);
    for (const c of empty) expect(c).toEqual({ empty: true, mark: '—', bar: false });
    expect(problems()).toEqual([]);
  });

  test('settings (sample): every wrapped input is 480px, inside its container at 600px (BR425.1)', async ({
    page,
  }) => {
    const problems = watchProblems(page);
    await page.goto('/settings');
    const ready = async () => {
      await expect(page.getByTestId('u10-baseline-rate')).toBeVisible({ timeout: 15_000 });
      await expect(page.getByTestId('briefing-settings-sample')).toBeVisible({ timeout: 15_000 });
    };
    // Add form kind and location, the read interval, the baseline rate, currency and hours.
    await checkWidths(page, ready, 6);
    expect(problems()).toEqual([]);
  });
});

test.describe('simulation (4782)', () => {
  test.use({ baseURL: BRIEFING_ORIGIN });
  test.beforeEach(async ({ request }) => resetFakeBriefing(request));
  test.afterEach(async ({ page, request }) => {
    await page.unrouteAll({ behavior: 'ignoreErrors' });
    await resetFakeBriefing(request);
  });

  const part = (page: Page) => page.getByTestId('briefing-settings');
  async function openSettings(page: Page) {
    await page.goto('/settings');
    await expect(part(page).getByTestId('briefing-settings-switch')).toBeVisible({
      timeout: 15_000,
    });
    await part(page).scrollIntoViewIfNeeded();
  }

  test('settings (simulation): the field widths and one [저장] in the briefing container (BR425.1, BR425.3)', async ({
    page,
  }) => {
    const problems = watchProblems(page);
    await openSettings(page);
    const saves = part(page).getByRole('button', { name: '저장', exact: true });
    await expect(saves).toHaveCount(1);
    await expect(part(page).getByTestId('briefing-settings-limit-save')).toHaveCount(0);
    const ready = () =>
      expect(part(page).getByTestId('briefing-settings-switch')).toBeVisible({ timeout: 15_000 });
    // Six of the other containers, and the profile, Region, model and limit of the briefing.
    await checkWidths(page, ready, 10);
    expect(problems()).toEqual([]);
  });

  test('settings: off, on and a refused limit of 0 have no axe violation in light and dark', async ({
    page,
    request,
  }) => {
    const problems = watchProblems(page);
    const found: string[] = [];
    for (const theme of THEMES) {
      await resetFakeBriefing(request);
      await answerTheme(page, theme);
      await openSettings(page);
      await expect(part(page).getByLabel('꺼짐')).toBeChecked();
      // The start state is none or needs-renewal (a consent cannot be removed, SD-5).
      found.push(...(await axeViolations(page, `briefing off ${theme}`)));
      await part(page).getByLabel('기간 생성 횟수 상한').fill('0');
      await part(page).getByTestId('briefing-settings-save').click();
      await expect(part(page)).toContainText('1 이상의 정수를 넣으세요.');
      found.push(...(await axeViolations(page, `briefing limit 0 ${theme}`)));
      await enableFakeBriefing(request, { periodLimit: 200 });
      await openSettings(page);
      await expect(part(page).getByLabel('켜짐 (바깥 모델로 보냄)')).toBeChecked();
      found.push(...(await axeViolations(page, `briefing on ${theme}`)));
    }
    expect(found).toEqual([]);
    expect(problems()).toEqual([]);
  });

  test('settings: a blocked controls chunk shows the notice, then [다시 시도] loads it (PD-3, NFR6.421)', async ({
    page,
  }) => {
    const found: string[] = [];
    const chunk = /\/assets\/(BriefingControls|briefing-controls)-[^/]*\.js$/;
    for (const theme of THEMES) {
      await answerTheme(page, theme);
      await page.route(chunk, (route) => route.abort());
      await page.goto('/settings');
      const failed = part(page).getByTestId('briefing-settings-controls-failed');
      await expect(failed).toHaveText('이 부분을 불러오지 못했습니다', { timeout: 15_000 });
      await part(page).scrollIntoViewIfNeeded();
      // Without the module [저장] still saves the recipient (PD-3), and the limit is not drawn.
      await expect(part(page).getByTestId('briefing-settings-save')).toBeEnabled();
      await expect(part(page).getByLabel('기간 생성 횟수 상한')).toHaveCount(0);
      found.push(...(await axeViolations(page, `controls failed ${theme}`)));
      await page.unroute(chunk);
    }
    const retry = part(page).getByTestId('briefing-settings-controls-retry');
    await retry.focus();
    await page.keyboard.press('Shift+Tab');
    await page.keyboard.press('Tab');
    await expect(retry).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(part(page).getByTestId('briefing-settings-switch')).toBeVisible({
      timeout: 15_000,
    });
    await expect(part(page).getByTestId('briefing-settings-controls-failed')).toHaveCount(0);
    expect(found).toEqual([]);
  });
});
