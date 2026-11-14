// Versions tab and the document screen (C19-2, C19-3; BR48.3, BR50.3; AC4.3.1, AC4.3.3).
import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { apiGet, apiSend } from '../../../src/web/api/client.ts';
import { renderApp } from '../../u1-walking-skeleton/web/helpers/render.tsx';
import { CHECKOUT, doc, makeU6Fake, ORDERS, u6Handlers, type FakeU6 } from './helpers.ts';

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

const headerOf = (group: HTMLElement): string =>
  within(group).getAllByRole('button')[0]?.textContent ?? '';

// The tab bodies load through a lazy chunk (U16), so a first look allows for its cold
// on-demand transform on a loaded runner (the U19 way).
const FIRST_LOAD_MS = 15_000;

describe('U6 versions tab', () => {
  it("lists '버전 · 하니스 · 프로젝트 수' rows that open to their projects (C19-3)", async () => {
    const user = userEvent.setup();
    renderApp('/plugins?tab=versions');
    const groups = await screen.findAllByTestId('u6-version-group', {}, { timeout: FIRST_LOAD_MS });
    expect(groups.map(headerOf)).toEqual([
      '2.11.2 · Claude Code · 1',
      '버전 정보 없음 · 하니스 모름 · 2',
    ]);
    await user.click(within(groups[1]!).getAllByRole('button')[0]!);
    await waitFor(() => expect(within(groups[1]!).getByText('insights')).toBeTruthy());
    expect(within(groups[1]!).getByText('sandbox')).toBeTruthy();
  });

  it("marks a version lower than the harness's newest (C19-2)", async () => {
    const base = makeU6Fake();
    install({
      ...base,
      groups: [
        base.groups[0]!,
        {
          harness: 'claude',
          frameworkVersion: '2.10.4',
          projectCount: 1,
          projectKeys: ['github.com/demo-x/mobile'],
          projects: [
            {
              projectKey: 'github.com/demo-x/mobile',
              label: 'mobile',
              orgName: 'demo-x',
              isOlder: true,
            },
          ],
          isOlder: true,
          newestVersion: '2.11.2',
        },
      ],
    });
    const user = userEvent.setup();
    renderApp('/plugins?tab=versions');
    const groups = await screen.findAllByTestId('u6-version-group', {}, { timeout: FIRST_LOAD_MS });
    expect(headerOf(groups[1]!)).toBe('2.10.4 · Claude Code · 1 — 최신보다 낮음 (최신 2.11.2)');
    await user.click(within(groups[1]!).getAllByRole('button')[0]!);
    expect((await within(groups[1]!).findByTestId('u6-version-older')).textContent).toBe(
      '최신보다 낮음 (최신 2.11.2)',
    );
  });
});

describe('U6 document screen', () => {
  it('lists the documents of a space with their linked intents (AC4.3.1)', async () => {
    renderApp(`/documents?spaceKey=${encodeURIComponent(`${ORDERS}/default`)}`);
    const table = await screen.findByTestId('u6-documents-table');
    await waitFor(() => expect(within(table).getAllByTestId('u6-doc-title')).toHaveLength(2));
    expect(
      within(table)
        .getAllByTestId('u6-doc-title')
        .map((t) => t.textContent),
    ).toEqual(['결제 화면 가이드.md', '주문 용어집.pdf']);
    const link = within(table).getByTestId('u6-doc-intent');
    expect(link.textContent).toBe('checkout-redesign');
    expect(link.getAttribute('href')).toBe(`/intents/${encodeURIComponent(CHECKOUT)}`);
    expect(within(table).getByText('스페이스 전체')).toBeTruthy();
    // Two rows, plus the chosen space shown in the filter (kept from the address).
    expect(within(table).getAllByText('default (orders)').length).toBe(3);
    expect(fake.gets).toContain(`/documents?spaceKey=${encodeURIComponent(`${ORDERS}/default`)}`);
  });

  it('keeps the space filter in the address and counts links not found', async () => {
    install({
      ...makeU6Fake(),
      documents: [doc('d-x', 'old.md', { scope: 'intents', unresolvedLinks: 2 })],
    });
    renderApp('/documents');
    expect((await screen.findByTestId('u6-doc-unresolved')).textContent).toBe('찾지 못한 연결 2건');
    expect(fake.gets).toContain('/documents');
    const select = within(screen.getByTestId('u6-documents-space')).getByRole('button');
    expect(select.textContent).toContain('모든 스페이스');
  });

  it('says a space has no documents (AC4.3.3)', async () => {
    renderApp(`/documents?spaceKey=${encodeURIComponent(`${ORDERS}/payments`)}`);
    // U46 (BR461.1): the sentence is the empty-state kit's title now.
    const empty = await screen.findByTestId('u6-documents-empty');
    expect((await within(empty).findByTestId('empty-state-title')).textContent).toBe(
      '이 스페이스에는 등록된 사내 문서가 없습니다',
    );
  });
});
