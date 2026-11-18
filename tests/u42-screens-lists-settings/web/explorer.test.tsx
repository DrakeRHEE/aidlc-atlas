// U42 explorer first screen (BR424.1, requester FD Q3 B; AC9.12.1, AC9.12.3; NFR2.423, NFR3.423;
// performance-design.md PD-6): with nothing chosen the first-screen empty-state kit sits inside
// the intent table container - after the h2 head, before the first row - and nowhere outside
// it; a choice removes it; the not-found line takes the same place; with no intent at all only
// the table's own empty state shows; while a new list loads only the rows dim and only the table
// is busy; a label with tags stays text. Made-up data from the U1 fake.
import { screen, waitFor, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { apiGet, apiSend } from '../../../src/web/api/client.ts';
import { navigate } from '../../../src/web/app-shell/router.ts';
import {
  demoData,
  fakeApi,
  intent,
  type FakeData,
} from '../../u1-walking-skeleton/web/helpers/fake-api.ts';
import { renderApp } from '../../u1-walking-skeleton/web/helpers/render.tsx';

vi.mock('../../../src/web/api/client.ts', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../../src/web/api/client.ts')>();
  return { ...actual, apiGet: vi.fn(), apiSend: vi.fn() };
});

const enc = encodeURIComponent;
const PLATFORM = 'github.com/demo-platform';

/** The fake answers; `/intents?` lists wait for `gate` when it is set. */
let gate: Promise<void> | null = null;
function use(data: FakeData = demoData()) {
  const base = fakeApi(data);
  vi.mocked(apiGet).mockImplementation((async (path: string) => {
    if (gate !== null && path.startsWith('/intents?')) await gate;
    return base.apiGet(path);
  }) as typeof apiGet);
  vi.mocked(apiSend).mockResolvedValue(null as never);
}
beforeEach(() => {
  gate = null;
  use();
});

const list = () => screen.getByTestId('intent-list');
const firstRow = () => within(list()).getAllByRole('row')[1]!;
const before = (a: Node, b: Node) =>
  (a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING) !== 0;

describe('U42 explorer notice in the table container (BR424.1)', () => {
  it('puts the first-screen notice inside the table, after the h2 and before the first row', async () => {
    renderApp('/explore');
    const notice = await screen.findByTestId('explorer-no-selection');
    await within(notice).findByTestId('empty-state');
    expect(list().contains(notice)).toBe(true);
    const head = within(list()).getByRole('heading', { level: 2 });
    await waitFor(() => expect(within(list()).getAllByRole('row').length).toBeGreaterThan(1));
    expect(before(head, notice)).toBe(true);
    expect(before(notice, firstRow())).toBe(true);
    expect(screen.getAllByTestId('explorer-no-selection')).toHaveLength(1);
    // Its title is no heading: the page keeps its h1 and the table its h2.
    expect(within(notice).queryByRole('heading')).toBeNull();
  });

  it('removes the notice once a scope is chosen', async () => {
    renderApp(`/explore?orgKey=${enc(PLATFORM)}`);
    await waitFor(() => expect(within(list()).getAllByRole('row').length).toBeGreaterThan(1));
    expect(screen.queryByTestId('explorer-no-selection')).toBeNull();
    expect(screen.queryByTestId('explorer-not-found')).toBeNull();
  });

  it('puts the not-found line in the same place', async () => {
    renderApp(`/explore?orgKey=${enc('github.com/nobody')}`);
    const line = await screen.findByTestId('explorer-not-found');
    expect(list().contains(line)).toBe(true);
    expect(before(within(list()).getByRole('heading', { level: 2 }), line)).toBe(true);
    expect(line.textContent).toBe('찾을 수 없는 대상입니다');
  });

  it('shows only the table empty state when nothing is chosen and there is no intent', async () => {
    use({ ...demoData(), intents: [] });
    renderApp('/explore');
    expect(await screen.findByTestId('intent-list-empty')).toBeTruthy();
    expect(screen.queryByTestId('explorer-no-selection')).toBeNull();
  });

  it('dims only the rows and marks only the table busy while a new list loads', async () => {
    renderApp('/explore');
    await screen.findByTestId('explorer-no-selection');
    await waitFor(() => expect(within(list()).getAllByRole('row').length).toBeGreaterThan(1));
    let release: () => void = () => undefined;
    gate = new Promise<void>((resolve) => (release = resolve));
    navigate('/explore?page=2');
    await waitFor(() => expect(list().className).toBe('u1-intent-list--dimmed'));
    expect(list().getAttribute('aria-busy')).toBeNull();
    expect(list().querySelector('table')!.getAttribute('aria-busy')).toBe('true');
    const notice = screen.getByTestId('explorer-no-selection');
    expect(notice.closest('tbody')).toBeNull();
    release();
    await waitFor(() => expect(list().className).toBe(''));
    expect(list().querySelector('table')!.getAttribute('aria-busy')).toBe('false');
  });

  it('keeps a label with tags as text beside the notice (NFR2.423)', async () => {
    const data = demoData();
    const tagged = intent(data.spaces[0]!, 'demo-platform', '<b>x</b>');
    use({ ...data, intents: [tagged, ...data.intents] });
    renderApp('/explore');
    await screen.findByTestId('explorer-no-selection');
    expect(await within(list()).findByText('<b>x</b>')).toBeTruthy();
    expect(list().querySelectorAll('b')).toHaveLength(0);
  });
});
