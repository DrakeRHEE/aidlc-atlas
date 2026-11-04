// U7 sample notice and badge (BR58.2, NFR2.37, NFR1.62, NFR6.61): the notice line in sample mode
// when the snapshot holds this app repository, nothing when it does not, no request at all in
// real mode, a failed request hides the line without an error notice, and the project badge
// follows sample mode + the page's sourceIds (no request).
import { screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ApiClientError, apiGet, apiSend } from '../../../src/web/api/client.ts';
import { renderApp } from '../../u1-walking-skeleton/web/helpers/render.tsx';
import { ORDERS, SELF, featured, makeU7Fake, u7Handlers, type FakeU7 } from './helpers.ts';

vi.mock('../../../src/web/api/client.ts', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../../src/web/api/client.ts')>();
  return { ...actual, apiGet: vi.fn(), apiSend: vi.fn() };
});

let fake: FakeU7;
function install(f: FakeU7) {
  fake = f;
  const handlers = u7Handlers(f);
  vi.mocked(apiGet).mockImplementation(handlers.apiGet as typeof apiGet);
  vi.mocked(apiSend).mockImplementation(handlers.apiSend as typeof apiSend);
}
beforeEach(() => {
  window.localStorage.clear();
  install(makeU7Fake());
});

const NOTICE = '샘플 모드에는 이 앱 저장소의 실제 작업 기록(사람 이름 포함)도 함께 보입니다';

describe('U7 sample notice and badge', () => {
  it('shows the notice line in sample mode when this repository is a source', async () => {
    fake.featured.demo = featured({ selfIncluded: true });
    renderApp('/explore');
    expect((await screen.findByTestId('u7-sample-notice')).textContent).toBe(NOTICE);
    expect(fake.featuredCalls).toBe(1);
  });

  it('shows no notice when this repository is left out (ATLAS_DEMO_SELF=off)', async () => {
    renderApp('/explore');
    await waitFor(() => expect(fake.featuredCalls).toBe(1));
    await screen.findAllByTestId('intent-list-name-link');
    expect(screen.queryByTestId('u7-sample-notice')).toBeNull();
  });

  it('asks nothing in real mode while the panel is closed (NFR1.62)', async () => {
    fake.mode = 'real';
    fake.featured.real = featured({ mode: 'real', selfIncluded: true, basis: 'auto' });
    renderApp('/explore');
    await waitFor(() =>
      expect(screen.getByTestId('top-bar-data-mode').textContent).toBe('데이터: 실제'),
    );
    await new Promise((r) => setTimeout(r, 30));
    expect(fake.featuredCalls).toBe(0);
    expect(fake.gets).not.toContain('/demo/featured');
    expect(screen.queryByTestId('u7-sample-notice')).toBeNull();
  });

  it('hides the line without an error notice when the request fails', async () => {
    fake.failFeatured = new ApiClientError('READ_IN_PROGRESS', 409, 'req-409');
    renderApp('/explore');
    await waitFor(() => expect(fake.featuredCalls).toBe(1));
    await screen.findAllByTestId('intent-list-name-link');
    expect(screen.queryByTestId('u7-sample-notice')).toBeNull();
    expect(screen.queryByText('기록을 읽는 중입니다. 잠시 뒤에 다시 시도하세요.')).toBeNull();
  });

  it("badges this repository's project in sample mode only, from the page's sources", async () => {
    const { unmount } = renderApp(`/projects/${encodeURIComponent(SELF)}`);
    expect((await screen.findByTestId('u7-self-badge')).textContent).toBe('이 앱의 실제 작업 기록');
    unmount();
    const other = renderApp(`/projects/${encodeURIComponent(ORDERS)}`);
    await screen.findByTestId('project-space-table');
    expect(screen.queryByTestId('u7-self-badge')).toBeNull();
    other.unmount();
    install({ ...makeU7Fake(), mode: 'real' });
    renderApp(`/projects/${encodeURIComponent(SELF)}`);
    await screen.findByTestId('project-org-link');
    await waitFor(() =>
      expect(screen.getByTestId('top-bar-data-mode').textContent).toBe('데이터: 실제'),
    );
    expect(screen.queryByTestId('u7-self-badge')).toBeNull();
  });
});
