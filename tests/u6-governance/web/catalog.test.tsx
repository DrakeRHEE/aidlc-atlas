// In-house tool catalog section (W26; AC4.1.1-AC4.1.3, BR44.3, BR44.4, NFR2.34, NFR7.14): adding and editing,
// field messages that keep the other values, the delete dialog and its focus, the 409 note, the
// demo reset and names drawn as text.
// U16 (BR128.4): the same assertions, now on the 사내 도구 tab (?tab=internal) where the form
// moved; only the tab id in the addresses changed.
import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ApiClientError, apiGet, apiSend } from '../../../src/web/api/client.ts';
import { renderApp } from '../../u1-walking-skeleton/web/helpers/render.tsx';
import { entry, makeU6Fake, u6Handlers, type FakeU6 } from './helpers.ts';

vi.mock('../../../src/web/api/client.ts', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../../src/web/api/client.ts')>();
  return { ...actual, apiGet: vi.fn(), apiSend: vi.fn() };
});

let fake: FakeU6;
function install(f: FakeU6) {
  fake = f;
  const handlers = u6Handlers(f);
  vi.mocked(apiGet).mockImplementation(handlers.apiGet as typeof apiGet);
  vi.mocked(apiSend).mockImplementation(handlers.apiSend as typeof apiSend);
}

beforeEach(() => install(makeU6Fake()));

const field = (testId: string): HTMLInputElement | HTMLTextAreaElement => {
  const root = screen.getByTestId(testId);
  return (root.querySelector('input, textarea') ?? root) as HTMLInputElement;
};
const names = () => screen.getAllByTestId('u6-catalog-name').map((n) => n.textContent);
// The tab bodies load through a lazy chunk (U16), so a first look allows for its cold
// on-demand transform on a loaded runner (the U19 way).
const FIRST_LOAD_MS = 15_000;

