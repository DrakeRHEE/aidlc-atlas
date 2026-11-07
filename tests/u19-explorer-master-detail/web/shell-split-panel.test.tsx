// U19 app shell split panel sharing (BR121.1-BR121.5, C36): several registrations, open(owner)
// with click-event protection, the switch button only while the other side is available, one
// polite live line, hand-over / close when the active owner stops being available, per-owner
// header titles, and the single-registration invariant (today's behaviour unchanged).
// Drawn with small test registrations, so only the shell is under test.
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useSyncExternalStore } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { apiGet } from '../../../src/web/api/client.ts';
import { App } from '../../../src/web/app-shell/App.tsx';
import type { UnitRegistration } from '../../../src/web/app-shell/registry.ts';
import { ShellLayout } from '../../../src/web/app-shell/ShellLayout.tsx';
import { useSplitPanel } from '../../../src/web/app-shell/shell-context.tsx';
import { demoData, fakeApi } from '../../u1-walking-skeleton/web/helpers/fake-api.ts';

vi.mock('../../../src/web/api/client.ts', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../../src/web/api/client.ts')>();
  return { ...actual, apiGet: vi.fn() };
});

/** A tiny external boolean the test flips; the registration's useAvailable reads it. */
function makeFlag(initial: boolean) {
  let value = initial;
  const listeners = new Set<() => void>();
  return {
    use: () =>
      useSyncExternalStore(
        (listener) => {
          listeners.add(listener);
          return () => listeners.delete(listener);
        },
        () => value,
      ),
    set(next: boolean) {
      value = next;
      for (const listener of listeners) listener();
    },
  };
}

let flagA: ReturnType<typeof makeFlag>;
let flagB: ReturnType<typeof makeFlag>;

beforeEach(() => {
  vi.mocked(apiGet).mockImplementation(fakeApi(demoData()).apiGet as typeof apiGet);
  flagA = makeFlag(true);
  flagB = makeFlag(true);
});

function Page() {
  const panel = useSplitPanel();
  return (
    <ShellLayout>
      {/* The historical handler-passed form: open receives the click event (BR121.1). */}
      <button type="button" data-testid="open-event" onClick={panel.open}>
        open
      </button>
      <button type="button" data-testid="open-b" onClick={() => panel.open('side-b')}>
        open b
      </button>
      <button type="button" data-testid="open-unknown" onClick={() => panel.open('nobody')}>
        open unknown
      </button>
      <button type="button" data-testid="close" onClick={panel.close}>
        close
      </button>
      <button
        type="button"
        data-testid="set-title"
        onClick={() => panel.setTitle('side-a', '프로젝트 · orders')}
      >
        set title
      </button>
      <p data-testid="owner">{panel.activeOwner ?? '(null)'}</p>
    </ShellLayout>
  );
}

const ContentA = () => <p data-testid="content-a">a</p>;
const ContentB = () => <p data-testid="content-b">b</p>;

function registrations(): UnitRegistration[] {
  return [
    {
      unit: 'u8-side-a',
      routes: [{ path: '/a', component: Page }],
      menu: [],
      messages: {
        ko: { 'u8.panel': '시험 패널 A', 'u8.switch': 'A 쪽으로' },
        en: { 'u8.panel': 'Test panel A', 'u8.switch': 'To side A' },
      },
      splitPanel: {
        id: 'side-a',
        component: ContentA,
        header: 'u8.panel',
        useAvailable: () => flagA.use(),
        switchLabel: 'u8.switch',
      },
    },
    {
      unit: 'u9-side-b',
      routes: [],
      menu: [],
      messages: {
        ko: { 'u9.panel': '시험 패널 B', 'u9.switch': 'B 쪽으로' },
        en: { 'u9.panel': 'Test panel B', 'u9.switch': 'To side B' },
      },
      splitPanel: {
        id: 'side-b',
        component: ContentB,
        header: 'u9.panel',
        useAvailable: () => flagB.use(),
        switchLabel: 'u9.switch',
      },
    },
  ];
}

function renderAt(regs: UnitRegistration[] = registrations()) {
  window.history.pushState(null, '', '/a');
  return render(<App registrations={regs} />);
}

const liveText = () => screen.getByTestId('shell-panel-live').textContent ?? '';

