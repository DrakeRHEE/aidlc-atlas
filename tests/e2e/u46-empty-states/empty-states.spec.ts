// U46 end to end (US12.1 AC12.1.1-AC12.1.3; NFR3.461-NFR3.464, NFR2.463; security-design.md
// section 2, S7) on the sample records, with route substitutions only (made-up empty answers, no
// writes): the remaining empty places of the reports, cost, intent detail, governance,
// organization assignment, project detail and explorer screens. For each place the test waits
// until the lazy kit (`empty-state` with its `empty-state-title`) is inside the place's test id,
// then runs axe - every impact counts - in light and dark (dark through the [⚙ 설정] menu). The
// two links kept under a kit stay links with their href, and the explorer without records keeps
// one h1. No console error, page error or 4xx/5xx answer; the real Chromium build runs this file
// (the U14 / U21 / U24-U28 precedent).
import { expect, test, type APIRequestContext, type Page } from '@playwright/test';
import { E2E_PORT } from '../../../playwright.config.ts';
import { axeViolations } from '../helpers/axe.ts';
import { ensureNavigationOpen } from '../helpers/navigation.ts';
import { watchProblems } from '../helpers/problems.ts';
import { chooseSetting } from '../helpers/settings.ts';

test.use({ channel: 'chromium' });

const ORIGIN = `http://127.0.0.1:${E2E_PORT}`;
const headers = { origin: ORIGIN };
const THEMES = ['light', 'dark'] as const;
type Theme = (typeof THEMES)[number];
const DEMO_INTENT = 'github.com/demo-platform/orders/default/261015-checkout-redesign';
const ONE_TEAM_PROJECT = 'github.com/demo-data/insights';
const NO_DOCS_SPACE = 'github.com/demo-platform/orders/payments';
const enc = encodeURIComponent;

