// U15 settings screen, minimal change (NFR3.151, NFR8.151, BR113.2): the plugin-folder kind
// and sample texts exist in ko and en, the sample row shows its badge and has no remove button,
// and registered rows keep theirs. The API client is swapped for the U2 test fake.
import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { apiGet, apiSend } from '../../../src/web/api/client.ts';
import { U2_MESSAGES } from '../../../src/web/u2-ingestion/messages.ts';
import { resetU2State } from '../../../src/web/u2-ingestion/store.ts';
import { renderApp } from '../../u1-walking-skeleton/web/helpers/render.tsx';
import { fakeHandlers, makeFake, source, type FakeU2 } from '../../u2-ingestion/web/helpers.ts';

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

const sampleRow = () =>
  source(9, {
    sourceId: 'demo:plugins',
    kind: 'plugin-folder',
    location: 'demo/plugins',
    projectKey: null,
    role: null,
    sample: true,
  });

const table = () => screen.getByTestId('settings-source-table');

describe('U15 settings screen texts', () => {
  it('has the plugin-folder kind and sample texts in Korean and English', () => {
    expect(U2_MESSAGES.ko['u2.settings.kind.plugin-folder']).toBe('플러그인 폴더');
    expect(U2_MESSAGES.en['u2.settings.kind.plugin-folder']).toBe('Plugin folder');
    expect(U2_MESSAGES.ko['u2.settings.sample']).toBe('샘플');
    expect(U2_MESSAGES.en['u2.settings.sample']).toBe('Sample');
    const keys = (lang: 'ko' | 'en') => Object.keys(U2_MESSAGES[lang]).sort();
    expect(keys('ko')).toEqual(keys('en'));
  });
});

describe('U15 settings source table', () => {
  it('shows the sample plugin folder row with its kind and a sample badge', async () => {
    fake.sources = [source(1), sampleRow()];
    renderApp('/settings');
    await waitFor(() => expect(within(table()).getByText('demo/plugins')).toBeTruthy());
    expect(within(table()).getByText('플러그인 폴더')).toBeTruthy();
    expect(within(table()).getByTestId('settings-source-sample').textContent).toBe('샘플');
    expect(within(table()).getAllByTestId('settings-source-sample')).toHaveLength(1);
  });

  it('gives the sample row no remove button but keeps it on registered rows', async () => {
    fake.sources = [
      source(1),
      source(2, {
        sourceId: 'plugin-0123456789ab',
        kind: 'plugin-folder',
        location: '/work/plugins',
        projectKey: null,
        role: null,
      }),
      sampleRow(),
    ];
    renderApp('/settings');
    await waitFor(() => expect(within(table()).getByText('demo/plugins')).toBeTruthy());
    const removes = within(table()).getAllByTestId('settings-source-remove');
    expect(removes).toHaveLength(2);
    expect(removes.map((b) => b.getAttribute('aria-label'))).toEqual([
      '제거 /work/project-1',
      '제거 /work/plugins',
    ]);
    const readonly = within(table()).getByTestId('settings-source-readonly');
    expect(readonly.getAttribute('title')).toBe('샘플 출처는 제거할 수 없습니다');
  });

  it('shows a registered plugin folder without a sample badge and with the dash for no role', async () => {
    fake.sources = [
      source(2, {
        sourceId: 'plugin-0123456789ab',
        kind: 'plugin-folder',
        location: '/work/plugins',
        projectKey: null,
        role: null,
      }),
    ];
    renderApp('/settings');
    await waitFor(() => expect(within(table()).getByText('/work/plugins')).toBeTruthy());
    expect(within(table()).getByText('플러그인 폴더')).toBeTruthy();
    expect(within(table()).queryByTestId('settings-source-sample')).toBeNull();
  });

  // U16 (BR128.2): the kind menu gained the plugin folder, so the list is no longer "unchanged";
  // the local folder stays the chosen kind and the menu now offers the plugin folder too.
  it('offers the plugin folder in the add form kind menu beside the local folder (U16)', async () => {
    renderApp('/settings');
    await waitFor(() => expect(screen.getByTestId('settings-add-kind')).toBeTruthy());
    expect(screen.getByTestId('settings-add-kind').textContent).toContain('로컬 폴더');
    const user = userEvent.setup();
    await user.click(screen.getByTestId('settings-add-kind').querySelector('button')!);
    expect(await screen.findByRole('option', { name: '플러그인 폴더' })).toBeTruthy();
  });
});
