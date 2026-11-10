// U26 end to end (BR241.2, BR241.4, BR242.1-BR242.3, BR243.2; AC6.1.1-AC6.1.3, AC6.2.1; NFR3.261,
// NFR4.261, NFR7.261, NFR8.261): a before-tracing row exists only in a small temporary workspace
// read in real mode - one made-up COMPLETED intent with design and verification trace records
// and no unit code-generation traceability file (made-up records, nothing committed; the sample
// data stays as it is). The list answer and the detail answer agree on before-tracing; the /trace
// list row reached through the menu leads with the badge "도입 전" in front of the name, the
// ratios are plain secondary text with no progress bar and the broken count is shown as
// secondary text; English writes "Before tracing"; the expanded detail keeps its gauges; and axe
// finds nothing of any impact in light and dark over the list and the expanded row, with no
// console error, page error, 4xx/5xx answer or CSP violation. Every test ends back in sample mode
// with no sources (the U9 trace.spec.ts precedent).
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { expect, test, type APIRequestContext, type Page } from '@playwright/test';
import { E2E_PORT } from '../../../playwright.config.ts';
import { buildWorkspace, writeFiles } from '../../u2-ingestion/fixtures/workspace-builder.ts';
import { axeViolations } from '../helpers/axe.ts';
import { watchCsp } from '../helpers/csp.ts';
import { ensureNavigationOpen } from '../helpers/navigation.ts';
import { watchProblems } from '../helpers/problems.ts';

// Console errors are watched, so the real Chromium build runs this file (U14/U21 precedent).
test.use({ channel: 'chromium' });

const ORIGIN = `http://127.0.0.1:${E2E_PORT}`;
const headers = { origin: ORIGIN };
const PROJECT = 'github.com/demo-e2e/u26-before';
const DIR = '261110-made-up-kit';
const KEY = `${PROJECT}/default/${DIR}`;
const LABEL = 'made-up-kit';

