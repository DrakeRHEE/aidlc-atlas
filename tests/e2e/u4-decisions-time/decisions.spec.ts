// U4 end to end (cicd-pipeline.md item 4): the demo intent detail in 1 s (NFR1.34), the graph
// by keyboard (NFR7.9), the table view, the feed by keyboard (NFR7.10), the one-minute search
// story (AC2.11.3, NFR1.37), opening 256 KB and 1 MB outputs (NFR1.40), hostile markdown with
// no CSP violation and no outside request (NFR2.23), and axe on the U4 screens in light and
// dark (NFR7.9). The large and hostile outputs live in a temporary workspace registered with
// POST /api/v1/sources and read in real mode; every test ends back in demo mode with no
// sources, so nothing large is committed (U2 end-to-end approach).
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { expect, test, type APIRequestContext, type Page } from '@playwright/test';
import { E2E_PORT } from '../../../playwright.config.ts';
import { auditFile, buildWorkspace } from '../../u2-ingestion/fixtures/workspace-builder.ts';
import { axeViolations } from '../helpers/axe.ts';
import { watchCsp } from '../helpers/csp.ts';
// U14 (BR99.1): the theme is an item of the [⚙ 설정] menu.
import { chooseSetting } from '../helpers/settings.ts';

const FACTOR = process.env.CI === 'true' ? 2 : 1;
const DETAIL_MS = 1_000 * FACTOR;
const SEARCH_MS = 1_000 * FACTOR;
// NFR1.40 names two budgets: the /outputs/content answer (1 MB in 300 ms) and the drawing
// (256 KB .md rendered in 500 ms, larger shown as text in 300 ms). A click to a visible panel
// spends both, so it is judged against their sum.
const RESPONSE_MS = 300 * FACTOR;
const RENDER_MS = 500 * FACTOR;
const RAW_MS = 300 * FACTOR;
const ORIGIN = `http://127.0.0.1:${E2E_PORT}`;
const headers = { origin: ORIGIN };
const DEMO_INTENT = 'github.com/demo-platform/orders/default/261015-checkout-redesign';
const REJECTED_INTENT = 'github.com/demo-platform/orders/default/260902-order-history-export';
const LARGE_INTENT = 'github.com/demo-e2e/u4-large/default/261101-large-outputs';
const STAGE = 'inception/requirements-analysis';
const RECORD = 'aidlc/spaces/default/intents/261101-large-outputs';

let tmp: string;
test.beforeAll(() => {
  tmp = mkdtempSync(join(tmpdir(), 'atlas-e2e-u4-'));
});
test.afterAll(() => rmSync(tmp, { recursive: true, force: true }));

async function waitMode(request: APIRequestContext, mode: 'demo' | 'real'): Promise<void> {
  await expect
    .poll(
      async () =>
        ((await (await request.get('/api/v1/status')).json()) as { meta: { dataMode: string } })
          .meta.dataMode,
      { timeout: 15_000 },
    )
    .toBe(mode);
}

async function reset(request: APIRequestContext): Promise<void> {
  await request.put('/api/v1/settings', {
    headers,
    data: { dataMode: 'demo', language: 'ko', theme: 'light', autoIntervalMinutes: 5 },
  });
  const sources = (await (await request.get('/api/v1/sources')).json()) as {
    data: Array<{ sourceId: string }>;
  };
  for (const s of sources.data) await request.delete(`/api/v1/sources/${s.sourceId}`, { headers });
  await waitMode(request, 'demo');
}

test.beforeEach(async ({ request }) => reset(request));
test.afterEach(async ({ request }) => reset(request));

const detailUrl = (key: string, query = '') => `/intents/${encodeURIComponent(key)}${query}`;

/**
 * A design document of about `bytes` bytes shaped like the AI-DLC stage outputs: per section a
 * heading, paragraphs, a list, a small table and a code block (made-up text).
 */
