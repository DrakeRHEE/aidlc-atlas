// U14 settings menu (BR99.1, AC7.3.1, NFR3.51, NFR5.51): [⚙ 설정] holds the language, the dark
// theme and [다시 읽기]; the data mode switch and [▶ 시연 시작] stay in the top bar; choosing an
// item saves like the earlier buttons did, and the focus comes back to [⚙ 설정] after a choice
// and after Esc. Over the U2 fake (the settings and reload routes).
import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { apiGet, apiSend } from '../../../src/web/api/client.ts';
import { resetU2State } from '../../../src/web/u2-ingestion/store.ts';
import { renderApp } from '../../u1-walking-skeleton/web/helpers/render.tsx';
import { fakeHandlers, makeFake, type FakeU2 } from '../../u2-ingestion/web/helpers.ts';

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
  document.body.classList.remove('awsui-dark-mode');
});

const trigger = async () =>
  within(await screen.findByTestId('top-bar-settings')).getByRole('button');
const item = (id: string) => screen.getByTestId(id);
const checkedOf = (id: string) =>
  within(item(id)).getByRole('menuitemcheckbox').getAttribute('aria-checked');

describe('U14 settings menu', () => {
  it('holds language, dark theme and re-read; data mode and demo start stay out (AC7.3.1)', async () => {
    const user = userEvent.setup();
    renderApp();
    await user.click(await trigger());
    for (const id of ['top-bar-lang-ko', 'top-bar-lang-en', 'top-bar-theme', 'top-bar-reload'])
      expect(item(id)).toBeTruthy();
    expect(within(item('top-bar-lang-ko')).getByRole('menuitemcheckbox').textContent).toContain(
      '한국어',
    );
    expect(screen.getByTestId('top-bar-mode-switch')).toBeTruthy();
    expect(screen.getByTestId('top-bar-data-mode').textContent).toBe('데이터: 샘플');
    expect(screen.getByTestId('u7-demo-start').textContent).toBe('▶ 시연 시작');
  });

  it('saves a chosen language and checks it next time', async () => {
    const user = userEvent.setup();
    renderApp();
    await user.click(await trigger());
    expect(checkedOf('top-bar-lang-ko')).toBe('true');
    await user.click(item('top-bar-lang-en'));
    await waitFor(() => expect(fake.sent.map((s) => s.body)).toEqual([{ language: 'en' }]));
    await user.click(await trigger());
    expect(checkedOf('top-bar-lang-en')).toBe('true');
  });

  it('saves the dark theme and applies it', async () => {
    const user = userEvent.setup();
    renderApp();
    await user.click(await trigger());
    expect(checkedOf('top-bar-theme')).toBe('false');
    await user.click(item('top-bar-theme'));
    await waitFor(() => expect(fake.sent.map((s) => s.body)).toEqual([{ theme: 'dark' }]));
    await waitFor(() => expect(document.body.classList.contains('awsui-dark-mode')).toBe(true));
  });

  it('re-reads from the menu and disables it with its reason while a read runs', async () => {
    const user = userEvent.setup();
    renderApp();
    await user.click(await trigger());
    expect(
      within(item('top-bar-reload')).getByRole('menuitem').getAttribute('aria-disabled'),
    ).not.toBe('true');
    // The /status answer after the re-read says a read runs.
    fake.status = { ...fake.status, state: 'reading' };
    await user.click(item('top-bar-reload'));
    await waitFor(() => expect(fake.sent.map((s) => s.path)).toContain('/reload'));
    await waitFor(() => expect(fake.gets.filter((p) => p === '/status').length).toBeGreaterThan(1));
    await user.click(await trigger());
    await waitFor(() =>
      expect(
        within(item('top-bar-reload')).getByRole('menuitem').getAttribute('aria-disabled'),
      ).toBe('true'),
    );
    expect(item('top-bar-reload').textContent).toContain('읽는 중');
  });

  it('returns the focus to [⚙ 설정] after a choice (NFR3.51)', async () => {
    const user = userEvent.setup();
    renderApp();
    const button = await trigger();
    await user.click(button);
    await user.click(item('top-bar-theme'));
    await waitFor(() => expect(document.activeElement).toBe(button));
    expect(screen.queryByTestId('top-bar-theme')).toBeNull();
  });

  it('opens with the keyboard and closes on Esc with the focus on [⚙ 설정]', async () => {
    const user = userEvent.setup();
    renderApp();
    const button = await trigger();
    button.focus();
    await user.keyboard('{Enter}');
    expect(await screen.findByTestId('top-bar-lang-ko')).toBeTruthy();
    // The first item has the focus; Cloudscape reads the key code of Esc.
    fireEvent.keyDown(document.activeElement!, { key: 'Escape', keyCode: 27 });
    await waitFor(() => expect(screen.queryByTestId('top-bar-lang-ko')).toBeNull());
    expect(document.activeElement).toBe(button);
  });
});
