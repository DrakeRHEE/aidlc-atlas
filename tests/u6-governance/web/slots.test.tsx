// The four C13 slots U6 fills (BR51.1, BR50.2, C19-1, C19-4; AC2.4.1's plugin part, AC4.3.2,
// NFR1.56, NFR10.8).
// U16 (FR9, BR127.2, BR128.4): the plugin cell now reads the kind=aidlc answer and writes
// '적용 n개 · <이름> <버전>' with '버전 다름(저작 x.y.z)' and '꺼짐 n개'; an unjudgeable project
// shows '확인 불가'. Same assertions, new values.
import { act, screen, waitFor, within } from '@testing-library/react';
import type { ReactElement } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ApiClientError, apiGet, apiSend } from '../../../src/web/api/client.ts';
import { loadRegistrations } from '../../../src/web/app-shell/registry.ts';
import { ShellProvider } from '../../../src/web/app-shell/shell-context.tsx';
import {
  IntentDocuments,
  IntentVersion,
} from '../../../src/web/u6-governance/slots/GovernanceSlots.tsx';
import { renderApp, renderWithCatalog } from '../../u1-walking-skeleton/web/helpers/render.tsx';
import { makeFake, project, type FakeU3 } from '../../u3-hierarchy-people/web/helpers.ts';
import {
  CHECKOUT,
  demoAidlcRows,
  INSIGHTS,
  makeU6Fake,
  ORDERS,
  u6Handlers,
  type FakeU6,
} from './helpers.ts';

vi.mock('../../../src/web/api/client.ts', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../../src/web/api/client.ts')>();
  return { ...actual, apiGet: vi.fn(), apiSend: vi.fn() };
});

let fake: FakeU6;
let u3: FakeU3;
function install(f: FakeU6) {
  fake = f;
  u3 = makeFake();
  u3.projects[ORDERS] = project();
  u3.projects[INSIGHTS] = project({
    projectKey: INSIGHTS,
    name: 'insights',
    orgKey: 'github.com/demo-data',
    orgName: 'demo-data',
    harnesses: ['unknown'],
  });
  const handlers = u6Handlers(f, u3);
  vi.mocked(apiGet).mockImplementation(handlers.apiGet as typeof apiGet);
  vi.mocked(apiSend).mockImplementation(handlers.apiSend as typeof apiSend);
}
beforeEach(() => install(makeU6Fake()));

const renderSlot = (ui: ReactElement) =>
  renderWithCatalog(
    <ShellProvider registrations={loadRegistrations()} lang="ko" onLangChange={() => undefined}>
      {ui}
    </ShellProvider>,
  );

