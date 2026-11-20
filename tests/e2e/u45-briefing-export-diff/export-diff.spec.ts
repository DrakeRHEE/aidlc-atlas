// U45 end to end (US13.1 AC13.1.1-AC13.1.3, US13.2 AC13.2.1; BR451.1, BR451.3, BR452.1, BR453.5;
// NFR1.453, NFR3.451, NFR6.451; infrastructure-specification.md section 3) in the real Chromium build
// (console errors, page errors and 4xx/5xx answers are watched). Nothing goes outside.
// The first server (4781, sample data) is READ ONLY here: [만들기] is never pressed on it; the
// largest section and the diff card are made-up org GET answers given through page.route in this
// page only (answers.ts), and the theme through the GET /settings answer the same way.
//   1. the report summary tab: the section is the last part of the report area with the none-yet
//      line, and the Markdown download carries '## 조직 브리핑' with that line;
//   2. the largest section (14 sentences of 200 characters, six evidence ids each) at 1440 px and
//      900 px: the report area and the section heights are noted (PD-4), their sum stays within
//      7,200 CSS px, the PDF comes within 5 s and the PNG is made (no 'too tall' notice);
//   3. the dashboard org card with a diff: the diff line, the '새로' badge and the gone items
//      collapsed then opened; axe at zero findings of any impact, light and dark.
// The second server (4782) simulates the real-mode controls over the fake port (reset around each
// test):
//   4. switched on, the org briefing is made (or found) through the API, the report section shows
//      it and the Markdown download carries its lines, evidence ids f-<n> and the dropped line; axe
//      light and dark;
//   5. switched off, the section says so and the PDF still comes within 5 s.
import { readFileSync } from 'node:fs';
import {
  expect,
  test,
  type APIRequestContext,
  type Page,
  type Route,
  type TestInfo,
} from '@playwright/test';
import type { BriefingState } from '../../../src/shared/contracts/index.ts';
import { axeViolations } from '../helpers/axe.ts';
import { BRIEFING_ORIGIN, enableFakeBriefing, resetFakeBriefing } from '../helpers/briefing.ts';
import { watchProblems } from '../helpers/problems.ts';
import { doneWithDiff, worstSize } from './answers.ts';

test.use({ channel: 'chromium' });
test.beforeEach(async ({ page }) => page.emulateMedia({ reducedMotion: 'reduce' }));

const FACTOR = process.env.CI === 'true' ? 2 : 1;
const PICTURE_MS = 5_000 * FACTOR;
const REPORTS = '/reports?preset=custom&from=2026-10-01&to=2026-10-31';
const ITEM: Readonly<Record<string, string>> = { pdf: 'PDF', png: 'PNG', markdown: 'Markdown' };

type Theme = 'light' | 'dark';

/** Answers GET /settings with the given theme in this page only (the server keeps its own). */
async function theme(page: Page, value: Theme): Promise<void> {
  await page.unroute((url) => url.pathname === '/api/v1/settings');
  await page.route(
    (url) => url.pathname === '/api/v1/settings',
    async (route: Route) => {
      if (route.request().method() !== 'GET') return route.continue();
      const body = (await (await route.fetch()).json()) as { data: Record<string, unknown> };
      return route.fulfill({ json: { ...body, data: { ...body.data, theme: value } } });
    },
  );
}

/** Answers the org GET with a made-up state in this page only. */
async function orgAnswer(page: Page, state: BriefingState): Promise<void> {
  await page.route(
    (url) => url.pathname === '/api/v1/briefings' && url.searchParams.get('scope') === 'org',
    (route: Route) =>
      route.fulfill({
        json: {
          data: state,
          meta: {
            dataMode: 'demo',
            snapshotId: 'u45-e2e',
            readAt: '2026-11-04T00:00:00.000Z',
            partial: false,
            failedSources: [],
          },
        },
      }),
  );
}

const exportTrigger = (page: Page) => page.getByTestId('u8-export').getByRole('button').first();

/** Chooses a format in the export menu and saves the download under test-results/. */
async function download(page: Page, testInfo: TestInfo, format: string) {
  await exportTrigger(page).click();
  const item = page.getByRole('menuitem', { name: ITEM[format] });
  await expect(item).toBeVisible();
  const started = Date.now();
  const [file] = await Promise.all([page.waitForEvent('download'), item.click()]);
  const ms = Date.now() - started;
  const path = testInfo.outputPath(file.suggestedFilename());
  await file.saveAs(path);
  return { bytes: readFileSync(path), ms };
}

