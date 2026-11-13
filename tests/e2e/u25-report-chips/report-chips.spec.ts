// U25 end to end (BR231-BR235; AC1.3.1, AC5.3.1, AC5.3.2; NFR3.251, NFR3.252, NFR7.251) on the
// sample records, with route substitutions only (no writes): (1) the four hero chip states
// (up in points, down relative, none, new) after the lazy chip chunk arrives, with the period
// line and axe finding nothing of any impact in light and dark; (2) the report decision-table
// rows (chips, words, the cost note popover open) with axe in light and dark and the keyboard
// (Tab to the note icon, Enter opens, Esc closes, focus kept); (3) the layout at 900, 1280 and
// 1600 px x ko, en with the longest values (hero "$123,456" + "▲ +12.3%p" / "▲ +2685%", report
// en "▲ +2685% (prior 366 days)" + the note icon) - card heights, the chip on the number's line,
// no horizontal overflow, no overlap; (4) the real "지난주" report at 1600x1000: the cost card's
// change does not cross a neighbouring card; (5) an old hero answer without delta draws no chip
// and the earlier period line. No console error, page error or 4xx/5xx answer on the screens
// checked; the real Chromium build runs this file (the U14 / U21 / U24 precedent).
import { expect, test, type APIRequestContext, type Page } from '@playwright/test';
import { E2E_PORT } from '../../../playwright.config.ts';
import type {
  Delta,
  HeroMetric,
  HeroMetricsData,
  PeriodDelta,
  ReportTrend,
} from '../../../src/shared/contracts/index.ts';
import { axeViolations } from '../helpers/axe.ts';
import { watchProblems } from '../helpers/problems.ts';

test.use({ channel: 'chromium' });

const ORIGIN = `http://127.0.0.1:${E2E_PORT}`;
const headers = { origin: ORIGIN };
const REPORT_URL = '/reports?preset=custom&from=2026-10-01&to=2026-10-31';

