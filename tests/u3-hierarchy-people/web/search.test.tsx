// Top-bar search (W16; BR22.1-BR22.3, AC2.7.1, NFR1.26, NFR7.6, BR24.2).
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { SearchHit } from '../../../src/shared/contracts/index.ts';
import { apiGet, apiSend } from '../../../src/web/api/client.ts';
import { App } from '../../../src/web/app-shell/App.tsx';
import { loadRegistrations, type UnitRegistration } from '../../../src/web/app-shell/registry.ts';
import { renderApp } from '../../u1-walking-skeleton/web/helpers/render.tsx';
import { fakeHandlers, makeFake, type FakeU3 } from './helpers.ts';

vi.mock('../../../src/web/api/client.ts', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../../src/web/api/client.ts')>();
  return { ...actual, apiGet: vi.fn(), apiSend: vi.fn() };
});

let fake: FakeU3;
beforeEach(() => {
  fake = makeFake();
  const handlers = fakeHandlers(fake);
  vi.mocked(apiGet).mockImplementation(handlers.apiGet as typeof apiGet);
  vi.mocked(apiSend).mockImplementation(handlers.apiSend as typeof apiSend);
});
afterEach(() => {
  vi.useRealTimers();
});

const box = async () => within(await screen.findByTestId('u3-search')).getByRole('combobox');
const searches = () => fake.gets.filter((p) => p.startsWith('/search'));
/** Option texts (Cloudscape splits a label around the highlighted typed text). */
const optionTexts = () => screen.queryAllByRole('option').map((o) => o.textContent ?? '');
const optionWith = async (text: string) =>
  waitFor(() => {
    const found = screen.getAllByRole('option').find((o) => (o.textContent ?? '').includes(text));
    if (!found) throw new Error(`no option with ${text}`);
    return found;
  });

const LEE: SearchHit = {
  kind: 'person',
  key: 'p-000000000009',
  label: 'Lee Jun',
  context: 'zeta-only@example.com',
};
const ORDERS: SearchHit = {
  kind: 'project',
  key: 'github.com/demo-platform/orders',
  label: 'orders',
  context: 'demo-platform',
  orgKey: 'github.com/demo-platform',
};

describe('top-bar search', () => {
  it('asks the server 200 ms after the last keystroke (BR22.3)', async () => {
    renderApp('/');
    const input = await box();
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    for (const word of ['k', 'ki', 'kim']) {
      fireEvent.change(input, { target: { value: word } });
      await vi.advanceTimersByTimeAsync(100);
    }
    expect(searches()).toEqual([]);
    await vi.advanceTimersByTimeAsync(99);
    expect(searches()).toEqual([]);
    await vi.advanceTimersByTimeAsync(1);
    expect(searches()).toEqual(['/search?q=kim']);
  });

  it('drops an answer that arrives after a newer one (BR22.3)', async () => {
    const user = userEvent.setup();
    fake.holdSearch = true;
    fake.search = (q) => (q === 'k' ? [{ kind: 'org', key: 'old', label: 'Old K Org' }] : [LEE]);
    renderApp('/');
    const input = await box();
    await user.type(input, 'k');
    await waitFor(() => expect(fake.held).toHaveLength(1));
    await user.type(input, 'i');
    await waitFor(() => expect(fake.held).toHaveLength(2));
    fake.held[1]!.release();
    await optionWith('Lee Jun');
    fake.held[0]!.release();
    await new Promise((r) => setTimeout(r, 50));
    expect(optionTexts().some((t) => t.includes('Old K Org'))).toBe(false);
    expect(optionTexts().some((t) => t.includes('Lee Jun'))).toBe(true);
  });

  it('keeps a person found only by e-mail in the list (filteringType manual, NFR7.6)', async () => {
    const user = userEvent.setup();
    fake.search = () => [LEE];
    renderApp('/');
    await user.type(await box(), 'zeta-only');
    const option = await optionWith('Lee Jun');
    expect(option.textContent).toContain('zeta-only@example.com');
    // Hits are grouped by kind; the group label is in the result list.
    expect(within(screen.getByRole('listbox')).getByText('사람')).toBeTruthy();
  });

  it('opens the screen of the chosen result (AC2.7.1, BR22.2)', async () => {
    const user = userEvent.setup();
    fake.search = () => [ORDERS, LEE];
    renderApp('/');
    await user.type(await box(), 'or');
    await user.click(await optionWith('orders'));
    await waitFor(() =>
      expect(window.location.pathname).toBe(`/projects/${encodeURIComponent(ORDERS.key)}`),
    );
    await user.type(await box(), 'le');
    await user.click(await optionWith('Lee Jun'));
    await waitFor(() =>
      expect(window.location.pathname + window.location.search).toBe(`/people?personId=${LEE.key}`),
    );
  });

  it('says there are no results (NFR10.5)', async () => {
    const user = userEvent.setup();
    renderApp('/');
    await user.type(await box(), 'nothing-matches');
    expect(await screen.findByText('검색 결과가 없습니다')).toBeTruthy();
  });

  it('shows the slot below the results only when a unit fills it (C13 search.footer)', async () => {
    const { unmount } = renderApp('/');
    await box();
    // U4 fills the slot; with no words typed it shows nothing.
    expect(screen.getByTestId('slot-search.footer.decisionSearch').textContent).toBe('');
    unmount();
    const filler: UnitRegistration = {
      unit: 'u9-test',
      routes: [],
      menu: [],
      messages: { ko: {}, en: {} },
      slots: {
        'search.footer.decisionSearch': ({ context }) => (
          <span>의사결정에서 찾기: {context.q}</span>
        ),
      },
    };
    window.history.pushState(null, '', '/');
    render(<App registrations={[...loadRegistrations(), filler]} />);
    const user = userEvent.setup();
    await user.type(await box(), 'abc');
    // The first registration filling a slot wins: U4's link (to /decisions?q=abc).
    expect((await screen.findByTestId('slot-search.footer.decisionSearch')).textContent).toBe(
      '의사결정에서 찾기',
    );
  });
});
