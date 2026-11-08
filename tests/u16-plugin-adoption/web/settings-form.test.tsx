// The source settings form gains the plugin folder (BR128.2, FR4.1; AC4.1.1, AC4.1.2): the kind
// menu, the hint text, the three error wordings of the interaction spec, the loading [추가]
// button, and [취소] / Esc giving the focus back to [추가].
import { fireEvent, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { apiGet, apiSend } from '../../../src/web/api/client.ts';
import { U2_MESSAGES } from '../../../src/web/u2-ingestion/messages.ts';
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

const location = () =>
  screen.getByTestId('settings-add-location').querySelector('input') as HTMLInputElement;

const chooseKind = async (user: ReturnType<typeof userEvent.setup>, label: string) => {
  await user.click(screen.getByTestId('settings-add-kind').querySelector('button')!);
  await user.click(await screen.findByRole('option', { name: label }));
};

describe('U16 plugin-folder registration form (BR128.2)', () => {
  it('offers the plugin folder in the kind menu with its own hint (AC4.1.1)', async () => {
    const user = userEvent.setup();
    renderApp('/settings');
    await waitFor(() => expect(screen.getByTestId('settings-add-kind')).toBeTruthy());
    await chooseKind(user, '플러그인 폴더');
    expect(screen.getByTestId('settings-add-kind').textContent).toContain('플러그인 폴더');
    const form = screen.getByTestId('settings-add-form');
    expect(form.textContent).toContain('.aidlc-plugin/plugin.json');
    expect(form.textContent).toContain('dist/는 읽지 않습니다');
    // A plugin folder takes no token field (BR107.2).
    expect(screen.queryByTestId('settings-add-token')).toBeNull();
  });

  it('sends the plugin-folder kind and says the source was added', async () => {
    const user = userEvent.setup();
    renderApp('/settings');
    await waitFor(() => expect(screen.getByTestId('settings-add-kind')).toBeTruthy());
    await chooseKind(user, '플러그인 폴더');
    await user.type(location(), '/work/plugins');
    await user.click(screen.getByTestId('settings-add-submit'));
    await waitFor(() => expect(fake.sent).toHaveLength(1));
    expect(fake.sent[0]).toMatchObject({
      method: 'POST',
      path: '/sources',
      body: { kind: 'plugin-folder', location: '/work/plugins' },
    });
    expect((await screen.findByTestId('settings-add-done')).textContent).toContain(
      '출처를 추가했습니다',
    );
  });

  it('writes the three error wordings of the interaction spec (AC4.1.2)', async () => {
    const user = userEvent.setup();
    renderApp('/settings');
    await waitFor(() => expect(screen.getByTestId('settings-add-kind')).toBeTruthy());
    await chooseKind(user, '플러그인 폴더');
    // (1) an empty path never reaches the server.
    await user.click(screen.getByTestId('settings-add-submit'));
    expect(await screen.findByText('경로를 입력하세요.')).toBeTruthy();
    expect(fake.sent).toEqual([]);
    // (2) the path-safety refusal of the earlier source kinds.
    fake.rejectReason = 'invalid-path';
    await user.type(location(), 'plugins');
    await user.click(screen.getByTestId('settings-add-submit'));
    expect(await screen.findByText('출처 루트 밖이라 추가할 수 없습니다.')).toBeTruthy();
    // The value stays after a refusal (AC1.1.5).
    expect(location().value).toBe('plugins');
    // (3) a folder that is not there.
    fake.rejectReason = 'not-found';
    await user.click(screen.getByTestId('settings-add-submit'));
    expect(await screen.findByText('폴더를 찾을 수 없습니다.')).toBeTruthy();
  });

  it('keeps the local-folder wording for the other kinds', async () => {
    const user = userEvent.setup();
    renderApp('/settings');
    await waitFor(() => expect(screen.getByTestId('settings-add-kind')).toBeTruthy());
    fake.rejectReason = 'invalid-path';
    await user.type(location(), 'relative/path');
    await user.click(screen.getByTestId('settings-add-submit'));
    expect(await screen.findByText('절대 경로를 넣으세요 (2048자 이하).')).toBeTruthy();
  });

  it('gives the focus back to [추가] on [취소] and on Esc, clearing the draft', async () => {
    const user = userEvent.setup();
    renderApp('/settings');
    await waitFor(() => expect(screen.getByTestId('settings-add-kind')).toBeTruthy());
    await chooseKind(user, '플러그인 폴더');
    await user.type(location(), '/work/plugins');
    await user.click(screen.getByTestId('settings-add-cancel'));
    expect(location().value).toBe('');
    await waitFor(() =>
      expect(document.activeElement).toBe(screen.getByTestId('settings-add-submit')),
    );
    await user.type(location(), '/work/other');
    fireEvent.keyDown(location(), { key: 'Escape', code: 'Escape', keyCode: 27 });
    expect(location().value).toBe('');
    await waitFor(() =>
      expect(document.activeElement).toBe(screen.getByTestId('settings-add-submit')),
    );
    expect(fake.sent).toEqual([]);
  });

  it('has the new form texts in Korean and English (NFR7.15)', () => {
    for (const key of [
      'u2.settings.add.location.plugin-folder',
      'u2.settings.add.cancel',
      'u2.settings.reason.empty-path',
      'u2.settings.reason.outside-root',
    ]) {
      expect(U2_MESSAGES.ko[key], key).toBeTruthy();
      expect(U2_MESSAGES.en[key], key).toBeTruthy();
    }
    const keys = (lang: 'ko' | 'en') => Object.keys(U2_MESSAGES[lang]).sort();
    expect(keys('ko')).toEqual(keys('en'));
  });
});
