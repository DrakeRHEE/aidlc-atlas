// U39 end to end (US9.1 AC9.1.1-AC9.1.4, US9.2 AC9.2.2-AC9.2.5; BR391-BR396; NFR3.391, NFR3.392,
// NFR9.392; security-design.md A-1, A-2) on the sample records of the 4781 server with made-up
// route answers only. The server's settings are NEVER written: GET /settings, /status and
// /demo/featured are answered from the real answers patched per test, and PUT /settings (the
// theme item, the data item) is caught and echoed back (beforeEach checks both). Covered: the
// one-line top bar at 900 / 1023 / 1024 / 1440 px for the longest combinations, the keyboard
// paths, axe at zero findings of any impact in five states x light and dark, the dashboard
// layout at 1440 px and its 912 px grid boundary, the closable sample notice and demo scene 1,
// with no console error, page error or 4xx/5xx answer. The real Chromium build runs this file
// (the U14 / U21 / U24-U31 precedent).
import { expect, test, type APIRequestContext, type Page, type Route } from '@playwright/test';
import { axeViolations } from '../helpers/axe.ts';
import { watchProblems } from '../helpers/problems.ts';

test.use({ channel: 'chromium' });

type Lang = 'ko' | 'en';
type Theme = 'light' | 'dark';
interface FakeState {
  lang: Lang;
  theme: Theme;
  /** The snapshot's mode (meta.dataMode of /status). */
  mode: 'demo' | 'real';
  /** The read of the saved other mode failed (switchStateOf: failed). */
  failed: boolean;
  unreadable: number;
  /** /demo/featured says this repository is a source (the sample notice shows). */
  self: boolean;
}

type Body = { data: Record<string, unknown>; meta: Record<string, unknown> };
const WIDTHS = [900, 1023, 1024, 1440] as const;
const FAKE_HEADER = 'x-u39-fake';

let state: FakeState;
const initial = (): FakeState => ({
  lang: 'ko',
  theme: 'light',
  mode: 'demo',
  failed: false,
  unreadable: 0,
  self: false,
});

/** Answers /status, /demo/featured and /settings from `state`; PUT /settings never reaches the server. */
async function fakeShell(page: Page): Promise<void> {
  await page.route(
    (url) => url.pathname === '/api/v1/status',
    async (route: Route) => {
      const body = (await (await route.fetch()).json()) as Body;
      const other = state.mode === 'demo' ? 'real' : 'demo';
      await route.fulfill({
        json: {
          data: {
            ...body.data,
            state: state.failed ? 'failed' : 'idle',
            lastFailureAt: state.failed ? '2026-11-15T09:00:00.000Z' : null,
            settingsDataMode: state.failed ? other : state.mode,
            unreadableLines: state.unreadable,
          },
          meta: { ...body.meta, dataMode: state.mode },
        },
      });
    },
  );
  await page.route(
    (url) => url.pathname === '/api/v1/demo/featured',
    async (route: Route) => {
      const body = (await (await route.fetch()).json()) as Body;
      await route.fulfill({
        json: { ...body, data: { ...body.data, mode: 'demo', selfIncluded: state.self } },
      });
    },
  );
  await page.route(
    (url) => url.pathname === '/api/v1/settings',
    async (route: Route) => {
      const request = route.request();
      const body = (await (await route.fetch({ method: 'GET' })).json()) as Body;
      if (request.method() === 'PUT') {
        const change = request.postDataJSON() as Partial<{ language: Lang; theme: Theme }>;
        if (change.language) state.lang = change.language;
        if (change.theme) state.theme = change.theme;
      }
      await route.fulfill({
        headers: { [FAKE_HEADER]: '1' },
        json: { ...body, data: { ...body.data, language: state.lang, theme: state.theme } },
      });
    },
  );
}

async function serverSettings(request: APIRequestContext): Promise<unknown> {
  return ((await (await request.get('/api/v1/settings')).json()) as Body).data;
}

