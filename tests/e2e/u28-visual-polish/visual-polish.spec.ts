// U28 end to end (US9.2 AC9.2.1, US10.1 AC10.1.1, AC10.1.2; BR262.1, BR262.2, BR263.1-BR263.4;
// NFR3.281, NFR6.281, NFR7.281) on the sample records, with route substitutions only (no writes,
// made-up values): (1) the cost screen's two donuts and the share bars - the agent side in the
// agent colours (--atlas-g-agent-*), its first three slices in colours the model side does not
// use, the ninth agent and later as the neutral "other" slice - with axe finding nothing of any
// impact in light and dark; (2) the people screen's three empty states (unresolved clones with
// the ✓ tone, merge suggestions, the people list) and axe; (3) the explorer's first screen and
// axe; (4) the eight frequently seen tables' empty states and axe; (5) the empty-states chunk
// blocked - every place keeps today's line, the intent list's [Clear filters] still works and the
// only console error is the blocked chunk's own. Empty states are measured after the lazy kit has
// appeared. No console error, page error or 4xx/5xx answer otherwise; the real Chromium build
// runs this file (the U14 / U21 / U24 / U25 precedent).
import { expect, test, type APIRequestContext, type Page } from '@playwright/test';
import { E2E_PORT } from '../../../playwright.config.ts';
import type { CostSummary, ShareRow } from '../../../src/shared/contracts/index.ts';
import { axeViolations } from '../helpers/axe.ts';
import { watchProblems } from '../helpers/problems.ts';

test.use({ channel: 'chromium' });

const ORIGIN = `http://127.0.0.1:${E2E_PORT}`;
const headers = { origin: ORIGIN };
const THEMES = ['light', 'dark'] as const;
type Theme = (typeof THEMES)[number];
const DEMO_INTENT = 'github.com/demo-platform/orders/default/261015-checkout-redesign';
const DEMO_SPACE = 'github.com/demo-platform/orders/default';