describe('U6 in-house tool catalog section', () => {
  it('adds an entry and edits it, sending the base updatedAt (AC4.1.1)', async () => {
    const user = userEvent.setup();
    renderApp('/plugins?tab=internal');
    await screen.findByTestId('u6-catalog-table', {}, { timeout: FIRST_LOAD_MS });
    expect(screen.getByTestId('u6-catalog-demo-base')).toBeTruthy();
    await user.click(screen.getByTestId('u6-catalog-add'));
    await user.type(field('u6-form-name'), 'notion-export');
    await user.type(field('u6-form-tool'), '노션');
    await user.click(screen.getByTestId('u6-form-save'));
    await waitFor(() => expect(names()).toContain('notion-export'));
    expect(fake.sent[0]).toMatchObject({
      method: 'POST',
      path: '/catalog',
      body: { entry: { name: 'notion-export', tool: '노션' }, baseUpdatedAt: null },
    });
    const row = screen
      .getAllByTestId('u6-catalog-name')
      .find((n) => n.textContent === 'notion-export')!;
    await user.click(within(row.closest('tr')!).getByTestId('u6-catalog-edit'));
    const name = field('u6-form-name');
    expect(name.value).toBe('notion-export');
    await user.clear(name);
    await user.type(name, 'notion-sync');
    await user.click(screen.getByTestId('u6-form-save'));
    await waitFor(() => expect(names()).toContain('notion-sync'));
    // The edit is sent with the updatedAt of the catalog reloaded after the first save.
    expect(fake.sent[1]).toMatchObject({
      method: 'PUT',
      body: { entry: { name: 'notion-sync' }, baseUpdatedAt: '2026-11-04T00:00:01.000Z' },
    });
  });

  it('says "이름을 입력하세요" under the empty name and keeps the other values (AC4.1.2)', async () => {
    const user = userEvent.setup();
    renderApp('/plugins?tab=internal');
    await user.click(await screen.findByTestId('u6-catalog-add'));
    await user.type(field('u6-form-tool'), '지라');
    await user.type(field('u6-form-doc-link'), 'https://docs.example.com/x');
    await user.click(screen.getByTestId('u6-form-save'));
    expect(await screen.findByText('이름을 입력하세요')).toBeTruthy();
    expect(field('u6-form-tool').value).toBe('지라');
    expect(field('u6-form-doc-link').value).toBe('https://docs.example.com/x');
    expect(fake.sent).toEqual([]);
    // The input is described by its message (FormField ties them with aria-describedby).
    const describedBy = field('u6-form-name').getAttribute('aria-describedby') ?? '';
    expect(
      describedBy
        .split(' ')
        .some((id) => document.getElementById(id)?.textContent?.includes('이름을 입력하세요')),
    ).toBe(true);
  });

  it('shows the server field problems under their fields, values kept', async () => {
    const user = userEvent.setup();
    renderApp('/plugins?tab=internal');
    await user.click(await screen.findByTestId('u6-catalog-add'));
    await user.type(field('u6-form-name'), 'x');
    await user.type(field('u6-form-tool'), 'y');
    await user.type(field('u6-form-doc-link'), 'ftp://files.example.com');
    fake.failWrite = new ApiClientError('INVALID_INPUT', 400, 'req-1', {
      fields: [{ field: 'docLink', reason: 'not-http-url' }],
    });
    await user.click(screen.getByTestId('u6-form-save'));
    expect(await screen.findByText('http: 또는 https: 주소만 넣을 수 있습니다')).toBeTruthy();
    expect(field('u6-form-doc-link').value).toBe('ftp://files.example.com');
    expect(screen.getByTestId('u6-form-secret-note').textContent).toContain('비밀 값');
  });

  it('deletes only after [삭제]; [취소] and Esc change nothing and return the focus (AC4.1.3)', async () => {
    const user = userEvent.setup();
    renderApp('/plugins?tab=internal');
    await screen.findByTestId('u6-catalog-table', {}, { timeout: FIRST_LOAD_MS });
    const rowOf = () =>
      screen
        .getAllByTestId('u6-catalog-name')
        .find((n) => n.textContent === 'slack-digest')!
        .closest('tr')!;
    const deleteButton = () => within(rowOf()).getByTestId('u6-catalog-delete');
    await user.click(deleteButton());
    const modal = await screen.findByTestId('u6-delete-modal');
    expect(modal.textContent).toBe('slack-digest를 삭제할까요? 적용 현황의 열도 사라집니다');
    await user.click(screen.getByTestId('u6-delete-modal-cancel'));
    await waitFor(() => expect(document.activeElement).toBe(deleteButton()));
    expect(fake.sent).toEqual([]);
    await user.click(deleteButton());
    await screen.findByTestId('u6-delete-modal');
    // Cloudscape's Modal reads keyCode, which user-event does not set for Escape.
    fireEvent.keyDown(document.activeElement!, { key: 'Escape', code: 'Escape', keyCode: 27 });
    await waitFor(() => expect(document.activeElement).toBe(deleteButton()));
    expect(fake.sent).toEqual([]);
    await user.click(deleteButton());
    await user.click(await screen.findByTestId('u6-delete-modal-confirm'));
    await waitFor(() => expect(names()).not.toContain('slack-digest'));
    expect(fake.sent).toEqual([
      { method: 'DELETE', path: '/catalog/cat-slackdigestx', body: undefined },
    ]);
  });

  it('says the catalog changed elsewhere on 409 and offers a reload (BR44.3)', async () => {
    const user = userEvent.setup();
    renderApp('/plugins?tab=internal');
    await user.click(await screen.findByTestId('u6-catalog-add'));
    await user.type(field('u6-form-name'), 'late');
    await user.type(field('u6-form-tool'), 't');
    fake.failWrite = new ApiClientError('CONFLICT', 409, 'req-2', { reason: 'stale-catalog' });
    await user.click(screen.getByTestId('u6-form-save'));
    expect((await screen.findByTestId('u6-form-problem')).textContent).toBe(
      '다른 곳에서 카탈로그가 바뀌었습니다. 다시 불러온 뒤 저장하세요',
    );
    const gets = fake.gets.length;
    await user.click(screen.getByTestId('u6-form-reload'));
    await waitFor(() => expect(fake.gets.length).toBeGreaterThan(gets));
    expect(field('u6-form-name').value).toBe('late');
  });

  it('resets the demo catalog after confirming', async () => {
    const user = userEvent.setup();
    install({ ...makeU6Fake(), isDemoBase: false, updatedAt: '2026-11-01T00:00:00.000Z' });
    renderApp('/plugins?tab=internal');
    await user.click(await screen.findByTestId('u6-catalog-reset'));
    await user.click(await screen.findByTestId('u6-reset-modal-confirm'));
    await waitFor(() => expect(fake.sent).toHaveLength(1));
    expect(fake.sent[0]).toMatchObject({ method: 'DELETE', path: '/catalog?scope=demo-section' });
    expect(await screen.findByTestId('u6-catalog-demo-base')).toBeTruthy();
  });

  it('draws a name with markup as text, and links only http(s) documents (NFR2.34)', async () => {
    install({
      ...makeU6Fake(),
      catalog: [
        entry('<img src=x onerror=alert(1)>', { docLink: 'javascript:alert(1)' }),
        entry('safe', { docLink: 'https://docs.example.com/safe' }),
      ],
    });
    renderApp('/plugins?tab=internal');
    const table = await screen.findByTestId('u6-catalog-table', {}, { timeout: FIRST_LOAD_MS });
    expect(names()).toContain('<img src=x onerror=alert(1)>');
    expect(table.querySelector('img')).toBeNull();
    const links = [...table.querySelectorAll('a')].map((a) => [
      a.getAttribute('href'),
      a.getAttribute('rel'),
      a.getAttribute('target'),
    ]);
    expect(links).toEqual([['https://docs.example.com/safe', 'noopener noreferrer', '_blank']]);
  });

  it('warns above the table that unreadable entries go at the next save (review R-02)', async () => {
    install({
      ...makeU6Fake(),
      isDemoBase: false,
      catalogExtra: { droppedEntries: 2, demoBaseBroken: false },
    });
    renderApp('/plugins?tab=internal');
    const warning = await screen.findByTestId('u6-catalog-dropped');
    expect(warning.textContent).toBe('읽지 못한 항목 2건은 다음 저장 때 지워집니다');
    const table = screen.getByTestId('u6-catalog-table');
    // Drawn before the table, so it is read before the first save.
    expect(warning.compareDocumentPosition(table) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  it('shows no warning when nothing was left out', async () => {
    renderApp('/plugins?tab=internal');
    await screen.findByTestId('u6-catalog-table', {}, { timeout: FIRST_LOAD_MS });
    expect(screen.queryByTestId('u6-catalog-dropped')).toBeNull();
  });
});
