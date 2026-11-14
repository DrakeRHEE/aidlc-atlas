// App shell (C13 registrations, BR5.4, BR5.7, NFR6.7) and the API client (C1).
import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ApiClientError, apiFetch, apiGet } from '../../../src/web/api/client.ts';
import { collectRegistrations, loadRegistrations } from '../../../src/web/app-shell/registry.ts';
import { demoData, fakeApi } from './helpers/fake-api.ts';
import { renderApp } from './helpers/render.tsx';

vi.mock('../../../src/web/api/client.ts', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../../src/web/api/client.ts')>();
  return { ...actual, apiGet: vi.fn() };
});

const mockedGet = vi.mocked(apiGet);

beforeEach(() => {
  mockedGet.mockImplementation(fakeApi(demoData()).apiGet as typeof apiGet);
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

describe('app shell', () => {
  it('gathers unit registration files and rejects malformed or clashing ones (C13)', () => {
    const units = loadRegistrations();
    // U2 adds its registration and fills the English bundle of U1 (BR13.5); U3 adds its own
    // and moves the U1 explorer to /explore (the dashboard is the first screen); U4 adds the
    // intent detail and the decision search; U5 adds the cost screen; U6 the plugin and
    // document screens; U7 the demo guide (top bar, split panel, provider; no route); U8 the
    // report screen; U9 the trace tab, the summary line and the trace list (value only: one more
    // registration file, same check). U24 adds the value screens (u10-value-insights, no route),
    // which the path sort puts right after u1 ('u1-' sorts before 'u10'). U32 adds the briefing
    // places (u11-briefing, no route), sorted right after u10.
    expect(units.map((u) => u.unit)).toEqual([
      'u1-walking-skeleton',
      'u10-value-insights',
      'u11-briefing',
      'u2-ingestion',
      'u3-hierarchy-people',
      'u4-decisions-time',
      'u5-cost',
      'u6-governance',
      'u7-demo',
      'u8-reports-analytics',
      'u9-traceability',
    ]);
    expect(units[0]?.routes.map((r) => r.path)).toEqual(['/explore']);
    expect(Object.keys(units[0]!.messages.en).sort()).toEqual(
      Object.keys(units[0]!.messages.ko).sort(),
    );
    const reg = (unit: string, ko: Record<string, string>) => ({
      default: { unit, routes: [], menu: [], messages: { ko, en: {} } },
    });
    expect(
      collectRegistrations({
        '../u2-x/register.ts': reg('u2-x', {}),
        '../u1-a/register.ts': reg('u1-a', {}),
      }).map((r) => r.unit),
    ).toEqual(['u1-a', 'u2-x']);
    expect(() => collectRegistrations({ bad: { default: { unit: 1 } } })).toThrow(
      /not a unit registration/,
    );
    expect(() => collectRegistrations({ a: reg('u2-x', { 'u3.title': 'x' }) })).toThrow(
      /must start with u2\./,
    );
  });

  it('always shows "데이터: 샘플" in the top bar (U7 BR58.1)', async () => {
    let release: () => void = () => undefined;
    const api = fakeApi(demoData());
    mockedGet.mockImplementation(((path: string) =>
      path === '/status'
        ? new Promise<Awaited<ReturnType<typeof api.apiGet>>>((resolve) => {
            release = () => resolve(api.apiGet(path));
          })
        : api.apiGet(path)) as typeof apiGet);
    renderApp();
    // U19 (NFR10.191): the explorer screen is a lazy route; the shell mounts a tick later.
    // /status is still held pending, so the text shows before any answer arrives (BR58.1).
    expect((await screen.findByTestId('top-bar-data-mode')).textContent).toBe('데이터: 샘플');
    release();
    await waitFor(() => expect(screen.getAllByTestId('intent-list-name-link')).toHaveLength(6));
    expect(screen.getByTestId('top-bar-data-mode').textContent).toBe('데이터: 샘플');
  });

  it('warns when some sources could not be read, with each source and reason (BR5.4)', async () => {
    const data = demoData();
    data.meta = {
      partial: true,
      failedSources: [{ sourceId: 'demo:gone', reason: 'folder-missing' }],
    };
    mockedGet.mockImplementation(fakeApi(data).apiGet as typeof apiGet);
    renderApp();
    const notices = await screen.findByTestId('shell-notices');
    expect(within(notices).getByText('일부 출처를 읽지 못했습니다 (1)')).toBeTruthy();
    expect(within(notices).getByTestId('shell-partial-sources').textContent).toBe(
      'demo:gone — 폴더 없음',
    );
  });

  it('says no demo records were found when no workspace could be read (BR5.4, NFR10.3)', async () => {
    const data = demoData();
    data.orgs = [];
    data.intents = [];
    mockedGet.mockImplementation(fakeApi(data).apiGet as typeof apiGet);
    renderApp();
    // U46 (BR461.1): the sentence is the empty-state kit's title now.
    const empty = await screen.findByTestId('explorer-no-demo');
    expect((await within(empty).findByTestId('empty-state-title')).textContent).toBe(
      '샘플 기록을 찾지 못했습니다',
    );
    expect(screen.queryByTestId('intent-list')).toBeNull();
  });

  it('shows API errors as a readable notice with the requestId, and can dismiss it (NFR6.7)', async () => {
    const user = userEvent.setup();
    const api = fakeApi(demoData());
    mockedGet.mockImplementation(((path: string) =>
      path.startsWith('/intents')
        ? Promise.reject(new ApiClientError('INTERNAL', 500, 'req-7'))
        : api.apiGet(path)) as typeof apiGet);
    renderApp();
    const notices = await screen.findByTestId('shell-notices');
    expect(within(notices).getByText('데이터를 불러오지 못했습니다')).toBeTruthy();
    expect(within(notices).getByText(/처리하지 못한 오류가 났습니다/)).toBeTruthy();
    expect(within(notices).getByText('요청 ID: req-7')).toBeTruthy();
    await user.click(within(notices).getByRole('button', { name: '알림 닫기' }));
    await waitFor(() => expect(screen.queryByTestId('shell-notices')).toBeNull());
    renderApp('/no-such-screen');
    expect(await screen.findByTestId('shell-not-found')).toBeTruthy();
  });

  it('unwraps responses and turns HTTP, network and timeout failures into client errors (C1)', async () => {
    const respond = (status: number, body: unknown) =>
      vi.fn().mockResolvedValue(new Response(JSON.stringify(body), { status }));
    vi.stubGlobal('fetch', respond(200, { data: [1], meta: {} }));
    expect(await apiFetch('/orgs')).toEqual({ data: [1], meta: {} });
    expect(vi.mocked(fetch).mock.calls[0]?.[0]).toBe('/api/v1/orgs');

    vi.stubGlobal(
      'fetch',
      respond(404, { error: { code: 'NOT_FOUND', message: 'x', details: { requestId: 'req-2' } } }),
    );
    await expect(apiFetch('/intents/x')).rejects.toMatchObject({
      code: 'NOT_FOUND',
      status: 404,
      requestId: 'req-2',
      messageKey: 'u1.shell.error.code.NOT_FOUND',
    });

    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response('not json', { status: 502 })));
    await expect(apiFetch('/orgs')).rejects.toMatchObject({ code: 'INTERNAL', requestId: null });

    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('Failed to fetch')));
    await expect(apiFetch('/orgs')).rejects.toMatchObject({ code: 'NETWORK' });

    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    vi.stubGlobal(
      'fetch',
      vi.fn(
        (_url: string, init: RequestInit) =>
          new Promise((_resolve, reject) =>
            init.signal?.addEventListener('abort', () => reject(new Error('aborted'))),
          ),
      ),
    );
    const pending = apiFetch('/orgs');
    const assertion = expect(pending).rejects.toMatchObject({ code: 'TIMEOUT' });
    await vi.advanceTimersByTimeAsync(10_000);
    await assertion;
  });
});
