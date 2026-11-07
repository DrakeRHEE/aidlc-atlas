// U15 end to end (NFR3.151, NFR8.151, BR113.2; team.md axe rule): in sample mode the settings
// screen shows the read-only sample plugin folder row (kind text, sample badge, no remove
// button, relative location), and axe finds nothing of any impact on that screen in light and
// in dark (one test per theme). Each test leaves the sample mode in light theme, Korean.
import { expect, test, type APIRequestContext } from '@playwright/test';
import { E2E_PORT } from '../../../playwright.config.ts';
import { axeViolations } from '../helpers/axe.ts';

const ORIGIN = `http://127.0.0.1:${E2E_PORT}`;
const headers = { origin: ORIGIN };

async function theme(request: APIRequestContext, value: 'light' | 'dark'): Promise<void> {
  const answer = await request.put('/api/v1/settings', {
    headers,
    data: { dataMode: 'demo', language: 'ko', theme: value, autoIntervalMinutes: 5 },
  });
  expect(answer.status()).toBeLessThan(300);
}

test.afterEach(async ({ request }) => {
  await theme(request, 'light');
});

test('shows the read-only sample plugin folder row in sample mode (BR113.2)', async ({
  page,
  request,
}) => {
  await theme(request, 'light');
  const sources = (await (await request.get('/api/v1/sources')).json()) as {
    data: Array<{ sourceId: string; location: string; sample?: boolean; status: string }>;
  };
  expect(sources.data.at(-1)).toMatchObject({
    sourceId: 'demo:plugins',
    location: 'demo/plugins',
    sample: true,
    status: 'ok',
  });
  await page.goto('/settings');
  const table = page.getByTestId('settings-source-table');
  await expect(table).toContainText('demo/plugins');
  await expect(table).toContainText('플러그인 폴더');
  await expect(table.getByTestId('settings-source-sample')).toHaveText('샘플');
  await expect(table.getByTestId('settings-source-remove')).toHaveCount(0);
  await expect(table.getByTestId('settings-source-readonly')).toHaveCount(1);
});

for (const shade of ['light', 'dark'] as const) {
  test(`has no axe finding of any impact on the settings screen with the sample row in ${shade} theme (NFR3.151)`, async ({
    page,
    request,
  }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await theme(request, shade);
    await page.goto('/settings');
    await expect(page.getByTestId('settings-source-sample')).toBeVisible();
    if (shade === 'dark') await expect(page.locator('body.awsui-dark-mode')).toHaveCount(1);
    expect(await axeViolations(page, `${shade} /settings sample row`)).toEqual([]);
  });
}
