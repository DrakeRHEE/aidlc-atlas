// U46 governance empty states (US12.1 AC12.1.1; BR461.1, BR462.1, BR463.2; S3, S5): the
// documents list (the screen still picks one of its two sentences), the in-house catalog and
// status, the AI-DLC folders and cards (one place), the AI-DLC adoption and its project table,
// and the versions tab draw the U22 kit inside their test ids. The two links that were there
// (source settings, "카탈로그로") stay links right under the kit, outside it (NFR3.464).
// Made-up governance answers (the U6 fake).
import { screen, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { apiGet, apiSend } from '../../../src/web/api/client.ts';
import { renderApp } from '../../u1-walking-skeleton/web/helpers/render.tsx';
import { makeU6Fake, ORDERS, u6Handlers, type FakeU6 } from '../../u6-governance/web/helpers.ts';

vi.mock('../../../src/web/api/client.ts', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../../src/web/api/client.ts')>();
  return { ...actual, apiGet: vi.fn(), apiSend: vi.fn() };
});

function install(f: FakeU6) {
  const handlers = u6Handlers(f);
  vi.mocked(apiGet).mockImplementation(handlers.apiGet as typeof apiGet);
  vi.mocked(apiSend).mockImplementation(handlers.apiSend as typeof apiSend);
}
beforeEach(() => install(makeU6Fake()));

// The lazy plugin-tab chunk's first transform can take a moment on a loaded runner (U16 way).
const FIRST_LOAD_MS = 15_000;

/** The kit inside a place's test id, once the lazy chunks are in. */
async function kitIn(testId: string) {
  const place = await screen.findByTestId(testId, {}, { timeout: FIRST_LOAD_MS });
  return within(place).findByTestId('empty-state', {}, { timeout: FIRST_LOAD_MS });
}

const titleOf = (kit: HTMLElement) => within(kit).getByTestId('empty-state-title').textContent;
const descriptionOf = (kit: HTMLElement) =>
  within(kit).getByTestId('empty-state-description').textContent;

describe('U46 governance empty states (AC12.1.1)', () => {
  it('draws the documents list without documents as the kit, both sentences kept', async () => {
    install({ ...makeU6Fake(), documents: [] });
    const all = renderApp('/documents');
    const kit = await kitIn('u6-documents-empty');
    expect(titleOf(kit)).toBe('등록된 사내 문서가 없습니다');
    expect(descriptionOf(kit)).toBe('문서를 DocumentKB에 등록하면 여기에 보입니다');
    all.unmount();
    renderApp(`/documents?spaceKey=${encodeURIComponent(`${ORDERS}/payments`)}`);
    expect(titleOf(await kitIn('u6-documents-empty'))).toBe(
      '이 스페이스에는 등록된 사내 문서가 없습니다',
    );
  });

  it('draws the empty in-house catalog and status as kits, the catalog link outside (S5)', async () => {
    install({ ...makeU6Fake(), catalog: [] });
    renderApp('/plugins?tab=internal');
    const catalog = await kitIn('u6-catalog-empty');
    expect(titleOf(catalog)).toBe('카탈로그에 등록된 플러그인이 없습니다');
    expect(descriptionOf(catalog)).toBe('사내 플러그인을 카탈로그에 등록하면 여기에 보입니다');
    const status = await kitIn('u6-status-empty');
    expect(descriptionOf(status)).toBe('사내 플러그인을 카탈로그에 등록하면 적용 현황이 보입니다');
    const link = screen.getByRole('link', { name: '카탈로그로' });
    expect(link.getAttribute('href')).toBe('/plugins?tab=internal');
    expect(link.closest('[data-testid="empty-state"]')).toBeNull();
    expect(link.closest('[data-testid="u6-status-empty"]')).not.toBeNull();
  });

  it('draws no plugin folder as the kit with the settings link right under it (S5)', async () => {
    install({ ...makeU6Fake(), aidlcCatalog: { folders: [], plugins: [] } });
    renderApp('/plugins');
    const kit = await kitIn('u6-aidlc-no-folders');
    expect(titleOf(kit)).toBe('등록된 플러그인 폴더가 없습니다');
    expect(descriptionOf(kit)).toBe('설정에서 플러그인 폴더를 더하면 여기에 보입니다');
    const link = screen.getByRole('link', { name: '출처 설정 →' });
    expect(link.getAttribute('href')).toBe('/settings');
    expect(link.closest('[data-testid="empty-state"]')).toBeNull();
  });

  it('draws a folder without plugins as the same place in the cards', async () => {
    install({
      ...makeU6Fake(),
      aidlcCatalog: {
        folders: [
          { sourceId: 'demo:plugins', label: 'demo-plugins', sample: true, pluginCount: 0 },
        ],
        plugins: [],
      },
    });
    renderApp('/plugins');
    const kit = await kitIn('u6-aidlc-no-plugins');
    expect(titleOf(kit)).toBe('등록된 플러그인 폴더가 없습니다');
    expect(descriptionOf(kit)).toBe('설정에서 플러그인 폴더를 더하면 여기에 보입니다');
  });

  it('draws no composed plugin on the adoption tab as the kit', async () => {
    install({ ...makeU6Fake(), aidlcEntries: [] });
    renderApp('/plugins?tab=status');
    const kit = await kitIn('u6-adoption-empty');
    expect(titleOf(kit)).toBe('합성된 플러그인 없음 — 샘플 모드에서 예시를 볼 수 있습니다');
    expect(descriptionOf(kit)).toBe('플러그인을 합성한 프로젝트가 생기면 도입 현황이 보입니다');
  });

  it('draws the adoption table without projects as the kit', async () => {
    install({ ...makeU6Fake(), aidlcRows: [] });
    renderApp('/plugins?tab=status');
    const kit = await kitIn('u6-status-no-projects');
    expect(titleOf(kit)).toBe('표시할 프로젝트가 없습니다');
    expect(descriptionOf(kit)).toBe('필터를 바꾸거나 기록을 더 읽으면 프로젝트가 보입니다');
  });

  it('draws the in-house status table without projects as the same place', async () => {
    install({ ...makeU6Fake(), rows: [] });
    renderApp('/plugins?tab=internal');
    const table = await screen.findByTestId(
      'u6-internal-status-table',
      {},
      { timeout: FIRST_LOAD_MS },
    );
    const kit = await within(table).findByTestId('empty-state', {}, { timeout: FIRST_LOAD_MS });
    expect(titleOf(kit)).toBe('표시할 프로젝트가 없습니다');
    expect(kit.closest('[data-testid="u6-status-no-projects"]')).not.toBeNull();
  });

  it('draws the versions tab without version groups as the kit inside u6-versions', async () => {
    install({ ...makeU6Fake(), groups: [] });
    renderApp('/plugins?tab=versions');
    const kit = await kitIn('u6-versions-empty');
    expect(titleOf(kit)).toBe('버전 정보를 가진 프로젝트가 없습니다');
    expect(descriptionOf(kit)).toBe('상태 파일에 프레임워크 버전이 적히면 여기에 보입니다');
    expect(kit.closest('[data-testid="u6-versions"]')).not.toBeNull();
  });
});