test.beforeEach(async ({ page, request }) => {
  state = initial();
  await fakeShell(page);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  // The catch works: a PUT from the page is answered here and the server keeps its settings.
  const before = await serverSettings(request);
  await page.goto('/api/v1/health');
  const answered = await page.evaluate(async (header) => {
    const res = await fetch('/api/v1/settings', {
      method: 'PUT',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ theme: 'dark' }),
    });
    return res.headers.get(header);
  }, FAKE_HEADER);
  expect(answered).toBe('1');
  expect(await serverSettings(request)).toEqual(before);
  state = initial();
});

/** Opens the dashboard with `change` applied and waits for its parts. */
async function open(page: Page, change: Partial<FakeState> = {}, width = 1440): Promise<void> {
  Object.assign(state, change);
  await page.setViewportSize({ width, height: 900 });
  await page.goto('/');
  await expect(page.getByTestId('dashboard-org-table')).toBeVisible({ timeout: 15_000 });
  await expect(page.getByTestId('hero')).toHaveAttribute('data-phase', 'ready', {
    timeout: 15_000,
  });
  await expect(page.getByTestId('u10-savings')).toBeVisible({ timeout: 15_000 });
  await expect(page.getByTestId('u4-slot-recent-item').first()).toBeVisible();
}

async function settled(page: Page): Promise<void> {
  await page.waitForFunction(() =>
    document.getAnimations().every((a) => a.playState !== 'running'),
  );
}

/**
 * The bar's height, the spread of its visible items' top edges and how far the last item runs
 * past the window's right edge (above 0: something is cut off or overlaps).
 */
async function barLine(page: Page): Promise<{ height: number; spread: number; past: number }> {
  return page.evaluate(() => {
    const bar = document.getElementById('atlas-top-bar')!;
    const boxes = [
      bar.querySelector('[data-testid="top-bar-app-name"]')!,
      ...bar.querySelectorAll('[data-testid="top-bar-slots"] > *'),
      ...bar.querySelectorAll('[data-testid="u2-top-bar"] > *'),
    ]
      .map((el) => el.getBoundingClientRect())
      .filter((r) => r.width > 0 && r.height > 0);
    const tops = boxes.map((r) => r.top + r.height / 2 - Math.min(r.height, 28) / 2);
    return {
      height: bar.getBoundingClientRect().height,
      spread: Math.max(...tops) - Math.min(...tops),
      past: Math.max(...boxes.map((r) => r.right)) - document.documentElement.clientWidth,
    };
  });
}

async function checkWidths(page: Page, label: string): Promise<string[]> {
  const found: string[] = [];
  for (const width of WIDTHS) {
    await page.setViewportSize({ width, height: 900 });
    // The narrow judgement follows the media list's change event (BR391.1).
    await expect(page.getByTestId('top-bar-mode-switch')).toHaveCount(width < 1024 ? 0 : 1);
    const line = await barLine(page);
    if (line.height > 56 || line.spread > 8 || line.past > 0)
      found.push(`${label} ${width}px: height ${line.height}, spread ${line.spread}, ${line.past}`);
  }
  return found;
}

test.describe('one-line top bar (AC9.1.1, AC9.1.2, BR391.4)', () => {
  for (const lang of ['ko', 'en'] as const) {
    test(`stays on one line from 900 px up, ${lang}, sample + self and real, 12 unreadable`, async ({
      page,
    }) => {
      const problems = watchProblems(page);
      const found: string[] = [];
      await open(page, { lang, mode: 'demo', self: true, unreadable: 12 });
      await expect(page.getByTestId('u7-sample-info')).toBeVisible();
      found.push(...(await checkWidths(page, `${lang} sample`)));
      await open(page, { lang, mode: 'real', self: false, unreadable: 12 });
      found.push(...(await checkWidths(page, `${lang} real`)));
      expect(found).toEqual([]);
      expect(problems()).toEqual([]);
    });
  }

  test('stays on one line with a switch failure and 12 unreadable records, en (BR391.4 (3))', async ({
    page,
  }) => {
    const found: string[] = [];
    for (const mode of ['demo', 'real'] as const) {
      await open(page, { lang: 'en', mode, failed: true, unreadable: 12 });
      await expect(page.getByTestId('top-bar-switch-failed')).toBeVisible();
      found.push(...(await checkWidths(page, `en failed ${mode}`)));
      // Wide and failed: the count rides on [Settings] instead of the text.
      await expect(page.getByTestId('top-bar-unreadable')).toHaveCount(0);
      await expect(page.getByTestId('top-bar-settings-badge')).toHaveText('12');
    }
    expect(found).toEqual([]);
  });
});

