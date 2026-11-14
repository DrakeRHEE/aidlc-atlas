// U21 plugin-spread tab (BR131.2, BR131.4; AC10.1.1-AC10.1.2; NFR8.211): the sixth tab in the
// address (kept over a reload), the four rate-cell cases with whole-number rounding, the empty
// state, the request failure with the tab's own retry, and the ko/en message keys.
import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { PluginSpreadAnalytics } from '../../../src/shared/contracts/index.ts';
import { apiGet, ApiClientError } from '../../../src/web/api/client.ts';
import { REPORT_TABS } from '../../../src/web/u8-reports-analytics/paths.ts';
import { U8_MESSAGES } from '../../../src/web/u8-reports-analytics/messages.ts';
import { spreadRateText } from '../../../src/web/u8-reports-analytics/spread/index.tsx';
import { renderApp } from '../../u1-walking-skeleton/web/helpers/render.tsx';
import { makeU8Fake, u8Handlers, type FakeU8 } from '../../u8-reports-analytics/web/helpers.ts';

vi.mock('../../../src/web/api/client.ts', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../../src/web/api/client.ts')>();
  return { ...actual, apiGet: vi.fn() };
});

const ROWS: PluginSpreadAnalytics = {
  rows: [
    {
      orgKey: 'github.com/demo-data',
      orgName: 'demo-data',
      plugin: 'prd-doc',
      adopted: 3,
      judgeable: 4,
      unknownCount: 1,
    },
    {
      orgKey: 'github.com/demo-data',
      orgName: 'demo-data',
      plugin: 'review-kit',
      adopted: 2,
      judgeable: 3,
      unknownCount: 1,
    },
    {
      orgKey: 'github.com/demo-platform',
      orgName: 'demo-platform',
      plugin: 'prd-doc',
      adopted: 1,
      judgeable: 1,
      unknownCount: 0,
    },
    {
      orgKey: 'unassigned',
      orgName: '조직 없음',
      plugin: 'prd-doc',
      adopted: 0,
      judgeable: 0,
      unknownCount: 2,
    },
  ],
};

let fake: FakeU8;
/** The next /analytics/plugin-spread answers fail with this error (then it is cleared). */
let spreadFail: ApiClientError | null = null;
beforeEach(() => {
  fake = makeU8Fake();
  fake.analytics = { ...fake.analytics, 'plugin-spread': ROWS };
  spreadFail = null;
  const handlers = u8Handlers(fake);
  vi.mocked(apiGet).mockImplementation(((path: string, options?: unknown) => {
    if (path.startsWith('/analytics/plugin-spread') && spreadFail) {
      const err = spreadFail;
      spreadFail = null;
      return Promise.reject(err);
    }
    return handlers.apiGet(path, options as never);
  }) as typeof apiGet);
});

describe('U21 plugin-spread tab (BR131.4)', () => {
  it('is the sixth tab, opens from the address and keeps the address over a reload', async () => {
    expect(REPORT_TABS).toEqual([
      'summary',
      'bottleneck',
      'quality',
      'org-comparison',
      'rule-spread',
      'plugin-spread',
    ]);
    renderApp('/reports?tab=plugin-spread');
    expect(await screen.findByTestId('u8-spread-table')).toBeTruthy();
    expect(window.location.search).toBe('?tab=plugin-spread');
    // The tab control is there with its Korean label, beside rule spread.
    const tabs = screen.getAllByRole('tab').map((tab) => tab.textContent);
    expect(tabs.slice(-2)).toEqual(['규칙 확산', '플러그인 확산']);
    // No period picker on this tab (the rule-spread way).
    expect(screen.queryByTestId('u8-period-text')).toBeNull();
  });

  it('formats the rate cells from the three integers, percent rounded whole (BR131.2)', async () => {
    renderApp('/reports?tab=plugin-spread');
    await screen.findByTestId('u8-spread-table');
    expect(screen.getAllByTestId('u8-spread-rate').map((cell) => cell.textContent)).toEqual([
      '3/4 (75%)',
      '2/3 (67%)',
      '1/1 (100%)',
      '— (분모 0)',
    ]);
    expect(screen.getAllByTestId('u8-spread-unknown').map((cell) => cell.textContent)).toEqual([
      '확인 불가 1',
      '확인 불가 1',
      '확인 불가 0',
      '확인 불가 2',
    ]);
    expect(screen.getAllByTestId('u8-spread-org').map((cell) => cell.textContent)).toEqual([
      'demo-data',
      'demo-data',
      'demo-platform',
      '조직 없음',
    ]);
    // The pure formatter's own corner: a negative denominator still shows the dash.
    expect(spreadRateText({ adopted: 0, judgeable: -1 }, '—')).toBe('—');
  });

  it('shows the empty state for no rows (C39)', async () => {
    fake.analytics = { ...fake.analytics, 'plugin-spread': { rows: [] } };
    renderApp('/reports?tab=plugin-spread');
    // U46 (BR461.1): the sentence is the empty-state kit's title now.
    expect(
      (await within(await screen.findByTestId('u8-spread-empty')).findByTestId('empty-state-title'))
        .textContent,
    ).toBe('합성된 플러그인 없음');
  });

  it('keeps the failure inside the tab and loads on retry', async () => {
    spreadFail = new ApiClientError('READ_IN_PROGRESS', 409, 'req-1');
    renderApp('/reports?tab=plugin-spread');
    expect((await screen.findByTestId('u8-error')).textContent).toBe(
      '불러오지 못했습니다. 다시 시도해 주세요.',
    );
    await userEvent.click(screen.getByRole('button', { name: '다시 시도' }));
    await waitFor(async () => expect(await screen.findByTestId('u8-spread-table')).toBeTruthy());
  });

  it('switches to the tab from another one and asks only the spread path (NFR8.211 keys both languages)', async () => {
    renderApp('/reports?tab=rule-spread');
    await screen.findByTestId('u8-rules-by-space');
    await userEvent.click(screen.getByRole('tab', { name: '플러그인 확산' }));
    await waitFor(() => expect(window.location.search).toBe('?tab=plugin-spread'));
    const table = await screen.findByTestId('u8-spread-table');
    expect(within(table).getAllByTestId('u8-spread-plugin')).toHaveLength(4);
    expect(fake.calls.map((c) => c.path)).toContain('/analytics/plugin-spread');
    // The new keys exist in both languages (the i18n parity test covers the full set).
    for (const key of ['u8.tab.plugin-spread', 'u8.spread.zero', 'u8.spread.empty']) {
      expect(U8_MESSAGES.ko[key], key).toBeTruthy();
      expect(U8_MESSAGES.en[key], key).toBeTruthy();
    }
    expect(U8_MESSAGES.en['u8.tab.plugin-spread']).toBe('Plugin spread');
  });
});
