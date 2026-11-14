// U31 shell notices (BR317.2, AC7.1.1, AC7.2.3, NFR1.313; frontend-components.md 1-4): the failed
// line ends with "마지막 정상 데이터 {time} 기준"; the reading notice shows each source with a named
// meter of its bytes and "파일 n/m" (only the count when no byte was found) and the time of the
// shown data; it goes away when the progress does; the status is asked every second while some
// source is being read. Made-up answers.
import { screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { apiGet, apiSend } from '../../../src/web/api/client.ts';
import { STATUS_FAST_POLL_MS } from '../../../src/web/app-shell/shell-context.tsx';
import { formatDateTime } from '../../../src/web/app-shell/visual/index.ts';
import { resetU2State } from '../../../src/web/u2-ingestion/store.ts';
import { renderApp } from '../../u1-walking-skeleton/web/helpers/render.tsx';
import { readHandlers, readWorld, stale, type ReadWorld } from './helpers.ts';

vi.mock('../../../src/web/api/client.ts', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../../src/web/api/client.ts')>();
  return { ...actual, apiGet: vi.fn(), apiSend: vi.fn() };
});

const AT = '2026-11-13T09:00:00.000Z';
/** The first load of a lazy chunk can take longer on a busy runner (the U46 precedent). */
const LAZY = { timeout: 4_000 };
const zone = Intl.DateTimeFormat().resolvedOptions().timeZone;
let world: ReadWorld;
beforeEach(() => {
  resetU2State();
  world = readWorld('demo');
  const handlers = readHandlers(world);
  vi.mocked(apiGet).mockImplementation(handlers.apiGet as typeof apiGet);
  vi.mocked(apiSend).mockImplementation(handlers.apiSend as typeof apiSend);
});
afterEach(() => vi.restoreAllMocks());

describe('U31 shell notices (BR317.2)', () => {
  it('ends a failed line with the time of its last good data', async () => {
    world.meta = {
      partial: true,
      failedSources: [{ sourceId: 'demo:gone', reason: 'timeout' }],
      staleSources: [stale('demo:gone', 'failed', AT)],
    };
    renderApp();
    const list = await screen.findByTestId('shell-partial-sources');
    expect(list.textContent).toBe(
      `demo:gone — 시간 초과 · 마지막 정상 데이터 ${formatDateTime(AT, 'ko', zone)} 기준`,
    );
  });

  it('shows each source being read with a named meter, the file count and the shown time', async () => {
    world.meta = { partial: true, staleSources: [stale('demo:big', 'reading', AT)] };
    world.progress = [
      {
        sourceId: 'demo:big',
        phase: 'continuing',
        filesSeen: 4,
        filesDone: 1,
        bytesSeen: 400,
        bytesDone: 100,
      },
    ];
    renderApp();
    expect((await screen.findByTestId('u2-notice-reading')).textContent).toBe(
      '기록을 읽는 중입니다',
    );
    const rows = await screen.findByTestId('u2-reading-rows', {}, LAZY);
    const meter = within(rows).getByRole('meter', { name: 'demo:big' });
    expect(meter.getAttribute('aria-valuenow')).toBe('25');
    expect(within(rows).getByTestId('u2-reading-files').textContent).toBe('파일 1/4');
    expect(within(rows).getByTestId('u2-reading-shown').textContent).toBe(
      `지금 보이는 데이터: ${formatDateTime(AT, 'ko', zone)} 기준`,
    );
    expect(rows.getAttribute('aria-live')).toBe('off');
    expect(screen.queryByTestId('shell-partial-sources')).toBeNull();
  });

  it('shows only the file count while no byte was found (no division by zero)', async () => {
    world.progress = [
      {
        sourceId: 'demo:new',
        phase: 'on-time',
        filesSeen: 0,
        filesDone: 0,
        bytesSeen: 0,
        bytesDone: 0,
      },
    ];
    renderApp();
    const rows = await screen.findByTestId('u2-reading-rows', {}, LAZY);
    expect(within(rows).queryByRole('meter')).toBeNull();
    expect(within(rows).getByTestId('u2-reading-files').textContent).toBe('파일 0/0');
    expect(within(rows).queryByTestId('u2-reading-shown')).toBeNull();
  });

  it('removes the reading notice once the progress is gone', async () => {
    world.progress = [
      {
        sourceId: 'demo:big',
        phase: 'continuing',
        filesSeen: 2,
        filesDone: 1,
        bytesSeen: 20,
        bytesDone: 10,
      },
    ];
    renderApp();
    await screen.findByTestId('u2-notice-reading');
    world.progress = null;
    await waitFor(() => expect(screen.queryByTestId('u2-notice-reading')).toBeNull(), {
      timeout: 3_000,
    });
  });

  it('asks the status every second while a source is being read', async () => {
    const intervals = vi.spyOn(globalThis, 'setInterval');
    world.progress = [
      {
        sourceId: 'demo:big',
        phase: 'continuing',
        filesSeen: 2,
        filesDone: 1,
        bytesSeen: 20,
        bytesDone: 10,
      },
    ];
    renderApp();
    await screen.findByTestId('u2-notice-reading');
    await waitFor(() =>
      expect(intervals.mock.calls.some((c) => c[1] === STATUS_FAST_POLL_MS)).toBe(true),
    );
  });
});