test('reaches the narrow menu items, the info popover, the notice close and the hero toggle by keyboard (A-2)', async ({
  page,
}) => {
  await open(page, { mode: 'demo', self: true, unreadable: 12 }, 1000);
  const settings = page.getByTestId('top-bar-settings').getByRole('button');
  // Review Minor 2: the name starts with the drawn "설정" and "12".
  await expect(settings).toHaveAccessibleName('설정 12, 읽지 못한 기록 12개');
  await settings.focus();
  await page.keyboard.press('Enter');
  const reached: string[] = [];
  for (let i = 0; i < 8; i += 1) {
    const id = await page.evaluate(
      () => document.activeElement?.closest('li[data-testid]')?.getAttribute('data-testid') ?? '',
    );
    if (id === 'top-bar-real-data' || id === 'top-bar-unreadable-item') reached.push(id);
    await page.keyboard.press('ArrowDown');
  }
  expect([...new Set(reached)]).toEqual(['top-bar-real-data', 'top-bar-unreadable-item']);
  await page.keyboard.press('Escape');
  await expect(settings).toBeFocused();
  // The info button: Tab reaches it from the data mode text side, Enter opens, Escape closes.
  const info = page.getByRole('button', { name: '샘플 안내 보기' });
  await page.getByTestId('top-bar-app-name').focus();
  for (let i = 0; i < 6 && !(await info.evaluate((el) => el === document.activeElement)); i += 1)
    await page.keyboard.press('Tab');
  await expect(info).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.getByTestId('u7-sample-info-text')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.getByTestId('u7-sample-info-text')).toHaveCount(0);
  await expect(info).toBeFocused();
  // The notice's close button: Enter, then the focus is on the page h1.
  await page.getByRole('button', { name: '알림 닫기' }).focus();
  await page.keyboard.press('Enter');
  await expect(page.getByTestId('u7-sample-notice')).toHaveCount(0);
  await expect(page.getByRole('heading', { level: 1 })).toBeFocused();
  // The hero toggle keeps the focus (BR394.2).
  const toggle = page.getByTestId('table-view-toggle-button');
  await toggle.focus();
  await page.keyboard.press('Enter');
  await expect(page.getByTestId('hero-table-title')).toBeVisible();
  await expect(toggle).toBeFocused();
});

/** axe in light, then the theme item (caught PUT) and axe in dark, after `prepare` each time. */
async function axeBothThemes(page: Page, label: string, prepare: () => Promise<void>) {
  const findings: string[] = [];
  await prepare();
  await settled(page);
  findings.push(...(await axeViolations(page, `${label} light`)));
  await page.keyboard.press('Escape');
  await page.getByTestId('top-bar-settings').getByRole('button').click();
  await page.getByTestId('top-bar-theme').click();
  await expect(page.locator('body.awsui-dark-mode')).toHaveCount(1);
  await prepare();
  await settled(page);
  findings.push(...(await axeViolations(page, `${label} dark`)));
  return findings;
}

