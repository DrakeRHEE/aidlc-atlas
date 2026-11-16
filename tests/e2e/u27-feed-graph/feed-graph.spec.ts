// U27 end to end (BR251.1-BR251.5, BR252.1-BR252.4, BR253.2; AC8.1.1, AC8.1.2, AC8.2.1-AC8.2.3;
// NFR3.271, NFR7.271): the decisions tab of the U11 large test intent (fixed seed, 15 stages,
// 2,000 made-up points; written to a temporary workspace at run time and read in real mode - the
// graph-zoom.spec.ts precedent, nothing committed) folds each person's run of answers into one
// feed line that opens with the mouse and the keyboard, a ?event= target inside a run opens the
// run and the row, and the crowded stage labels are hidden while the shown ones never overlap:
// at 1280 px, on the first screen and after one zoom in, in Korean and in English, the real
// getBBox of every two shown labels does not intersect (at least one hidden label on the first
// screen and at least two shown labels in both states are asserted first, so the check cannot
// pass empty). The label group is one Tab stop worked by ←→ and Esc, hover shows a hidden
// name, axe finds nothing of any impact in light and dark, and no console error, page error,
// 4xx/5xx answer or CSP violation is seen. The demo intent's decisions scene still works in
// sample mode. Every test ends back in sample mode with no sources.
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { expect, test, type APIRequestContext, type Page } from '@playwright/test';
import { E2E_PORT } from '../../../playwright.config.ts';
import { buildWorkspace } from '../../u2-ingestion/fixtures/workspace-builder.ts';
import { BIG_DIR, BIG_POINTS, bigIntent } from '../../u11-intent-detail/fixtures/big-intent.ts';
import { axeViolations } from '../helpers/axe.ts';
import { watchCsp } from '../helpers/csp.ts';
import { watchProblems } from '../helpers/problems.ts';

// Console errors are watched, so the real Chromium build runs this file (U14/U21 precedent).
test.use({ channel: 'chromium', viewport: { width: 1280, height: 720 } });

const ORIGIN = `http://127.0.0.1:${E2E_PORT}`;
const headers = { origin: ORIGIN };
const PROJECT = 'github.com/demo-e2e/u27-feed-graph';
const BIG_KEY = `${PROJECT}/default/${BIG_DIR}`;
const DEMO_INTENT = 'github.com/demo-platform/orders/default/261015-checkout-redesign';
const decisionsUrl = (key: string, extra = '') =>
  `/intents/${encodeURIComponent(key)}?tab=decisions${extra}`;

interface WireEvent {
  readonly eventId: string;
  readonly kind: string;
  readonly stage: string;
  readonly unit: string | null;
  readonly personKey: string;
  readonly letter: string | null;
}

let tmp: string;
let root: string;
test.beforeAll(() => {
  tmp = mkdtempSync(join(tmpdir(), 'atlas-e2e-u27-feed-graph-'));
  const big = bigIntent(BIG_KEY);
  root = buildWorkspace(
    tmp,
    'big',
    [{ slug: 'big-decisions', dirName: BIG_DIR, audit: big.audit }],
    {
      marker: JSON.stringify({ schemaVersion: 1, remote: `https://${PROJECT}` }),
    },
  );
});
test.afterAll(() => rmSync(tmp, { recursive: true, force: true }));

async function settings(
  request: APIRequestContext,
  dataMode: 'demo' | 'real',
  theme: 'light' | 'dark' = 'light',
  language: 'ko' | 'en' = 'ko',
) {
  await request.put('/api/v1/settings', {
    headers,
    data: { dataMode, language, theme, autoIntervalMinutes: 5 },
  });
  await expect
    .poll(
      async () =>
        ((await (await request.get('/api/v1/status')).json()) as { meta: { dataMode: string } })
          .meta.dataMode,
      { timeout: 15_000 },
    )
    .toBe(dataMode);
}

