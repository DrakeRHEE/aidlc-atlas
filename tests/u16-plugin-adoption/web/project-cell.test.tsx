// The project detail's plugin cell (FR9, BR127.2; AC9.1.1-AC9.1.3): '적용 n개 · <이름>
// <버전>' with '버전 다름(저작 x.y.z)' per plugin and '꺼짐 n개' after it, '확인 불가' alone for
// an unjudgeable project, a plugin whose authored version is not unique shown by name and
// version only (review m7), and the link into the 적용 현황 tab of that project.
import { screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { apiGet, apiSend } from '../../../src/web/api/client.ts';
import { U6_MESSAGES } from '../../../src/web/u6-governance/messages.ts';
import { renderApp } from '../../u1-walking-skeleton/web/helpers/render.tsx';
import { makeFake, project, type FakeU3 } from '../../u3-hierarchy-people/web/helpers.ts';
import {
  demoAidlcRows,
  INSIGHTS,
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

const value = async (): Promise<HTMLElement> => screen.findByTestId('u6-slot-plugins-value');

describe('U16 project plugin cell (FR9)', () => {
  it('writes the applied plugins, the version difference and the off count (AC9.1.1, AC9.1.2)', async () => {
    renderApp(`/projects/${encodeURIComponent(ORDERS)}`);
    const cell = await value();
    await waitFor(() =>
      expect(cell.textContent).toBe('적용 1개 · prd-doc 0.1.0 ⚠ 버전 다름(저작 0.2.0) · 꺼짐 1개'),
    );
    expect(cell.getAttribute('href')).toBe(
      `/plugins?tab=status&projectKey=${encodeURIComponent(ORDERS)}`,
    );
    // The cell asks the aidlc answer, not the in-house one.
    expect(fake.gets.some((g) => g.startsWith('/plugin-status?kind=aidlc'))).toBe(true);
  });

  it("writes '확인 불가' alone for a project no harness can judge (AC9.1.3)", async () => {
    renderApp(`/projects/${encodeURIComponent(INSIGHTS)}`);
    expect((await value()).textContent).toBe('확인 불가');
  });

  it('writes a plugin whose authored version is not unique by name and version only (m7)', async () => {
    install({
      ...makeU6Fake(),
      aidlcRows: demoAidlcRows().map((r) =>
        r.projectKey === ORDERS
          ? {
              ...r,
              adoption: {
                enabled: [
                  {
                    name: 'ghost-plugin',
                    version: '9.9.9',
                    versionMark: 'unknown',
                    authoredVersion: null,
                  },
                ],
                disabledCount: 0,
                unknown: false,
              },
            }
          : r,
      ),
    });
    renderApp(`/projects/${encodeURIComponent(ORDERS)}`);
    const cell = await value();
    await waitFor(() => expect(cell.textContent).toBe('적용 1개 · ghost-plugin 9.9.9'));
    expect(cell.textContent).not.toContain('버전 다름');
    expect(cell.textContent).not.toContain('저작 버전 모름');
  });

  it("writes '적용 0개' when only switched-off plugins are left", async () => {
    install({
      ...makeU6Fake(),
      aidlcRows: demoAidlcRows().map((r) =>
        r.projectKey === ORDERS
          ? { ...r, adoption: { enabled: [], disabledCount: 2, unknown: false } }
          : r,
      ),
    });
    renderApp(`/projects/${encodeURIComponent(ORDERS)}`);
    await waitFor(async () => expect((await value()).textContent).toBe('꺼짐 2개'));
  });

  it('has every new u6 message in Korean and English (NFR7.15)', () => {
    for (const key of [
      'u6.adoption.slotEnabled',
      'u6.adoption.slotDisabled',
      'u6.adoption.slotUnknown',
      'u6.adoption.versionDiff',
      'u6.adoption.empty',
      'u6.tab.aidlc',
      'u6.tab.internal',
      'u6.state.composed-disabled',
      'u6.unknownReason.record-unreadable',
    ]) {
      expect(U6_MESSAGES.ko[key], key).toBeTruthy();
      expect(U6_MESSAGES.en[key], key).toBeTruthy();
    }
  });
});
