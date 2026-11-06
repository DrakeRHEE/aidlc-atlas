// U14 intent list (BR100.1, BR100.2, BR101.1, BR101.2; AC8.1.1, AC8.1.2, AC8.2.1, AC8.2.2;
// NFR6.51): the name opens the intent detail and the path is three scope links; the filters
// fold (closed without a filter, open with one, the count in the header); a complete row shows
// "✓ 완료 · 끝난 단계 n / m" from one C29 request for the complete rows only, "✓ 완료" alone
// when C29 fails (no notice) or gives 0 stages; a late answer for an earlier page is dropped;
// no complete row means no request; a new snapshot asks again. Made-up data.
import { act, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { IntentSummary } from '../../../src/shared/contracts/index.ts';
import { apiGet, apiSend } from '../../../src/web/api/client.ts';
import { navigate } from '../../../src/web/app-shell/router.ts';
import { scopeHref } from '../../../src/web/u1-walking-skeleton/scope.ts';
import { renderApp } from '../../u1-walking-skeleton/web/helpers/render.tsx';
import { makeFake, summaries, type FakeU3 } from '../../u3-hierarchy-people/web/helpers.ts';
import { progressFake, progressRow, u14Handlers, type ProgressFake } from './helpers.tsx';

vi.mock('../../../src/web/api/client.ts', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../../src/web/api/client.ts')>();
  return { ...actual, apiGet: vi.fn(), apiSend: vi.fn() };
});

let fake: FakeU3;
let progress: ProgressFake;
let base: IntentSummary;

/** n made-up intents of one team; the even ones complete. */
function intents(n: number): IntentSummary[] {
  return Array.from({ length: n }, (_, i) => ({
    ...base,
    intentKey: `${base.spaceKey}/2611${String(i).padStart(2, '0')}-made-up-${i}`,
    label: `made-up-${i}`,
    status: i % 2 === 0 ? 'complete' : 'in-flight',
    currentStage: i % 2 === 0 ? null : 'code-generation',
  }));
}

beforeEach(() => {
  fake = makeFake();
  progress = progressFake();
  base = summaries()[0]!;
  fake.intents = intents(4);
  const handlers = u14Handlers(fake, progress);
  vi.mocked(apiGet).mockImplementation(handlers.apiGet as typeof apiGet);
  vi.mocked(apiSend).mockImplementation(handlers.apiSend as typeof apiSend);
});

const stageCells = () => screen.queryAllByTestId('intent-progress').map((c) => c.textContent);
const progressGets = () => fake.gets.filter((p) => p.startsWith('/intents/progress'));

