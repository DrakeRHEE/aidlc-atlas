// U7 demo guide panel (W30, BR56.1, BR56.3, BR56.4, NFR6.57, NFR7.16, NFR10.9): start opens
// scene 1, next / previous / finish, the "no data in this mode" alert, a mode switch keeps the
// scene and goes to its screen again once, the panel and scene survive route changes, the
// title gets the focus only when the panel opens, and Esc closes it back to [시연 시작].
import { act, fireEvent, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { apiGet, apiSend } from '../../../src/web/api/client.ts';
import { navigate } from '../../../src/web/app-shell/router.ts';
import { renderApp } from '../../u1-walking-skeleton/web/helpers/render.tsx';
import {
  CHECKOUT,
  ORDERS,
  featured,
  here,
  makeU7Fake,
  u7Handlers,
  type FakeU7,
} from './helpers.ts';

vi.mock('../../../src/web/api/client.ts', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../../src/web/api/client.ts')>();
  return { ...actual, apiGet: vi.fn(), apiSend: vi.fn() };
});

let fake: FakeU7;
beforeEach(() => {
  window.localStorage.clear();
  fake = makeU7Fake();
  const handlers = u7Handlers(fake);
  vi.mocked(apiGet).mockImplementation(handlers.apiGet as typeof apiGet);
  vi.mocked(apiSend).mockImplementation(handlers.apiSend as typeof apiSend);
});

const title = () => screen.getByTestId('u7-guide-title').textContent;
/** U11 (BR87.2, C27): scene 3 opens the decisions tab with focus=first-A. */
const SCENE_3_QUERY = '?tab=decisions&focus=first-A';

async function startGuide(url = '/explore') {
  const user = userEvent.setup();
  renderApp(url);
  // The sample mode notice asks once when the first snapshot arrives.
  await waitFor(() => expect(fake.featuredCalls).toBe(1));
  // U19 (NFR10.191): the explorer screen is a lazy route now, so the layout mounts async.
  await user.click(await screen.findByTestId('u7-demo-start'));
  await screen.findByTestId('u7-guide-panel');
  return user;
}