let tmp: string;
test.beforeAll(() => {
  tmp = mkdtempSync(join(tmpdir(), 'atlas-e2e-u26-before-'));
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

const json = (value: unknown) => JSON.stringify(value);

/** Real mode over one made-up completed intent without a code-generation traceability file. */
async function beforeWorkspace(
  request: APIRequestContext,
  theme: 'light' | 'dark' = 'light',
  language: 'ko' | 'en' = 'ko',
) {
  const root = buildWorkspace(
    tmp,
    `u26-${Date.now()}`,
    [
      {
        slug: 'made-up-kit',
        dirName: DIR,
        extraFiles: {
          'inception/requirements-analysis/traceability.json': json({
            ids: [
              { id: 'FR1', kind: 'functional' },
              { id: 'FR1.1', kind: 'functional', of: 'FR1' },
              { id: 'FR1.2', kind: 'functional', of: 'FR1' },
              { id: 'NFR1', kind: 'non-functional' },
            ],
          }),
          'inception/user-stories/traceability.json': json({
            coverage: [
              { id: 'FR1.1', status: 'OK', target: 'US1.1' },
              { id: 'FR1.2', status: 'OK', target: 'US1.2' },
            ],
          }),
          'construction/u1-made-up/functional-design/traceability.json': json({
            coverage: [
              { id: 'AC1.1.1', status: 'OK', target: 'BR1.1' },
              { id: 'AC1.2.1', status: 'OK', target: 'BR1.2' },
            ],
          }),
          'construction/build-and-test/build-and-test-summary.md':
            '## Target Verification Matrix\n\n| Target | Source | Expected | Actual | Evidence | Stage | Verdict |\n|---|---|---|---|---|---|---|\n| NFR1 | made-up | ok | ok | made-up | build-and-test | Met |\n',
        },
      },
    ],
    { marker: JSON.stringify({ schemaVersion: 1, remote: `https://${PROJECT}` }) },
  );
  // The builder writes in-flight intents; this one is complete (the before-tracing cell), and its
  // chain stages are done, so the links without code are real breaks (shown as secondary text).
  writeFiles(root, {
    [`aidlc/spaces/default/intents/${DIR}/aidlc-state.md`]: [
      '# AI-DLC State Tracking',
      '',
      '## Project Information',
      '- **Project**: made-up intent',
      '- **Scope**: feature',
      '- **Start Date**: 2026-10-01T00:00:00Z',
      '- **State Version**: 8',
      '',
      '## Stage Progress',
      '### CONSTRUCTION PHASE',
      ...[
        'requirements-analysis',
        'user-stories',
        'functional-design',
        'code-generation',
        'build-and-test',
      ].map((stage) => `- [x] ${stage} — EXECUTE`),
      '',
      '## Current Status',
      '- **Status**: Completed',
      '',
    ].join('\n'),
    'aidlc/spaces/default/intents/intents.json': json([
      {
        uuid: '01990000-0000-7000-8000-000000000026',
        slug: 'made-up-kit',
        dirName: DIR,
        scope: 'feature',
        status: 'complete',
      },
    ]),
  });
  const added = await request.post('/api/v1/sources', {
    headers,
    data: { kind: 'local', location: root },
  });
  expect(added.status()).toBeLessThan(300);
  await settings(request, 'real', theme, language);
  await expect
    .poll(
      async () => (await request.get(`/api/v1/intents/${encodeURIComponent(KEY)}/trace`)).status(),
      { timeout: 20_000 },
    )
    .toBe(200);
}

const rowOf = (page: Page) =>
  page.getByTestId('u9-list-table').getByRole('row').filter({ hasText: LABEL });

/** The /trace list through the menu item "추적" / "Trace". */
async function openListFromMenu(page: Page, menuName: string) {
  await page.goto('/');
  await ensureNavigationOpen(page);
  await page.getByTestId('shell-navigation').getByRole('link', { name: menuName }).click();
  await expect(rowOf(page).getByTestId('u9-list-link')).toBeVisible();
}

test('the list and the detail answer before-tracing for the same snapshot (AC6.2.1, BR241.4)', async ({
  request,
}) => {
  await beforeWorkspace(request);
  const list = (await (await request.get('/api/v1/trace/intents')).json()) as {
    data: Array<{ intentKey: string; traceState: string; brokenCount: number; hasTrace: boolean }>;
  };
  const row = list.data.find((r) => r.intentKey === KEY);
  expect(row?.hasTrace).toBe(true);
  expect(row?.traceState).toBe('before-tracing');
  const detail = (await (
    await request.get(`/api/v1/intents/${encodeURIComponent(KEY)}/trace`)
  ).json()) as { data: { traceState: string; brokenCount: number; readIssueCount: number } };
  expect(detail.data.traceState).toBe('before-tracing');
  expect(detail.data.readIssueCount).toBe(0); // a certain read (BR241.5)
  expect(detail.data.brokenCount).toBe(row?.brokenCount); // the figures do not move (BR243.3)
});

test('the row leads with the badge, the ratios and broken count are secondary text (AC6.1.1-AC6.1.3)', async ({
  page,
  request,
}) => {
  await beforeWorkspace(request);
  type G = { numerator: number; denominator: number };
  const answer = (await (await request.get('/api/v1/trace/intents')).json()) as {
    data: Array<{ intentKey: string; topFr: G; subFr: G; nfrMet: G; brokenCount: number }>;
  };
  const sent = answer.data.find((r) => r.intentKey === KEY)!;
  const ratio = (g: G) => `${g.numerator}/${g.denominator}`;
  const problems = watchProblems(page);
  await openListFromMenu(page, '추적');
  const row = rowOf(page);
  const badge = row.getByTestId('u26-before-badge');
  await expect(badge).toHaveText('도입 전');
  // The badge is drawn left of the name (AC6.1.1).
  const badgeBox = await badge.boundingBox();
  const nameBox = await row.getByTestId('u9-list-link').boundingBox();
  expect(badgeBox!.x).toBeLessThan(nameBox!.x);
  // The three ratio cells are plain secondary text with no bar; the broken count is shown.
  // The ratios are shown as the server sent them (display only).
  await expect(row.getByTestId('u26-before-ratio')).toHaveText([
    ratio(sent.topFr),
    ratio(sent.subFr),
    ratio(sent.nfrMet),
  ]);
  await expect(row.getByRole('progressbar')).toHaveCount(0);
  await expect(row.getByTestId('u26-before-broken')).toHaveText(String(sent.brokenCount));
  expect(sent.brokenCount).toBeGreaterThan(0); // the breaks are shown, not hidden (FR6.3)
  expect(problems()).toEqual([]);
});

test('writes the badge in English (NFR8.261)', async ({ page, request }) => {
  await beforeWorkspace(request, 'light', 'en');
  const problems = watchProblems(page);
  await openListFromMenu(page, 'Trace');
  await expect(rowOf(page).getByTestId('u26-before-badge')).toHaveText('Before tracing');
  expect(problems()).toEqual([]);
});

test('the expanded before-tracing row keeps its gauges and broken count (BR243.2)', async ({
  page,
  request,
}) => {
  await beforeWorkspace(request);
  const problems = watchProblems(page);
  await openListFromMenu(page, '추적');
  // Keyboard: the native toggle opens the detail with Enter, as before.
  await rowOf(page).getByTestId('u20-row-toggle').focus();
  await page.keyboard.press('Enter');
  const region = page.getByTestId('u20-trace-detail');
  await expect(region.getByTestId('trace-gauge')).toHaveCount(3);
  await expect(region.getByTestId('u20-detail-broken')).toContainText('끊김');
  await expect(region.getByTestId('u20-detail-not-yet')).toHaveCount(0);
  expect(problems()).toEqual([]);
});

test('has no axe findings of any impact over the before-tracing list in light and dark, and no CSP violation (NFR3.261)', async ({
  page,
  request,
}) => {
  test.setTimeout(120_000);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const violations = await watchCsp(page);
  const findings: string[] = [];
  const check = async (label: string) => findings.push(...(await axeViolations(page, label)));
  for (const theme of ['light', 'dark'] as const) {
    if (theme === 'light') await beforeWorkspace(request, theme);
    else await settings(request, 'real', theme);
    const problems = watchProblems(page);
    await page.goto('/trace');
    if (theme === 'dark') await expect(page.locator('body.awsui-dark-mode')).toHaveCount(1);
    await expect(rowOf(page).getByTestId('u26-before-badge')).toBeVisible();
    await check(`${theme} list with a before-tracing row`);
    await rowOf(page).getByTestId('u20-row-toggle').click();
    await expect(page.getByTestId('u20-trace-detail').getByTestId('trace-gauge')).toHaveCount(3);
    await check(`${theme} before-tracing row expanded`);
    expect(problems(), theme).toEqual([]);
  }
  expect(findings).toEqual([]);
  expect(await violations()).toEqual([]);
});
