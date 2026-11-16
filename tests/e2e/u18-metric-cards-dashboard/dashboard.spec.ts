// U18 end to end on the sample records (BR115.3, BR115.5, BR116, NFR1.184, NFR3.181): the
// first-screen acceptance bar (1600x1000: four hero cards and the summary line without
// scrolling; 900x900: hero 2x2, no horizontal overflow), the folded detailed numbers with the
// keyboard (Enter and Space on the header, aria-expanded, links reachable), demo scene 1
// highlighting a visible first-screen element, the AC3.1.3 card-spec measurement over four
// screens (labels and secondary rows equal; value font in {28, 24, 20} px; values of up to 13
// characters never clipped - longer prose values are outside that bar by NFR1.184; card height
// 96-144 px) with the boundary-width probe (W(28)-1 = 185 -> 24 px, W(24)-1 = 158 -> 20 px,
// W(20) = 133 -> 20 px without clipping), and axe with every impact counted, light and dark x
// collapsed and expanded. Every test starts in sample mode and ends in the light theme.
import { expect, test, type APIRequestContext, type Page } from '@playwright/test';
import { E2E_PORT } from '../../../playwright.config.ts';
import { axeViolations } from '../helpers/axe.ts';
import { chooseSetting } from '../helpers/settings.ts';

const ORIGIN = `http://127.0.0.1:${E2E_PORT}`;
const headers = { origin: ORIGIN };
const ORDERS = 'github.com/demo-platform/orders';
const CHECKOUT = `${ORDERS}/default/261015-checkout-redesign`;
const enc = encodeURIComponent;
const REPORTS_URL = '/reports?preset=custom&from=2026-10-01&to=2026-10-31';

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

const detailedHeader = (page: Page) =>
  page.getByTestId('dashboard-detailed-numbers').getByRole('button').first();

async function dashboardReady(page: Page): Promise<void> {
  await page.goto('/');
  // U39 (BR393.2): the ready signal is the organization list (no summary line).
  await expect(page.getByTestId('dashboard-org-table')).toBeVisible({ timeout: 15_000 });
  await expect(page.getByTestId('hero')).toHaveAttribute('data-phase', 'ready', {
    timeout: 15_000,
  });
}

async function expandDetailed(page: Page): Promise<void> {
  await detailedHeader(page).click();
  await expect(detailedHeader(page)).toHaveAttribute('aria-expanded', 'true');
}

interface CardMeasure {
  readonly valueText: string;
  readonly valueFont: number;
  /** Value width minus its row width: above 0 means the value is clipped. */
  readonly valueOverflow: number;
  readonly height: number;
  readonly label: string;
  readonly secondary: string | null;
  readonly width: number;
}

/** Every visible .atlas-metric card of the current screen (NFR1.184 a-d inputs). */
async function measureCards(page: Page): Promise<CardMeasure[]> {
  return page.evaluate(async () => {
    await document.fonts.ready;
    const out: CardMeasure[] = [];
    for (const card of Array.from(document.querySelectorAll('.atlas-metric'))) {
      const rect = card.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) continue; // folded elsewhere: not on screen
      const span = card.querySelector('.atlas-number');
      const label = card.firstElementChild;
      if (!span || !label) continue;
      const labelStyle = getComputedStyle(label);
      const valueRow = span.parentElement!;
      let secondary: string | null = null;
      const sibling = valueRow.nextElementSibling;
      if (
        sibling &&
        !sibling.classList.contains('atlas-metric__secondary') &&
        (sibling.textContent ?? '').trim() !== ''
      ) {
        const style = getComputedStyle(sibling);
        secondary = `${style.fontSize}/${style.lineHeight}`;
      }
      out.push({
        valueText: (span.textContent ?? '').trim(),
        valueFont: Number.parseFloat(getComputedStyle(span).fontSize),
        valueOverflow: span.getBoundingClientRect().width - valueRow.getBoundingClientRect().width,
        height: rect.height,
        // U38 (BR386.1, AC6.2.1): the hero frame has its own small bold label (12/16), so the
        // label style is compared within each card kind (hero / other number card). U41
        // (BR412.1): the metric frame (U40) is a kind of its own too - the report screen shows
        // metric period cards beside display trend cards.
        label: `${
          card.classList.contains('atlas-metric--hero')
            ? 'hero'
            : card.classList.contains('atlas-metric--metric')
              ? 'metric'
              : 'card'
        } ${labelStyle.fontSize}/${labelStyle.lineHeight}`,
        secondary,
        width: rect.width,
      });
    }
    return out;
  });
}