test.describe('axe at zero findings of any impact, light and dark (NFR3.391, A-1)', () => {
  test('1: wide bar, dashboard and the inline sample notice at 1440 px', async ({ page }) => {
    const problems = watchProblems(page);
    await open(page, { mode: 'demo', self: true });
    await expect(page.getByTestId('u7-sample-notice')).toBeVisible();
    expect(await axeBothThemes(page, 'wide', async () => undefined)).toEqual([]);
    expect(problems()).toEqual([]);
  });

  test('2: narrow bar at 1000 px with the menu open, the count badge and a switch failure', async ({
    page,
  }) => {
    await open(page, { mode: 'demo', failed: true, unreadable: 12 }, 1000);
    await expect(page.getByTestId('top-bar-settings-badge')).toHaveText('12');
    const openMenu = async () => {
      await page.getByTestId('top-bar-settings').getByRole('button').click();
      await expect(page.getByTestId('top-bar-unreadable-item')).toBeVisible();
    };
    expect(await axeBothThemes(page, 'narrow menu', openMenu)).toEqual([]);
  });

  test('3: the info popover open', async ({ page }) => {
    await open(page, { mode: 'demo', self: true });
    const openPopover = async () => {
      await page.getByRole('button', { name: '샘플 안내 보기' }).click();
      await expect(page.getByTestId('u7-sample-info-text')).toBeVisible();
    };
    expect(await axeBothThemes(page, 'popover', openPopover)).toEqual([]);
  });

  test('4: the hero table view and the detailed numbers expanded', async ({ page }) => {
    await open(page);
    await page.getByTestId('table-view-toggle-button').click();
    await expect(page.getByTestId('hero-table-title')).toBeVisible();
    const header = page.getByTestId('dashboard-detailed-numbers').getByRole('button').first();
    await header.click();
    await expect(header).toHaveAttribute('aria-expanded', 'true');
    expect(await axeBothThemes(page, 'hero table', async () => undefined)).toEqual([]);
  });

  test('5: the stacked dashboard at a 900 px window', async ({ page }) => {
    await open(page, {}, 900);
    // Stacked first: the right cell starts where the left one does, below it (BR393.4).
    const left = (await page.getByTestId('slot-dashboard.recentDecisions').boundingBox())!;
    const right = (await page.getByTestId('slot-dashboard.assurance').boundingBox())!;
    expect(Math.abs(right.x - left.x)).toBeLessThan(2);
    expect(right.y).toBeGreaterThanOrEqual(left.y + left.height);
    expect(await axeBothThemes(page, 'stacked', async () => undefined)).toEqual([]);
  });
});

const box = async (page: Page, id: string) => (await page.getByTestId(id).first().boundingBox())!;

test('lays the dashboard out at 1440 px: order, 8:4 cells, row heights, 20 px gaps, metric savings, one-line decisions (AC9.2.2-AC9.2.5)', async ({
  page,
}) => {
  const problems = watchProblems(page);
  await open(page);
  const ids = [
    'u10-lead',
    'slot-dashboard.hero',
    'dashboard-detailed-numbers',
    'slot-dashboard.recentDecisions',
    'dashboard-org-table',
  ];
  const boxes = [];
  for (const id of ids) boxes.push(await box(page, id));
  for (let i = 1; i < boxes.length; i += 1) expect(boxes[i]!.y).toBeGreaterThan(boxes[i - 1]!.y);
  // The groups below the hero are 20 px apart (BR393.6), measured on what is drawn: the grid
  // rows' own boxes reach 10 px past their cells (the grid's gutter margins).
  const assurance = await box(page, 'slot-dashboard.assurance');
  const bottoms = [
    boxes[1]!.y + boxes[1]!.height,
    boxes[2]!.y + boxes[2]!.height,
    Math.max(boxes[3]!.y + boxes[3]!.height, assurance.y + assurance.height),
  ];
  for (let i = 0; i < bottoms.length; i += 1) {
    expect(boxes[i + 2]!.y - bottoms[i]!).toBeGreaterThanOrEqual(19.5);
  }
  // U43 (SD-6): the team status container is the last group, 20 px below the organization row.
  const savings = await box(page, 'slot-dashboard.savings');
  const team = page.getByTestId('team-status');
  await expect(team).toBeVisible({ timeout: 15_000 });
  const teamBox = (await team.boundingBox())!;
  expect(
    teamBox.y - Math.max(boxes[4]!.y + boxes[4]!.height, savings.y + savings.height),
  ).toBeGreaterThanOrEqual(19.5);
  const pairs: Array<[string, string]> = [
    ['slot-dashboard.recentDecisions', 'slot-dashboard.assurance'],
    ['dashboard-org-table', 'slot-dashboard.savings'],
  ];
  for (const [l, r] of pairs) {
    const left = await box(page, l);
    const right = await box(page, r);
    // Side by side, 8:4 (the gutter makes it a little under 2), top edges aligned.
    expect(Math.abs(left.y - right.y)).toBeLessThan(2);
    expect(left.width / right.width).toBeGreaterThan(1.8);
    expect(left.width / right.width).toBeLessThan(2.2);
    // Heights of the cells' first containers differ by at most half the taller (BR393.5).
    const [hl, hr] = await page.evaluate(
      ([a, b]) =>
        [a, b].map(
          (id) =>
            document
              .querySelector(`[data-testid="${id}"] [class*="awsui_root_14iqq"]`)!
              .getBoundingClientRect().height,
        ),
      [l, r] as const,
    );
    expect((Math.max(hl!, hr!) - Math.min(hl!, hr!)) / Math.max(hl!, hr!)).toBeLessThanOrEqual(0.5);
  }
  // The savings amount is smaller than a hero number (BR396.1).
  const sizes = await page.evaluate(() =>
    ['[data-testid="u10-savings-amount"]', '[data-testid="hero"] .atlas-metric .atlas-number'].map(
      (q) => parseFloat(getComputedStyle(document.querySelector(q)!).fontSize),
    ),
  );
  expect(sizes[0]!).toBeLessThan(sizes[1]!);
  // Each recent decision is one line at 1440 px (BR395.1).
  for (const row of await page.getByTestId('u4-slot-recent-item').all()) {
    expect((await row.boundingBox())!.height).toBeLessThanOrEqual(30);
  }
  expect(problems()).toEqual([]);
});

