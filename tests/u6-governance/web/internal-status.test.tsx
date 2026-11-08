// In-house tool status table (W27; AC4.2.1-AC4.2.4, AC5.1.8, BR47.1, NFR6.56, NFR7.14): the
// cell words with icons, the unknown line opening by keyboard, no install or apply button,
// paging, the empty catalog and the unknown-count line.
// U16 (BR128.4): the same assertions on the same values, now under the 사내 도구 tab and its new
// selector `u6-internal-status-table` (the old `u6-status-table` is the AI-DLC table now).
import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { apiGet, apiSend } from '../../../src/web/api/client.ts';
import { renderApp } from '../../u1-walking-skeleton/web/helpers/render.tsx';
import { INSIGHTS, makeU6Fake, ORDERS, u6Handlers, type FakeU6 } from './helpers.ts';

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

// The tab bodies load through a lazy chunk (U16), so a first look allows for its cold
// on-demand transform on a loaded runner (the U19 way).
const FIRST_LOAD_MS = 15_000;

const rowOf = async (label: string): Promise<HTMLElement> => {
  const link = (
    await screen.findAllByTestId('u6-status-project', {}, { timeout: FIRST_LOAD_MS })
  ).find((l) => l.textContent === label);
  return link!.closest('tr')!;
};

describe('U6 in-house tool status table', () => {
  it('writes each line as icon + state + harness (AC4.2.1, AC4.2.2)', async () => {
    renderApp('/plugins?tab=internal');
    const orders = await rowOf('orders');
    const cells = within(orders)
      .getAllByTestId('u6-cell')
      .map((c) => c.textContent);
    expect(cells).toEqual([
      '○ 미적용 (Claude Code)',
      '◐ 설치됨·꺼짐 (Claude Code)',
      '● 켜짐 (Claude Code)',
      '○ 미적용 (Claude Code)',
    ]);
    // The icon is decoration; the words are read.
    const icon = within(orders)
      .getAllByTestId('u6-cell-line')[2]!
      .querySelector('[aria-hidden="true"]');
    expect(icon?.textContent).toBe('●');
    const headers = screen.getAllByRole('columnheader').map((h) => h.textContent);
    expect(headers).toEqual(expect.arrayContaining(['confluence-publish', 'jira-sync']));
  });

  it('opens an unknown line by keyboard to its reason, asking for the cell detail (AC4.2.3)', async () => {
    renderApp('/plugins?tab=internal');
    const insights = await rowOf('insights');
    const unknown = within(insights).getAllByTestId('u6-cell-unknown')[0]!;
    const toggle = within(unknown).getByRole('button');
    expect(toggle.textContent).toBe('? 확인 불가 (하니스 모름)');
    expect(toggle.getAttribute('aria-expanded')).toBe('false');
    toggle.focus();
    // Cloudscape reads keyCode, which user-event does not set: send Enter as a browser would.
    fireEvent.keyDown(toggle, { key: 'Enter', code: 'Enter', keyCode: 13 });
    fireEvent.keyUp(toggle, { key: 'Enter', code: 'Enter', keyCode: 13 });
    await waitFor(() => expect(toggle.getAttribute('aria-expanded')).toBe('true'));
    expect(within(unknown).getByTestId('u6-cell-reason').textContent).toBe(
      '하니스 폴더가 없습니다',
    );
    await waitFor(() =>
      expect(
        fake.gets.some(
          (g) => g.startsWith('/plugin-status/cell?') && g.includes(encodeURIComponent(INSIGHTS)),
        ),
      ).toBe(true),
    );
  });

  it('has no install, enable or apply button (AC4.2.4)', async () => {
    renderApp('/plugins?tab=internal');
    await rowOf('orders');
    const page = screen.getByTestId('u6-plugins-page');
    const words = within(page)
      .queryAllByRole('button')
      .map((b) => b.textContent ?? '');
    expect(words.filter((w) => /설치|적용|켜기|끄기|install|enable|apply/i.test(w))).toEqual([]);
    expect(screen.getByTestId('u6-status-note').textContent).toContain(
      '앱은 플러그인을 설치하거나 설정을 바꾸지 않습니다',
    );
  });

  it('pages by the server: 50 projects a page, the page kept in the address', async () => {
    const user = userEvent.setup();
    install({ ...makeU6Fake(), totalRows: 120 });
    renderApp('/plugins?tab=internal');
    await rowOf('orders');
    const pager = screen.getByTestId('u6-status-pagination');
    expect(
      within(pager)
        .getAllByRole('button')
        .map((b) => b.textContent),
    ).toEqual(expect.arrayContaining(['1', '2', '3']));
    await user.click(within(pager).getByRole('button', { name: /\+1/ }));
    await waitFor(() => expect(window.location.search).toBe('?tab=internal&page=2'));
    await waitFor(() => expect(fake.gets).toContain('/plugin-status?page=2'));
  });

  it('shows the empty-catalog note with a way to the catalog', async () => {
    install({ ...makeU6Fake(), catalog: [] });
    renderApp('/plugins?tab=internal');
    const empty = await screen.findByTestId('u6-status-empty');
    expect(empty.textContent).toContain('카탈로그에 등록된 플러그인이 없습니다');
    expect(screen.getByTestId('u6-status-to-catalog').getAttribute('href')).toBe(
      '/plugins?tab=internal',
    );
  });

  it('writes one line above the table with the unknown counts (NFR6.56) and filters a project', async () => {
    renderApp(`/plugins?tab=internal&projectKey=${encodeURIComponent(ORDERS)}`);
    expect((await screen.findByTestId('u6-status-unknown-summary')).textContent).toBe(
      '확인 불가 8칸: 하니스 폴더 없음 8',
    );
    await rowOf('orders');
    expect(screen.getAllByTestId('u6-status-project').map((l) => l.textContent)).toEqual([
      'orders',
    ]);
    expect(screen.getByTestId('u6-status-project-filter').textContent).toBe('프로젝트: orders');
    expect(fake.gets).toContain(`/plugin-status?projectKey=${encodeURIComponent(ORDERS)}`);
  });
});