function bigMarkdown(bytes: number): string {
  const paragraph =
    '이 단계는 요구사항을 검토하고 결정 사항을 기록한다. 각 결정은 근거와 함께 남기며, ' +
    '바뀐 내용은 다음 단계의 입력이 된다. **중요한 결정**은 `BR` 번호로 추적한다.';
  const block = [
    '## 섹션',
    paragraph,
    paragraph,
    paragraph,
    '- 첫째 항목: 범위와 일정\n- 둘째 항목: 위험과 대응\n- 셋째 항목: 품질 기준\n- 넷째 항목: 열린 질문',
    '| ID | 내용 | 상태 |\n|---|---|---|\n| FR1 | 내보내기 | 완료 |\n| FR2 | 가져오기 | 진행 중 |\n| FR3 | 알림 | 예정 |',
    '```yaml\nrules:\n  - id: BR1.1\n    statement: 예시 규칙\n```',
    '',
  ].join('\n\n');
  const head = '# 큰 문서\n\n';
  // Whole sections only, so the size (in bytes) stays just under `bytes`.
  const count = Math.floor((bytes - Buffer.byteLength(head)) / Buffer.byteLength(block));
  return head + block.repeat(count);
}

const HOSTILE = [
  '# 위험한 입력',
  '<script>window.__u4xss = 1</script>',
  '<img src="http://evil.example/x.png" onerror="window.__u4xss = 2">',
  '[a](javascript:alert(1)) [b](JaVaScRiPt:alert(1)) [c](data:text/html,<b>x</b>) [d](//evil.example/x)',
  '![remote](http://evil.example/p.png)',
  '| x |\n|---|\n| <b>cell</b> |',
].join('\n\n');

/** Registers a workspace with large and hostile outputs and switches to real mode. */
async function largeWorkspace(request: APIRequestContext): Promise<void> {
  const audit = auditFile([
    { event: 'STAGE_STARTED', stage: 'requirements-analysis', timestamp: '2026-11-01T01:00:00Z' },
    {
      event: 'STAGE_AWAITING_APPROVAL',
      stage: 'requirements-analysis',
      timestamp: '2026-11-01T02:00:00Z',
    },
  ]);
  const root = buildWorkspace(
    tmp,
    `large-${Date.now()}`,
    [
      {
        slug: 'large-outputs',
        dirName: '261101-large-outputs',
        audit: { 'e2e0000000u4-0000000000aa': audit },
        extraFiles: {
          [`${STAGE}/doc-256kb.md`]: bigMarkdown(256 * 1024),
          [`${STAGE}/doc-1mb.md`]: bigMarkdown(1024 * 1024),
          [`${STAGE}/hostile.md`]: HOSTILE,
        },
      },
    ],
    {
      marker: JSON.stringify({ schemaVersion: 1, remote: 'https://github.com/demo-e2e/u4-large' }),
    },
  );
  const added = await request.post('/api/v1/sources', {
    headers,
    data: { kind: 'local', location: root },
  });
  expect(added.status()).toBeLessThan(300);
  await request.put('/api/v1/settings', {
    headers,
    data: { dataMode: 'real', language: 'ko', theme: 'light', autoIntervalMinutes: 5 },
  });
  await waitMode(request, 'real');
  await expect
    .poll(
      async () =>
        (await request.get(`/api/v1/intents/${encodeURIComponent(LARGE_INTENT)}/outputs`)).status(),
      {
        timeout: 15_000,
      },
    )
    .toBe(200);
}

const graphMarks = (page: Page) =>
  page.locator('[data-testid="u4-graph-point"], [data-testid="u4-graph-cluster"]');

/** BR86.1: points drawn plus the points inside clusters. */
const pointCount = (page: Page): Promise<number> =>
  page.evaluate(
    () =>
      document.querySelectorAll('[data-testid="u4-graph-point"]').length +
      [...document.querySelectorAll('[data-testid="u4-graph-cluster"]')].reduce(
        (n, c) => n + Number(c.getAttribute('data-count')),
        0,
      ),
  );

/** From a focused graph mark, moves right (roving) until a point - not a cluster - has it. */
async function focusPoint(page: Page, max = 40): Promise<void> {
  for (let i = 0; i < max; i += 1) {
    const id = await page.evaluate(() => document.activeElement?.getAttribute('data-testid'));
    if (id === 'u4-graph-point') return;
    await page.keyboard.press('ArrowRight');
  }
  throw new Error('no graph point reached with the arrow keys');
}

async function tabTo(page: Page, testId: string, max = 120): Promise<void> {
  for (let i = 0; i < max; i += 1) {
    await page.keyboard.press('Tab');
    const found = await page.evaluate(
      (id) => document.activeElement?.closest(`[data-testid="${id}"]`) !== null,
      testId,
    );
    if (found) return;
  }
  throw new Error(`could not reach ${testId} with Tab`);
}