async function lightDemo(request: APIRequestContext): Promise<void> {
  await request.put('/api/v1/settings', {
    headers,
    data: { dataMode: 'demo', language: 'ko', theme: 'light', autoIntervalMinutes: 5 },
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

test.beforeEach(async ({ request }) => lightDemo(request));
test.afterEach(async ({ request }) => lightDemo(request));

/** Light stays as it is; dark is chosen in the [⚙ 설정] menu (the settings.ts helper). */
async function useTheme(page: Page, theme: Theme): Promise<void> {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  if (theme === 'light') return;
  await page.goto('/');
  await chooseSetting(page, 'top-bar-theme');
  await expect(page.locator('body.awsui-dark-mode')).toHaveCount(1);
}

type Body = { data: unknown; meta?: Record<string, unknown> };

/** Replaces the JSON body of the answers whose URL matches, always as a 200 answer. */
async function substitute(
  page: Page,
  matches: (url: URL) => boolean,
  patch: (body: Body) => Body,
): Promise<void> {
  await page.route(matches, async (route) => {
    const response = await route.fetch();
    const body = (await response.json()) as Body;
    await route.fulfill({ status: 200, json: { ...body, ...patch(body) } });
  });
}

const path = (pathname: string) => (url: URL) => url.pathname === `/api/v1${pathname}`;

/** Waits for the kit and its title inside every place, then runs axe once. */
async function checkPlaces(
  page: Page,
  theme: Theme,
  label: string,
  testIds: readonly string[],
): Promise<string[]> {
  for (const testId of testIds) {
    const place = page.getByTestId(testId);
    await expect(place.getByTestId('empty-state')).toBeVisible({ timeout: 15_000 });
    await expect(place.getByTestId('empty-state-title')).toBeVisible();
  }
  if (theme === 'dark') await expect(page.locator('body.awsui-dark-mode')).toHaveCount(1);
  await page.waitForFunction(() =>
    document.getAnimations().every((a) => a.playState !== 'running'),
  );
  return axeViolations(page, `${theme} ${label}`);
}

for (const theme of THEMES) {
  test(`report and cost empty states have no axe finding of any impact in ${theme} (NFR3.461)`, async ({
    page,
  }) => {
    await useTheme(page, theme);
    const problems = watchProblems(page);
    const findings: string[] = [];
    await page.goto('/');
    await expect(page.getByTestId('dashboard-org-table')).toBeVisible();
    await ensureNavigationOpen(page);
    await substitute(page, path('/analytics/bottleneck'), () => ({
      data: { byStage: [], byOrg: [] },
    }));
    await substitute(page, path('/analytics/quality'), (b) => ({
      data: { ...(b.data as object), buckets: [] },
    }));
    await substitute(page, path('/analytics/org-comparison'), () => ({ data: { rows: [] } }));
    await substitute(page, path('/analytics/rule-spread'), () => ({
      data: { groups: [], bySpace: [] },
    }));
    await substitute(page, path('/analytics/plugin-spread'), () => ({ data: { rows: [] } }));
    await page.getByRole('link', { name: '보고' }).click();
    const tabs: ReadonlyArray<[tab: string, places: string[]]> = [
      ['bottleneck', ['u8-bottleneck-stage-empty', 'u8-bottleneck-org-empty']],
      ['quality', ['u8-quality-empty']],
      ['org-comparison', ['u8-org-empty']],
      ['rule-spread', ['u8-rules-empty']],
      ['plugin-spread', ['u8-spread-empty']],
    ];
    for (const [tab, places] of tabs) {
      await page.goto(`/reports?tab=${tab}`);
      findings.push(...(await checkPlaces(page, theme, `reports ${tab}`, places)));
    }
    // The heatmap of a week without activity (the U13 empty period).
    await page.goto('/reports?preset=custom&from=2026-01-01&to=2026-01-07');
    findings.push(...(await checkPlaces(page, theme, 'reports heatmap', ['u8-heatmap-empty'])));
    // Cost: a priced period whose share rows and daily points are empty (made-up answers).
    await substitute(page, path('/cost/summary'), (b) => ({
      data: { ...(b.data as object), byModel: [], byAgent: [] },
    }));
    await substitute(page, path('/cost/daily'), (b) => ({
      data: { ...(b.data as object), from: null, to: null, points: [] },
    }));
    await page.goto('/cost');
    // U41 (BR414.1): the donuts are each share container's chart view and the share tables its
    // "표로 보기" view, so the same five places are checked in two passes.
    findings.push(
      ...(await checkPlaces(page, theme, 'cost', [
        'u5-chart-model-empty',
        'u5-chart-agent-empty',
        'u5-daily-empty',
      ])),
    );
    for (const side of ['model', 'agent']) {
      await page
        .getByTestId(`u5-share-${side}-card`)
        .getByTestId('table-view-toggle-button')
        .click();
    }
    findings.push(
      ...(await checkPlaces(page, theme, 'cost tables', [
        'u5-share-model-empty',
        'u5-share-agent-empty',
      ])),
    );
    expect(findings).toEqual([]);
    expect(problems()).toEqual([]);
  });

  test(`intent detail and governance empty states have no axe finding in ${theme}, links kept (NFR3.461, NFR3.464)`, async ({
    page,
  }) => {
    await useTheme(page, theme);
    const problems = watchProblems(page);
    const findings: string[] = [];
    const detail = `/intents/${enc(DEMO_INTENT)}`;
    await substitute(page, path(`${detail}/events`), () => ({ data: [] }));
    await substitute(page, path(`${detail}/stages`), (b) => ({
      data: [],
      meta: { ...b.meta, checklist: [] },
    }));
    await substitute(page, path(`${detail}/outputs`), (b) => ({
      data: { ...(b.data as object), groups: [] },
    }));
    await page.goto(`${detail}?tab=decisions`);
    findings.push(...(await checkPlaces(page, theme, 'intent graph', ['u4-graph-empty'])));
    await page.goto(`${detail}?tab=timeline`);
    await expect(page.getByTestId('u4-gantt-empty')).toBeVisible();
    // U40 (BR403.4, SG-30): the U38 toggle shows the table INSTEAD of the gantt place, so the
    // two empty places are checked one after the other (the gantt one before the switch).
    findings.push(...(await checkPlaces(page, theme, 'intent gantt', ['u4-gantt-empty'])));
    await page.getByTestId('u4-timeline').getByTestId('table-view-toggle-button').click();
    await expect(page.getByTestId('u4-gantt-empty')).toHaveCount(0);
    findings.push(...(await checkPlaces(page, theme, 'intent timeline', ['u4-timeline-empty'])));
    await page.goto(`${detail}?tab=outputs`);
    findings.push(...(await checkPlaces(page, theme, 'intent outputs', ['u4-outputs-empty'])));
    await page.unrouteAll();

    await page.goto(`/documents?spaceKey=${enc(NO_DOCS_SPACE)}`);
    findings.push(...(await checkPlaces(page, theme, 'documents', ['u6-documents-empty'])));
    // In-house tool tab: no catalog entry (catalog and status), then entries without projects.
    await substitute(page, path('/catalog'), (b) => ({
      data: { ...(b.data as object), entries: [] },
    }));
    await substitute(
      page,
      (url) => path('/plugin-status')(url) && url.searchParams.get('kind') !== 'aidlc',
      (b) => ({ data: { ...(b.data as object), entries: [], rows: [] } }),
    );
    await page.goto('/plugins?tab=internal');
    findings.push(
      ...(await checkPlaces(page, theme, 'internal empty', [
        'u6-catalog-empty',
        'u6-status-empty',
      ])),
    );
    const toCatalog = page.getByTestId('u6-status-empty').getByRole('link', { name: '카탈로그로' });
    await expect(toCatalog).toHaveAttribute('href', '/plugins?tab=internal');
    await expect(page.getByTestId('empty-state').getByRole('link')).toHaveCount(0);
    await page.unrouteAll();
    await substitute(
      page,
      (url) => path('/plugin-status')(url) && url.searchParams.get('kind') !== 'aidlc',
      (b) => ({ data: { ...(b.data as object), rows: [] } }),
    );
    await page.goto('/plugins?tab=internal');
    findings.push(
      ...(await checkPlaces(page, theme, 'internal no projects', ['u6-status-no-projects'])),
    );
    await page.unrouteAll();
    // AI-DLC tab: no plugin folder (with the settings link), then a folder without cards.
    await substitute(page, path('/aidlc-plugins'), (b) => ({
      data: { ...(b.data as object), folders: [], plugins: [] },
    }));
    await page.goto('/plugins');
    findings.push(...(await checkPlaces(page, theme, 'aidlc no folders', ['u6-aidlc-no-folders'])));
    const toSettings = page.getByTestId('u6-aidlc-no-folders').getByRole('link');
    await expect(toSettings).toHaveAttribute('href', '/settings');
    await page.unrouteAll();
    await substitute(page, path('/aidlc-plugins'), (b) => ({
      data: { ...(b.data as object), plugins: [] },
    }));
    await page.goto('/plugins');
    findings.push(...(await checkPlaces(page, theme, 'aidlc no cards', ['u6-aidlc-no-plugins'])));
    await page.unrouteAll();
    // Adoption tab: no composed plugin, then plugins without projects.
    await substitute(
      page,
      (url) => path('/plugin-status')(url) && url.searchParams.get('kind') === 'aidlc',
      (b) => ({ data: { ...(b.data as object), entries: [] } }),
    );
    await page.goto('/plugins?tab=status');
    findings.push(...(await checkPlaces(page, theme, 'adoption', ['u6-adoption-empty'])));
    await page.unrouteAll();
    await substitute(
      page,
      (url) => path('/plugin-status')(url) && url.searchParams.get('kind') === 'aidlc',
      (b) => ({ data: { ...(b.data as object), rows: [] } }),
    );
    await page.goto('/plugins?tab=status');
    findings.push(
      ...(await checkPlaces(page, theme, 'adoption no projects', ['u6-status-no-projects'])),
    );
    await page.unrouteAll();
    await substitute(page, path('/versions/summary'), () => ({ data: [] }));
    await page.goto('/plugins?tab=versions');
    findings.push(...(await checkPlaces(page, theme, 'versions', ['u6-versions-empty'])));
    expect(findings).toEqual([]);
    expect(problems()).toEqual([]);
  });

  test(`organization, project and explorer empty states have no axe finding in ${theme}, one h1 (NFR3.461-NFR3.463)`, async ({
    page,
  }) => {
    await useTheme(page, theme);
    const problems = watchProblems(page);
    const findings: string[] = [];
    await substitute(page, path('/orgs/unassigned/projects'), () => ({ data: [] }));
    await substitute(page, path('/org-assignments'), () => ({ data: [] }));
    await page.goto('/settings/orgs');
    findings.push(
      ...(await checkPlaces(page, theme, 'orgs', [
        'orgs-unassigned-empty',
        'orgs-assignments-empty',
      ])),
    );
    // The positive tone: the decorative ✓ is hidden from assistive technology.
    await expect(
      page.getByTestId('orgs-unassigned-empty').getByTestId('empty-state-check'),
    ).toHaveAttribute('aria-hidden', 'true');
    await page.unrouteAll();

    const projectUrl = `/projects/${enc(ONE_TEAM_PROJECT)}`;
    await substitute(
      page,
      (url) => url.pathname.startsWith('/api/v1/spaces/'),
      (b) => ({ data: { ...(b.data as object), intents: [] } }),
    );
    await page.goto(projectUrl);
    findings.push(
      ...(await checkPlaces(page, theme, 'project one team', ['project-space-summary-empty'])),
    );
    await page.unrouteAll();
    await substitute(page, path(`/projects/${enc(ONE_TEAM_PROJECT)}`), (b) => ({
      data: { ...(b.data as object), spaces: [] },
    }));
    await page.goto(projectUrl);
    findings.push(...(await checkPlaces(page, theme, 'project no teams', ['project-no-spaces'])));
    await page.unrouteAll();

    await substitute(page, path('/intents'), (b) => ({
      data: [],
      meta: { ...b.meta, page: { page: 1, pageSize: 20, total: 0 } },
    }));
    await page.goto('/explore');
    findings.push(...(await checkPlaces(page, theme, 'explorer list', ['intent-list-empty'])));
    await page.unrouteAll();
    await substitute(page, path('/orgs'), () => ({ data: [] }));
    await page.goto('/explore');
    findings.push(...(await checkPlaces(page, theme, 'explorer no records', ['explorer-no-demo'])));
    await expect(page.locator('h1')).toHaveCount(1);
    await expect(
      page.getByTestId('explorer-no-demo').locator('h1, h2, h3, h4, h5, h6'),
    ).toHaveCount(0);
    expect(findings).toEqual([]);
    expect(problems()).toEqual([]);
  });
}