async function reset(request: APIRequestContext): Promise<void> {
  await settings(request, 'demo');
  const sources = (await (await request.get('/api/v1/sources')).json()) as {
    data: Array<{ sourceId: string }>;
  };
  for (const s of sources.data) await request.delete(`/api/v1/sources/${s.sourceId}`, { headers });
}

test.beforeEach(async ({ request }) => reset(request));
test.afterEach(async ({ request }) => reset(request));

/** Real mode over the large intent; returns its events once all 2,000 points are read. */
async function bigWorkspace(
  request: APIRequestContext,
  theme: 'light' | 'dark' = 'light',
  language: 'ko' | 'en' = 'ko',
): Promise<WireEvent[]> {
  const added = await request.post('/api/v1/sources', {
    headers,
    data: { kind: 'local', location: root },
  });
  expect(added.status()).toBeLessThan(300);
  await settings(request, 'real', theme, language);
  let events: WireEvent[] = [];
  await expect
    .poll(
      async () => {
        const answer = await request.get(`/api/v1/intents/${encodeURIComponent(BIG_KEY)}/events`);
        if (answer.status() !== 200) return -1;
        events = ((await answer.json()) as { data: WireEvent[] }).data;
        return events.filter((e) => e.letter !== null).length;
      },
      { timeout: 30_000 },
    )
    .toBe(BIG_POINTS);
  return events;
}

/** The second event of the first run of two or more alike answers (BR251.1). */
function runMember(events: readonly WireEvent[]): { first: string; second: string } {
  const answers = events.filter((e) => e.kind !== 'question' && e.kind !== 'awaiting-approval');
  for (let i = 1; i < answers.length; i += 1) {
    const [a, b] = [answers[i - 1]!, answers[i]!];
    const alike =
      a.kind === 'answer' &&
      a.kind === b.kind &&
      a.stage === b.stage &&
      a.unit === b.unit &&
      a.personKey === b.personKey;
    if (alike) return { first: a.eventId, second: b.eventId };
  }
  throw new Error('the large intent holds no run of alike answers');
}

interface LabelState {
  readonly widest: number;
  readonly hidden: number;
  readonly shown: number;
  readonly cut: number;
  readonly overlaps: string[];
}

/** Real boxes of the shown labels (after the fonts are in), and every intersecting pair. */
async function labelState(page: Page): Promise<LabelState> {
  await page.evaluate(() => document.fonts.ready);
  return page.evaluate(() => {
    const labels = [...document.querySelectorAll('[data-testid="u4-graph-boundary"]')];
    const texts = labels
      .map((l) => l.querySelector('text'))
      .filter((t): t is SVGTextElement => t !== null);
    const boxes = texts.map((t) => ({ name: t.textContent ?? '', box: t.getBBox() }));
    const overlaps: string[] = [];
    for (let i = 0; i < boxes.length; i += 1) {
      for (let j = i + 1; j < boxes.length; j += 1) {
        const [a, b] = [boxes[i]!.box, boxes[j]!.box];
        const apart =
          a.x + a.width <= b.x ||
          b.x + b.width <= a.x ||
          a.y + a.height <= b.y ||
          b.y + b.height <= a.y;
        if (!apart) overlaps.push(`${boxes[i]!.name} x ${boxes[j]!.name}`);
      }
    }
    return {
      // The widest real width over the label-visibility estimate (Latin 0.6 em at 12 units),
      // logged for the code summary: the slack gap must absorb anything above 1.
      widest: Math.max(...boxes.map((b) => b.box.width / (b.name.length * 7.2))),
      hidden: labels.filter((l) => l.getAttribute('data-visible') === 'false').length,
      shown: boxes.length,
      cut: boxes.filter((b) => b.name.includes('…')).length,
      overlaps,
    };
  });
}

