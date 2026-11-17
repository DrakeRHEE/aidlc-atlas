// U34 end to end (BR347.3, Q5 A; NFR3.341; requester code generation choice A) on the sample
// records of the 4781 server with made-up route answers only. The server's settings are NEVER
// written: GET /settings is answered from the real answer with the test's language and theme, and
// PUT /settings is caught and echoed back (the U39-U41 way). The team detail's briefing state is
// replaced by a made-up done + dataChanged answer whose briefing kept its pseudonyms
// (pseudonymsKept: true, '사람 1' in its sentences) - the state an earlier briefing has after a
// restart, which no e2e server can reach by itself. The "names could not be restored" line shows
// in Korean and English, and axe finds nothing of any impact in light and dark. No console error,
// page error or 4xx/5xx answer; the real Chromium build runs this file.
import { expect, test, type Page, type Route } from '@playwright/test';
import type { BriefingSentence, BriefingState } from '../../../src/shared/contracts/index.ts';
import { axeViolations } from '../helpers/axe.ts';
import { watchProblems } from '../helpers/problems.ts';

test.use({ channel: 'chromium' });

type Theme = 'light' | 'dark';
type Lang = 'ko' | 'en';
type Body = { data: Record<string, unknown>; meta: Record<string, unknown> };

const ORDERS = 'github.com/demo-platform/orders/default';
const SPACE_PATH = `/spaces/${encodeURIComponent(ORDERS)}`;
const LINE = {
  ko: '이전 브리핑이라 사람 이름을 되돌리지 못했습니다.',
  en: "This is an earlier briefing, so people's names could not be restored.",
} as const;

let theme: Theme = 'light';
let language: Lang = 'ko';

/** GET /settings with the test's language and theme; PUT /settings never reaches the server. */
async function fakeSettings(page: Page): Promise<void> {
  await page.route(
    (url) => url.pathname === '/api/v1/settings',
    async (route: Route) => {
      const request = route.request();
      const body = (await (await route.fetch({ method: 'GET' })).json()) as Body;
      if (request.method() === 'PUT') {
        const change = request.postDataJSON() as Partial<{ theme: Theme; language: Lang }>;
        if (change.theme) theme = change.theme;
        if (change.language) language = change.language;
      }
      await route.fulfill({ json: { ...body, data: { ...body.data, language, theme } } });
    },
  );
}

/** A made-up sentence that names a kept pseudonym (its evidence is a person fact). */
const sentence = (text: string, value: number): BriefingSentence => ({
  text,
  evidence: [
    {
      factId: 'f-7',
      label: '사람 1',
      value,
      unit: 'count',
      source: 'u4.events.humanDecisionsByPerson',
    },
  ],
});

/** The team detail's briefing state: done, data changed, pseudonyms kept (made up). */
async function keptBriefing(page: Page): Promise<void> {
  await page.route(
    (url) => url.pathname === '/api/v1/briefings',
    async (route) => {
      const response = await route.fetch();
      const body = (await response.json()) as Body;
      const real = body.data as unknown as BriefingState;
      const data: BriefingState = {
        scope: real.scope,
        lang: language,
        state: 'done',
        packHash: 'b'.repeat(64),
        sample: false,
        dataChanged: true,
        regenerateAllowed: false,
        briefing: {
          packHash: 'a'.repeat(64),
          generatedAt: '2026-11-03T09:10:00.000Z',
          model: 'fake',
          asOf: '2026-11-03T09:00:00.000Z',
          // U35 (C50): every view carries the estimated cost; the fake model has no price.
          estimatedCostCents: null,
          inputTokens: 120,
          outputTokens: 40,
          summary: sentence('사람 1이 결정 3건을 내렸습니다', 3),
          verdict: 'watch',
          items: [
            sentence('사람 1의 결정 3건', 3),
            sentence('Person 1 made 3 decisions', 3),
            sentence('사람 1 확인 3건', 3),
          ],
          anomalyNotes: [],
          nextDecisions: [sentence('사람 1이 다음 결정 3건', 3)],
          droppedCount: 0,
          allDropped: false,
          pseudonymsKept: true,
        },
      };
      await route.fulfill({ response, json: { ...body, data } });
    },
  );
}

async function open(page: Page): Promise<void> {
  await page.goto(SPACE_PATH);
  if (theme === 'dark') await expect(page.locator('body.awsui-dark-mode')).toHaveCount(1);
  const card = page.getByTestId('briefing-card');
  await expect(card).toHaveAttribute('data-state', 'done', { timeout: 15_000 });
}

test.beforeEach(async ({ page }) => {
  theme = 'light';
  language = 'ko';
  await fakeSettings(page);
  await keptBriefing(page);
  await page.emulateMedia({ reducedMotion: 'reduce' });
});

test('shows the kept-pseudonyms line in ko and en, axe 0 in light and dark (BR347.3, NFR3.341)', async ({
  page,
}) => {
  const problems = watchProblems(page);
  const found: string[] = [];
  const line = page.getByTestId('briefing-pseudonyms-kept');
  for (const next of ['light', 'dark'] as const) {
    theme = next;
    await open(page);
    await expect(line).toHaveText(LINE.ko);
    await expect(page.getByTestId('briefing-data-changed')).toBeVisible();
    await expect(page.getByTestId('briefing-sentence-text').first()).toHaveText(
      '사람 1이 결정 3건을 내렸습니다',
    );
    found.push(...(await axeViolations(page, `pseudonyms kept ko ${next}`)));
  }
  language = 'en';
  theme = 'light';
  await open(page);
  await expect(line).toHaveText(LINE.en);
  expect(found).toEqual([]);
  expect(problems()).toEqual([]);
});
