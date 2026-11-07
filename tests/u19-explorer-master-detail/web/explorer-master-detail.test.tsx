// U19 explorer master-detail (BR119, BR120.2, NFR1.192, NFR5.191, NFR9.191): the shared store
// and useAvailable, the open / history rules (user selections call open('u1-explorer'), URL
// restores never steal the panel from a running tour, back/forward follows the selection), the
// per-level panel values from the functional-spec section 2 sources, failure isolation (the
// in-flight query, the plugin slot and the lazy chunk fail inside the panel only), no browser
// storage writes, the in-flight fetch count and the F6 focus round trip.
import { act, fireEvent, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ApiClientError, apiGet, apiSend } from '../../../src/web/api/client.ts';
import { navigate } from '../../../src/web/app-shell/router.ts';
import { getExplorerPanelState } from '../../../src/web/u1-walking-skeleton/explorer-panel-state.ts';
import {
  ExplorerPanelBoundary,
  type ExplorerPanelBoundaryProps,
} from '../../../src/web/u1-walking-skeleton/ExplorerPanelBoundary.tsx';
import {
  demoData,
  fakeApi,
  type FakeData,
} from '../../u1-walking-skeleton/web/helpers/fake-api.ts';
import { renderApp, renderWithCatalog } from '../../u1-walking-skeleton/web/helpers/render.tsx';

vi.mock('../../../src/web/api/client.ts', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../../src/web/api/client.ts')>();
  return { ...actual, apiGet: vi.fn(), apiSend: vi.fn() };
});

const PLATFORM = 'github.com/demo-platform';
const ORDERS = `${PLATFORM}/orders`;
const PAYMENTS = `${ORDERS}/payments`;
const enc = encodeURIComponent;
const ORG_URL = `/explore?orgKey=${enc(PLATFORM)}`;
const PROJECT_URL = `${ORG_URL}&projectKey=${enc(ORDERS)}`;
const SPACE_URL = `${PROJECT_URL}&spaceKey=${enc(PAYMENTS)}`;

/** demoData with the tree's own per-team intent counts (the space-level card's source). */
function u19Data(): FakeData {
  const data = demoData();
  data.spaces = data.spaces.map((space) => ({
    ...space,
    intentCount: data.intents.filter((i) => i.spaceKey === space.spaceKey).length,
  }));
  return data;
}

/** The fake api with a mutable snapshot id and an in-flight failure switch. */
function makeApi(data = u19Data()) {
  const base = fakeApi(data);
  const state = { snapshot: 'snap-1', failInFlight: false };
  const wrapped = async (path: string) => {
    if (state.failInFlight && path.includes('status=in-flight')) {
      base.calls.push(path);
      throw new ApiClientError('INTERNAL', 500, 'req-flaky');
    }
    const res = await base.apiGet(path).catch((err: unknown) => {
      // The base fake throws a plain Error for an unknown intent key; the real API is 404.
      if (err instanceof Error && err.message.includes('no intent'))
        throw new ApiClientError('NOT_FOUND', 404, 'req-404');
      throw err;
    });
    return { ...res, meta: { ...res.meta, snapshotId: state.snapshot } };
  };
  return { apiGet: wrapped, calls: base.calls, state };
}

let api: ReturnType<typeof makeApi>;

beforeEach(() => {
  api = makeApi();
  vi.mocked(apiGet).mockImplementation(api.apiGet as typeof apiGet);
  // The top bar's re-read button posts /reload before asking /status again.
  vi.mocked(apiSend).mockImplementation((async (method: string, path: string) => {
    if (method === 'POST' && path === '/reload') {
      return {
        data: { accepted: true },
        meta: {
          dataMode: 'demo',
          snapshotId: api.state.snapshot,
          readAt: 'now',
          partial: false,
          failedSources: [],
        },
      };
    }
    throw new Error(`no apiSend handler for ${method} ${path}`);
  }) as typeof apiSend);
});
afterEach(() => {
  vi.restoreAllMocks();
});

