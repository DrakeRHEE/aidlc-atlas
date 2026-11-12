// The plugin screen's four tabs (BR128.1, BR128.4; AC4.2.1-AC4.2.3, AC4.1.4-AC4.1.6,
// AC5.1.1-AC5.1.9, AC5.3.1-AC5.3.3, AC5.4.1, AC5.4.3): the tab frame and the old address
// values, the AI-DLC cards, the two-axis table with its type add-ons and empty state, the cell
// detail with the deciding record, and the absence of any install or compose control.
// The tab bodies load through a lazy chunk, so every first look waits with findBy* (the U19 way).
import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { apiGet, apiSend } from '../../../src/web/api/client.ts';
import { renderApp } from '../../u1-walking-skeleton/web/helpers/render.tsx';
import {
  demoAidlcCatalog,
  demoAidlcRows,
  makeU6Fake,
  ORDERS,
  u6Handlers,
  type FakeU6,
} from '../../u6-governance/web/helpers.ts';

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

// The lazy tab chunk's first transform can take a moment on a loaded runner (U19 precedent).
const FIRST_LOAD_MS = 15_000;

const rowOf = async (label: string): Promise<HTMLElement> => {
  const links = await screen.findAllByTestId('u6-status-project', {}, { timeout: FIRST_LOAD_MS });
  return links.find((l) => l.textContent === label)!.closest('tr')!;
};

describe('U16 plugin screen tabs (BR128.1)', () => {
  it('has four tabs with the AI-DLC catalog as the default', async () => {
    renderApp('/plugins');
    await screen.findByTestId('u6-aidlc-cards', {}, { timeout: FIRST_LOAD_MS });
    const tabs = screen.getAllByRole('tab').map((t) => t.textContent);
    expect(tabs).toEqual(['AI-DLC 플러그인', '적용 현황', '사내 도구', '버전']);
    expect(screen.getByRole('tab', { selected: true }).textContent).toBe('AI-DLC 플러그인');
  });

  it('maps the old ?tab=catalog link to the in-house tool tab and keeps ?tab=status', async () => {
    renderApp('/plugins?tab=catalog');
    await screen.findByTestId('u6-catalog-table', {}, { timeout: FIRST_LOAD_MS });
    expect(screen.getByRole('tab', { selected: true }).textContent).toBe('사내 도구');
    // The in-house adoption table moved here under its new selector (BR128.4).
    expect(await screen.findByTestId('u6-internal-status-table')).toBeTruthy();
    expect(screen.queryByTestId('u6-status-table')).toBeNull();
  });

  it('shows the AI-DLC table on ?tab=status, with the demo selector on it', async () => {
    renderApp('/plugins?tab=status');
    await rowOf('orders');
    expect(screen.getByRole('tab', { selected: true }).textContent).toBe('적용 현황');
    expect(screen.getByTestId('u6-status-table')).toBeTruthy();
    expect(screen.queryByTestId('u6-internal-status-table')).toBeNull();
  });

  it('moves between the tabs by click, keeping the tab in the address', async () => {
    const user = userEvent.setup();
    renderApp('/plugins');
    await screen.findByTestId('u6-aidlc-cards', {}, { timeout: FIRST_LOAD_MS });
    await user.click(screen.getByRole('tab', { name: '버전' }));
    await waitFor(() => expect(window.location.search).toBe('?tab=versions'));
    await user.click(screen.getByRole('tab', { name: 'AI-DLC 플러그인' }));
    await waitFor(() => expect(window.location.search).toBe(''));
  });
});

