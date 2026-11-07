// U1 app shell split panel slot added by U7 (BR59.1, logical-components.md): a closed panel is
// not passed to the Cloudscape AppLayout at all (no default open toggle is drawn), an open one
// is, and the open state lives in ShellProvider, so it survives a route change that re-mounts
// the layout. Drawn with small test registrations, so only the shell is under test.
// U19 (BR121.1, C36): registrations can be several now, so the panel under test is the SECOND
// registration and is opened through `() => panel.open('u9-test')` (handler-passed `open` is
// click-event-protected and would fall back to the first registration); the same three checks
// hold. The owner rules themselves are tested in tests/u19-explorer-master-detail/.
import { act, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { apiGet } from '../../../src/web/api/client.ts';
import { App } from '../../../src/web/app-shell/App.tsx';
import type { UnitRegistration } from '../../../src/web/app-shell/registry.ts';
import { navigate } from '../../../src/web/app-shell/router.ts';
import { ShellLayout } from '../../../src/web/app-shell/ShellLayout.tsx';
import { useSplitPanel } from '../../../src/web/app-shell/shell-context.tsx';
import { demoData, fakeApi } from '../../u1-walking-skeleton/web/helpers/fake-api.ts';

vi.mock('../../../src/web/api/client.ts', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../../src/web/api/client.ts')>();
  return { ...actual, apiGet: vi.fn() };
});

beforeEach(() => {
  vi.mocked(apiGet).mockImplementation(fakeApi(demoData()).apiGet as typeof apiGet);
});

function Page(props: { name: string }) {
  const panel = useSplitPanel();
  return (
    <ShellLayout>
      <p data-testid="page">{props.name}</p>
      <button type="button" data-testid="open" onClick={() => panel.open('u9-test')}>
        open
      </button>
    </ShellLayout>
  );
}

const FirstPanelContent = () => <p data-testid="first-panel-content">first</p>;
const PanelContent = () => <p data-testid="panel-content">panel</p>;

const registrations: UnitRegistration[] = [
  {
    unit: 'u8-first',
    routes: [
      { path: '/a', component: () => <Page name="a" /> },
      { path: '/b', component: () => <Page name="b" /> },
    ],
    menu: [],
    messages: { ko: { 'u8.panel': '첫 패널' }, en: { 'u8.panel': 'First panel' } },
    splitPanel: { id: 'u8-first', component: FirstPanelContent, header: 'u8.panel' },
  },
  {
    unit: 'u9-shell-test',
    routes: [],
    menu: [],
    messages: { ko: { 'u9.panel': '시험 패널' }, en: { 'u9.panel': 'Test panel' } },
    splitPanel: { id: 'u9-test', component: PanelContent, header: 'u9.panel' },
  },
];

function renderAt(url: string) {
  window.history.pushState(null, '', url);
  return render(<App registrations={registrations} />);
}

// The AppLayout marks a layout that has a split panel; a closed one leaves no mark and no toggle.
const splitPanelNodes = () =>
  document.querySelectorAll('[class*="has-split-panel"], [class*="split-panel-side"]');

describe('U1 shell split panel slot', () => {
  it('passes no split panel while it is closed, so no default toggle is drawn', async () => {
    renderAt('/a');
    expect(await screen.findByTestId('page')).toBeTruthy();
    expect(screen.queryByTestId('panel-content')).toBeNull();
    expect(splitPanelNodes()).toHaveLength(0);
  });

  it('draws the owner-addressed panel with its header once it is opened (U19 BR121.1)', async () => {
    renderAt('/a');
    await userEvent.click(await screen.findByTestId('open'));
    expect(await screen.findByTestId('panel-content')).toBeTruthy();
    expect(screen.queryByTestId('first-panel-content')).toBeNull();
    expect(screen.getAllByText('시험 패널').length).toBeGreaterThan(0);
    expect(splitPanelNodes().length).toBeGreaterThan(0);
  });

  it('keeps the panel open across a route change that re-mounts the layout', async () => {
    renderAt('/a');
    await userEvent.click(await screen.findByTestId('open'));
    await screen.findByTestId('panel-content');
    act(() => navigate('/b'));
    await waitFor(() => expect(screen.getByTestId('page').textContent).toBe('b'));
    expect(screen.getByTestId('panel-content')).toBeTruthy();
  });
});