async function settings(
  request: APIRequestContext,
  options: { theme?: 'light' | 'dark'; language?: 'ko' | 'en' } = {},
): Promise<void> {
  await request.put('/api/v1/settings', {
    headers,
    data: {
      dataMode: 'demo',
      language: options.language ?? 'ko',
      theme: options.theme ?? 'light',
      autoIntervalMinutes: 5,
    },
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

/** axe once every running animation has finished (the U24 precedent; the bar is unchanged). */
async function settledAxe(page: Page, label: string): Promise<string[]> {
  await page.waitForFunction(() =>
    document.getAnimations().every((a) => a.playState !== 'running'),
  );
  return axeViolations(page, label);
}

type MetricChange = Partial<Pick<HeroMetric, 'value'>> & { delta?: Delta | null };

/** The hero answer with values / deltas replaced per kind (null delta = removed). */
async function substituteHero(
  page: Page,
  change: Readonly<Partial<Record<HeroMetric['kind'], MetricChange>>> | 'strip',
): Promise<void> {
  await page.unroute('**/api/v1/metrics/hero');
  await page.route('**/api/v1/metrics/hero', async (route) => {
    const response = await route.fetch();
    const body = (await response.json()) as { data: HeroMetricsData };
    const metrics = body.data.metrics.map((m) => {
      const { delta, ...rest } = m;
      if (change === 'strip') return rest;
      const c = change[m.kind];
      if (c === undefined) return m;
      const next = { ...rest, ...(c.value !== undefined ? { value: c.value } : {}) };
      return c.delta === null ? next : { ...next, delta: c.delta ?? delta };
    });
    await route.fulfill({ response, json: { ...body, data: { ...body.data, metrics } } });
  });
}

const FOUR_STATES = {
  'human-share': { delta: { state: 'up', pct: 2.34, unit: 'pp', goodDirection: 'down' } },
  cost: { delta: { state: 'down', pct: -3, goodDirection: 'down' } },
  'trace-rate': { delta: { state: 'none', goodDirection: 'up' } },
  'automation-rate': { delta: { state: 'new', goodDirection: 'up' } },
} as const satisfies Partial<Record<HeroMetric['kind'], MetricChange>>;

const LONGEST_HERO = {
  'human-share': { delta: { state: 'up', pct: 12.34, unit: 'pp', goodDirection: 'down' } },
  cost: { value: '123456.00', delta: { state: 'up', pct: 2685.3, goodDirection: 'down' } },
  'trace-rate': { delta: { state: 'down', pct: -12.34, unit: 'pp', goodDirection: 'up' } },
  'automation-rate': { delta: { state: 'up', pct: 12.34, unit: 'pp', goodDirection: 'up' } },
} as const satisfies Partial<Record<HeroMetric['kind'], MetricChange>>;

/** The dashboard with the hero ready and `chips` lazy chips drawn. */
async function heroReady(page: Page, chips: number): Promise<void> {
  await page.goto('/');
  await expect(page.getByTestId('hero')).toHaveAttribute('data-phase', 'ready', {
    timeout: 15_000,
  });
  await expect(page.getByTestId('hero').getByTestId('delta-chip')).toHaveCount(chips, {
    timeout: 15_000,
  });
}

const delta = (metric: PeriodDelta['metric'], d: Partial<PeriodDelta>): PeriodDelta => ({
  metric,
  current: 0,
  previous: 0,
  change: null,
  isNew: false,
  ...d,
});

/** The report trend answer with its deltas and facts replaced (a route substitution). */
async function substituteTrend(page: Page, change: Partial<ReportTrend>): Promise<void> {
  await page.unroute('**/api/v1/reports/trend?**');
  await page.route('**/api/v1/reports/trend?**', async (route) => {
    const response = await route.fetch();
    const body = (await response.json()) as { data: ReportTrend };
    await route.fulfill({ response, json: { ...body, data: { ...body.data, ...change } } });
  });
}

const CHIP_ROWS: Partial<ReportTrend> = {
  previousHasData: true,
  costHasUnpriced: true,
  deltas: [
    delta('completedIntents', { current: 12, previous: 10, change: 0.2, goodDirection: 'up' }),
    delta('inFlightIntents', { current: 3, previous: 0, isNew: true }),
    delta('elapsedHours', { current: 0, previous: 0 }),
    delta('waitHours', { current: 4, previous: 5, change: -0.2, goodDirection: 'down' }),
    delta('costUsd', { current: '12.00', previous: '10.00', change: 0.2, goodDirection: 'down' }),
    delta('decisionCount', { current: 7, previous: null }),
  ],
};

const WORD_ROWS: Partial<ReportTrend> = { ...CHIP_ROWS, previousHasData: false };

async function reportReady(page: Page, url = REPORT_URL): Promise<void> {
  await page.goto(url);
  await expect(page.getByTestId('u8-trend-change')).toHaveCount(6, { timeout: 15_000 });
  await expect(page.getByTestId('u8-trend-loading')).toHaveCount(0);
}

const changeOf = (page: Page, metric: string) =>
  page
    .locator(`[data-testid="u8-trend-line"][data-metric="${metric}"]`)
    .getByTestId('u8-trend-change');

test('draws the four hero chip states after the lazy chunk, with the period line and no axe finding in light and dark (AC5.3.1, NFR3.251)', async ({
  page,
  request,
}) => {
  test.setTimeout(90_000);
  const found: string[] = [];
  for (const theme of ['light', 'dark'] as const) {
    await settings(request, { theme });
    await substituteHero(page, FOUR_STATES);
    const problems = watchProblems(page);
    await heroReady(page, 4);
    const hero = page.getByTestId('hero');
    expect(
      await hero
        .getByTestId('delta-chip')
        .evaluateAll((c) => c.map((e) => e.getAttribute('data-state'))),
    ).toEqual(['up', 'down', 'none', 'new']);
    // U38 (BR386.3): no sign before the figures.
    await expect(hero.getByTestId('delta-chip-pct')).toHaveText(['2.3%p', '3%']);
    await expect(page.getByTestId('hero-period')).toContainText('변화는 직전 8주 대비');
    await expect(hero.getByTestId('hero-leverage-visible')).toContainText('→');
    found.push(...(await settledAxe(page, `hero chips ${theme}`)));
    expect(problems()).toEqual([]);
  }
  expect(found).toEqual([]);
});

test('draws the report decision-table rows, opens the cost note by keyboard and keeps the focus, no axe finding in light and dark (AC5.3.1, BR233.2, BR233.4)', async ({
  page,
  request,
}) => {
  test.setTimeout(120_000);
  const found: string[] = [];
  for (const theme of ['light', 'dark'] as const) {
    await settings(request, { theme });
    await substituteTrend(page, CHIP_ROWS);
    const problems = watchProblems(page);
    await reportReady(page);
    // U38 (BR386.3): no sign before the figures ("▲+20%" -> "▲20%", "▼-20%" -> "▼20%").
    await expect(changeOf(page, 'completedIntents')).toHaveText('▲20%증가(직전 31일)');
    await expect(changeOf(page, 'inFlightIntents')).toHaveText('—신규(직전 31일)');
    await expect(changeOf(page, 'elapsedHours')).toHaveText('—변화 없음(직전 31일)');
    await expect(changeOf(page, 'waitHours')).toHaveText('▼20%감소(직전 31일)');
    await expect(changeOf(page, 'decisionCount')).toHaveText('—');
    // The cost chip's note: Tab reaches the icon, Enter opens, Esc closes, focus stays.
    const trigger = changeOf(page, 'costUsd').getByTestId('delta-chip-note-trigger');
    await trigger.focus();
    await page.keyboard.press('Shift+Tab');
    await page.keyboard.press('Tab');
    await expect(trigger).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(page.getByTestId('delta-chip-note')).toHaveText('(일부 금액 모름)');
    found.push(...(await settledAxe(page, `report chips note open ${theme}`)));
    await page.keyboard.press('Escape');
    await expect(page.getByTestId('delta-chip-note')).toHaveCount(0);
    await expect(trigger).toBeFocused();
    found.push(...(await settledAxe(page, `report chips ${theme}`)));
    expect(problems()).toEqual([]);
    // "직전 자료 없음" with the cost note behind its own icon.
    await substituteTrend(page, WORD_ROWS);
    const wordProblems = watchProblems(page);
    await reportReady(page);
    await expect(changeOf(page, 'completedIntents')).toHaveText('직전 자료 없음');
    const wordsTrigger = changeOf(page, 'costUsd').getByTestId('u8-trend-words-note-trigger');
    await wordsTrigger.focus();
    await page.keyboard.press('Enter');
    await expect(page.getByTestId('u8-trend-words-note')).toHaveText('(일부 금액 모름)');
    found.push(...(await settledAxe(page, `report words note open ${theme}`)));
    await page.keyboard.press('Escape');
    await expect(wordsTrigger).toBeFocused();
    expect(wordProblems()).toEqual([]);
  }
  expect(found).toEqual([]);
});

interface Box {
  readonly x: number;
  readonly y: number;
  readonly w: number;
  readonly h: number;
}

/** Hero measurements per card: card, number, chip boxes (after the fonts are ready). */
async function heroBoxes(page: Page) {
  return page.evaluate(async () => {
    await document.fonts.ready;
    const box = (e: Element | null): Box | null => {
      if (!e) return null;
      const r = e.getBoundingClientRect();
      return { x: r.x, y: r.y, w: r.width, h: r.height };
    };
    return Array.from(document.querySelectorAll('[data-testid="hero-metric-card"]')).map((c) => ({
      card: box(c)!,
      metric: box(c.querySelector('.atlas-metric'))!,
      number: box(c.querySelector('.atlas-metric .atlas-number'))!,
      chip: box(c.querySelector('[data-testid="delta-chip"]')),
    }));
  });
}

/** Report measurements per trend card: the metric frame, its secondary line and the change. */
async function reportBoxes(page: Page) {
  return page.evaluate(async () => {
    await document.fonts.ready;
    const box = (e: Element | null): Box | null => {
      if (!e) return null;
      const r = e.getBoundingClientRect();
      return { x: r.x, y: r.y, w: r.width, h: r.height };
    };
    return Array.from(document.querySelectorAll('[data-testid="u8-trend-line"]')).map((l) => {
      const change = l.querySelector('[data-testid="u8-trend-change"]');
      const secondary = change?.closest('.atlas-metric > div > *') ?? change?.parentElement ?? null;
      return {
        metric: l.getAttribute('data-metric'),
        card: box(l.querySelector('.atlas-metric'))!,
        secondary: box(secondary),
        chip: box(change?.querySelector('[data-testid="delta-chip"]') ?? null),
        icon: box(change?.querySelector('button') ?? null),
      };
    });
  });
}

const centerY = (b: Box) => b.y + b.h / 2;
const right = (b: Box) => b.x + b.w;

test('keeps the chips on one line at 900, 1280 and 1600 px in ko and en with the longest values (AC5.3.2, NFR3.252, BR235.1)', async ({
  page,
  request,
}) => {
  test.setTimeout(240_000);
  const problems: string[] = [];
  const longestTrend: Partial<ReportTrend> = {
    period: { from: '2024-01-01', to: '2024-12-31' },
    previousPeriod: { from: '2023-01-01', to: '2023-12-31' },
    previousHasData: true,
    costHasUnpriced: true,
    deltas: CHIP_ROWS.deltas!.map((d) =>
      d.metric === 'costUsd' ? { ...d, current: '2976.16', previous: '106.85', change: 26.853 } : d,
    ),
  };
  for (const language of ['ko', 'en'] as const) {
    await settings(request, { language });
    for (const width of [900, 1280, 1600]) {
      const at = `${width} ${language}`;
      await page.setViewportSize({ width, height: 1000 });
      await substituteHero(page, LONGEST_HERO);
      await heroReady(page, 4);
      const hero = await heroBoxes(page);
      // The card height of the one card spec is the .atlas-metric frame's (U18 NFR1.184; the
      // 132 px reference point) - the outer section also holds the container padding.
      const heights = new Set(hero.map((c) => Math.round(c.metric.h)));
      if (heights.size !== 1) problems.push(`${at}: hero heights differ ${[...heights]}`);
      for (const [i, c] of hero.entries()) {
        // U38 (BR386.1, requester FD Q1 A): the hero frame is fixed at 136 px (was a 144 cap).
        if (c.metric.h > 136 + 0.5) problems.push(`${at}: hero ${i} height ${c.metric.h}`);
        if (!c.chip) {
          problems.push(`${at}: hero ${i} has no chip`);
          continue;
        }
        const mid = centerY(c.chip);
        if (mid < c.number.y || mid > c.number.y + c.number.h) {
          problems.push(`${at}: hero ${i} chip off the number line`);
        }
        if (right(c.chip) > right(c.metric) + 0.5) {
          problems.push(`${at}: hero ${i} chip overflows by ${right(c.chip) - right(c.metric)}`);
        }
        // U37 (BR372.3): the space before the chip is the xxs token (4px; was 6px).
        if (right(c.number) + 4 - 0.5 > c.chip.x) {
          problems.push(`${at}: hero ${i} chip overlaps the number`);
        }
      }
      await substituteTrend(page, longestTrend);
      await reportReady(page);
      if (language === 'en') {
        // U38 (BR386.4): 2685% is a big change - its words, the exact value in the popover.
        await expect(changeOf(page, 'costUsd')).toContainText('Sharply up');
        await expect(changeOf(page, 'costUsd')).toContainText('(prior 366 days)');
      }
      const report = await reportBoxes(page);
      // Recorded for the code summary (measured values), never a pass/fail bar of its own.
      console.info(
        `u25-layout ${at}: hero ${[...heights].join('/')} px, report ${[
          ...new Set(report.map((r) => Math.round(r.card.h))),
        ].join('/')} px`,
      );
      for (const r of report) {
        if (r.card.h < 96 || r.card.h > 144 + 0.5) {
          problems.push(`${at}: report ${r.metric} height ${r.card.h}`);
        }
        for (const [name, part] of [
          ['chip', r.chip],
          ['icon', r.icon],
        ] as const) {
          if (!part || !r.secondary) continue;
          const mid = centerY(part);
          if (mid < r.secondary.y || mid > r.secondary.y + r.secondary.h) {
            problems.push(`${at}: report ${r.metric} ${name} off the secondary line`);
          }
          if (right(part) > right(r.card) + 0.5) {
            problems.push(
              `${at}: report ${r.metric} ${name} overflows by ${right(part) - right(r.card)}`,
            );
          }
        }
      }
    }
  }
  expect(problems).toEqual([]);
});

test('keeps the cost change of the real "지난주" report off its neighbours at 1600x1000 (AC5.3.2, FR5.4)', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1600, height: 1000 });
  const problems = watchProblems(page);
  await reportReady(page, '/reports?preset=last-week');
  const crossings = await page.evaluate(async () => {
    await document.fonts.ready;
    const lines = Array.from(document.querySelectorAll('[data-testid="u8-trend-line"]'));
    const cost = lines.find((l) => l.getAttribute('data-metric') === 'costUsd')!;
    const change = cost.querySelector('[data-testid="u8-trend-change"]')!.getBoundingClientRect();
    return lines
      .filter((l) => l !== cost)
      .map((l) => l.querySelector('.atlas-metric')!.getBoundingClientRect())
      .filter(
        (r) =>
          change.left < r.right &&
          r.left < change.right &&
          change.top < r.bottom &&
          r.top < change.bottom,
      ).length;
  });
  expect(crossings).toBe(0);
  expect(problems()).toEqual([]);
});

test('draws no chip and the earlier period line for an old hero answer without delta (NFR7.251)', async ({
  page,
}) => {
  await substituteHero(page, 'strip');
  const problems = watchProblems(page);
  await heroReady(page, 0);
  await expect(page.getByTestId('hero').getByTestId('metric-value-aside')).toHaveCount(0);
  await expect(page.getByTestId('hero-period')).toContainText('최근 8주 · 샘플 데이터');
  await expect(page.getByTestId('hero-period')).not.toContainText('직전 8주');
  expect(problems()).toEqual([]);
});
