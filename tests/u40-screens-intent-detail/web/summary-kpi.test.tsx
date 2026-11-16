// U40 summary-tab KPI row (BR402.1-BR402.7; AC9.4.1-AC9.4.3; NFR1.402, NFR3.402, NFR6.401): six
// cells in the order elapsed · wait · cost · people's decisions · leverage · trace, their number
// set by the registrations (the same before and after the answers), every cell the metric frame
// with a two-line secondary place, participants as the decisions cell's line, the leverage and
// the scale line from ONE C40 request, each slot cell's loading / none / failure in the cell
// shape, the trace label as the tab link, the not-yet wording, and the focus moved to a cell's
// label after [다시 시도] only. Made-up answers only.
import { act, fireEvent, screen, waitFor, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ApiClientError, apiGet, apiSend } from '../../../src/web/api/client.ts';
import { loadRegistrations } from '../../../src/web/app-shell/registry.ts';
import { resetValueInsightsCache } from '../../../src/web/u10-value-insights/use-value-insights.ts';
import { SummaryTab } from '../../../src/web/u4-decisions-time/SummaryTab.tsx';
import { fetchTrace } from '../../../src/web/u9-traceability/api.ts';
import { renderPart } from '../../u11-intent-detail/web/helpers.tsx';
import { makeFake } from '../../u3-hierarchy-people/web/helpers.ts';
import {
  CLONE_KIM,
  detailOf,
  fixture,
  makeU4Fake,
  timelineOf,
} from '../../u4-decisions-time/web/helpers.ts';
import { ac331World } from '../../u5-cost/fixtures/cost-builder.ts';
import { makeU5Fake, u5Handlers } from '../../u5-cost/web/helpers.ts';
import { insights } from '../../u24-value-dashboard/fixtures.ts';
import {
  makeValueFake,
  valueHandlers,
  type FakeValue,
} from '../../u24-value-dashboard/web/helpers.tsx';
import { env, failure, view } from '../../u9-traceability/web/helpers.tsx';

vi.mock('../../../src/web/api/client.ts', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../../src/web/api/client.ts')>();
  return { ...actual, apiGet: vi.fn(), apiSend: vi.fn() };
});
vi.mock('../../../src/web/u9-traceability/api.ts', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../../src/web/u9-traceability/api.ts')>();
  return { ...actual, fetchTrace: vi.fn(), fetchTraceNodes: vi.fn(), fetchTraceList: vi.fn() };
});

let fake: FakeValue;
beforeEach(async () => {
  resetValueInsightsCache();
  fake = makeValueFake();
  const u3 = makeFake();
  const handlers = valueHandlers(
    fake,
    u3,
    u5Handlers(makeU5Fake(await ac331World()), u3, makeU4Fake()),
  );
  vi.mocked(apiGet).mockImplementation(handlers.apiGet as typeof apiGet);
  vi.mocked(apiSend).mockImplementation(handlers.apiSend as typeof apiSend);
  vi.mocked(fetchTrace).mockReset();
  vi.mocked(fetchTrace).mockResolvedValue(env(view()));
});

const LEVERAGE = { available: true, humanHours: 1.4, totalHours: 5.7, multiplier: 4.07 } as const;
const row = () => screen.getByTestId('u4-summary');
const cells = () => [...row().querySelectorAll<HTMLElement>('.atlas-metric')];
const labels = () => cells().map((c) => c.firstElementChild?.textContent);

async function draw(withLeverage = true) {
  const t = await timelineOf({ audit: { [CLONE_KIM]: fixture('ac-3-1-1.md') } });
  if (withLeverage)
    fake.intents[t.intentKey] = insights({ leverage: LEVERAGE, scale: { completedUnits: 7 } });
  const view = renderPart(<SummaryTab />, detailOf(t));
  return { t, view };
}

describe('KPI row cells (BR402.1, NFR1.402)', () => {
  it('draws six cells in order from the registrations, the same before and after the answers', async () => {
    await draw();
    // Right away, while every slot still loads.
    expect(labels()).toEqual(['경과 시간', '대기', '비용', '사람 결정', '지렛대', '추적']);
    await screen.findByTestId('u10-leverage');
    await screen.findByTestId('u9-summary-text');
    await waitFor(() => expect(screen.queryByTestId('u5-slot-intent-detail-pending')).toBeNull());
    expect(labels()).toEqual(['경과 시간', '대기', '비용', '사람 결정', '지렛대', '추적']);
  });

  it('draws only its own three cells when no unit fills the slot places', async () => {
    const t = await timelineOf({ audit: { [CLONE_KIM]: fixture('ac-3-1-1.md') } });
    const own = loadRegistrations().filter(
      (r) => !['u5-cost', 'u9-traceability', 'u10-value-insights'].includes(r.unit),
    );
    renderPart(<SummaryTab />, detailOf(t), { registrations: own });
    expect(labels()).toEqual(['경과 시간', '대기', '사람 결정']);
  });

  it('gives every cell the metric frame and a two-line secondary place', async () => {
    await draw();
    await screen.findByTestId('u10-leverage');
    expect(cells().every((c) => c.classList.contains('atlas-metric--metric'))).toBe(true);
    for (const cell of cells()) {
      const place = cell.querySelector<HTMLElement>('.atlas-metric__lines');
      expect(place?.style.getPropertyValue('--atlas-metric-lines')).toBe('2');
    }
  });

  it('writes elapsed and wait as numbers with the unit beside them, and the participants line', async () => {
    await draw();
    const elapsed = screen.getByTestId('u4-summary-value');
    expect(elapsed.textContent).toBe('4.1');
    expect(elapsed.nextElementSibling?.textContent?.trim()).toBe('h');
    expect(screen.getByTestId('u4-summary-wait').textContent).toBe('1.6');
    expect(screen.getByTestId('u4-summary-participants').textContent).toMatch(/^참여자 \d+명/);
  });
});

