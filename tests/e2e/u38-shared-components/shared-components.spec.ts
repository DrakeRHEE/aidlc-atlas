// U38 end to end (US6.1-US6.4; AC6.1.1-AC6.1.3, AC6.2.2, AC6.2.3, AC6.4.2-AC6.4.4; NFR3.381,
// NFR3.384; security-design.md S10b, S11) on the sample records: every one of the 15 routed
// screens has the breadcrumbs, then exactly one h1 with its one-line description, and no axe
// violation of any impact in light and dark; content is at most 1440px wide at 1920px; the wide
// tables keep their pinned columns while they scroll sideways; the dashboard hero cards are one
// height of at most 136px at 900 / 1280 / 1600px in ko and en (measured content never overflows
// the frame); the sparkline is the card's width, 32px high, at its bottom, and keyboard focus
// shows its hidden dots and a 2px ring; the trace list says a row's reason once and draws its
// gauge on one line; and the explorer's "소속" column fits beside the tree at 1440px. No console
// error, page error or 4xx/5xx answer. The real Chromium build runs this file (the U14 / U21 /
// U24-U28 / U37 precedent).
import { expect, test, type APIRequestContext, type Page } from '@playwright/test';
import { E2E_PORT } from '../../../playwright.config.ts';
import { axeViolations } from '../helpers/axe.ts';
import { ensureNavigationOpen } from '../helpers/navigation.ts';
import { watchProblems } from '../helpers/problems.ts';
import { chooseSetting } from '../helpers/settings.ts';

test.use({ channel: 'chromium' });

/** The hero card frame's fixed height (BR386.1, requester FD Q1 A) - never raised here. */
const HERO_CAP = 136;
/** The content width of every screen (BR381.1). */
const CONTENT_MAX = 1440;
const headers = { origin: `http://127.0.0.1:${E2E_PORT}` };

/** Sample mode and light, in this language - before and after every test. */
async function settings(request: APIRequestContext, language: 'ko' | 'en' = 'ko'): Promise<void> {
  await request.put('/api/v1/settings', {
    headers,
    data: { dataMode: 'demo', language, theme: 'light', autoIntervalMinutes: 5 },
  });
}
test.beforeEach(async ({ request }) => settings(request));
test.afterEach(async ({ request }) => settings(request));

/** The 15 routed screens (functional-spec.md section 3), with sample keys read from the API. */
async function screens(request: APIRequestContext): Promise<Array<{ name: string; href: string }>> {
  const answer = await request.get('/api/v1/intents?page=1');
  const first = ((await answer.json()) as { data: Array<Record<string, string>> }).data[0]!;
  const enc = encodeURIComponent;
  return [
    { name: 'dashboard', href: '/' },
    { name: 'explorer', href: '/explore' },
    { name: 'settings', href: '/settings' },
    { name: 'org assignments', href: '/settings/orgs' },
    { name: 'project', href: `/projects/${enc(first.projectKey!)}` },
    { name: 'team', href: `/spaces/${enc(first.spaceKey!)}` },
    { name: 'intents', href: '/intents' },
    { name: 'people', href: '/people' },
    { name: 'intent', href: `/intents/${enc(first.intentKey!)}` },
    { name: 'decisions', href: '/decisions' },
    { name: 'cost', href: '/cost' },
    { name: 'plugins', href: '/plugins' },
    { name: 'documents', href: '/documents' },
    { name: 'reports', href: '/reports' },
    { name: 'trace', href: '/trace' },
  ];
}

/** Opens a screen and waits for its page head and for the page to settle. */
async function open(page: Page, href: string): Promise<void> {
  await page.goto(href);
  await expect(page.getByTestId('page-header')).toBeVisible({ timeout: 15_000 });
  await page.waitForLoadState('networkidle');
}

