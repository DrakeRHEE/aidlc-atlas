// U19 demo guide running state and panel sharing (BR121.1, BR121.5, BR122, AC1.4.x, AC14.1.2,
// NFR1.193): ✕ closes the panel only (the tour keeps running), the top-bar button reopens the
// guide, [끝내기] ends the tour and the shell hands the panel over or closes it, a URL restore
// never steals the panel from a running tour, the extra open('u7-demo') calls add no request,
// and a planted atlas.role value changes nothing.
import { act, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { apiGet, apiSend } from '../../../src/web/api/client.ts';
import { App } from '../../../src/web/app-shell/App.tsx';
import { loadRegistrations } from '../../../src/web/app-shell/registry.ts';
import { navigate } from '../../../src/web/app-shell/router.ts';
import { here, makeU7Fake, u7Handlers } from '../../u7-demo/web/helpers.ts';

vi.mock('../../../src/web/api/client.ts', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../../src/web/api/client.ts')>();
  return { ...actual, apiGet: vi.fn(), apiSend: vi.fn() };
});

let fake: ReturnType<typeof makeU7Fake>;

beforeEach(() => {
  window.localStorage.clear();
  fake = makeU7Fake();
  const handlers = u7Handlers(fake);
  vi.mocked(apiGet).mockImplementation(handlers.apiGet as typeof apiGet);
  vi.mocked(apiSend).mockImplementation(handlers.apiSend as typeof apiSend);
});
afterEach(() => {
  vi.restoreAllMocks();
  window.localStorage.clear();
});

function renderApp(url = '/explore') {
  window.history.pushState(null, '', url);
  return render(<App registrations={loadRegistrations()} />);
}

const startButton = () => screen.getByTestId('u7-demo-start');
const guidePanel = () => screen.queryByTestId('u7-guide-panel');
const closePanelButton = (): HTMLElement => {
  const buttons = [...document.querySelectorAll<HTMLElement>('button[aria-label]')];
  const close = buttons.find((b) =>
    /^(패널 닫기|Close panel)$/.test(b.getAttribute('aria-label') ?? ''),
  );
  if (!close) throw new Error('no split panel close button found');
  return close;
};

async function startGuide(user: ReturnType<typeof userEvent.setup>) {
  renderApp('/explore');
  await screen.findByTestId('explorer-tree');
  await user.click(startButton());
  await waitFor(() => expect(guidePanel()).toBeTruthy());
}