describe('U19 shell split panel sharing', () => {
  it('treats a click event and an unknown id as the first registration (BR121.1)', async () => {
    const user = userEvent.setup();
    renderAt();
    await user.click(await screen.findByTestId('open-event'));
    expect(await screen.findByTestId('content-a')).toBeTruthy();
    expect(screen.getByTestId('owner').textContent).toBe('side-a');
    await user.click(screen.getByTestId('close'));
    await user.click(screen.getByTestId('open-unknown'));
    expect(await screen.findByTestId('content-a')).toBeTruthy();
    expect(screen.queryByTestId('content-b')).toBeNull();
  });

  it('draws the last opener and swaps with the switch button (BR121.1, BR121.2)', async () => {
    const user = userEvent.setup();
    renderAt();
    await user.click(await screen.findByTestId('open-b'));
    expect(await screen.findByTestId('content-b')).toBeTruthy();
    expect(screen.queryByTestId('content-a')).toBeNull();
    // The hidden side is A, so the button carries A's switchLabel.
    const switchButton = screen.getByTestId('shell-panel-switch-button');
    expect(switchButton.textContent).toBe('A 쪽으로');
    await user.click(switchButton);
    expect(await screen.findByTestId('content-a')).toBeTruthy();
    expect(screen.queryByTestId('content-b')).toBeNull();
    expect(screen.getByTestId('shell-panel-switch-button').textContent).toBe('B 쪽으로');
  });

  it('hides the switch button while the other side is unavailable (BR121.2)', async () => {
    const user = userEvent.setup();
    flagA.set(false);
    renderAt();
    await user.click(await screen.findByTestId('open-b'));
    expect(await screen.findByTestId('content-b')).toBeTruthy();
    expect(screen.queryByTestId('shell-panel-switch')).toBeNull();
    flagA.set(true);
    expect(await screen.findByTestId('shell-panel-switch-button')).toBeTruthy();
  });

  it('announces the visible content once, politely, and follows a title change (BR121.3)', async () => {
    const user = userEvent.setup();
    renderAt();
    // The live region exists on every screen, empty while the panel is closed.
    expect(liveText()).toBe('');
    await user.click(await screen.findByTestId('open-event'));
    await waitFor(() => expect(liveText()).toBe('패널: 시험 패널 A'));
    expect(screen.getAllByTestId('shell-panel-live')).toHaveLength(1);
    await user.click(screen.getByTestId('open-b'));
    await waitFor(() => expect(liveText()).toBe('패널: 시험 패널 B'));
    // A per-owner title replaces the registration's header text and the live line (selection
    // changes are announced through it).
    await user.click(screen.getByTestId('set-title'));
    await user.click(screen.getByTestId('shell-panel-switch-button'));
    await waitFor(() => expect(liveText()).toBe('패널: 프로젝트 · orders'));
    expect(screen.getAllByText('프로젝트 · orders').length).toBeGreaterThan(0);
  });

  it('hands the panel over when the active owner turns unavailable, closes when none (BR121.5)', async () => {
    const user = userEvent.setup();
    renderAt();
    await user.click(await screen.findByTestId('open-b'));
    await screen.findByTestId('content-b');
    flagB.set(false);
    // A is available: the panel stays open and A fronts.
    expect(await screen.findByTestId('content-a')).toBeTruthy();
    expect(screen.queryByTestId('content-b')).toBeNull();
    flagA.set(false);
    // Nobody is available: the panel closes.
    await waitFor(() => expect(screen.queryByTestId('content-a')).toBeNull());
    expect(liveText()).toBe('');
  });

  it('keeps a single registration without the new fields exactly as before', async () => {
    const user = userEvent.setup();
    const single: UnitRegistration = {
      unit: 'u8-single',
      routes: [{ path: '/a', component: Page }],
      menu: [],
      messages: { ko: { 'u8.panel': '시험 패널' }, en: { 'u8.panel': 'Test panel' } },
      splitPanel: { component: ContentA, header: 'u8.panel' },
    };
    renderAt([single]);
    await user.click(await screen.findByTestId('open-event'));
    expect(await screen.findByTestId('content-a')).toBeTruthy();
    expect(screen.getAllByText('시험 패널').length).toBeGreaterThan(0);
    expect(screen.queryByTestId('shell-panel-switch')).toBeNull();
    expect(screen.getByTestId('owner').textContent).toBe('(null)');
    // No useAvailable = always available: nothing closes or hands over.
    expect(screen.getByTestId('content-a')).toBeTruthy();
    await user.click(screen.getByTestId('close'));
    await waitFor(() => expect(screen.queryByTestId('content-a')).toBeNull());
  });
});