test('heads every screen with breadcrumbs, one h1 and its description (AC6.1.1, BR381.2, BR381.3)', async ({
  page,
  request,
}) => {
  test.setTimeout(180_000);
  const problems = watchProblems(page);
  const wrong: string[] = [];
  for (const screen of await screens(request)) {
    await open(page, screen.href);
    const crumbs = page.getByTestId('explorer-breadcrumbs');
    const h1 = page.getByRole('heading', { level: 1 });
    if ((await h1.count()) !== 1) wrong.push(`${screen.name}: ${await h1.count()} h1`);
    const crumbText = (await crumbs.textContent()) ?? '';
    if (!crumbText.startsWith('대시보드')) wrong.push(`${screen.name}: crumbs "${crumbText}"`);
    const description = page
      .getByTestId('page-header')
      .locator('[class*="awsui_description_"]')
      .first();
    if (!((await description.textContent()) ?? '').trim()) wrong.push(`${screen.name}: no line`);
    const crumbBox = (await crumbs.boundingBox())!;
    const h1Box = (await h1.first().boundingBox())!;
    if (!(crumbBox.y + crumbBox.height <= h1Box.y + 1)) wrong.push(`${screen.name}: h1 above`);
  }
  // Reached through the shell menu too (opened below 1600px): the same single head.
  await ensureNavigationOpen(page);
  await page.getByTestId('shell-navigation').locator('a[href="/trace"]').first().click();
  await expect(page.getByTestId('u9-list-page')).toBeVisible({ timeout: 15_000 });
  await expect(page.getByRole('heading', { level: 1 })).toHaveCount(1);
  expect(wrong).toEqual([]);
  expect(problems()).toEqual([]);
});

for (const theme of ['light', 'dark'] as const) {
  test(`finds no axe violation of any impact on the 15 screens, ${theme} (NFR3.381, S11)`, async ({
    page,
    request,
  }) => {
    test.setTimeout(300_000);
    const list = await screens(request);
    const problems = watchProblems(page);
    await open(page, '/');
    if (theme === 'dark') await chooseSetting(page, 'top-bar-theme');
    if (theme === 'dark') await expect(page.locator('body')).toHaveClass(/awsui-dark-mode/);
    const findings: string[] = [];
    for (const screen of list) {
      await open(page, screen.href);
      findings.push(...(await axeViolations(page, `${screen.name} ${theme}`)));
    }
    expect(findings).toEqual([]);
    expect(problems()).toEqual([]);
  });
}

test('keeps every content at most 1440px wide at 1920px (AC6.1.2, BR381.1)', async ({ page }) => {
  const problems = watchProblems(page);
  await page.setViewportSize({ width: 1920, height: 1080 });
  const widths: string[] = [];
  for (const [href, ready] of [
    ['/', 'dashboard'],
    ['/intents', 'u3-intent-list'],
    ['/trace', 'u9-list-page'],
  ] as const) {
    await open(page, href);
    const box = (await page.getByTestId(ready).boundingBox())!;
    if (box.width > CONTENT_MAX || box.width < 1300) widths.push(`${href}: ${box.width}`);
  }
  expect(widths).toEqual([]);
  expect(problems()).toEqual([]);
});

/** The left edge of the first body row's first and second cells, before and after scrolling. */
async function pinnedEdges(page: Page, table: string): Promise<number[]> {
  return page.evaluate((testId) => {
    const root = document.querySelector(`[data-testid="${testId}"]`)!;
    const row = root.querySelector('tbody tr')!;
    const cells = [...row.children] as HTMLElement[];
    return cells.slice(0, 2).map((c) => c.getBoundingClientRect().left);
  }, table);
}

async function scrollTable(page: Page, table: string): Promise<number> {
  return page.evaluate((testId) => {
    const root = document.querySelector(`[data-testid="${testId}"]`)!;
    const wrapper = [...root.querySelectorAll<HTMLElement>('*')].find(
      (el) => el.scrollWidth > el.clientWidth + 1 && getComputedStyle(el).overflowX !== 'visible',
    );
    if (!wrapper) return 0;
    wrapper.scrollLeft = wrapper.scrollWidth;
    return wrapper.scrollLeft;
  }, table);
}