async function settings(request: APIRequestContext, theme: Theme = 'light'): Promise<void> {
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

test.beforeEach(async ({ request }) => settings(request));
test.afterEach(async ({ request }) => settings(request));

/** axe once every running animation has finished (the U24 / U25 precedent; bar unchanged). */
async function settledAxe(page: Page, label: string): Promise<string[]> {
  await page.waitForFunction(() =>
    document.getAnimations().every((a) => a.playState !== 'running'),
  );
  return axeViolations(page, label);
}

/** Replaces the JSON `data` (and optionally `meta`) of the answers whose path matches. */
async function substitute(
  page: Page,
  pathname: (path: string) => boolean,
  patch: (body: { data: unknown; meta?: Record<string, unknown> }) => {
    data: unknown;
    meta?: Record<string, unknown>;
  },
): Promise<void> {
  await page.route(
    (url) => pathname(url.pathname),
    async (route) => {
      const response = await route.fetch();
      const body = (await response.json()) as { data: unknown; meta?: Record<string, unknown> };
      await route.fulfill({ response, json: { ...body, ...patch(body) } });
    },
  );
}

/** The kit of a place, once the lazy `empty-states` chunk has drawn it. */
async function kitOf(page: Page, testId: string) {
  const kit = page.getByTestId(testId).getByTestId('empty-state');
  await expect(kit).toBeVisible({ timeout: 15_000 });
  return kit;
}

/** Ten made-up agents with an amount, so the ninth and tenth fall into "other". */
const TEN_AGENTS: ShareRow[] = Array.from({ length: 10 }, (_, i) => ({
  name: `agent-${String.fromCharCode(97 + i)}`,
  usd: `${(10 - i).toFixed(2)}`,
  percent: Math.round(((10 - i) * 1000) / 55) / 10,
  partlyUnpriced: false,
}));

/** The var(--atlas-g-*) fills of a donut's slices, in drawing order, without repeats. */
async function sliceFills(page: Page, testId: string): Promise<string[]> {
  return page.getByTestId(testId).evaluate((root) => {
    const out: string[] = [];
    for (const path of root.querySelectorAll('svg path')) {
      const fill = path.getAttribute('fill') ?? (path as SVGElement).style.fill ?? '';
      if (fill.startsWith('var(--atlas-g-') && !out.includes(fill)) out.push(fill);
    }
    return out;
  });
}

test('cost donuts and bars: agents in the agent colours, apart from the models (AC9.2.1, NFR3.281)', async ({
  page,
  request,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const findings: string[] = [];
  for (const theme of THEMES) {
    await settings(request, theme);
    await page.unroute('**');
    await substitute(
      page,
      (p) => p === '/api/v1/cost/summary',
      (body) => ({ data: { ...(body.data as CostSummary), byAgent: TEN_AGENTS } }),
    );
    const problems = watchProblems(page);
    await page.goto('/cost');
    await expect(page.getByTestId('u5-chart-agent')).toBeVisible({ timeout: 15_000 });
    const agentFills = await sliceFills(page, 'u5-chart-agent');
    const modelFills = await sliceFills(page, 'u5-chart-model');
    // U41 (BR414.2): six named agent colours, then the neutral "other" slice for the seventh to
    // the tenth (were eight and the ninth / tenth).
    expect(agentFills).toEqual([
      ...Array.from({ length: 6 }, (_, i) => `var(--atlas-g-agent-${i + 1})`),
      'var(--atlas-g-neutral)',
    ]);
    expect(modelFills[0]).toBe('var(--atlas-g-model-1)');
    // AC9.2.1: the first three slices of the two donuts share no colour.
    expect(agentFills.slice(0, 3).filter((c) => modelFills.includes(c))).toEqual([]);
    // U41 (BR414.1): the bars are the agent container's "표로 보기" view.
    await page.getByTestId('u5-share-agent-card').getByTestId('table-view-toggle-button').click();
    await expect(page.getByTestId('u5-share-agent').getByTestId('u5-share-bar')).toHaveCount(10);
    // The bars use the same colour per agent as the donut (BR262.2).
    const bars = await page
      .getByTestId('u5-share-agent')
      .getByTestId('u5-share-bar')
      .evaluateAll((els) => els.map((e) => (e as HTMLElement).style.backgroundColor));
    expect(bars.slice(0, 6)).toEqual(agentFills.slice(0, 6));
    expect(bars.slice(6)).toEqual(Array.from({ length: 4 }, () => 'var(--atlas-g-neutral)'));
    if (theme === 'dark') await expect(page.locator('body.awsui-dark-mode')).toHaveCount(1);
    findings.push(...(await settledAxe(page, `${theme} cost`)));
    expect(problems()).toEqual([]);
  }
  expect(findings).toEqual([]);
});

test('people screen: three empty states, the clones one in the ✓ tone (AC10.1.2, NFR3.281)', async ({
  page,
  request,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const findings: string[] = [];
  for (const theme of THEMES) {
    await settings(request, theme);
    await page.unroute('**');
    await substitute(
      page,
      (p) => p === '/api/v1/people',
      (body) => ({
        data: {
          ...(body.data as Record<string, unknown>),
          people: [],
          unresolvedClones: [],
          mergeSuggestions: [],
        },
        meta: {
          ...body.meta,
          peoplePage: { page: 1, pageSize: 50, total: 0 },
          unresolvedPage: { page: 1, pageSize: 50, total: 0 },
        },
      }),
    );
    const problems = watchProblems(page);
    await page.goto('/people');
    const clones = await kitOf(page, 'people-unresolved-empty');
    await expect(clones).toHaveAttribute('data-positive', 'true');
    await expect(clones.getByTestId('empty-state-title')).toHaveText(
      '모든 클론이 사람과 연결됐습니다',
    );
    await expect(clones.getByTestId('empty-state-check')).toHaveAttribute('aria-hidden', 'true');
    const merge = await kitOf(page, 'people-suggestions-empty');
    await expect(merge.getByTestId('empty-state-title')).toHaveText('묶을 후보가 없습니다');
    const list = await kitOf(page, 'people-list-empty');
    await expect(list.getByTestId('empty-state-title')).toHaveText('아직 사람이 없습니다');
    findings.push(...(await settledAxe(page, `${theme} people`)));
    expect(problems()).toEqual([]);
  }
  expect(findings).toEqual([]);
});

test('explorer first screen: "pick an organization" with its description (AC10.1.1, NFR3.281)', async ({
  page,
  request,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const findings: string[] = [];
  for (const theme of THEMES) {
    await settings(request, theme);
    const problems = watchProblems(page);
    await page.goto('/explore');
    const kit = await kitOf(page, 'explorer-no-selection');
    await expect(kit.getByTestId('empty-state-title')).toHaveText('조직을 골라 시작하세요');
    await expect(kit.getByTestId('empty-state-description')).toHaveText(
      '왼쪽 트리에서 조직이나 프로젝트를 고르면 상세가 보입니다',
    );
    findings.push(...(await settledAxe(page, `${theme} explorer`)));
    expect(problems()).toEqual([]);
  }
  expect(findings).toEqual([]);
});

interface EmptyTable {
  readonly label: string;
  readonly url: string;
  readonly testId: string;
  readonly title: string;
  readonly description: string;
  readonly empty?: {
    readonly path: (p: string) => boolean;
    readonly data: (d: unknown) => unknown;
  };
}

/** The eight frequently seen tables, emptied by a substituted answer or a query matching nothing. */
const EIGHT: readonly EmptyTable[] = [
  {
    label: 'settings',
    url: '/settings',
    testId: 'settings-sources-empty',
    title: '등록한 출처가 없습니다',
    description: '위에서 AI-DLC 워크스페이스 폴더를 더하면 기록을 읽기 시작합니다',
    empty: { path: (p) => p === '/api/v1/sources', data: () => [] },
  },
  {
    label: 'intents',
    url: `/intents?orgKey=${encodeURIComponent('github.com/nobody')}`,
    testId: 'u3-intent-empty',
    title: '조건에 맞는 인텐트가 없습니다',
    description: '필터를 바꾸거나 지우면 다시 보입니다',
  },
  {
    label: 'feed',
    url: `/intents/${encodeURIComponent(DEMO_INTENT)}?tab=decisions`,
    testId: 'u4-feed-empty',
    title: '아직 기록된 의사결정이 없습니다',
    description: '필터를 바꾸거나, 단계가 진행되어 결정이 쌓이면 여기에 보입니다',
    empty: { path: (p) => p.endsWith('/events'), data: () => [] },
  },
  {
    label: 'search',
    url: '/decisions?q=u28-nothing-matches-this',
    testId: 'u4-search-empty',
    title: '조건에 맞는 의사결정이 없습니다',
    description: '검색어나 기간을 바꿔 보세요',
  },
  {
    label: 'trace',
    url: '/trace',
    testId: 'u9-list-empty',
    title: '인텐트가 없습니다.',
    description: '출처를 더하거나 다른 조직을 고르면 인텐트가 보입니다',
    empty: { path: (p) => p === '/api/v1/trace/intents', data: () => [] },
  },
  {
    label: 'cost table',
    url: '/cost',
    testId: 'u5-table-empty',
    title: '표에 보일 줄이 없습니다.',
    description: '기간을 넓히거나 다른 범위를 골라 보세요',
    empty: {
      path: (p) => p === '/api/v1/cost/summary',
      data: (d) => ({ ...(d as CostSummary), rows: [] }),
    },
  },
  {
    label: 'team',
    url: `/spaces/${encodeURIComponent(DEMO_SPACE)}`,
    testId: 'space-empty',
    title: '이 팀에는 아직 인텐트가 없습니다',
    description: '이 팀의 첫 인텐트가 기록되면 여기에 보입니다',
    empty: {
      path: (p) => p.startsWith('/api/v1/spaces/'),
      data: (d) => ({ ...(d as Record<string, unknown>), intents: [] }),
    },
  },
];

test('the eight frequently seen tables draw the kit with their description (BR263.2, NFR3.281)', async ({
  page,
  request,
}) => {
  test.setTimeout(120_000);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const findings: string[] = [];
  for (const theme of THEMES) {
    await settings(request, theme);
    for (const table of EIGHT) {
      await page.unroute('**');
      if (table.empty) {
        const { path, data } = table.empty;
        await substitute(page, path, (body) => ({ data: data(body.data) }));
      }
      const problems = watchProblems(page);
      await page.goto(table.url);
      const kit = await kitOf(page, table.testId);
      await expect(kit.getByTestId('empty-state-description')).toHaveText(table.description);
      // The title is today's empty wording, unchanged (BR263.2).
      await expect(kit.getByTestId('empty-state-title')).toHaveText(table.title);
      await expect(kit).toHaveAttribute('data-positive', 'false');
      findings.push(...(await settledAxe(page, `${theme} ${table.label}`)));
      expect(problems(), table.label).toEqual([]);
    }
  }
  // The people list (the eighth table of the list) is checked in the people screen test.
  expect(findings).toEqual([]);
});

test('a blocked empty-states chunk keeps the fallback lines and their actions (NFR6.281)', async ({
  page,
}) => {
  await page.route('**/assets/empty-states-*.js', (route) => route.abort('failed'));
  const problems = watchProblems(page);
  await page.goto(`/intents?orgKey=${encodeURIComponent('github.com/nobody')}`);
  const place = page.getByTestId('u3-intent-empty');
  await expect(place.getByTestId('empty-state-fallback')).toContainText(
    '조건에 맞는 인텐트가 없습니다',
  );
  // Give the failed import time to settle; the place stays on its line, the kit never comes.
  await page.waitForTimeout(500);
  await expect(place.getByTestId('empty-state')).toHaveCount(0);
  await place.getByTestId('u3-intent-clear').click();
  await expect(page).toHaveURL(/\/intents$/);
  await expect(page.getByTestId('u3-intent-range')).toBeVisible({ timeout: 15_000 });
  await expect(page.getByTestId('u3-intent-empty')).toHaveCount(0);
  // The only console errors are the blocked chunk's own load failure (no page error, no 4xx/5xx).
  const seen = problems();
  expect(seen.every((p) => p.startsWith('console:') && /ERR_FAILED|empty-states/.test(p))).toBe(
    true,
  );
});
