// Settings screen S8 (BR13.3, BR8.1-BR8.4, AC1.1.3, AC1.1.5, AC1.3.2, NFR1.17).
import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { apiGet, apiSend } from '../../../src/web/api/client.ts';
import { resetU2State } from '../../../src/web/u2-ingestion/store.ts';
import { renderApp } from '../../u1-walking-skeleton/web/helpers/render.tsx';
import { fakeHandlers, inputIn, makeFake, source, type FakeU2 } from './helpers.ts';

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

const table = () => screen.getByTestId('settings-source-table');

describe('settings screen', () => {
  it('lists each source with kind, location, role, status, reason and last read', async () => {
    fake.sources = [
      source(1),
      source(2, {
        kind: 'git-hosting',
        location: 'https://git.example.com/demo/r',
        role: 'standby',
      }),
      source(3, {
        status: 'failed',
        role: null,
        failureReason: 'auth-failed',
        failureMessage: '인증 실패',
        lastReadAt: null,
      }),
      source(4, {
        kind: 'git-hosting',
        failureReason: 'timeout',
        failureMessage: '응답 없음(30초)',
      }),
    ];
    renderApp('/settings');
    await waitFor(() => expect(within(table()).getByText('/work/project-1')).toBeTruthy());
    const text = table().textContent ?? '';
    for (const expected of [
      '로컬 폴더',
      'Git 호스팅',
      '주 출처',
      '대기(같은 프로젝트의 다른 출처를 씀)',
      '정상',
      '실패',
      '인증 실패 — 인증 실패',
      '최신이 아님(동기화 실패: 응답 없음(30초))',
    ]) {
      expect(text, expected).toContain(expected);
    }
    for (const header of ['종류', '위치', '역할', '상태', '실패 이유', '마지막 읽기'])
      expect(text).toContain(header);
  });

  it('adds a source and clears the form (AC1.1.1)', async () => {
    renderApp('/settings');
    const location = inputIn(await screen.findByTestId('settings-add-location'));
    await userEvent.type(location, '/work/new-project');
    await userEvent.click(screen.getByTestId('settings-add-submit'));
    await waitFor(() =>
      expect(screen.getByTestId('settings-add-done').textContent).toContain('출처를 추가했습니다'),
    );
    expect(fake.sent).toContainEqual({
      method: 'POST',
      path: '/sources',
      body: { kind: 'local', location: '/work/new-project' },
    });
    expect(location.value).toBe('');
    await waitFor(() => expect(within(table()).getByText('/work/new-project')).toBeTruthy());
  });

  it('shows the field-level reason of a 400 and keeps what was typed (AC1.1.5)', async () => {
    fake.rejectReason = 'no-aidlc-records';
    renderApp('/settings');
    const location = inputIn(await screen.findByTestId('settings-add-location'));
    await userEvent.type(location, '/work/plain-folder');
    await userEvent.click(screen.getByTestId('settings-add-submit'));
    expect(
      await screen.findByText('AI-DLC 기록을 찾지 못했습니다 (aidlc/spaces/ 폴더가 없음).'),
    ).toBeTruthy();
    expect(location.value).toBe('/work/plain-folder');
  });

  it('removes a source only after confirmation (BR8.4)', async () => {
    fake.sources = [source(1)];
    renderApp('/settings');
    await userEvent.click(await screen.findByTestId('settings-source-remove'));
    expect((await screen.findByTestId('settings-remove-body')).textContent).toContain(
      '/work/project-1',
    );
    expect(fake.sent.filter((s) => s.method === 'DELETE')).toEqual([]);
    await userEvent.click(screen.getByTestId('settings-remove-confirm'));
    await waitFor(() =>
      expect(fake.sent).toContainEqual({
        method: 'DELETE',
        path: '/sources/local-000000000001',
        body: undefined,
      }),
    );
    await waitFor(() => expect(within(table()).queryByText('/work/project-1')).toBeNull());
  });

  it('saves the automatic read interval (AC1.3.2) and rejects values out of range', async () => {
    renderApp('/settings');
    const input = inputIn(await screen.findByTestId('settings-interval-input'));
    await userEvent.clear(input);
    await userEvent.type(input, '0');
    await userEvent.click(screen.getByTestId('settings-interval-save'));
    expect(await screen.findByText('1부터 1440 사이의 정수를 넣으세요.')).toBeTruthy();
    await userEvent.clear(input);
    await userEvent.type(input, '15');
    await userEvent.click(screen.getByTestId('settings-interval-save'));
    await waitFor(() =>
      expect(fake.sent).toContainEqual({
        method: 'PUT',
        path: '/settings',
        body: { autoIntervalMinutes: 15 },
      }),
    );
    expect(await screen.findByTestId('settings-interval-saved')).toBeTruthy();
  });

  it('warns when more than 20 sources are registered (NFR1.17)', async () => {
    fake.sources = Array.from({ length: 21 }, (_, i) => source(i + 1));
    renderApp('/settings');
    expect((await screen.findByTestId('settings-too-many')).textContent).toContain(
      '출처가 많아 다시 읽기가 느려질 수 있습니다',
    );
  });
});
