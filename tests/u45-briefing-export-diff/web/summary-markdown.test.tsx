// U45 the report screen with the org briefing place (AC13.1.1, AC13.1.2; BR451.1, BR451.2, BR451.3,
// BR452.1, BR454.1; NFR1.452, NFR1.453, NFR6.451; performance-design.md PD-3): the place is the last
// part of the report area, the numbers show before the briefing answers, the Markdown export
// carries the section the place handed up - and asks the server nothing more - while the section
// is loading too; an empty period draws neither the area nor the place. The picture renderer is
// replaced (jsdom cannot draw a canvas). Made-up answers only.
import { act, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { BriefingState } from '../../../src/shared/contracts/index.ts';
import { apiGet } from '../../../src/web/api/client.ts';
import { renderReport } from '../../../src/web/u8-reports-analytics/export/render.ts';
import { renderApp } from '../../u1-walking-skeleton/web/helpers/render.tsx';
import { summaryOf } from '../../u8-reports-analytics/web/export-helpers.ts';
import {
  makeU8Fake,
  SAMPLE,
  u8Handlers,
  type FakeU8,
} from '../../u8-reports-analytics/web/helpers.ts';
import { envelope } from '../../u32-anomalies/web/helpers.tsx';
import { view } from '../../u33-briefing-thread/web/helpers.tsx';

vi.mock('../../../src/web/api/client.ts', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../../src/web/api/client.ts')>();
  return { ...actual, apiGet: vi.fn() };
});
vi.mock('../../../src/web/u8-reports-analytics/export/render.ts', () => ({
  renderReport: vi.fn(),
}));

let fake: FakeU8;
let briefing: () => Promise<BriefingState>;
const created: Blob[] = [];
beforeEach(() => {
  fake = makeU8Fake();
  const handlers = u8Handlers(fake);
  briefing = async () => ({
    scope: { kind: 'org', label: 'organization' },
    lang: 'ko',
    state: 'done',
    packHash: 'a'.repeat(64),
    sample: false,
    dataChanged: false,
    briefing: view({ anomalyNotes: [], nextDecisions: [] }),
  });
  vi.mocked(apiGet).mockImplementation((async (path: string, options?: never) =>
    path.startsWith('/briefings')
      ? envelope(await briefing())
      : handlers.apiGet(path, options)) as typeof apiGet);
  created.length = 0;
  URL.createObjectURL = vi.fn((blob: Blob) => {
    created.push(blob);
    return 'blob:test';
  });
  URL.revokeObjectURL = vi.fn();
});

const reportsUrl = `/reports?preset=custom&from=${SAMPLE.from}&to=${SAMPLE.to}`;
const exportTrigger = (): HTMLElement =>
  within(screen.getByTestId('u8-export')).getAllByRole('button')[0]!;
async function markdown(): Promise<string> {
  const count = created.length;
  await userEvent.click(exportTrigger());
  await userEvent.click(await screen.findByRole('menuitem', { name: 'Markdown' }));
  await waitFor(() => expect(created).toHaveLength(count + 1));
  return created.at(-1)!.text();
}

describe('U45 report screen with the org briefing place (BR451.1, BR454.1)', () => {
  it('puts the section last in the report area and exports it in Markdown without a new request', async () => {
    renderApp(reportsUrl);
    const area = await screen.findByTestId('u8-report-area');
    const section = await within(area).findByTestId('u11-report-briefing');
    await waitFor(() => expect(section.dataset.state).toBe('shown'));
    // The section is the area's last part, after the footnotes.
    const parts = [
      ...area.querySelectorAll('[data-testid="u8-footnotes"], [data-testid="u11-report-briefing"]'),
    ];
    expect(parts.map((p) => p.getAttribute('data-testid'))).toEqual([
      'u8-footnotes',
      'u11-report-briefing',
    ]);
    const before = vi.mocked(apiGet).mock.calls.length;
    const text = await markdown();
    expect(text).toContain('\n## 조직별\n');
    const tail = text.slice(text.indexOf('\n## 조직 브리핑\n'));
    expect(tail).toContain('- 요약: 요약 문장 12시간 (근거: f-1)\n');
    expect(tail).toContain('- 판정: 주의\n');
    expect(tail).toContain('- 안건 3: 안건 다 (근거: f-1)\n');
    expect(tail).toContain('- 버린 문장: 0개\n');
    expect(text.indexOf('## 조직 브리핑')).toBeGreaterThan(text.indexOf('## 조직별'));
    // BR63.2: the text export asks the server nothing more (the briefing neither).
    expect(vi.mocked(apiGet).mock.calls.length).toBe(before);
    expect(renderReport).not.toHaveBeenCalled();
  });

  it('shows the numbers before the briefing answers and exports its loading line meanwhile', async () => {
    let release: (s: BriefingState) => void = () => undefined;
    const waiting = new Promise<BriefingState>((resolve) => (release = resolve));
    briefing = () => waiting;
    renderApp(reportsUrl);
    const area = await screen.findByTestId('u8-report-area');
    expect(within(area).getByTestId('u8-card-completed-value').textContent).toBe('3');
    const section = await within(area).findByTestId('u11-report-briefing');
    expect(section.dataset.state).toBe('loading');
    const text = await markdown();
    expect(text).toContain('\n## 조직 브리핑\n\n- 조직 브리핑을 불러오는 중입니다\n');
    await act(async () =>
      release({
        scope: { kind: 'org', label: 'organization' },
        lang: 'ko',
        state: 'ready',
        packHash: 'a'.repeat(64),
        sample: false,
      }),
    );
    await waitFor(() => expect(section.dataset.state).toBe('none-yet'));
    expect(await markdown()).toContain(
      '- 조직 브리핑이 아직 없습니다 — 대시보드에서 만들 수 있습니다\n',
    );
  });

  it('draws no place and asks no briefing in an empty period', async () => {
    fake.summary = () => summaryOf([], { hasActivity: false });
    renderApp(reportsUrl);
    await screen.findByTestId('u8-empty');
    expect(screen.queryByTestId('u11-report-briefing')).toBeNull();
    expect(vi.mocked(apiGet).mock.calls.filter(([p]) => p.startsWith('/briefings'))).toEqual([]);
  });
});