describe('U7 demo guide', () => {
  it('opens scene 1 on the dashboard with its act, position, title and notes', async () => {
    await startGuide();
    expect(here()).toBe('/');
    expect(screen.getByTestId('u7-guide-position').textContent).toBe('1막 추적 · 1/3');
    expect(title()).toBe('조직 전체를 한눈에');
    expect(screen.getByTestId('u7-guide-notes').textContent).toContain('대시보드');
    expect(screen.getByTestId('u7-demo-start').textContent).toBe('시연 중');
    expect(screen.getByTestId('u7-guide-prev').getAttribute('disabled')).not.toBeNull();
    // The answer of this snapshot is reused: no second request for the start.
    expect(fake.featuredCalls).toBe(1);
  });

  it('moves with next and previous to the encoded screens, and finishes at scene 8', async () => {
    const user = await startGuide();
    await user.click(screen.getByTestId('u7-guide-next'));
    expect(here()).toBe(`/projects/${encodeURIComponent(ORDERS)}`);
    expect(screen.getByTestId('u7-guide-position').textContent).toBe('1막 추적 · 2/3');
    await user.click(screen.getByTestId('u7-guide-next'));
    expect(here()).toBe(`/intents/${encodeURIComponent(CHECKOUT)}${SCENE_3_QUERY}`);
    await user.click(screen.getByTestId('u7-guide-prev'));
    expect(title()).toBe('프로젝트와 팀');
    for (let i = 0; i < 6; i += 1) await user.click(screen.getByTestId('u7-guide-next'));
    expect(here()).toBe('/documents');
    expect(screen.getByTestId('u7-guide-position').textContent).toBe('3막 거버넌스 · 2/2');
    expect(screen.queryByTestId('u7-guide-next')).toBeNull();
    await user.click(screen.getByTestId('u7-guide-finish'));
    await waitFor(() => expect(screen.queryByTestId('u7-guide-panel')).toBeNull());
    expect(screen.getByTestId('u7-demo-start').textContent).toBe('▶ 시연 시작');
  });

  it('says this mode has no data for a scene without its target and stays on the screen', async () => {
    fake.featured.demo = featured({
      featuredProjectKey: null,
      featuredIntentKey: null,
      basis: 'none',
    });
    const user = await startGuide();
    // Scene 1 needs no target, but this mode has no intent at all (basis none).
    expect(screen.getByTestId('u7-guide-no-data').textContent).toBe(
      '이 모드에는 보여줄 데이터가 없습니다',
    );
    await user.click(screen.getByTestId('u7-guide-next'));
    expect(title()).toBe('프로젝트와 팀');
    expect(here()).toBe('/');
    expect(screen.getByTestId('u7-guide-no-data')).toBeTruthy();
    expect(screen.queryByTestId('u7-guide-error')).toBeNull();
  });

  it('keeps the scene on a mode switch and goes to its screen again once (not on the first answer)', async () => {
    const real = `${'github.com/demo-real/alpha'}/default/261001-one`;
    fake.featured.real = featured({
      mode: 'real',
      featuredProjectKey: 'github.com/demo-real/alpha',
      featuredIntentKey: real,
      basis: 'auto',
    });
    const user = await startGuide();
    await user.click(screen.getByTestId('u7-guide-next'));
    await user.click(screen.getByTestId('u7-guide-next'));
    expect(title()).toBe('누가 언제 무엇을 승인했나');
    expect(fake.featuredCalls).toBe(1);
    await user.click(screen.getByTestId('top-bar-mode-switch'));
    await waitFor(() =>
      expect(here()).toBe(`/intents/${encodeURIComponent(real)}${SCENE_3_QUERY}`),
    );
    expect(title()).toBe('누가 언제 무엇을 승인했나');
    expect(fake.featuredCalls).toBe(2);
    // Nothing more happens on later status answers of the same snapshot.
    await act(async () => {
      await new Promise((r) => setTimeout(r, 30));
    });
    expect(fake.featuredCalls).toBe(2);
  });

  it('keeps the panel and its scene when the person opens another screen', async () => {
    const user = await startGuide();
    await user.click(screen.getByTestId('u7-guide-next'));
    act(() => navigate('/cost'));
    expect(await screen.findByTestId('u7-guide-panel')).toBeTruthy();
    expect(title()).toBe('프로젝트와 팀');
    await user.click(screen.getByTestId('u7-guide-next'));
    expect(here()).toBe(`/intents/${encodeURIComponent(CHECKOUT)}${SCENE_3_QUERY}`);
  });

  it('keeps the focus on a button pressed twice within 1 s (the newer press restarts the wait)', async () => {
    const user = await startGuide();
    await user.click(screen.getByTestId('u7-guide-next'));
    await user.click(screen.getByTestId('u7-guide-next'));
    expect(title()).toBe('누가 언제 무엇을 승인했나');
    const wait = (ms: number) =>
      act(async () => {
        await new Promise((r) => setTimeout(r, ms));
      });
    // Scenes 3 -> 4 -> 3 -> 4 stay on the same intent screen, so the panel is not re-mounted.
    await user.click(screen.getByTestId('u7-guide-next'));
    await wait(600);
    await user.click(screen.getByTestId('u7-guide-prev'));
    await user.click(screen.getByTestId('u7-guide-next'));
    expect(title()).toBe('단계별 경과와 대기');
    // 1.2 s after the first press but within 1 s of the second one, the layout re-mounts.
    await wait(600);
    act(() => navigate('/cost'));
    await screen.findByTestId('u7-guide-panel');
    await waitFor(() => expect(document.activeElement).toBe(screen.getByTestId('u7-guide-next')));
  });

  it('moves the focus to the title only when the panel opens', async () => {
    const user = await startGuide();
    await waitFor(() => expect(document.activeElement).toBe(screen.getByTestId('u7-guide-title')));
    await user.click(screen.getByTestId('u7-guide-next'));
    expect(document.activeElement).toBe(screen.getByTestId('u7-guide-next'));
    act(() => navigate('/cost'));
    await screen.findByTestId('u7-guide-panel');
    expect(document.activeElement).not.toBe(screen.getByTestId('u7-guide-title'));
    // [시연 중] moves the focus into the panel.
    await user.click(screen.getByTestId('u7-demo-start'));
    expect(document.activeElement).toBe(screen.getByTestId('u7-guide-title'));
  });

  it('closes with Esc and gives the focus back to [시연 시작]', async () => {
    const user = await startGuide();
    await user.click(screen.getByTestId('u7-guide-next'));
    await user.keyboard('{Escape}');
    await waitFor(() => expect(screen.queryByTestId('u7-guide-panel')).toBeNull());
    expect(document.activeElement).toBe(screen.getByTestId('u7-demo-start'));
    // U19 (BR121.5): Esc closed the PANEL only - the tour keeps running, so the button
    // reopens the guide at the scene it was on (scene 2), not at scene 1.
    await user.click(screen.getByTestId('u7-demo-start'));
    expect(await screen.findByTestId('u7-guide-title')).toBeTruthy();
    expect(title()).toBe('프로젝트와 팀');
  });

  it('ignores Esc handled already or pressed inside an open dropdown (aria-expanded="true")', async () => {
    await startGuide();
    const panel = screen.getByTestId('u7-guide-panel');
    const dropdown = document.createElement('div');
    dropdown.setAttribute('aria-expanded', 'true');
    const option = document.createElement('button');
    dropdown.appendChild(option);
    panel.appendChild(dropdown);
    fireEvent.keyDown(option, { key: 'Escape' });
    expect(screen.getByTestId('u7-guide-panel')).toBeTruthy();
    const handled = new KeyboardEvent('keydown', {
      key: 'Escape',
      bubbles: true,
      cancelable: true,
    });
    handled.preventDefault();
    act(() => {
      screen.getByTestId('u7-guide-title').dispatchEvent(handled);
    });
    expect(screen.getByTestId('u7-guide-panel')).toBeTruthy();
    fireEvent.keyDown(screen.getByTestId('u7-guide-title'), { key: 'Escape' });
    await waitFor(() => expect(screen.queryByTestId('u7-guide-panel')).toBeNull());
  });
});