test('pins the name columns of the intent, trace and cost ranking tables while they scroll (AC6.1.3, BR381.4)', async ({
  page,
}) => {
  const problems = watchProblems(page);
  // Narrow enough that all three tables are wider than the content (still above Cloudscape's
  // 688px mobile break).
  await page.setViewportSize({ width: 720, height: 900 });
  const moved: string[] = [];
  for (const [href, table, pinned] of [
    ['/intents', 'u3-intent-list', 1],
    ['/trace', 'u9-list-table', 2],
    ['/cost', 'u5-ranking', 2],
  ] as const) {
    await open(page, href);
    await expect(page.getByTestId(table).locator('tbody tr').first()).toBeVisible();
    const before = await pinnedEdges(page, table);
    const scrolled = await scrollTable(page, table);
    if (scrolled <= 0) moved.push(`${href}: no sideways scroll at 720px`);
    const after = await pinnedEdges(page, table);
    for (let i = 0; i < pinned; i += 1) {
      if (Math.abs(after[i]! - before[i]!) > 1) moved.push(`${href}: column ${i + 1} moved`);
    }
  }
  expect(moved).toEqual([]);
  expect(problems()).toEqual([]);
});

/** Hero frame measurements: height, content height and whether the content fits. */
async function heroFrames(page: Page) {
  return page.evaluate(async () => {
    await document.fonts.ready;
    return [...document.querySelectorAll('[data-testid="hero-metric-card"] .atlas-metric')].map(
      (el) => ({
        height: el.getBoundingClientRect().height,
        overflow: el.scrollHeight - el.clientHeight,
      }),
    );
  });
}

test('keeps the hero cards one height, at most 136px, at 900, 1280 and 1600px in ko and en (AC6.2.3, BR386.1)', async ({
  page,
  request,
}) => {
  test.setTimeout(180_000);
  const problems = watchProblems(page);
  const wrong: string[] = [];
  for (const language of ['ko', 'en'] as const) {
    await settings(request, language);
    for (const width of [900, 1280, 1600]) {
      await page.setViewportSize({ width, height: 1000 });
      await open(page, '/');
      await expect(page.getByTestId('hero-metric-card')).toHaveCount(4, { timeout: 15_000 });
      await expect(
        page.locator('[data-testid="hero-metric-card"][data-state="loading"]'),
      ).toHaveCount(0);
      const frames = await heroFrames(page);
      // Recorded for the code summary (measured values), never a pass/fail bar of its own.
      console.info(
        `u38-hero ${width} ${language}: ${frames.map((f) => f.height).join('/')} px, overflow ${frames
          .map((f) => f.overflow)
          .join('/')}`,
      );
      if (new Set(frames.map((f) => Math.round(f.height))).size !== 1)
        wrong.push(`${width} ${language}: heights differ`);
      for (const [i, f] of frames.entries()) {
        if (f.height > HERO_CAP + 0.5) wrong.push(`${width} ${language}: card ${i} ${f.height}px`);
        if (f.overflow > 0) wrong.push(`${width} ${language}: card ${i} overflows ${f.overflow}px`);
      }
    }
  }
  expect(wrong).toEqual([]);
  expect(problems()).toEqual([]);
});