describe('U6 slots', () => {
  it("shows '적용 1개 · prd-doc 0.1.0 …' for orders and '확인 불가' for insights (FR9)", async () => {
    renderApp(`/projects/${encodeURIComponent(ORDERS)}`);
    const value = await screen.findByTestId('u6-slot-plugins-value');
    await waitFor(() =>
      expect(value.textContent).toBe('적용 1개 · prd-doc 0.1.0 버전 다름(저작 0.2.0) · 꺼짐 1개'),
    );
    expect(value.getAttribute('href')).toBe(
      `/plugins?tab=status&projectKey=${encodeURIComponent(ORDERS)}`,
    );
  });

  it("never shows 0/0: an unjudgeable project shows '확인 불가' only", async () => {
    renderApp(`/projects/${encodeURIComponent(INSIGHTS)}`);
    expect((await screen.findByTestId('u6-slot-plugins-value')).textContent).toBe('확인 불가');
    expect(
      (await screen.findAllByTestId('u6-slot-version-badge')).map((b) => b.textContent),
    ).toEqual(['버전 정보 없음']);
  });

  it('says no plugin is composed, with a way to the plugin screen, when there is no column', async () => {
    install({
      ...makeU6Fake(),
      aidlcEntries: [],
      aidlcRows: demoAidlcRows().map((r) => ({ ...r, cells: [] })),
    });
    renderApp(`/projects/${encodeURIComponent(ORDERS)}`);
    expect((await screen.findByTestId('u6-slot-plugins-value')).textContent).toBe(
      '합성된 플러그인 없음 — 샘플 모드에서 예시를 볼 수 있습니다',
    );
    expect(
      within(screen.getByTestId('u6-slot-plugins')).getByRole('link').getAttribute('href'),
    ).toBe('/plugins');
  });

  it("shows the version badge '2.11.2 (Claude Code)' (C19-1)", async () => {
    renderApp(`/projects/${encodeURIComponent(ORDERS)}`);
    const badges = await screen.findAllByTestId('u6-slot-version-badge');
    expect(badges.map((b) => b.textContent)).toEqual(['2.11.2 (Claude Code)']);
    expect(screen.queryByTestId('u6-slot-version-older')).toBeNull();
  });

  it('shows the intent version as an estimate with its basis (C19-4)', async () => {
    renderSlot(<IntentVersion slotId="intent.detail.version" context={{ intentKey: CHECKOUT }} />);
    expect((await screen.findByTestId('u6-slot-intent-version-value')).textContent).toBe(
      '버전 2.11.2 (추정)',
    );
    expect(screen.getByTestId('u6-slot-intent-version-basis').textContent).toBe(
      '이력이 없어 현재 버전',
    );
    // U40 (BR402.5, SG-6): the version line is secondary-colour body text, not bold.
    const value = screen.getByTestId('u6-slot-intent-version-value');
    expect(value.tagName).not.toBe('STRONG');
    expect(value.className).toContain('color-text-body-secondary');
  });

  it('splits the documents into linked and whole-space groups (AC4.3.2, NFR10.8)', async () => {
    const view = renderSlot(
      <IntentDocuments slotId="intent.detail.documents" context={{ intentKey: CHECKOUT }} />,
    );
    const linked = await screen.findByTestId('u6-slot-linked-docs');
    expect(
      within(linked)
        .getAllByTestId('u6-slot-doc-title')
        .map((d) => d.textContent),
    ).toEqual(['결제 화면 가이드.md']);
    expect(
      within(screen.getByTestId('u6-slot-space-docs'))
        .getAllByTestId('u6-slot-doc-title')
        .map((d) => d.textContent),
    ).toEqual(['주문 용어집.pdf']);
    view.unmount();
    renderSlot(
      <IntentDocuments
        slotId="intent.detail.documents"
        context={{ intentKey: `${ORDERS}/default/260902-order-history-export` }}
      />,
    );
    expect((await screen.findByTestId('u6-slot-no-linked')).textContent).toBe(
      '이 인텐트에 연결된 문서가 없습니다',
    );
  });

  it('draws the screen before late slot answers, and a failure stays in its slot (NFR1.56)', async () => {
    install({ ...makeU6Fake(), hold: true });
    renderApp(`/projects/${encodeURIComponent(ORDERS)}`);
    expect(await screen.findByTestId('u6-slot-plugins')).toBeTruthy();
    expect(screen.getAllByText('orders').length).toBeGreaterThan(0);
    expect(screen.getAllByTestId('u6-slot-pending').length).toBeGreaterThanOrEqual(2);
    await act(async () => {
      for (const release of fake.held.splice(0)) release();
    });
    await waitFor(() =>
      expect(screen.getByTestId('u6-slot-plugins-value').textContent).toBe(
        '적용 1개 · prd-doc 0.1.0 버전 다름(저작 0.2.0) · 꺼짐 1개',
      ),
    );
    install({ ...makeU6Fake(), failGet: new ApiClientError('INTERNAL', 500, 'req-x') });
    renderSlot(<IntentVersion slotId="intent.detail.version" context={{ intentKey: CHECKOUT }} />);
    expect((await screen.findByTestId('u6-slot-failed')).textContent).toBe('불러오지 못함');
    // Only the slot shows the failure: no page-wide error notice.
    expect(screen.queryByText('데이터를 불러오지 못했습니다')).toBeNull();
  });
});