test('folds a run of answers into one line, opens it with the mouse and the keyboard, and opens a ?event= target inside a run (AC8.2.1, AC8.2.3)', async ({
  page,
  request,
}) => {
  const events = await bigWorkspace(request);
  const problems = watchProblems(page);
  await page.goto(decisionsUrl(BIG_KEY));
  const group = page.getByTestId('u4-feed-group').first();
  await expect(group).toBeVisible({ timeout: 15_000 });
  const toggle = group.getByTestId('u4-feed-group-toggle');
  await expect(toggle).toHaveAttribute('aria-expanded', 'false');
  const count = Number(await group.getAttribute('data-count'));
  expect(count).toBeGreaterThanOrEqual(2);
  await expect(toggle).toContainText(`${count}건`);
  await expect(group.getByTestId('u4-feed-row')).toHaveCount(0);
  await toggle.click();
  await expect(toggle).toHaveAttribute('aria-expanded', 'true');
  await expect(group.getByTestId('u4-feed-row')).toHaveCount(count);
  await toggle.focus();
  await page.keyboard.press('Enter');
  await expect(toggle).toHaveAttribute('aria-expanded', 'false');
  await page.keyboard.press('Space');
  await expect(toggle).toHaveAttribute('aria-expanded', 'true');

  const { first, second } = runMember(events);
  await page.goto(decisionsUrl(BIG_KEY, `&event=${encodeURIComponent(second)}`));
  const target = page.locator(`[data-testid="u4-feed-row"][data-event-id="${second}"]`);
  await expect(target).toBeVisible({ timeout: 15_000 });
  const pinned = page.locator(`[data-testid="u4-feed-group"][data-group-key="${first}"]`);
  await expect(pinned.getByTestId('u4-feed-group-toggle')).toHaveAttribute('aria-expanded', 'true');
  await expect(target.locator('[aria-expanded]').first()).toHaveAttribute('aria-expanded', 'true');
  await expect(page.getByTestId('u4-feed-not-found')).toHaveCount(0);
  expect(problems()).toEqual([]);
});

for (const language of ['ko', 'en'] as const) {
  test(`keeps the shown stage labels apart on the first screen and zoomed in, in ${language} (AC8.1.1)`, async ({
    page,
    request,
  }) => {
    await bigWorkspace(request, 'light', language);
    const problems = watchProblems(page);
    await page.goto(decisionsUrl(BIG_KEY));
    await expect(page.getByTestId('u4-graph-labels')).toBeVisible({ timeout: 15_000 });
    const range = page.getByTestId('u4-graph-range');
    await expect(range).toContainText(language === 'ko' ? '(전체)' : '(all)');

    const whole = await labelState(page);
    // Pre-checks so the overlap check cannot pass empty (NFR review R-02, design review R-03).
    expect(whole.hidden).toBeGreaterThanOrEqual(1);
    expect(whole.shown).toBeGreaterThanOrEqual(2);
    expect(whole.cut).toBe(0);
    expect(whole.overlaps).toEqual([]);

    const before = await range.textContent();
    await page.getByTestId('u4-graph-zoom-in').click();
    await expect(range).not.toHaveText(before ?? '');
    const zoomed = await labelState(page);
    expect(zoomed.shown).toBeGreaterThanOrEqual(2);
    expect(zoomed.cut).toBe(0);
    expect(zoomed.overlaps).toEqual([]);
    console.log(
      `BR252.1 ${language}: hidden ${whole.hidden}, shown ${whole.shown} -> ${zoomed.shown}, ` +
        `widest real/estimate ${Math.max(whole.widest, zoomed.widest).toFixed(3)}`,
    );
    expect(problems()).toEqual([]);
  });
}