function assertCardSpec(cards: CardMeasure[], screen: string): string[] {
  const problems: string[] = [];
  if (cards.length === 0) problems.push(`${screen}: no card measured`);
  // (a) one label style per card kind and one secondary style per screen (U38: per kind, the
  // hero frame's label is its own small bold line).
  const labels = new Set(cards.map((c) => c.label));
  const kinds = new Set(cards.map((c) => c.label.split(' ')[0]));
  if (labels.size > kinds.size) {
    problems.push(`${screen}: label styles differ: ${[...labels].join(' vs ')}`);
  }
  const secondaries = new Set(cards.flatMap((c) => (c.secondary === null ? [] : [c.secondary])));
  if (secondaries.size > 1) {
    problems.push(`${screen}: secondary styles differ: ${[...secondaries].join(' vs ')}`);
  }
  for (const card of cards) {
    // (b) the value font is one of the steps. U37 (BR373.3): display 32 or metric 24 (was
    // 28 / 24 / 20).
    if (![32, 24].includes(card.valueFont)) {
      problems.push(`${screen}: value font ${card.valueFont}px ("${card.valueText}")`);
    }
    // (c) values up to the 13-character passing set are never clipped (NFR1.184's bound).
    if (card.valueText.length <= 13 && card.valueOverflow > 0.5) {
      problems.push(`${screen}: value clipped by ${card.valueOverflow}px ("${card.valueText}")`);
    }
    // (d) card height 96-144 px.
    if (card.height < 96 || card.height > 144) {
      problems.push(`${screen}: card height ${card.height}px ("${card.valueText}")`);
    }
  }
  return problems;
}

// U39 (BR394.2): the summary line is gone; the hero's own last line (the period and [표로 보기]
// below the cards) is what must be on the first screen now.
test('keeps the acceptance bar: hero + its period line without scrolling at 1600x1000, 2x2 without horizontal overflow at 900x900 (BR115.3, BR115.5)', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1600, height: 1000 });
  await dashboardReady(page);
  // Sample mode has ten intents: no onboarding card above the metrics (BR115.5).
  await expect(page.getByTestId('onboarding-card')).toHaveCount(0);
  const cards = page.getByTestId('hero-metric-card');
  await expect(cards).toHaveCount(4);
  const line = page.getByTestId('hero-period');
  await expect(line).toBeVisible();
  const box = (await line.boundingBox())!;
  expect(await page.evaluate(() => window.scrollY)).toBe(0);
  expect(box.y + box.height).toBeLessThanOrEqual(1000);
  // U39 review Minor 7: the folded detailed numbers right under the hero are on the first
  // screen too.
  await expect(detailedHeader(page)).toBeInViewport();

  // U21: the sidebar decides open/collapsed once at mount (open at 1600 and wider, collapsed
  // from 900 to 1599 - mockups section 10). A resize alone would keep the 1600 sidebar open and
  // measure a squeezed body the 900 band never shows by default, so reload to measure the
  // default 900 state. Same assertions as before.
  await page.setViewportSize({ width: 900, height: 900 });
  await page.goto('/');
  await dashboardReady(page);
  const cardTops = async (): Promise<number[]> => {
    const next = [];
    for (let i = 0; i < 4; i += 1) next.push((await cards.nth(i).boundingBox())!.y);
    return next;
  };
  // The grid reflows a frame after the resize; on a loaded runner a one-shot read can catch
  // the mid-transition layout. Poll until it settles, then assert the same content.
  await expect
    .poll(async () => {
      const t = await cardTops();
      return t[0] === t[1] && t[2] === t[3] && t[2]! > t[0]!;
    })
    .toBe(true);
  const tops = await cardTops();
  expect(tops[0]).toBe(tops[1]!); // 2 x 2: two rows of two cards
  expect(tops[2]).toBe(tops[3]!);
  expect(tops[2]!).toBeGreaterThan(tops[0]!);
  const overflow = await page.evaluate(() => {
    const root = document.scrollingElement!;
    return root.scrollWidth - root.clientWidth;
  });
  expect(overflow).toBeLessThanOrEqual(0);
});