describe('U16 AI-DLC plugin cards (BR125.1, BR125.2)', () => {
  it('draws one card per manifest with its version, contributions and folder', async () => {
    renderApp('/plugins');
    const cards = await screen.findByTestId('u6-aidlc-cards', {}, { timeout: FIRST_LOAD_MS });
    const names = within(cards)
      .getAllByTestId('u6-aidlc-card-name')
      .map((n) => n.textContent);
    expect(names).toEqual(['design-handoff 0.1.0', 'prd-doc 0.2.0', 'review-kit 0.3.1']);
    const folders = within(cards)
      .getAllByTestId('u6-aidlc-card-folder')
      .map((f) => f.textContent);
    expect(folders).toContain('폴더 demo-plugins/prd-doc');
    expect(
      within(cards)
        .getAllByTestId('u6-aidlc-card-contribution')
        .map((b) => b.textContent),
    ).toEqual(['오버레이', '단계', '에이전트', '센서', '지식']);
    expect(screen.getByTestId('u6-aidlc-folders').textContent).toBe(
      '출처: 플러그인 폴더 1 (demo-plugins)',
    );
    expect(
      within(cards)
        .getAllByTestId('u6-aidlc-card-stages')
        .map((s) => s.textContent),
    ).toContain('더하는 단계: prd-doc-generate (operation)');
    expect(within(cards).getByTestId('u6-aidlc-card-overlays').textContent).toBe(
      '덧붙이는 핵심 단계: refined-mockups (inception)',
    );
  });

  it('lists a name offered by two folders twice, each with its own folder (BR125.1)', async () => {
    const catalog = demoAidlcCatalog();
    install({
      ...makeU6Fake(),
      aidlcCatalog: {
        folders: [
          ...catalog.folders,
          { sourceId: 'plugin-team', label: 'team-plugins', sample: false, pluginCount: 1 },
        ],
        plugins: [
          ...catalog.plugins,
          {
            ...catalog.plugins[1]!,
            version: '0.9.9',
            sourceLabel: 'team-plugins',
            folderName: 'prd-doc-fork',
            pluginDir: 'prd-doc',
          },
        ],
      },
    });
    renderApp('/plugins');
    const cards = await screen.findByTestId('u6-aidlc-cards', {}, { timeout: FIRST_LOAD_MS });
    const names = within(cards)
      .getAllByTestId('u6-aidlc-card-name')
      .map((n) => n.textContent);
    expect(names.filter((n) => n?.startsWith('prd-doc'))).toEqual([
      'prd-doc 0.2.0',
      'prd-doc 0.9.9 (폴더 prd-doc-fork)',
    ]);
  });

  it('says there is no plugin folder, with a way to the source settings (AC4.1.4)', async () => {
    install({ ...makeU6Fake(), aidlcCatalog: { folders: [], plugins: [] } });
    renderApp('/plugins');
    const empty = await screen.findByTestId('u6-aidlc-no-folders', {}, { timeout: FIRST_LOAD_MS });
    expect(empty.textContent).toContain('등록된 플러그인 폴더가 없습니다');
    expect(screen.getByTestId('u6-aidlc-to-settings').getAttribute('href')).toBe('/settings');
  });

  it('names an empty folder and shows the read-issue box with its cap (AC4.1.5, AC4.1.6)', async () => {
    install({
      ...makeU6Fake(),
      aidlcCatalog: {
        folders: [
          { sourceId: 'demo:plugins', label: 'demo-plugins', sample: true, pluginCount: 0 },
        ],
        plugins: [],
      },
      aidlcReadIssues: [
        { sourceLabel: 'demo-plugins', file: 'broken-plugin', reason: 'manifest-invalid-json' },
      ],
      aidlcReadIssuesTruncated: true,
    });
    renderApp('/plugins');
    const empty = await screen.findByTestId(
      'u6-aidlc-empty-folder',
      {},
      { timeout: FIRST_LOAD_MS },
    );
    expect(empty.textContent).toBe('demo-plugins에서 플러그인을 찾지 못했습니다');
    const box = screen.getByTestId('u6-aidlc-read-issues');
    expect(box.textContent).toContain('읽기 문제 1건');
    expect(box.textContent).toContain('demo-plugins: broken-plugin (manifest-invalid-json)');
    expect(screen.getByTestId('u6-aidlc-read-issues-more').textContent).toContain(
      '읽기 문제가 더 있습니다',
    );
  });
});