describe('U19 guide running state (BR121.5, BR122)', () => {
  it('✕ closes the panel only: the tour keeps running and the top-bar button reopens it', async () => {
    const user = userEvent.setup();
    await startGuide(user);
    expect(startButton().textContent).toBe('시연 중');
    expect(startButton().getAttribute('aria-pressed')).toBe('true');
    await user.click(closePanelButton());
    await waitFor(() => expect(guidePanel()).toBeNull());
    // The tour did NOT end (the ✕ is not [끝내기]).
    expect(startButton().textContent).toBe('시연 중');
    expect(startButton().getAttribute('aria-pressed')).toBe('true');
    // The top-bar button reopens the guide panel (open('u7-demo')).
    await user.click(startButton());
    await waitFor(() => expect(guidePanel()).toBeTruthy());
    expect(startButton().textContent).toBe('시연 중');
  });

  it('reopening through the top bar adds no request (NFR1.193)', async () => {
    const user = userEvent.setup();
    await startGuide(user);
    await user.click(closePanelButton());
    await waitFor(() => expect(guidePanel()).toBeNull());
    const before = fake.gets.length;
    await user.click(startButton());
    await waitFor(() => expect(guidePanel()).toBeTruthy());
    expect(fake.gets.length).toBe(before);
  });

  it('[끝내기] ends the tour; with nothing else available the panel closes', async () => {
    const user = userEvent.setup();
    await startGuide(user);
    // Jump to the last scene so [끝내기] is drawn.
    for (let i = 0; i < 7; i += 1) {
      await user.click(screen.getByTestId('u7-guide-next'));
    }
    await user.click(await screen.findByTestId('u7-guide-finish'));
    // Scene 8 is /documents: the explorer store is empty there, so the panel closes.
    await waitFor(() => expect(guidePanel()).toBeNull());
    expect(startButton().textContent).toBe('시연 시작');
    expect(startButton().getAttribute('aria-pressed')).toBe('false');
  });

  it('hands the panel to the detail when the tour ends while a selection exists (BR121.5)', async () => {
    const user = userEvent.setup();
    await startGuide(user);
    // Jump to the last scene so [끝내기] is drawn, then restore an explorer selection by URL:
    // the guide keeps the panel (no steal), the explorer turns available behind it.
    for (let i = 0; i < 7; i += 1) {
      await user.click(screen.getByTestId('u7-guide-next'));
    }
    act(() => navigate(`/explore?orgKey=${encodeURIComponent('github.com/demo-platform')}`));
    await waitFor(() => expect(screen.getByTestId('explorer-tree')).toBeTruthy());
    expect(guidePanel()).toBeTruthy();
    // [끝내기]: the tour ends, and the shell hands the open panel to the available detail.
    await user.click(await screen.findByTestId('u7-guide-finish'));
    await waitFor(() => expect(screen.getByTestId('explorer-detail-panel')).toBeTruthy());
    expect(guidePanel()).toBeNull();
    expect(startButton().textContent).toBe('시연 시작');
  });

  it('a URL restore never steals the panel from a running tour (BR119.5, BR121.1)', async () => {
    const user = userEvent.setup();
    await startGuide(user);
    act(() => navigate(`/explore?orgKey=${encodeURIComponent('github.com/demo-platform')}`));
    await waitFor(() => expect(screen.getByTestId('explorer-tree')).toBeTruthy());
    // The guide stays in front; the detail is reachable through the switch button.
    expect(guidePanel()).toBeTruthy();
    expect(screen.queryByTestId('explorer-detail-panel')).toBeNull();
    const switchButton = await screen.findByTestId('shell-panel-switch-button');
    expect(switchButton.textContent).toBe('선택한 대상 상세로');
    await user.click(switchButton);
    await waitFor(() => expect(screen.getByTestId('explorer-detail-panel')).toBeTruthy());
    expect(screen.getByTestId('shell-panel-switch-button').textContent).toBe('시연 가이드로');
  });

  it('leaving /explore with the detail in front hands the panel back to the running guide (BR121.5)', async () => {
    const user = userEvent.setup();
    await startGuide(user);
    act(() => navigate(`/explore?orgKey=${encodeURIComponent('github.com/demo-platform')}`));
    await waitFor(() => expect(screen.getByTestId('explorer-tree')).toBeTruthy());
    // A USER selection fronts the detail even during the tour (AC1.4.1).
    await user.click(within(screen.getByTestId('explorer-tree')).getByText('demo-platform'));
    await waitFor(() => expect(screen.getByTestId('explorer-detail-panel')).toBeTruthy());
    expect(guidePanel()).toBeNull();
    expect(startButton().textContent).toBe('시연 중');
    act(() => navigate('/cost'));
    // The explorer turns unavailable off /explore; the running guide takes the panel over.
    await waitFor(() => expect(guidePanel()).toBeTruthy());
    expect(screen.queryByTestId('explorer-detail-panel')).toBeNull();
  });

  it('a planted atlas.role value has no effect: "/" opens the dashboard (AC14.1.2, BR122.2)', async () => {
    window.localStorage.setItem('atlas.role', 'auditor');
    const replace = vi.spyOn(window.history, 'replaceState');
    renderApp('/');
    // U39 (BR393.2): the ready signal is the organization list (the summary line is gone).
    await waitFor(() => expect(screen.getByTestId('dashboard-org-table')).toBeTruthy());
    expect(here()).toBe('/');
    // No redirect happened and no error notice appeared.
    expect(replace).not.toHaveBeenCalled();
    expect(screen.queryByTestId('shell-notices')).toBeNull();
    // The leftover value is neither deleted nor overwritten (rollback safety, NFR5.191).
    expect(window.localStorage.getItem('atlas.role')).toBe('auditor');
    expect(screen.queryByTestId('u7-role-select')).toBeNull();
  });
});