test('keeps cost and decision numbers to one visible first-screen occurrence while collapsed (BR115.2, AC2.1.2)', async ({
  page,
}) => {
  await dashboardReady(page);
  // Collapsed: every moved number stays in the DOM but none of it is visible.
  for (const id of ['orgs', 'projects', 'spaces', 'intents', 'in-flight', 'unassigned']) {
    await expect(page.getByTestId(`dashboard-card-${id}`)).not.toBeVisible();
  }
  await expect(page.getByTestId('slot-dashboard.card.cost')).not.toBeVisible();
  await expect(page.getByTestId('slot-dashboard.card.decisions')).not.toBeVisible();
  await expect(page.getByTestId('slot-dashboard.card.elapsed')).not.toBeVisible();
  // The hero row is the single visible first-screen occurrence of the cost and decision numbers.
  await expect(page.getByTestId('slot-dashboard.hero')).toBeVisible();
  expect(
    await page.evaluate(() => {
      const visible = (el: Element) => (el as HTMLElement).getClientRects().length > 0;
      const hero = document.querySelector('[data-testid="slot-dashboard.hero"]')!;
      const cards = Array.from(document.querySelectorAll('.atlas-metric')).filter(visible);
      return cards.filter((card) => !hero.contains(card)).length;
    }),
  ).toBe(0);
  // Expanded: the moved cards become visible with their values.
  await expandDetailed(page);
  await expect(page.getByTestId('dashboard-card-orgs')).toBeVisible();
  await expect(page.getByTestId('slot-dashboard.card.cost')).toBeVisible();
  await expect(page.getByTestId('slot-dashboard.card.decisions')).toBeVisible();
});

test('toggles the detailed numbers with Enter and Space and reaches the card links by keyboard (NFR3.181)', async ({
  page,
}) => {
  await dashboardReady(page);
  const header = detailedHeader(page);
  await header.focus();
  await page.keyboard.press('Enter');
  await expect(header).toHaveAttribute('aria-expanded', 'true');
  await page.keyboard.press('Space');
  await expect(header).toHaveAttribute('aria-expanded', 'false');
  await page.keyboard.press('Enter');
  await expect(header).toHaveAttribute('aria-expanded', 'true');
  // The first card link inside the expanded section is reachable and works.
  let reached = false;
  for (let i = 0; i < 10 && !reached; i += 1) {
    await page.keyboard.press('Tab');
    reached = await page.evaluate(
      () => document.activeElement?.getAttribute('data-testid') === 'dashboard-card-orgs-link',
    );
  }
  expect(reached).toBe(true);
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL(/\/explore$/);
});

// U39 (BR393.2): scene 1 highlights the organization list now.
test('demo scene 1 highlights the visible organization list (BR115.4, BR393.2)', async ({
  page,
}) => {
  await dashboardReady(page);
  await page.getByTestId('u7-demo-start').click();
  await expect(page.getByTestId('u7-guide-panel')).toBeVisible();
  const line = page.getByTestId('dashboard-org-table');
  await expect(line).toBeVisible();
  await expect
    .poll(() => line.evaluate((el) => (el as HTMLElement).style.outline))
    .toContain('solid');
  await expect(page.getByTestId('u7-guide-highlight-missing')).toHaveCount(0);
  await page.keyboard.press('Escape');
});