async function reportSection(page: Page, state: RegExp | string) {
  await page.goto(REPORTS);
  const area = page.getByTestId('u8-report-area');
  await expect(area).toBeVisible({ timeout: 15_000 });
  const section = area.getByTestId('u11-report-briefing');
  await expect(section).toHaveAttribute('data-state', state, { timeout: 15_000 });
  return { area, section };
}

test.describe('sample data (4781, read only)', () => {
  test('puts the section last in the report area and in the Markdown with its none-yet line (AC13.1.2)', async ({
    page,
  }, testInfo) => {
    const problems = watchProblems(page);
    await page.setViewportSize({ width: 1440, height: 900 });
    const { area, section } = await reportSection(page, 'none-yet');
    await expect(section.getByTestId('u11-report-line')).toHaveText([
      '조직 브리핑이 아직 없습니다 — 대시보드에서 만들 수 있습니다',
    ]);
    await expect(section.getByRole('heading', { level: 2 })).toContainText('조직 브리핑');
    await expect(section.getByRole('button')).toHaveCount(0);
    const areaBox = (await area.boundingBox())!;
    const box = (await section.boundingBox())!;
    const footnotes = (await area.getByTestId('u8-footnotes').boundingBox())!;
    expect(box.y).toBeGreaterThan(footnotes.y);
    expect(Math.abs(areaBox.y + areaBox.height - (box.y + box.height))).toBeLessThanOrEqual(1);
    const md = (await download(page, testInfo, 'markdown')).bytes.toString('utf8');
    expect(md).toContain(
      '\n## 조직 브리핑\n\n- 조직 브리핑이 아직 없습니다 — 대시보드에서 만들 수 있습니다\n',
    );
    expect(md.indexOf('## 조직 브리핑')).toBeGreaterThan(md.indexOf('## 조직별'));
    expect(problems()).toEqual([]);
  });

  for (const width of [1440, 900]) {
    test(`keeps the largest section within the picture budget at ${width} px (NFR1.453, PD-4)`, async ({
      page,
    }, testInfo) => {
      const problems = watchProblems(page);
      await page.setViewportSize({ width, height: 900 });
      await orgAnswer(page, worstSize());
      const { area, section } = await reportSection(page, 'shown');
      await expect(section.getByTestId('u11-report-line')).toHaveCount(18);
      const areaHeight = (await area.boundingBox())!.height;
      const sectionHeight = (await section.boundingBox())!.height;
      const note = `width ${width}: area ${Math.round(areaHeight)} px, section ${Math.round(sectionHeight)} px, without ${Math.round(areaHeight - sectionHeight)} px`;
      testInfo.annotations.push({ type: 'u45-heights', description: note });
      console.info(`u45 e2e heights ${note}`);
      expect(areaHeight).toBeLessThanOrEqual(7_200);
      const pdf = await download(page, testInfo, 'pdf');
      expect(pdf.bytes.subarray(0, 5).toString('latin1')).toBe('%PDF-');
      expect(pdf.ms).toBeLessThan(PICTURE_MS);
      const png = await download(page, testInfo, 'png');
      expect([...png.bytes.subarray(0, 4)]).toEqual([0x89, 0x50, 0x4e, 0x47]);
      await expect(page.getByTestId('u8-export-error')).toHaveCount(0);
      expect(problems()).toEqual([]);
    });
  }

  for (const value of ['light', 'dark'] as const) {
    test(`shows the diff line, the new badge and the gone items on the org card, axe 0, ${value} (AC13.2.1)`, async ({
      page,
    }) => {
      await theme(page, value);
      await orgAnswer(page, doneWithDiff());
      const problems = watchProblems(page);
      const found: string[] = [];
      await page.setViewportSize({ width: 1440, height: 900 });
      await page.goto('/');
      await expect(page.getByTestId('org-briefing')).toHaveAttribute('data-state', 'summary', {
        timeout: 15_000,
      });
      await page.getByRole('button', { name: '브리핑 보기' }).click();
      const region = page.getByRole('region', { name: '조직 브리핑' });
      await expect(region.getByTestId('briefing-diff-line')).toHaveText(
        /^지난번\(.+\) 이후: 새 안건 1 · 사라진 안건 1$/,
      );
      const items = region.getByTestId('briefing-items').getByRole('listitem');
      await expect(items.nth(0).getByTestId('briefing-new')).toHaveText('새로');
      await expect(items.nth(1).getByTestId('briefing-new')).toHaveCount(0);
      const toggle = region.getByRole('button', { name: '사라진 안건 1', exact: true });
      await expect(toggle).toHaveAttribute('aria-expanded', 'false');
      found.push(...(await axeViolations(page, `diff card closed ${value}`)));
      await toggle.click();
      await expect(toggle).toHaveAttribute('aria-expanded', 'true');
      await expect(region.getByTestId('briefing-gone-sentence')).toContainText(
        'billing-demo의 막힌 단계가 풀렸습니다.',
      );
      found.push(...(await axeViolations(page, `diff card open ${value}`)));
      expect(found).toEqual([]);
      expect(problems()).toEqual([]);
    });
  }
});