const inFlightCalls = () => api.calls.filter((p) => p.includes('status=in-flight'));
const panel = () => screen.getByTestId('explorer-detail-panel');
const cardValue = (testid: string) => screen.getByTestId(`${testid}-value`).textContent?.trim();
const closePanelButton = (): HTMLElement => {
  const buttons = [...document.querySelectorAll<HTMLElement>('button[aria-label]')];
  const close = buttons.find((b) =>
    /^(패널 닫기|Close panel)$/.test(b.getAttribute('aria-label') ?? ''),
  );
  if (!close) throw new Error('no split panel close button found');
  return close;
};

describe('U19 explorer master-detail', () => {
  it('opens the panel on a keyed first load with the org values from the tree and the list (AC1.2.1, AC1.1.5)', async () => {
    renderApp(ORG_URL);
    // First render in this file pays the lazy route's cold transform on CI: allow for it.
    await waitFor(() => expect(panel()).toBeTruthy(), { timeout: 15_000 });
    // Tree: 1 project; tree aggregate: 2 teams; list answer total: 3 intents (no org screen).
    await waitFor(() => expect(cardValue('explorer-panel-projects')).toBe('1'));
    expect(cardValue('explorer-panel-spaces')).toBe('2');
    await waitFor(() => expect(cardValue('explorer-panel-intents')).toBe('3'));
    // The org level has no full-detail route (BR119.4 names the three existing routes).
    expect(screen.queryByTestId('explorer-project-detail-link')).toBeNull();
    // The panel header carries the level and name ("조직 · <name>").
    expect(screen.getAllByText('조직 · demo-platform').length).toBeGreaterThan(0);
    // No org-level in-flight query (the section 2 table has none).
    expect(inFlightCalls()).toHaveLength(0);
    // The sidebar holds only the menu; the tree lives in the body pane (BR119.1, AC1.1.1).
    expect(
      within(screen.getByTestId('shell-navigation')).queryByTestId('explorer-tree'),
    ).toBeNull();
    expect(
      within(screen.getByTestId('explorer-tree-pane')).getByTestId('explorer-tree'),
    ).toBeTruthy();
  });

  it('shows the project values: teams, list total, one in-flight query and the plugin slot (BR119.2)', async () => {
    renderApp(PROJECT_URL);
    await waitFor(() => expect(panel()).toBeTruthy());
    await waitFor(() => expect(cardValue('explorer-panel-spaces')).toBe('2'));
    await waitFor(() => expect(cardValue('explorer-panel-intents')).toBe('3'));
    // orders holds checkout-redesign + refund-automation in flight, order-history-export done.
    await waitFor(() => expect(cardValue('explorer-panel-in-flight')).toBe('2'));
    expect(inFlightCalls()).toEqual([`/intents?projectKey=${enc(ORDERS)}&status=in-flight&page=1`]);
    // The project detail's own number slot fetches for itself inside the panel.
    expect(screen.getByTestId('slot-project.summary.pluginsEnabled')).toBeTruthy();
    const teams = screen.getByTestId('explorer-panel-team-list');
    expect(teams.textContent).toContain('default · 2');
    expect(teams.textContent).toContain('payments · 1');
    expect(screen.getByTestId('explorer-project-detail-link').getAttribute('href')).toBe(
      `/projects/${enc(ORDERS)}`,
    );
  });

  it('shows the team values from the tree and the first list rows, and re-selecting adds no request (NFR1.192)', async () => {
    const user = userEvent.setup();
    renderApp(SPACE_URL);
    await waitFor(() => expect(panel()).toBeTruthy());
    await waitFor(() => expect(cardValue('explorer-panel-intents')).toBe('1'));
    await waitFor(() => expect(cardValue('explorer-panel-in-flight')).toBe('1'));
    const list = await screen.findByTestId('explorer-panel-intent-list');
    expect(within(list).getByTestId('explorer-panel-intent-link').textContent).toBe(
      'refund-automation',
    );
    expect(inFlightCalls()).toEqual([`/intents?spaceKey=${enc(PAYMENTS)}&status=in-flight&page=1`]);
    const listCalls = api.calls.length;
    // Re-choosing the same target: the URL does not change, so no data request runs.
    await user.click(within(screen.getByTestId('explorer-tree')).getByText('payments'));
    expect(await screen.findByTestId('explorer-detail-panel')).toBeTruthy();
    expect(inFlightCalls()).toHaveLength(1);
    expect(api.calls.length).toBe(listCalls);
  });

  it('reopens a ✕-closed panel when the same target is chosen again (BR119.5)', async () => {
    const user = userEvent.setup();
    renderApp(PROJECT_URL);
    await waitFor(() => expect(panel()).toBeTruthy());
    const historyLength = window.history.length;
    await user.click(closePanelButton());
    await waitFor(() => expect(screen.queryByTestId('explorer-detail-panel')).toBeNull());
    // The close is not a history entry, and the selection survives (BR121.5: panel only).
    expect(window.history.length).toBe(historyLength);
    expect(window.location.search).toContain('projectKey');
    await user.click(within(screen.getByTestId('explorer-tree')).getByText('orders'));
    await waitFor(() => expect(screen.getByTestId('explorer-detail-panel')).toBeTruthy());
  });

  it('degrades unknown keys to the not-found line without an error notice (BR119.3, AC1.2.3)', async () => {
    renderApp(`/explore?orgKey=${enc('github.com/nobody')}`);
    expect(await screen.findByTestId('explorer-not-found')).toBeTruthy();
    expect(screen.queryByTestId('explorer-detail-panel')).toBeNull();
    expect(screen.queryByTestId('shell-notices')).toBeNull();
    expect(getExplorerPanelState()).toBeNull();
  });

  it('degrades an unknown intent key the same way (the detail request 404)', async () => {
    renderApp(`/explore?intentKey=${enc('github.com/x/y/z/261001-gone')}`);
    expect(await screen.findByTestId('explorer-not-found')).toBeTruthy();
    expect(screen.queryByTestId('shell-notices')).toBeNull();
    expect(screen.queryByTestId('explorer-detail-panel')).toBeNull();
    // The list above stays (selection-less body).
    expect(screen.getByTestId('intent-list')).toBeTruthy();
  });

  it('follows back and forward: contents swap, a selection-less entry closes the panel (AC1.2.2)', async () => {
    const user = userEvent.setup();
    renderApp('/explore');
    expect(await screen.findByTestId('explorer-no-selection')).toBeTruthy();
    const tree = await screen.findByTestId('explorer-tree');
    await user.click(within(tree).getByText('demo-platform'));
    await waitFor(() => expect(cardValue('explorer-panel-projects')).toBe('1'));
    await user.click(await within(tree).findByText('orders'));
    await waitFor(() => expect(screen.getByTestId('explorer-panel-team-list')).toBeTruthy());
    // Back: the org selection and its panel content come back.
    act(() => window.history.back());
    await waitFor(() => expect(window.location.search).toBe(`?orgKey=${enc(PLATFORM)}`));
    await waitFor(() => expect(cardValue('explorer-panel-projects')).toBe('1'));
    expect(screen.queryByTestId('explorer-panel-team-list')).toBeNull();
    // Back to the selection-less entry: the panel closes (the explorer turns unavailable).
    act(() => window.history.back());
    await waitFor(() => expect(window.location.search).toBe(''));
    await waitFor(() => expect(screen.queryByTestId('explorer-detail-panel')).toBeNull());
    expect(screen.getByTestId('explorer-no-selection')).toBeTruthy();
  });

  it('keeps an in-flight query failure inside the panel, with a retry (NFR9.191)', async () => {
    const user = userEvent.setup();
    api.state.failInFlight = true;
    renderApp(PROJECT_URL);
    await waitFor(() => expect(panel()).toBeTruthy());
    expect(await screen.findByTestId('explorer-panel-in-flight-failed')).toBeTruthy();
    // The tree and the list stay; no shell error notice appears.
    expect(screen.getByTestId('explorer-tree')).toBeTruthy();
    expect(screen.getByTestId('intent-list')).toBeTruthy();
    expect(screen.queryByTestId('shell-notices')).toBeNull();
    api.state.failInFlight = false;
    await user.click(screen.getByTestId('explorer-panel-in-flight-retry'));
    await waitFor(() => expect(cardValue('explorer-panel-in-flight')).toBe('2'));
  });

  it('keeps a chunk load failure inside the panel place, with a retry (NFR10.191)', async () => {
    const user = userEvent.setup();
    let attempt = 0;
    const load = () => {
      attempt += 1;
      return attempt === 1
        ? Promise.reject(new Error('chunk gone'))
        : Promise.resolve({ default: () => <p data-testid="panel-loaded">ok</p> });
    };
    const spy = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    renderWithCatalog(
      <ExplorerPanelBoundary load={load as unknown as ExplorerPanelBoundaryProps['load']} />,
    );
    expect(await screen.findByTestId('explorer-panel-failed')).toBeTruthy();
    await user.click(screen.getByTestId('explorer-panel-retry'));
    expect(await screen.findByTestId('panel-loaded')).toBeTruthy();
    spy.mockRestore();
  });

  it('writes nothing to browser storage during selection and panel moves (NFR5.191)', async () => {
    const user = userEvent.setup();
    const localSet = vi.spyOn(Storage.prototype, 'setItem');
    const cookie = document.cookie;
    renderApp('/explore');
    const tree = await screen.findByTestId('explorer-tree');
    await user.click(within(tree).getByText('demo-platform'));
    await waitFor(() => expect(screen.getByTestId('explorer-detail-panel')).toBeTruthy());
    await user.click(closePanelButton());
    await waitFor(() => expect(screen.queryByTestId('explorer-detail-panel')).toBeNull());
    await user.click(within(tree).getByText('demo-platform'));
    await waitFor(() => expect(screen.getByTestId('explorer-detail-panel')).toBeTruthy());
    expect(localSet).not.toHaveBeenCalled();
    expect(document.cookie).toBe(cookie);
  });

  it('re-asks the in-flight count when the snapshot changes (dataVersion, NFR1.192)', async () => {
    const user = userEvent.setup();
    renderApp(PROJECT_URL);
    await waitFor(() => expect(cardValue('explorer-panel-in-flight')).toBe('2'));
    expect(inFlightCalls()).toHaveLength(1);
    api.state.snapshot = 'snap-2';
    await user.click(within(screen.getByTestId('top-bar-settings')).getByRole('button'));
    await user.click(await screen.findByTestId('top-bar-reload'));
    await waitFor(() => expect(inFlightCalls()).toHaveLength(2));
  });

  it('F6 moves the focus from the tree to the panel and back to the selected item (BR120.2)', async () => {
    renderApp(PROJECT_URL);
    await waitFor(() => expect(panel()).toBeTruthy());
    const tree = screen.getByTestId('explorer-tree');
    const selected = [...tree.querySelectorAll('a')].find(
      (a) =>
        a.getAttribute('href') === `/explore?orgKey=${enc(PLATFORM)}&projectKey=${enc(ORDERS)}`,
    )!;
    selected.focus();
    fireEvent.keyDown(selected, { key: 'F6' });
    const panelRoot = screen.getByTestId('explorer-panel-root');
    expect(document.activeElement).toBe(panelRoot);
    fireEvent.keyDown(panelRoot, { key: 'F6' });
    expect(document.activeElement).toBe(selected);
  });

  it('clears the store when the page unmounts, so the explorer turns unavailable (BR121.5)', async () => {
    renderApp(PROJECT_URL);
    await waitFor(() => expect(panel()).toBeTruthy());
    expect(getExplorerPanelState()).not.toBeNull();
    act(() => navigate('/cost'));
    // No guide runs: the active owner has nobody to hand over to, so the panel closes.
    await waitFor(() => expect(screen.queryByTestId('explorer-detail-panel')).toBeNull());
    expect(getExplorerPanelState()).toBeNull();
  });
});