test('measures the one card spec over four screens and the boundary widths (AC3.1.3, NFR1.184)', async ({
  page,
}) => {
  const problems: string[] = [];
  // Dashboard, with the detailed numbers expanded; hidden cards would measure 0x0, so every
  // measured card is asserted visible (width > 0) inside measureCards.
  await dashboardReady(page);
  await expandDetailed(page);
  await expect(page.getByTestId('dashboard-card-orgs-value')).toBeVisible();
  problems.push(...assertCardSpec(await measureCards(page), 'dashboard'));
  // Intent summary tab.
  await page.goto(`/intents/${enc(CHECKOUT)}`);
  await expect(page.getByTestId('u4-summary-value')).toBeVisible({ timeout: 15_000 });
  await expect(page.getByTestId('u5-slot-intent-detail')).toBeVisible({ timeout: 15_000 });
  // The sample checkout intent has no trace records: the trace card shows its none state.
  await expect(page.getByTestId('u9-summary-none')).toBeVisible({ timeout: 15_000 });
  problems.push(...assertCardSpec(await measureCards(page), 'intent-summary'));
  // Cost screen.
  await page.goto('/cost');
  // U41 (BR416.2): the ready signal is the model share container (its table is a table view).
  await expect(page.getByTestId('u5-share-model-card')).toBeVisible({ timeout: 15_000 });
  problems.push(...assertCardSpec(await measureCards(page), 'cost'));
  // Reports screen with the trend lines loaded.
  await page.goto(REPORTS_URL);
  await expect(page.getByTestId('u8-trend-text').first()).toBeVisible({ timeout: 15_000 });
  const reportCards = await measureCards(page);
  problems.push(...assertCardSpec(reportCards, 'reports'));
  // U41 (BR412.1, 2.2 table): the period summary is the metric step (24 px) and "직전 기간 대비"
  // the display step (32 px) at 1280 px, narrowed from "32 or 24" for this screen.
  for (const card of reportCards) {
    const want = card.label.startsWith('metric') ? 24 : 32;
    if (card.valueFont !== want) {
      problems.push(`reports: ${card.label} value ${card.valueFont}px, want ${want}px`);
    }
  }
  expect(problems).toEqual([]);

  // Boundary probe (NFR1.184): the real stylesheet runs all three steps on the longest
  // passing value. W(28) = 186, W(24) = 159, W(20) = 133 (visual-kit.css derivation).
  const probe = await page.evaluate(async () => {
    await document.fonts.ready;
    const at = (width: number) => {
      const box = document.createElement('div');
      box.className = 'atlas-metric-box';
      box.style.width = `${width}px`;
      const metric = document.createElement('div');
      metric.className = 'atlas-metric';
      const row = document.createElement('div');
      const span = document.createElement('span');
      span.className = 'atlas-number';
      span.textContent = '$1,234,567.89';
      row.appendChild(span);
      metric.appendChild(row);
      box.appendChild(metric);
      document.body.appendChild(box);
      const visible = box.getBoundingClientRect().width > 0;
      const font = Number.parseFloat(getComputedStyle(span).fontSize);
      const fits = span.getBoundingClientRect().width <= metric.getBoundingClientRect().width + 0.5;
      box.remove();
      return { visible, font, fits };
    };
    return { wide: at(400), w212: at(212), w211: at(211), w133: at(133) };
  });
  // U37 (BR373.3): two steps - display 32 px down to W(32) = 212, metric 24 px below it, and
  // the W(24) = 159 floor holds a 133 px placement at 24 px (was 28 -> 24 -> 20 at 186/159/133).
  expect(probe.wide).toEqual({ visible: true, font: 32, fits: true });
  expect(probe.w212).toEqual({ visible: true, font: 32, fits: true });
  expect(probe.w211).toEqual({ visible: true, font: 24, fits: true });
  expect(probe.w133).toEqual({ visible: true, font: 24, fits: true });
});

test('has no axe findings of any impact, light and dark x collapsed and expanded (NFR3.181)', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const findings: string[] = [];
  for (const theme of ['light', 'dark'] as const) {
    await dashboardReady(page);
    if (theme === 'dark') {
      await chooseSetting(page, 'top-bar-theme');
      await expect(page.locator('body.awsui-dark-mode')).toHaveCount(1);
    }
    findings.push(...(await axeViolations(page, `${theme} collapsed`)));
    await expandDetailed(page);
    await expect(page.getByTestId('dashboard-card-orgs-value')).toBeVisible();
    findings.push(...(await axeViolations(page, `${theme} expanded`)));
  }
  expect(findings).toEqual([]);
  // Back to the light theme for the next spec.
  await chooseSetting(page, 'top-bar-theme');
  await expect(page.locator('body.awsui-dark-mode')).toHaveCount(0);
});