// U11 (BR84.2, NFR1.13): the five areas now sit in tabs - the summary within 1 s of opening,
// then each tab's areas within 1 s of choosing it (same five areas).
test('opens the demo intent detail with summary, timeline, graph, feed and outputs within 1 s (NFR1.34)', async ({
  page,
}) => {
  await page.goto('/');
  await expect(page.getByTestId('dashboard-org-link')).toHaveCount(3);
  const started = Date.now();
  await page.goto(detailUrl(DEMO_INTENT));
  await expect(page.getByTestId('u4-summary')).toBeVisible();
  expect(Date.now() - started).toBeLessThan(DETAIL_MS);
  for (const [tab, ids] of [
    ['타임라인', ['u4-timeline']],
    ['의사결정', ['u4-graph', 'u4-feed']],
    ['산출물', ['u4-outputs']],
  ] as const) {
    const opened = Date.now();
    await page.getByRole('tab', { name: tab }).click();
    for (const id of ids) await expect(page.getByTestId(id)).toBeVisible();
    if (tab === '의사결정') await expect(graphMarks(page).first()).toBeVisible();
    expect(Date.now() - opened).toBeLessThan(DETAIL_MS);
  }
  await page.getByRole('tab', { name: '요약' }).click();
  await expect(page.getByTestId('intent-detail-header')).toContainText('checkout-redesign');
  // The awaiting stage of the demo intent is not in the sum.
  // U40 (BR402.1): the elapsed cell is labelled "경과 시간" and its number stands alone.
  await expect(page.getByTestId('u4-summary')).toContainText('경과');
});

// U11 (BR86.5, BR86.4): the point area is one Tab stop now (roving) and the arrows move inside
// it; the whole range draws the demo's points as clusters, so the test opens the first-A range
// (intent-capture), where points stand on their own.
test('moves between graph points with Tab and opens one with Enter (NFR7.9, AC2.13.1)', async ({
  page,
}) => {
  await page.goto(detailUrl(DEMO_INTENT, '?tab=decisions&focus=first-A'));
  await expect(page.getByTestId('u4-graph-point').first()).toBeVisible();
  await tabTo(page, 'u4-graph-svg');
  // U27 (BR252.4): the drawing's first Tab stop is now the stage-label group; one Tab more
  // reaches the point area, which works as before.
  expect(await page.evaluate(() => document.activeElement?.getAttribute('data-testid'))).toBe(
    'u4-graph-boundary',
  );
  await page.keyboard.press('Tab');
  await focusPoint(page);
  const label = await page.evaluate(() => document.activeElement?.getAttribute('aria-label') ?? '');
  expect(label).toMatch(/intent-capture/);
  await page.keyboard.press('Enter');
  await expect(page.getByTestId('u4-graph-detail')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.getByTestId('u4-graph-detail')).toHaveCount(0);
  await page.keyboard.press('ArrowRight');
  await focusPoint(page);
  await page.keyboard.press(' ');
  await expect(page.getByTestId('u4-graph-detail')).toBeVisible();
});

test('lists the graph points in the table view (AC2.13.4)', async ({ page }) => {
  await page.goto(detailUrl(DEMO_INTENT, '?tab=decisions'));
  await expect(graphMarks(page).first()).toBeVisible();
  // U11 (BR86.1): the drawn points plus the points inside the clusters.
  const count = await pointCount(page);
  expect(count).toBeGreaterThan(3);
  await page.getByText('표로 보기').click();
  await expect(page.getByTestId('u4-graph-table').locator('tbody tr')).toHaveCount(count);
});

test('opens a feed row with the keyboard (NFR7.10, AC2.10.2)', async ({ page }) => {
  await page.goto(detailUrl(REJECTED_INTENT, '?tab=decisions'));
  await expect(page.getByTestId('u4-feed-row').first()).toBeVisible();
  const row = page.getByTestId('u4-feed-row').filter({ hasText: 'R 변경 요청' }).first();
  await row.getByRole('button').first().focus();
  await page.keyboard.press('Enter');
  await expect(row).toContainText('내보내기 형식에 CSV 말고 엑셀도 넣어 주세요.');
});