describe('leverage cell and scale line (BR402.3, BR402.7)', () => {
  it('draws the cell-shaped skeleton while loading, then the multiplier and hours from one request', async () => {
    const { t } = await draw();
    const place = await screen.findByTestId('u10-leverage-place');
    expect(within(place).getByText('지렛대')).toBeTruthy();
    expect((await screen.findByTestId('u10-leverage')).textContent).toBe('×4.1');
    expect(screen.getByTestId('u10-leverage-hours').textContent).toBe(
      '사람 1.4h → 5.7h (0.2일) 분량',
    );
    expect((await screen.findByTestId('u10-leverage-scale')).textContent).toBe('완료 단위 7');
    expect(fake.valueGets).toEqual([
      `/value/insights?intentKey=${encodeURIComponent(t.intentKey)}`,
    ]);
  });

  it('keeps the cell with "—" and "정보 없음" for an unknown intent (404)', async () => {
    await draw(false);
    expect((await screen.findByTestId('u10-leverage-none')).textContent).toBe('정보 없음');
    expect(screen.getByTestId('u10-leverage-place').textContent).toContain('—');
    expect(labels()).toHaveLength(6);
  });

  it('says a failure in the cell with [다시 시도], and moves the focus to its label after a retry', async () => {
    fake.failInsights = new ApiClientError('INTERNAL', 500, 'req-500');
    await draw();
    const retry = await screen.findByTestId('u10-leverage-retry');
    expect(screen.getByTestId('u10-leverage-failed').textContent).toBe(
      '이 부분을 불러오지 못했습니다.',
    );
    expect(screen.getByTestId('u10-leverage-place').contains(document.activeElement)).toBe(false);
    await act(async () => fireEvent.click(retry));
    expect((await screen.findByTestId('u10-leverage')).textContent).toBe('×4.1');
    await waitFor(() => expect(document.activeElement?.textContent).toBe('지렛대'));
  });
});

describe('trace cell (BR402.4, BR402.7, NFR3.402)', () => {
  it('makes the label the trace tab link and the number the top FR ratio', async () => {
    const { t } = await draw();
    const link = await screen.findByTestId('u9-summary-link');
    expect(link.textContent).toBe('추적');
    expect(link.getAttribute('href')).toBe(`/intents/${encodeURIComponent(t.intentKey)}?tab=trace`);
    expect(screen.getByTestId('u9-summary-top').textContent).toBe('2/3');
  });

  it('writes the not-yet line without the broken term', async () => {
    vi.mocked(fetchTrace).mockResolvedValue(env(view({ traceState: 'not-yet' })));
    await draw();
    expect((await screen.findByTestId('u9-summary-text')).textContent).toBe(
      '하위 FR 4/7 · NFR Met 3/6 · 아직 추적 전',
    );
  });

  it('keeps the cell with "—" and "추적 정보 없음" without trace records, no link', async () => {
    vi.mocked(fetchTrace).mockResolvedValue(env(view({ hasTrace: false, roots: [] })));
    await draw();
    expect((await screen.findByTestId('u9-summary-none')).textContent).toBe('추적 정보 없음');
    expect(screen.getByTestId('u9-summary-top').textContent).toBe('—');
    expect(screen.queryByTestId('u9-summary-link')).toBeNull();
  });

  it('moves the focus to the label only after [다시 시도], never on the first draw', async () => {
    vi.mocked(fetchTrace).mockRejectedValueOnce(failure());
    await draw();
    const retry = await screen.findByTestId('u9-summary-retry');
    expect(screen.getByTestId('u9-summary').contains(document.activeElement)).toBe(false);
    await act(async () => fireEvent.click(retry));
    expect(await screen.findByTestId('u9-summary-text')).toBeTruthy();
    await waitFor(() => expect(document.activeElement?.textContent).toBe('추적'));
  });
});