describe('U16 AI-DLC adoption table (BR126.4, BR128.1)', () => {
  it('writes both axes and the type add-on of every cell (AC5.1.1-AC5.1.6, AC5.3.1-AC5.3.3)', async () => {
    renderApp('/plugins?tab=status');
    const orders = await rowOf('orders');
    const cells = within(orders).getAllByTestId('u6-adoption-cell');
    expect(cells).toHaveLength(3);
    expect(within(cells[0]!).getByTestId('u6-adoption-state').textContent).toBe(
      '◐ 합성됨·꺼짐 0.1.0 (Claude Code)',
    );
    expect(within(cells[0]!).getByTestId('u6-adoption-type').textContent).toBe(
      'ⓘ 오버레이 효과는 기록에서 확인할 수 없음',
    );
    expect(within(cells[1]!).getByTestId('u6-adoption-state').textContent).toBe(
      '● 켜짐 0.1.0 (Claude Code)',
    );
    // U37 (BR375.3): the version difference's sign is the status-warning icon (no text).
    expect(within(cells[1]!).getByTestId('u6-adoption-version').textContent).toBe(
      ' 버전 다름(저작 0.2.0)',
    );
    expect(
      within(cells[1]!)
        .getByTestId('u6-adoption-version')
        .querySelector('[aria-hidden="true"] svg'),
    ).not.toBeNull();
    expect(within(cells[1]!).getByTestId('u6-adoption-type').textContent).toBe(
      '더한 단계: prd-doc-generate (operation)',
    );
    expect(within(cells[2]!).getByTestId('u6-adoption-state').textContent).toBe(
      '○ 미합성 (Claude Code)',
    );
    expect(within(cells[2]!).getByTestId('u6-adoption-type').textContent).toBe(
      'ⓘ 효과는 기록에서 확인할 수 없음',
    );
    // The symbol is decoration; the words carry the state (NFR3.2).
    const badge = within(cells[1]!).getAllByTestId('adoption-badge')[0]!;
    expect(badge.querySelector('[aria-hidden="true"]')?.textContent).toBe('●');
    expect(within(badge).getByTestId('adoption-badge-text').textContent).toContain('켜짐');
  });

  it('writes an unjudgeable project as 확인 불가 with its reason (AC5.1.1)', async () => {
    renderApp('/plugins?tab=status');
    const insights = await rowOf('insights');
    const state = within(insights).getAllByTestId('u6-adoption-state')[0]!;
    expect(state.textContent).toBe('? 확인 불가 — 하니스 폴더가 없습니다 (하니스 모름)');
    expect(within(insights).queryAllByTestId('u6-adoption-version')).toEqual([]);
    expect(within(insights).queryAllByTestId('u6-adoption-type')).toEqual([]);
    expect(screen.getByTestId('u6-status-unknown-summary').textContent).toBe(
      '확인 불가 8칸: 하니스 폴더 없음 8',
    );
  });

  it("draws '—' where the project has no cell at all (AC5.1.7)", async () => {
    install({
      ...makeU6Fake(),
      aidlcRows: demoAidlcRows().map((r) =>
        r.projectKey === ORDERS ? { ...r, cells: [[], ...r.cells.slice(1)] } : r,
      ),
    });
    renderApp('/plugins?tab=status');
    const orders = await rowOf('orders');
    expect(within(orders).getByTestId('u6-adoption-no-cell').textContent).toBe('—');
  });

  it('opens a cell to the deciding record (interaction-spec evidence)', async () => {
    const user = userEvent.setup();
    renderApp('/plugins?tab=status');
    const orders = await rowOf('orders');
    const cell = within(orders).getAllByTestId('u6-adoption-cell')[1]!;
    await user.click(within(cell).getByRole('button'));
    expect((await within(cell).findByTestId('u6-adoption-evidence')).textContent).toBe(
      'harness.json에 plugins 키가 없어 합성된 전부가 켜짐입니다',
    );
    await waitFor(() =>
      expect(fake.gets.some((g) => g.startsWith('/plugin-status/cell?kind=aidlc'))).toBe(true),
    );
  });

  it('says so when no plugin is composed anywhere (AC5.1.9)', async () => {
    install({ ...makeU6Fake(), aidlcEntries: [], aidlcRows: demoAidlcRows() });
    renderApp('/plugins?tab=status');
    const empty = await screen.findByTestId('u6-adoption-empty', {}, { timeout: FIRST_LOAD_MS });
    expect(empty.textContent).toContain('합성된 플러그인 없음');
  });

  it('has no install, compose or enable control and never says 설치됨 (AC5.4.1, AC5.4.3)', async () => {
    renderApp('/plugins?tab=status');
    await rowOf('orders');
    const page = screen.getByTestId('u6-plugins-page');
    const words = within(page)
      .queryAllByRole('button')
      .map((b) => b.textContent ?? '');
    expect(words.filter((w) => /설치|합성하기|켜기|끄기|install|compose|enable/i.test(w))).toEqual(
      [],
    );
    expect(page.textContent).not.toContain('설치됨');
    expect(page.textContent).not.toContain('해당 없음');
  });
});
