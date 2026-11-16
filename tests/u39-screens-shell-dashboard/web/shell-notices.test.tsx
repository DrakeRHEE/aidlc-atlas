// U39 shell inline notices (BR392.3, BR392.4, SC-6, A-5-A-7, NFR3.396): an inline `info` notice is
// an Alert at the top of the content block (its first child, not in the Flashbar), any other
// type marked inline stays in the Flashbar, the inline Alert carries no alert role or live
// region, the dismiss name is the item's dismissLabel else "알림 닫기", closing moves the focus
// to the content's first h1 (else the block itself), the other notices keep their Flashbar and
// status role, and the unstyled content block is always there. Made-up registrations over the
// U2 fake (/status only).
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { apiGet, apiSend } from '../../../src/web/api/client.ts';
import { App } from '../../../src/web/app-shell/App.tsx';
import type { ShellNotice, UnitRegistration } from '../../../src/web/app-shell/registry.ts';
import { ShellLayout } from '../../../src/web/app-shell/ShellLayout.tsx';
import { resetU2State } from '../../../src/web/u2-ingestion/store.ts';
import { fakeHandlers, makeFake } from '../../u2-ingestion/web/helpers.ts';

vi.mock('../../../src/web/api/client.ts', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../../src/web/api/client.ts')>();
  return { ...actual, apiGet: vi.fn(), apiSend: vi.fn() };
});

beforeEach(() => {
  resetU2State();
  const handlers = fakeHandlers(makeFake());
  vi.mocked(apiGet).mockImplementation(handlers.apiGet as typeof apiGet);
  vi.mocked(apiSend).mockImplementation(handlers.apiSend as typeof apiSend);
});

const withHeading: UnitRegistration = {
  unit: 'u90-page',
  routes: [
    {
      path: '/',
      component: () => (
        <ShellLayout>
          <h1>페이지 제목</h1>
        </ShellLayout>
      ),
    },
    { path: '/plain', component: () => <ShellLayout>본문</ShellLayout> },
  ],
  menu: [],
  messages: { ko: {}, en: {} },
};

/** A unit whose notices are the given list; a closable inline one goes away when closed. */
function noticeUnit(list: (close: () => void) => readonly ShellNotice[]): UnitRegistration {
  let closed = false;
  return {
    unit: 'u91-notices',
    routes: [],
    menu: [],
    messages: { ko: {}, en: {} },
    useNotices: function useTestNotices() {
      const [, bump] = useState(0);
      return closed
        ? []
        : list(() => {
            closed = true;
            bump((n) => n + 1);
          });
    },
  };
}

const inlineInfo = (close: () => void, extra: Partial<ShellNotice> = {}): ShellNotice => ({
  id: 'sample',
  type: 'info',
  placement: 'inline',
  dismissible: true,
  onDismiss: close,
  content: <span data-testid="inline-text">샘플 안내</span>,
  ...extra,
});

function draw(unit: UnitRegistration, url = '/') {
  window.history.pushState(null, '', url);
  return render(<App registrations={[withHeading, unit]} now={0} />);
}

describe('U39 inline shell notices (BR392.4)', () => {
  it('draws an inline info notice as the first child of the content block, not in the Flashbar', async () => {
    draw(noticeUnit((close) => [inlineInfo(close)]));
    const notice = await screen.findByTestId('shell-inline-notice-sample');
    const content = screen.getByTestId('shell-content');
    expect(content.contains(notice)).toBe(true);
    expect(content.firstElementChild?.contains(notice)).toBe(true);
    expect(screen.queryByTestId('shell-notices')).toBeNull();
    expect(within(notice).getByTestId('inline-text').textContent).toBe('샘플 안내');
  });

  it('keeps a non-info notice marked inline in the Flashbar (SC-6)', async () => {
    draw(noticeUnit((close) => [inlineInfo(close, { id: 'loud', type: 'warning' })]));
    const flash = await screen.findByTestId('shell-notices');
    expect(within(flash).getByTestId('inline-text')).toBeTruthy();
    expect(screen.queryByTestId('shell-inline-notice-loud')).toBeNull();
  });

  it('gives the inline Alert no alert role and no live region (A-6, NFR3.396)', async () => {
    draw(noticeUnit((close) => [inlineInfo(close)]));
    const notice = await screen.findByTestId('shell-inline-notice-sample');
    expect(notice.querySelector('[role="status"], [role="alert"], [aria-live]')).toBeNull();
  });

  it('names the dismiss button with dismissLabel, else the shell wording (A-5)', async () => {
    const first = draw(noticeUnit((close) => [inlineInfo(close, { dismissLabel: '안내 닫기' })]));
    await screen.findByRole('button', { name: '안내 닫기' });
    first.unmount();
    draw(noticeUnit((close) => [inlineInfo(close)]));
    expect(await screen.findByRole('button', { name: '알림 닫기' })).toBeTruthy();
  });

  it('moves the focus to the first h1 after closing (A-7)', async () => {
    const user = userEvent.setup();
    draw(noticeUnit((close) => [inlineInfo(close)]));
    await user.click(await screen.findByRole('button', { name: '알림 닫기' }));
    await waitFor(() => expect(screen.queryByTestId('shell-inline-notice-sample')).toBeNull());
    const heading = screen.getByRole('heading', { level: 1, name: '페이지 제목' });
    await waitFor(() => expect(document.activeElement).toBe(heading));
    expect(heading.getAttribute('tabindex')).toBe('-1');
  });

  it('moves the focus to the content block when the screen has no h1', async () => {
    const user = userEvent.setup();
    draw(
      noticeUnit((close) => [inlineInfo(close)]),
      '/plain',
    );
    const content = screen.getByTestId('shell-content');
    // Review Minor 5: focusable from script only (static -1, never in the Tab order).
    expect(content.getAttribute('tabindex')).toBe('-1');
    await user.click(await screen.findByRole('button', { name: '알림 닫기' }));
    await waitFor(() => expect(document.activeElement).toBe(content));
    expect(content.getAttribute('tabindex')).toBe('-1');
    // The class whose only rule removes the focus ring (top-bar.css, checked by the CSS test).
    expect(content.className).toBe('atlas-shell-content');
  });

  it('leaves the other notices in the Flashbar with the status role', async () => {
    draw(
      noticeUnit((close) => [
        inlineInfo(close),
        { id: 'flash', type: 'info', content: <span data-testid="flash-text">읽는 중</span> },
      ]),
    );
    const flash = await screen.findByTestId('shell-notices');
    expect(within(flash).getByTestId('flash-text')).toBeTruthy();
    expect(flash.querySelector('[role="status"]')).not.toBeNull();
    expect(screen.getByTestId('shell-inline-notice-sample')).toBeTruthy();
  });

  // Review Minor 5: the block is focusable from script only, and its one class only removes the
  // ring (top-bar.css), so it adds no layout.
  it('always wraps the content in one script-focusable block, notices or not (SC-6)', async () => {
    draw(noticeUnit(() => []));
    const content = await screen.findByTestId('shell-content');
    expect(content.tagName).toBe('DIV');
    expect(content.getAttribute('tabindex')).toBe('-1');
    expect(content.getAttribute('class')).toBe('atlas-shell-content');
    expect(within(content).getByRole('heading', { level: 1 })).toBeTruthy();
  });
});