test('reads every stage name from the one-Tab-stop label group with ←→, Esc and the pointer (AC8.1.2)', async ({
  page,
  request,
}) => {
  await bigWorkspace(request);
  const problems = watchProblems(page);
  await page.goto(decisionsUrl(BIG_KEY));
  await expect(page.getByTestId('u4-graph-labels')).toBeVisible({ timeout: 15_000 });
  await expect(page.getByTestId('u4-graph-labels')).toHaveAttribute(
    'aria-label',
    '단계 라벨, 좌우 화살표로 이동',
  );
  // Tab from the range text enters the label group at its one stop.
  await page.getByTestId('u4-graph-range').focus();
  await page.keyboard.press('Tab');
  const focused = () =>
    page.evaluate(() => {
      const el = document.activeElement;
      return {
        testId: el?.getAttribute('data-testid') ?? '',
        name: el?.getAttribute('aria-label') ?? '',
        visible: el?.getAttribute('data-visible') ?? '',
      };
    });
  expect((await focused()).testId).toBe('u4-graph-boundary');
  const tooltip = page.getByTestId('u4-graph-label-tooltip');
  // ←→ reach a hidden label, whose whole name the tooltip shows.
  let now = await focused();
  for (let i = 0; i < 15 && now.visible !== 'false'; i += 1) {
    await page.keyboard.press('ArrowRight');
    now = await focused();
  }
  expect(now.visible).toBe('false');
  await expect(tooltip).toHaveText(now.name);
  await page.keyboard.press('Escape');
  await expect(tooltip).toHaveCount(0);
  // One more Tab leaves the label group for the point area.
  await page.keyboard.press('Tab');
  expect(['u4-graph-point', 'u4-graph-cluster']).toContain((await focused()).testId);
  // The pointer shows a hidden label's name too.
  const hidden = page.locator('[data-testid="u4-graph-boundary"][data-visible="false"]').first();
  const name = await hidden.getAttribute('aria-label');
  await hidden.locator('rect').hover({ force: true });
  await expect(tooltip).toHaveText(name ?? '');
  expect(problems()).toEqual([]);
});

test('has no axe finding of any impact with an open run and a label tooltip, in light and dark, and no CSP violation (NFR3.271)', async ({
  page,
  request,
}) => {
  test.setTimeout(120_000);
  const violations = await watchCsp(page);
  const findings: string[] = [];
  for (const theme of ['light', 'dark'] as const) {
    await reset(request);
    await bigWorkspace(request, theme);
    await page.goto(decisionsUrl(BIG_KEY));
    const toggle = page.getByTestId('u4-feed-group-toggle').first();
    await expect(toggle).toBeVisible({ timeout: 15_000 });
    if (theme === 'dark') await expect(page.locator('body.awsui-dark-mode')).toHaveCount(1);
    await toggle.click();
    await expect(toggle).toHaveAttribute('aria-expanded', 'true');
    findings.push(...(await axeViolations(page, `${theme} open run`)));
    await page.locator('[data-testid="u4-graph-boundary"]').first().focus();
    await expect(page.getByTestId('u4-graph-label-tooltip')).toBeVisible();
    findings.push(...(await axeViolations(page, `${theme} label tooltip`)));
  }
  expect(findings).toEqual([]);
  expect(await violations()).toEqual([]);
});

test('keeps the demo decisions scene working in sample mode - feed, graph and its label group (NFR7.271)', async ({
  page,
}) => {
  const problems = watchProblems(page);
  await page.goto(decisionsUrl(DEMO_INTENT));
  await expect(page.getByTestId('u4-feed')).toBeVisible({ timeout: 15_000 });
  await expect(page.getByTestId('u4-graph-labels')).toBeVisible();
  const labels = page.getByTestId('u4-graph-boundary');
  expect(await labels.count()).toBeGreaterThan(0);
  // U40 (NFR3.406): the axis ticks carry their whole time as <title>; the label layer none.
  await expect(page.locator('[data-testid="u4-graph-labels"] title')).toHaveCount(0);
  const lines =
    (await page.getByTestId('u4-feed-row').count()) +
    (await page.getByTestId('u4-feed-group').count());
  expect(lines).toBeGreaterThan(0);
  const state = await labelState(page);
  expect(state.overlaps).toEqual([]);
  expect(problems()).toEqual([]);
});