test('puts the two cells side by side on a grid wider than 912 px and stacks them at 912 (BR393.4)', async ({
  page,
}) => {
  await open(page, {}, 1200);
  // The Cloudscape grid judges its own width; the window minus that width is fixed while the
  // navigation stays collapsed (it is judged once at mount, below 1600 px).
  const row = page.getByTestId('dashboard-row-decisions').locator(':scope > div').first();
  const offset = 1200 - (await row.boundingBox())!.width;
  const sideBySide = async (gridWidth: number): Promise<boolean> => {
    await page.setViewportSize({ width: Math.round(gridWidth + offset), height: 900 });
    await expect.poll(async () => Math.round((await row.boundingBox())!.width)).toBe(gridWidth);
    const left = await box(page, 'slot-dashboard.recentDecisions');
    const right = await box(page, 'slot-dashboard.assurance');
    return Math.abs(left.y - right.y) < 2 && right.x > left.x;
  };
  // Measured: Cloudscape's s breakpoint is "wider than 912 px" of the grid's own box (code
  // summary, deviation from BR393.4's "912 px and wider").
  await expect.poll(() => sideBySide(913)).toBe(true);
  await expect.poll(() => sideBySide(912)).toBe(false);
});

test('closes the sample notice for good: another screen, then a reload (AC9.1.4, BR392.3)', async ({
  page,
}) => {
  const problems = watchProblems(page);
  await open(page, { mode: 'demo', self: true });
  const notice = page.getByTestId('u7-sample-notice');
  await expect(notice).toBeVisible();
  // Below the breadcrumbs and above the page title, not in the notices bar (BR392.4).
  const alert = await box(page, 'shell-inline-notice-u7-sample-self');
  expect(alert.y).toBeLessThan((await page.getByRole('heading', { level: 1 }).boundingBox())!.y);
  await expect(page.getByTestId('shell-notices').getByTestId('u7-sample-notice')).toHaveCount(0);
  await page.getByRole('button', { name: '알림 닫기' }).click();
  await expect(notice).toHaveCount(0);
  await page.goto('/intents');
  await expect(page.getByTestId('u3-intent-list')).toBeVisible({ timeout: 15_000 });
  await expect(notice).toHaveCount(0);
  await page.reload();
  await expect(page.getByTestId('u3-intent-list')).toBeVisible({ timeout: 15_000 });
  await expect(page.getByTestId('u7-sample-info')).toBeVisible();
  await expect(notice).toHaveCount(0);
  expect(problems()).toEqual([]);
});

test('demo scene 1 highlights the organization list (BR393.2)', async ({ page }) => {
  await open(page);
  await page.getByTestId('u7-demo-start').click();
  await expect(page.getByTestId('u7-guide-panel')).toBeVisible();
  const table = page.getByTestId('dashboard-org-table');
  await expect
    .poll(() => table.evaluate((el) => (el as HTMLElement).style.outline))
    .toContain('solid');
  await expect(page.getByTestId('u7-guide-live')).toContainText('강조됨: 조직 목록');
  await expect(page.getByTestId('u7-guide-highlight-missing')).toHaveCount(0);
});
