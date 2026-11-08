// First run, mode-switch guide, language and theme (BR13.2, BR13.4-BR13.6, AC1.5.3,
// AC1.7.1-AC1.7.3, AC1.8.1).
import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { apiGet, apiSend } from '../../../src/web/api/client.ts';
import { resetU2State } from '../../../src/web/u2-ingestion/store.ts';
import { demoData } from '../../u1-walking-skeleton/web/helpers/fake-api.ts';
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
  document.body.classList.remove('awsui-dark-mode');
});

/** U14 (BR99.1): language, theme and re-read are items of the [⚙ 설정] menu; open it first. */
async function openSettings(): Promise<void> {
  await userEvent.click(within(await screen.findByTestId('top-bar-settings')).getByRole('button'));
}

/** U14: a checked menu item (the test id is on the item; its state is on the inner element). */
const checkedOf = (testId: string): string | null =>
  within(screen.getByTestId(testId)).getByRole('menuitemcheckbox').getAttribute('aria-checked');

describe('first run, guides, language and theme', () => {
  it('guides a real-mode user with no sources to settings or the demo (AC1.8.1, BR13.4)', async () => {
    fake.snapshotMode = 'real';
    fake.status = { ...fake.status, settingsDataMode: 'real' };
    fake.settings = { ...fake.settings, dataMode: 'real' };
    renderApp();
    expect((await screen.findByTestId('u2-first-run')).textContent).toBe(
      '아직 연결된 기록이 없습니다',
    );
    expect(screen.getByTestId('u2-first-run-settings').textContent).toBe('설정으로');
    await userEvent.click(screen.getByTestId('u2-first-run-demo'));
    await waitFor(() =>
      expect(fake.sent).toContainEqual({
        method: 'PUT',
        path: '/settings',
        body: { dataMode: 'demo' },
      }),
    );
  });

  it('explains when the viewed intent is not in the new mode, with a way back (BR13.2, AC1.5.3)', async () => {
    const intentKey = encodeURIComponent(
      demoData().intents.find((i) => i.label === 'checkout-redesign')!.intentKey,
    );
    renderApp(`/explore?intentKey=${intentKey}`);
    await screen.findByTestId('intent-detail-header');
    // The person switched to real mode and the real-mode snapshot has arrived.
    fake.snapshotId = 'snap-real';
    fake.snapshotMode = 'real';
    fake.status = { ...fake.status, settingsDataMode: 'real' };
    fake.sources = [];
    fake.intentMissing = true;
    await openSettings();
    await userEvent.click(screen.getByTestId('top-bar-reload'));
    expect((await screen.findByTestId('u2-notice-missing')).textContent).toBe(
      '이 모드에는 이 대상이 없습니다',
    );
    await userEvent.click(screen.getByTestId('u2-notice-to-list'));
    await waitFor(() => expect(window.location.search).toBe(''));
    await waitFor(() => expect(screen.queryByTestId('u2-notice-missing')).toBeNull());
  });

  it('switches menus and buttons to English but keeps record text (AC1.7.1, AC1.7.2)', async () => {
    renderApp();
    await waitFor(() => expect(screen.getAllByTestId('intent-list-name-link')).toHaveLength(6));
    const names = screen.getAllByTestId('intent-list-name-link').map((a) => a.textContent);
    await openSettings();
    await userEvent.click(screen.getByTestId('top-bar-lang-en'));
    await openSettings();
    // U21 (BR132.1): the item also carries the last-read secondary text now, so contains.
    await waitFor(() =>
      expect(screen.getByTestId('top-bar-reload').textContent).toContain('Re-read'),
    );
    expect(screen.getByTestId('top-bar-data-mode').textContent).toBe('Data: Sample');
    expect(within(screen.getByTestId('shell-navigation')).getByText('Settings')).toBeTruthy();
    expect(
      within(screen.getByTestId('shell-navigation')).getByText('Explore organizations'),
    ).toBeTruthy();
    expect(screen.getAllByTestId('intent-list-name-link').map((a) => a.textContent)).toEqual(names);
    expect(document.documentElement.lang).toBe('en');
  });

  it('saves language and theme choices so they survive a restart (AC1.7.3, BR13.6)', async () => {
    renderApp();
    await openSettings();
    await userEvent.click(await screen.findByTestId('top-bar-lang-en'));
    await openSettings();
    await userEvent.click(screen.getByTestId('top-bar-theme'));
    await waitFor(() =>
      expect(fake.sent.map((s) => s.body)).toEqual([{ language: 'en' }, { theme: 'dark' }]),
    );
  });

  it('applies the saved dark theme and language at start (BR13.6)', async () => {
    fake.settings = { ...fake.settings, theme: 'dark', language: 'en' };
    renderApp();
    await waitFor(() => expect(document.body.classList.contains('awsui-dark-mode')).toBe(true));
    await openSettings();
    expect(checkedOf('top-bar-theme')).toBe('true');
    await waitFor(() => expect(checkedOf('top-bar-lang-en')).toBe('true'));
  });
});
