// U39 sample notice (BR392.1-BR392.4, SC-2, A-2, A-3, A-5; AC9.1.4): the info button after the data
// mode text (bar text colour class, a status-info icon in currentColor, name "샘플 안내 보기")
// opens the notice in a popover without a close button that Escape closes; the three conditions
// of BR392.1; the inline Alert shows the first time (notice + reopen hint) outside the Flashbar,
// closing writes only the one flag and hides it, a stored flag keeps it hidden (the button
// stays), a failed read shows it, a failed write keeps it closed across screens. U7 fake.
import { act, fireEvent, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ApiClientError, apiGet, apiSend } from '../../../src/web/api/client.ts';
import { navigate } from '../../../src/web/app-shell/router.ts';
import { renderApp } from '../../u1-walking-skeleton/web/helpers/render.tsx';
import { featured, makeU7Fake, u7Handlers, type FakeU7 } from '../../u7-demo/web/helpers.ts';

vi.mock('../../../src/web/api/client.ts', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../../src/web/api/client.ts')>();
  return { ...actual, apiGet: vi.fn(), apiSend: vi.fn() };
});

const NOTICE = '샘플 모드에는 이 앱 저장소의 실제 작업 기록(사람 이름 포함)도 함께 보입니다';
const HINT = '상단 표시줄의 정보 아이콘으로 다시 볼 수 있습니다.';

let fake: FakeU7;
function install(change: (f: FakeU7) => void = () => undefined) {
  fake = makeU7Fake();
  fake.featured.demo = featured({ selfIncluded: true });
  change(fake);
  const handlers = u7Handlers(fake);
  vi.mocked(apiGet).mockImplementation(handlers.apiGet as typeof apiGet);
  vi.mocked(apiSend).mockImplementation(handlers.apiSend as typeof apiSend);
}
beforeEach(() => {
  window.localStorage.clear();
  install();
});
afterEach(() => {
  vi.restoreAllMocks();
});

const infoButton = () => screen.findByRole('button', { name: '샘플 안내 보기' });

describe('U39 sample info button (BR392.2)', () => {
  it('sits right after the data mode text with the bar text class and a currentColor icon', async () => {
    renderApp('/explore');
    const button = await infoButton();
    expect(button.className).toBe('u7-info__button');
    const slots = [...screen.getByTestId('top-bar-slots').children];
    const mode = slots.indexOf(screen.getByTestId('top-bar-data-mode'));
    expect(slots[mode + 1]).toBe(screen.getByTestId('u7-sample-info'));
    // The Cloudscape icon's normal variant draws with currentColor (the button's colour).
    const icon = button.querySelector('svg')?.closest('span');
    expect(icon?.className).toContain('variant-normal');
  });

  it('opens the notice in a popover with no close button, and Escape closes it (A-2, A-5)', async () => {
    const user = userEvent.setup();
    renderApp('/explore');
    const button = await infoButton();
    // Review Minor 6: the button says it opens a dialog and whether it is open.
    expect(button.getAttribute('aria-haspopup')).toBe('dialog');
    expect(button.getAttribute('aria-expanded')).toBe('false');
    await user.click(button);
    const text = await screen.findByTestId('u7-sample-info-text');
    expect(text.textContent).toBe(NOTICE);
    await waitFor(() => expect(button.getAttribute('aria-expanded')).toBe('true'));
    const popover = text.closest('[role="dialog"]') ?? text.parentElement!;
    expect(within(popover as HTMLElement).queryByRole('button')).toBeNull();
    fireEvent.keyDown(document.activeElement ?? button, { key: 'Escape', keyCode: 27 });
    await waitFor(() => expect(screen.queryByTestId('u7-sample-info-text')).toBeNull());
    expect(button.getAttribute('aria-expanded')).toBe('false');
  });
});

describe('U39 sample notice conditions (BR392.1)', () => {
  it('shows neither the button nor the notice when this repository is left out', async () => {
    install((f) => {
      f.featured.demo = featured({ selfIncluded: false });
    });
    renderApp('/explore');
    await waitFor(() => expect(fake.featuredCalls).toBe(1));
    await screen.findAllByTestId('intent-list-name-link');
    expect(screen.queryByTestId('u7-sample-info')).toBeNull();
    expect(screen.queryByTestId('u7-sample-notice')).toBeNull();
  });

  it('shows neither in real mode, nor after a failed featured answer', async () => {
    install((f) => {
      f.mode = 'real';
      f.featured.real = featured({ mode: 'real', selfIncluded: true, basis: 'auto' });
    });
    const real = renderApp('/explore');
    await waitFor(() =>
      expect(screen.getByTestId('top-bar-data-mode').textContent).toBe('데이터: 실제'),
    );
    expect(screen.queryByTestId('u7-sample-info')).toBeNull();
    real.unmount();
    install((f) => {
      f.failFeatured = new ApiClientError('READ_IN_PROGRESS', 409, 'req-409');
    });
    renderApp('/explore');
    await waitFor(() => expect(fake.featuredCalls).toBe(1));
    await screen.findAllByTestId('intent-list-name-link');
    expect(screen.queryByTestId('u7-sample-info')).toBeNull();
    expect(screen.queryByTestId('u7-sample-notice')).toBeNull();
  });
});

describe('U39 closable sample notice (BR392.3, BR392.4)', () => {
  it('shows the notice and the reopen hint the first time, outside the Flashbar', async () => {
    renderApp('/explore');
    expect((await screen.findByTestId('u7-sample-notice')).textContent).toBe(NOTICE);
    expect(screen.getByTestId('u7-sample-notice-hint').textContent).toBe(HINT);
    const inline = screen.getByTestId('shell-inline-notice-u7-sample-self');
    expect(screen.getByTestId('shell-content').contains(inline)).toBe(true);
    expect(screen.queryByTestId('shell-notices')?.contains(inline) ?? false).toBe(false);
  });

  it('closing writes the one flag and hides the notice; the button stays', async () => {
    const user = userEvent.setup();
    const setItem = vi.spyOn(Storage.prototype, 'setItem');
    renderApp('/explore');
    await screen.findByTestId('u7-sample-notice');
    await user.click(screen.getByRole('button', { name: '알림 닫기' }));
    await waitFor(() => expect(screen.queryByTestId('u7-sample-notice')).toBeNull());
    expect(setItem.mock.calls).toEqual([['atlas.sampleNotice.dismissed', '1']]);
    expect(await infoButton()).toBeTruthy();
  });

  it('stays hidden when this browser closed it before', async () => {
    window.localStorage.setItem('atlas.sampleNotice.dismissed', '1');
    renderApp('/explore');
    expect(await infoButton()).toBeTruthy();
    expect(screen.queryByTestId('u7-sample-notice')).toBeNull();
  });

  it('shows the notice when the storage cannot be read (the safe side)', async () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('blocked');
    });
    renderApp('/explore');
    expect((await screen.findByTestId('u7-sample-notice')).textContent).toBe(NOTICE);
  });

  it('keeps it closed on the next screen when the write fails (memory for this run)', async () => {
    const user = userEvent.setup();
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('quota');
    });
    renderApp('/explore');
    await screen.findByTestId('u7-sample-notice');
    await user.click(screen.getByRole('button', { name: '알림 닫기' }));
    await waitFor(() => expect(screen.queryByTestId('u7-sample-notice')).toBeNull());
    act(() => navigate('/intents'));
    await screen.findByTestId('u3-intent-list');
    expect(screen.queryByTestId('u7-sample-notice')).toBeNull();
    expect(window.localStorage.getItem('atlas.sampleNotice.dismissed')).toBeNull();
  });
});