/** Finds the org briefing or makes it through the API (10 s at most). */
async function orgBriefing(request: APIRequestContext): Promise<BriefingState> {
  const url = `${BRIEFING_ORIGIN}/api/v1/briefings?scope=org&lang=ko`;
  const read = async () =>
    ((await (await request.get(url)).json()) as { data: BriefingState }).data;
  let state = await read();
  if (state.state === 'ready') {
    const res = await request.post(`${BRIEFING_ORIGIN}/api/v1/briefings`, {
      headers: { origin: BRIEFING_ORIGIN },
      data: { scope: 'org', lang: 'ko', packHash: state.packHash },
    });
    expect([200, 202]).toContain(res.status());
  }
  await expect
    .poll(async () => (state = await read()).state, { intervals: [1_000], timeout: 10_000 })
    .toBe('done');
  return state;
}

test.describe('simulation (4782)', () => {
  test.use({ baseURL: BRIEFING_ORIGIN });
  test.beforeEach(async ({ request }) => resetFakeBriefing(request));
  test.afterEach(async ({ request }) => resetFakeBriefing(request));

  test('shows the made org briefing in the report and its Markdown, axe light and dark (AC13.1.1)', async ({
    page,
    request,
  }, testInfo) => {
    await enableFakeBriefing(request);
    const made = await orgBriefing(request);
    const found: string[] = [];
    await theme(page, 'light');
    const problems = watchProblems(page);
    await page.setViewportSize({ width: 1440, height: 900 });
    const { section } = await reportSection(page, 'shown');
    await expect(section.getByTestId('u11-report-ai')).toHaveText('AI 생성');
    await expect(section.getByTestId('u11-report-line').first()).toContainText(
      '브리핑 기준 시각: ',
    );
    const md = (await download(page, testInfo, 'markdown')).bytes.toString('utf8');
    const tail = md.slice(md.indexOf('\n## 조직 브리핑\n'));
    expect(tail).toMatch(/\n- 브리핑 기준 시각: /);
    expect(tail).toMatch(/\n- 만든 시각: /);
    expect(tail).toMatch(/\n- 판정: (순조|주의|위험|판단 어려움)\n/);
    expect(tail).toMatch(/\n- 안건 1: .+ \(근거: f-[1-9]\d{0,3}(, f-[1-9]\d{0,3})*\)\n/);
    expect(tail).toContain(`\n- 버린 문장: ${made.briefing!.droppedCount}개\n`);
    found.push(...(await axeViolations(page, 'report section light')));
    await theme(page, 'dark');
    await reportSection(page, 'shown');
    found.push(...(await axeViolations(page, 'report section dark')));
    expect(found).toEqual([]);
    expect(problems()).toEqual([]);
  });

  test('says briefings are off and still makes the PDF within 5 s (NFR6.451)', async ({
    page,
  }, testInfo) => {
    const problems = watchProblems(page);
    await page.setViewportSize({ width: 1440, height: 900 });
    const { section } = await reportSection(page, 'off');
    await expect(section.getByTestId('u11-report-line')).toHaveText(['브리핑이 꺼져 있습니다']);
    const pdf = await download(page, testInfo, 'pdf');
    expect(pdf.bytes.subarray(0, 5).toString('latin1')).toBe('%PDF-');
    expect(pdf.ms).toBeLessThan(PICTURE_MS);
    expect(problems()).toEqual([]);
  });
});
