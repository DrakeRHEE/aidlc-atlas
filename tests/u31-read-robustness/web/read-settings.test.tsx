// U31 read settings (BR314.3, BR315.5, AC7.3.5, AC7.5.3; frontend-components.md 1-3): in real
// mode the settings screen lists each source's large files with their size and [이 파일 읽기], and
// [읽기 캐시 지우기] with its description; a press sends one request (loading, a second press
// sends nothing) and shows its result line; 409 on the clear is the busy wording; sample mode
// shows none of it. Made-up answers.
import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ApiClientError, apiGet, apiSend } from '../../../src/web/api/client.ts';
import { resetU2State } from '../../../src/web/u2-ingestion/store.ts';
import { renderApp } from '../../u1-walking-skeleton/web/helpers/render.tsx';
import { source } from '../../u2-ingestion/web/helpers.ts';
import { deferred } from '../server/helpers/reader-fs.ts';
import { readHandlers, readWorld, type ReadWorld } from './helpers.ts';

vi.mock('../../../src/web/api/client.ts', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../../src/web/api/client.ts')>();
  return { ...actual, apiGet: vi.fn(), apiSend: vi.fn() };
});

const BIG = 'aidlc/spaces/default/intents/261001-a/audit/clone-a.md';
/** The first load of a lazy chunk can take longer on a busy runner (the U46 precedent). */
const LAZY = { timeout: 4_000 };
let world: ReadWorld;
function use(mode: 'demo' | 'real') {
  world = readWorld(mode);
  world.fake.sources = [source(1, { largeFiles: [{ relPath: BIG, size: 70 * 1024 * 1024 }] })];
  const handlers = readHandlers(world);
  vi.mocked(apiGet).mockImplementation(handlers.apiGet as typeof apiGet);
  vi.mocked(apiSend).mockImplementation(handlers.apiSend as typeof apiSend);
}
beforeEach(() => {
  resetU2State();
  use('real');
});
afterEach(() => vi.restoreAllMocks());

const posts = () => world.fake.sent.filter((s) => s.method === 'POST');

describe('U31 read settings (BR314.3, BR315.5)', () => {
  it('lists the large files with their size and the two buttons in real mode', async () => {
    renderApp('/settings');
    const files = await screen.findByTestId('read-settings-large', {}, LAZY);
    expect(within(files).getByText('읽지 않은 큰 파일')).toBeTruthy();
    const row = within(files).getByTestId('read-settings-large-file');
    expect(row.textContent).toContain(BIG);
    expect(row.textContent).toContain('70.0 MiB');
    expect(within(row).getByRole('button', { name: '이 파일 읽기' })).toBeTruthy();
    const cache = screen.getByTestId('read-settings-cache');
    expect(within(cache).getByRole('button', { name: '읽기 캐시 지우기' })).toBeTruthy();
    expect(cache.textContent).toContain(
      '앱을 다시 켤 때 이어 읽으려고 저장한 읽기 결과를 지웁니다',
    );
  });

  it('sends the exact relPath of [이 파일 읽기] and says reading started', async () => {
    const user = userEvent.setup();
    renderApp('/settings');
    await user.click(await screen.findByRole('button', { name: '이 파일 읽기' }, LAZY));
    await waitFor(() =>
      expect(screen.getByTestId('read-settings-result').textContent).toBe('읽기를 시작했습니다'),
    );
    expect(posts()).toEqual([
      {
        method: 'POST',
        path: `/sources/${source(1).sourceId}/large-files`,
        body: { relPath: BIG },
      },
    ]);
  });

  it('sends one request while the button is loading', async () => {
    const user = userEvent.setup();
    const gate = deferred();
    world.postGate = gate.promise;
    renderApp('/settings');
    const button = await screen.findByRole('button', { name: '읽기 캐시 지우기' }, LAZY);
    await user.click(button);
    await user.click(button);
    expect(posts()).toHaveLength(1);
    gate.resolve();
    await waitFor(() =>
      expect(screen.getByTestId('read-settings-result').textContent).toBe(
        '읽기 캐시를 지웠습니다. 처음부터 다시 읽습니다',
      ),
    );
    expect(posts()).toEqual([{ method: 'POST', path: '/read-cache/clear', body: {} }]);
  });

  it('says the cache cannot be cleared while reading on 409', async () => {
    const user = userEvent.setup();
    world.postAnswer = new ApiClientError('READ_IN_PROGRESS', 409, 'req-409');
    renderApp('/settings');
    await user.click(await screen.findByRole('button', { name: '읽기 캐시 지우기' }, LAZY));
    await waitFor(() =>
      expect(screen.getByTestId('read-settings-result').textContent).toBe(
        '읽는 중이라 지금은 지울 수 없습니다',
      ),
    );
  });

  it('shows none of it in sample mode', async () => {
    use('demo');
    renderApp('/settings');
    await screen.findByTestId('settings-source-table');
    await waitFor(() => expect(screen.getAllByText('/work/project-1').length).toBeGreaterThan(0));
    expect(screen.queryByTestId('read-settings')).toBeNull();
    expect(screen.queryByTestId('read-settings-loading')).toBeNull();
  });
});