test('finds a change request by stage and opens it in the intent detail within a minute (AC2.11.3, NFR1.37)', async ({
  page,
}) => {
  const story = Date.now();
  await page.goto('/decisions');
  await page.getByTestId('u4-search-stage').locator('input').fill('requirements-analysis');
  await page.getByTestId('u4-search-kind').getByRole('button').click();
  await page.getByRole('option', { name: 'R 변경 요청' }).click();
  const started = Date.now();
  await page.getByTestId('u4-search-submit').click();
  await expect(page.getByTestId('u4-search-hit').first()).toBeVisible();
  expect(Date.now() - started).toBeLessThan(SEARCH_MS);
  await expect(page).toHaveURL(/kind=R/);
  await page.getByTestId('u4-search-hit').first().click();
  await expect(page).toHaveURL(/event=/);
  const opened = page.getByTestId('u4-feed-row').filter({ hasText: 'R 변경 요청' }).first();
  await expect(opened).toContainText('기간 선택은 최대 1년으로 제한합시다.');
  expect(Date.now() - story).toBeLessThan(60_000);
});

test('renders a 256 KB markdown in 500 ms and shows a 1 MB one as plain text in 300 ms (NFR1.40)', async ({
  page,
  request,
}) => {
  await largeWorkspace(request);
  await page.goto(detailUrl(LARGE_INTENT, '?tab=outputs'));
  await expect(page.getByTestId('u4-output-awaiting')).toBeVisible();
  const open = (name: string) =>
    page.getByTestId('u4-output-doc').filter({ hasText: name }).getByTestId('u4-output-open');
  // Warm the viewer's chunk once (the first [Open] loads it), then measure.
  await open('hostile.md').click();
  await expect(page.getByTestId('u4-markdown')).toBeVisible();
  await page.getByTestId('u4-output-panel-close').click();
  let started = Date.now();
  await open('doc-256kb.md').click();
  await expect(page.getByTestId('u4-markdown').locator('h3').first()).toHaveText('큰 문서');
  expect(Date.now() - started).toBeLessThan(RESPONSE_MS + RENDER_MS);
  await page.keyboard.press('Escape');
  await expect(page.getByTestId('u4-output-panel')).toHaveCount(0);
  started = Date.now();
  await open('doc-1mb.md').click();
  await expect(page.getByTestId('u4-output-panel-raw')).toBeVisible();
  expect(Date.now() - started).toBeLessThan(RESPONSE_MS + RAW_MS);
  await expect(page.getByTestId('u4-output-panel-large')).toHaveText(
    '큰 문서라 원문 글자로 보입니다',
  );
});

test('shows hostile markdown as text with no CSP violation and no outside request (NFR2.23)', async ({
  page,
  request,
}) => {
  await largeWorkspace(request);
  const violations = await watchCsp(page);
  const outside: string[] = [];
  page.on('request', (r) => {
    if (!r.url().startsWith(ORIGIN)) outside.push(r.url());
  });
  await page.goto(
    detailUrl(LARGE_INTENT, `?output=${encodeURIComponent(`${RECORD}/${STAGE}/hostile.md`)}`),
  );
  const view = page.getByTestId('u4-markdown');
  await expect(view).toContainText('<script>window.__u4xss = 1</script>');
  await expect(view.locator('script, img, td b')).toHaveCount(0);
  await expect(view.locator('a')).toHaveCount(0);
  await expect(view.getByTestId('u4-md-image')).toHaveText('[이미지: remote]');
  expect(
    await page.evaluate(() => (window as unknown as { __u4xss?: number }).__u4xss),
  ).toBeUndefined();
  expect(outside).toEqual([]);
  expect(await violations()).toEqual([]);
});

// U10 (BR83.4, NFR3.2): every axe impact counts now, through the shared helper.
test('has no axe findings of any impact on the U4 screens in light and dark (NFR7.9)', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const screens: Array<[string, string]> = [
    // The whole range shows the demo's points in clusters; the first-A range shows points too.
    [detailUrl(DEMO_INTENT, '?tab=decisions&focus=first-A'), 'u4-graph-point'],
    [detailUrl(REJECTED_INTENT, '?tab=decisions&stage=requirements-analysis'), 'u4-feed-row'],
    ['/decisions?kind=A', 'u4-search-hit'],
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
