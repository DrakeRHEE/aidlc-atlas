// U2 top bar (BR7.3, BR11.2, BR11.3, BR13.1, NFR6.19, NFR8.2).
import { act, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { apiGet, apiSend } from '../../../src/web/api/client.ts';
import { STATUS_POLL_MS } from '../../../src/web/app-shell/shell-context.tsx';
import { formatTime, resetU2State } from '../../../src/web/u2-ingestion/store.ts';
import { renderApp } from '../../u1-walking-skeleton/web/helpers/render.tsx';
import { fakeHandlers, makeFake, type FakeU2 } from './helpers.ts';

vi.mock('../../../src/web/api/client.ts', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../../src/web/api/client.ts')>();
  return { ...actual, apiGet: vi.fn(), apiSend: vi.fn() };
});

let fake: FakeU2;
beforeEach(() => {
  resetU2State();
  fake = makeFake();
  const handlers = fakeHandlers(fake);
  vi.mocked(apiGet).mockImplementation(handlers.apiGet as typeof apiGet);
  vi.mocked(apiSend).mockImplementation(handlers.apiSend as typeof apiSend);
});
afterEach(() => {
  vi.useRealTimers();
});

describe('U2 top bar', () => {
  it('always shows the data mode as text, the snapshot mode (BR13.1, BR7.3)', async () => {
    fake.snapshotMode = 'real';
    fake.status = { ...fake.status, settingsDataMode: 'real' };
    renderApp();
    await waitFor(() =>
      expect(screen.getByTestId('top-bar-data-mode').textContent).toBe('데이터: 실제'),
    );
    expect(screen.getByTestId('top-bar-mode-switch').getAttribute('aria-checked')).toBe('true');
  });

  it('shows "switching" while reading and "switch failed" with retry after a failed switch', async () => {
    fake.status = { ...fake.status, state: 'reading', settingsDataMode: 'real' };
    const { unmount } = renderApp();
    expect(await screen.findByTestId('top-bar-switching')).toBeTruthy();
    expect(await screen.findByTestId('shell-switching')).toBeTruthy();
    expect(screen.getByTestId('top-bar-data-mode').textContent).toBe('데이터: 샘플');
    unmount();
    fake.status = { ...fake.status, state: 'failed', lastFailureAt: '2026-11-01T03:05:00.000Z' };
    renderApp();
    expect((await screen.findByTestId('top-bar-switch-failed')).textContent).toBe('전환 실패');
    expect((await screen.findByTestId('u2-notice-switch-failed')).textContent).toBe(
      '전환 실패 — 아직 샘플 데이터입니다',
    );
    await userEvent.click(screen.getByTestId('top-bar-switch-retry'));
    expect(fake.sent).toContainEqual({ method: 'POST', path: '/reload', body: undefined });
  });

  it("shows the last read time as HH:MM in this computer's time zone (NFR8.2)", async () => {
    renderApp();
    const expected = formatTime('2026-11-01T03:04:00.000Z', 'ko');
    // U21 (BR132.1): the line moved into the [⚙ 설정] menu as the [다시 읽기] item's secondary
    // text; an item is in the DOM only while the menu is OPEN, so open it first. The wording
    // and the fallback are unchanged; Cloudscape items take no data-testid, so the text inside
    // the open menu is what is read (selector and procedure only, same content).
    await userEvent.click(
      within(await screen.findByTestId('top-bar-settings')).getByRole('button'),
    );
    await waitFor(() =>
      expect(screen.getByTestId('top-bar-reload').textContent).toContain(`마지막 읽기 ${expected}`),
    );
    expect(expected).toMatch(/^\d{2}:\d{2}$/);
  });

  it('hides the unreadable count at 0 and shows it otherwise', async () => {
    const { unmount } = renderApp();
    // U21 (BR132.1): the last-read line is read inside the open settings menu (same content).
    await userEvent.click(
      within(await screen.findByTestId('top-bar-settings')).getByRole('button'),
    );
    await waitFor(() =>
      expect(screen.getByTestId('top-bar-reload').textContent).toContain('마지막 읽기'),
    );
    expect(screen.queryByTestId('top-bar-unreadable')).toBeNull();
    unmount();
    fake.status = { ...fake.status, unreadableLines: 3 };
    renderApp();
    expect((await screen.findByTestId('top-bar-unreadable')).textContent).toBe(
      '읽지 못한 기록 3개',
    );
  });

  it('says "already reading" when the re-read button gets 409 (AC1.3.3)', async () => {
    fake.reloadBusy = true;
    renderApp();
    // U14 (BR99.1): [다시 읽기] is an item of the [⚙ 설정] menu; open it first.
    await userEvent.click(
      within(await screen.findByTestId('top-bar-settings')).getByRole('button'),
    );
    await userEvent.click(await screen.findByTestId('top-bar-reload'));
    expect((await screen.findByTestId('u2-notice-busy')).textContent).toBe('이미 읽는 중입니다');
  });

  it('announces an automatic read failure with the last success time (BR11.3, AC1.3.4)', async () => {
    fake.status = { ...fake.status, state: 'failed', lastFailureAt: '2026-11-01T04:00:00.000Z' };
    renderApp();
    const time = formatTime('2026-11-01T03:04:00.000Z', 'ko');
    expect((await screen.findByTestId('u2-notice-read-failed')).textContent).toBe(
      `자동 읽기 실패 — 마지막 성공: ${time}`,
    );
    const region = screen.getByTestId('shell-notices');
    expect(region.textContent).toContain('자동 읽기 실패');
  });

  it('asks /status every 10 s and fetches the shown data again when snapshotId changes', async () => {
    vi.useFakeTimers({ toFake: ['setInterval', 'clearInterval'] });
    renderApp();
    await waitFor(() => expect(screen.getAllByTestId('intent-list-name-link')).toHaveLength(6));
    const listCalls = () => fake.gets.filter((p) => p.startsWith('/intents')).length;
    const before = listCalls();
    await act(async () => {
      vi.advanceTimersByTime(STATUS_POLL_MS);
    });
    await waitFor(() =>
      expect(fake.gets.filter((p) => p === '/status').length).toBeGreaterThanOrEqual(2),
    );
    expect(listCalls()).toBe(before);
    fake.snapshotId = 'snap-2';
    await act(async () => {
      vi.advanceTimersByTime(STATUS_POLL_MS);
    });
    await waitFor(() => expect(listCalls()).toBeGreaterThan(before));
  });
});