test('draws the sparkline at full width, 32px, at the bottom, and shows its dots on focus (AC6.2.2, S10b)', async ({
  page,
}) => {
  const problems = watchProblems(page);
  await open(page, '/');
  const card = page.locator('[data-testid="hero-metric-card"][data-state="default"]').first();
  await expect(card).toBeVisible({ timeout: 15_000 });
  const frame = card.locator('.atlas-metric');
  const sparkline = card.getByTestId('sparkline');
  const [f, s] = [(await frame.boundingBox())!, (await sparkline.boundingBox())!];
  expect(Math.abs(s.width - f.width)).toBeLessThanOrEqual(1);
  expect(Math.round(s.height)).toBe(32);
  expect(Math.abs(s.y + s.height - (f.y + f.height))).toBeLessThanOrEqual(1);
  const hidden = sparkline.locator('[data-testid="sparkline-dot"][data-last="false"]').first();
  await expect(hidden).toHaveCSS('opacity', '0');
  await expect(sparkline.locator('[data-last="true"]')).toHaveCount(1);
  await sparkline.focus();
  // Keyboard focus (focus-visible): move it with Tab so the browser treats it as keyboard focus.
  await page.keyboard.press('Shift+Tab');
  await page.keyboard.press('Tab');
  await expect(sparkline).toBeFocused();
  await expect(hidden).toHaveCSS('opacity', '1');
  await expect(sparkline).toHaveCSS('outline-width', '2px');
  expect(problems()).toEqual([]);
});

test('says a trace row reason once and draws the gauge on one line (AC6.4.2, AC6.4.3, BR384.4, BR384.5)', async ({
  page,
}) => {
  const problems = watchProblems(page);
  await open(page, '/trace');
  const table = page.getByTestId('u9-list-table');
  await expect(table.locator('tbody tr').first()).toBeVisible({ timeout: 15_000 });
  const rows = await page.evaluate(() =>
    [...document.querySelectorAll('[data-testid="u9-list-table"] tbody tr')].map((tr) => {
      const text = tr.textContent ?? '';
      const reasons = ['추적 정보 없음', '아직 추적 전'].map((r) => text.split(r).length - 1);
      const gauge = tr.querySelector('[data-testid="gauge-cell"]');
      const bar = gauge?.querySelector('.atlas-gauge-cell__track')?.getBoundingClientRect();
      const label = gauge
        ?.querySelector('[data-testid="gauge-cell-text"]')
        ?.getBoundingClientRect();
      return {
        reasons,
        badge: tr.querySelector('[data-testid="u38-row-reason"]') !== null,
        gauge:
          bar && label ? Math.abs(bar.top + bar.height / 2 - (label.top + label.height / 2)) : null,
        named: gauge ? (gauge.getAttribute('aria-label') ?? '').trim() !== '' : null,
      };
    }),
  );
  const wrong: string[] = [];
  for (const [i, r] of rows.entries()) {
    const total = r.reasons[0]! + r.reasons[1]!;
    if (total > 1) wrong.push(`row ${i}: reason ${total} times`);
    if (total === 1 && !r.badge) wrong.push(`row ${i}: reason not in the badge`);
    if (r.gauge !== null && r.gauge > 2) wrong.push(`row ${i}: gauge off one line by ${r.gauge}`);
    if (r.named === false) wrong.push(`row ${i}: unnamed meter`);
  }
  expect(rows.some((r) => r.gauge !== null)).toBe(true);
  expect(wrong).toEqual([]);
  expect(problems()).toEqual([]);
});

test('fits every column of the explorer intent table beside the tree at 1440px (AC6.4.4, BR384.6)', async ({
  page,
}) => {
  const problems = watchProblems(page);
  // At 1440px the shell navigation starts collapsed (below 1600px, U21): the tree and the table
  // share the content width.
  await page.setViewportSize({ width: 1440, height: 900 });
  await open(page, '/explore');
  const list = page.getByTestId('intent-list');
  await expect(list.locator('tbody tr').first()).toBeVisible({ timeout: 15_000 });
  const fit = await page.evaluate(() => {
    const root = document.querySelector('[data-testid="intent-list"]')!;
    const table = root.querySelector('table')!;
    const area = table.parentElement!.getBoundingClientRect();
    const last = [...table.querySelectorAll('thead th')].at(-1)!.getBoundingClientRect();
    return { lastRight: last.right, areaRight: area.right };
  });
  expect(fit.lastRight).toBeLessThanOrEqual(fit.areaRight + 1);
  expect(problems()).toEqual([]);
});