describe('U14 intent list', () => {
  it('opens the intent detail from the name and the scope from the three path links (AC8.1.1)', async () => {
    renderApp('/intents');
    const [name] = await screen.findAllByTestId('u3-intent-name-link');
    const first = fake.intents[0]!;
    expect(name!.getAttribute('href')).toBe(`/intents/${encodeURIComponent(first.intentKey)}`);
    const path = screen.getAllByTestId('u3-intent-path')[0]!;
    const href = (id: string) => within(path).getByTestId(id).getAttribute('href');
    expect(href('u3-intent-path-org')).toBe(scopeHref({ orgKey: first.orgKey }));
    expect(href('u3-intent-path-project')).toBe(
      scopeHref({ orgKey: first.orgKey, projectKey: first.projectKey }),
    );
    expect(href('u3-intent-path-space')).toBe(
      scopeHref({ orgKey: first.orgKey, projectKey: first.projectKey, spaceKey: first.spaceKey }),
    );
  });

  it('folds the filters without a filter and opens them with one, naming the count (AC8.1.2)', async () => {
    const user = userEvent.setup();
    const { unmount } = renderApp('/intents');
    const header = async () =>
      within(await screen.findByTestId('u3-filter-section')).getAllByRole('button')[0]!;
    expect((await header()).getAttribute('aria-expanded')).toBe('false');
    expect((await header()).textContent).toBe('필터');
    await user.click(await header());
    expect((await header()).getAttribute('aria-expanded')).toBe('true');
    unmount();
    renderApp('/intents?status=complete&scope=feature');
    expect((await header()).getAttribute('aria-expanded')).toBe('true');
    expect((await header()).textContent).toBe('필터 · 2개 적용');
  });

  it('shows "✓ 완료 · 끝난 단계 n / m" for complete rows only, "✓ 완료" for 0 stages (AC8.2.1)', async () => {
    const [a, b, c, d] = fake.intents;
    progress.rows.set(a!.intentKey, progressRow(a!.intentKey, 12, 14));
    progress.rows.set(c!.intentKey, progressRow(c!.intentKey, 0, 0));
    renderApp('/intents');
    await waitFor(() =>
      expect(stageCells()).toEqual([
        '✓ 완료 · 끝난 단계 12 / 14',
        'code-generation',
        '✓ 완료',
        'code-generation',
      ]),
    );
    expect(progress.asked).toEqual([[a!.intentKey, c!.intentKey]]);
    expect([b, d].every((i) => i!.status === 'in-flight')).toBe(true);
  });

  it('keeps "✓ 완료" with no numbers and no notice when C29 fails (NFR6.51)', async () => {
    progress.fail = true;
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    renderApp('/intents');
    await waitFor(() => expect(progress.asked).toHaveLength(1));
    await waitFor(() => expect(warn).toHaveBeenCalledWith('u14-progress-failed', 'ApiClientError'));
    expect(stageCells()).toEqual(['✓ 완료', 'code-generation', '✓ 완료', 'code-generation']);
    expect(screen.queryByTestId('shell-notices')).toBeNull();
    warn.mockRestore();
  });

  it('drops a late answer for an earlier page (NFR6.51)', async () => {
    fake.intents = intents(44);
    for (const i of fake.intents) progress.rows.set(i.intentKey, progressRow(i.intentKey, 1, 2));
    progress.hold = true;
    renderApp('/intents');
    await waitFor(() => expect(progress.held).toHaveLength(1));
    act(() => navigate('/intents?page=2'));
    await waitFor(() => expect(progress.held).toHaveLength(2));
    // The page-2 answer first, then the late page-1 answer.
    await act(async () => progress.held[1]!.release());
    await waitFor(() => expect(stageCells()[0]).toBe('✓ 완료 · 끝난 단계 1 / 2'));
    await act(async () => progress.held[0]!.release());
    expect(screen.getAllByTestId('u3-intent-name-link')[0]!.textContent).toBe('made-up-20');
    expect(stageCells()[0]).toBe('✓ 완료 · 끝난 단계 1 / 2');
  });

  it('sends no C29 request when the page has no complete row', async () => {
    fake.intents = intents(4).map((i) => ({ ...i, status: 'in-flight', currentStage: 'units' }));
    renderApp('/intents');
    await waitFor(() => expect(stageCells()).toEqual(['units', 'units', 'units', 'units']));
    expect(progressGets()).toEqual([]);
  });

  it('asks again when the snapshot changes (dataVersion)', async () => {
    const [a] = fake.intents;
    progress.rows.set(a!.intentKey, progressRow(a!.intentKey, 3, 4));
    renderApp('/intents');
    await waitFor(() => expect(progress.asked).toHaveLength(1));
    progress.rows.set(a!.intentKey, progressRow(a!.intentKey, 4, 4));
    // A new snapshot id on the next /status answer (the shell's 10 s poll) raises dataVersion.
    const handlers = u14Handlers(fake, progress);
    vi.mocked(apiGet).mockImplementation((async (path: string) => {
      const answer = await handlers.apiGet(path);
      return { ...answer, meta: { ...answer.meta, snapshotId: 'snap-next' } };
    }) as typeof apiGet);
    await waitFor(() => expect(progress.asked.length).toBeGreaterThan(1), { timeout: 15_000 });
    await waitFor(() => expect(stageCells()[0]).toBe('✓ 완료 · 끝난 단계 4 / 4'));
  }, 20_000);

  it('shows the start time as relative time with the absolute time on focus (AC8.2.2)', async () => {
    renderApp('/intents');
    const [started] = await screen.findAllByTestId('u3-intent-started');
    expect(started!.tagName).toBe('TIME');
    expect(started!.getAttribute('tabindex')).toBe('0');
    expect(started!.firstChild?.textContent).toMatch(/전$|방금/);
  });
});
