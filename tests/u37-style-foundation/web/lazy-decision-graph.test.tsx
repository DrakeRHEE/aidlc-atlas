// U37 lazy place of the decision graph (NFR8.372, NFR6, performance-design.md section 1,
// security-design.md SC-6): while the `decision-graph` chunk loads the place shows the U4
// loading text with its test id; the real chunk then draws the graph (its test ids); a failed
// chunk shows the U4 failure text with [다시 시도], which loads it again; the console gets the
// place's name and the error name only.
import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi, type MockInstance } from 'vitest';
import { apiGet, apiSend } from '../../../src/web/api/client.ts';
import {
  DecisionGraph,
  SMALL_TEXT_PX,
} from '../../../src/web/u4-decisions-time/graph/DecisionGraph.tsx';
import { LazyDecisionGraph } from '../../../src/web/u4-decisions-time/graph/LazyDecisionGraph.tsx';
import registration from '../../../src/web/u4-decisions-time/register.ts';
import { renderPart } from '../../u11-intent-detail/web/helpers.tsx';
import { makeFake } from '../../u3-hierarchy-people/web/helpers.ts';
import {
  CLONE_KIM,
  detailOf,
  fixture,
  makeU4Fake,
  timelineOf,
  u4Handlers,
} from '../../u4-decisions-time/web/helpers.ts';

vi.mock('../../../src/web/api/client.ts', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../../src/web/api/client.ts')>();
  return { ...actual, apiGet: vi.fn(), apiSend: vi.fn() };
});

const SECRET = 'U37-SECRET-SAMPLE';

let errorSpy: MockInstance;
beforeEach(() => {
  const handlers = u4Handlers(makeU4Fake(), makeFake());
  vi.mocked(apiGet).mockImplementation(handlers.apiGet as typeof apiGet);
  vi.mocked(apiSend).mockImplementation(handlers.apiSend as typeof apiSend);
  errorSpy = vi.spyOn(console, 'error').mockImplementation(() => undefined);
});
afterEach(() => {
  vi.restoreAllMocks();
});

async function detail() {
  const t = await timelineOf({ audit: { [CLONE_KIM]: fixture('ac-3-1-1.md') } });
  return detailOf(t);
}

describe('U37 LazyDecisionGraph', () => {
  it('is the registered intent.detail.graph slot (the graph itself is no longer in the entry)', () => {
    expect(registration.slots?.['intent.detail.graph']).toBe(LazyDecisionGraph);
    expect(registration.slots?.['intent.detail.graph']).not.toBe(DecisionGraph);
  });

  it('says it is loading with its test id, then the real chunk draws the graph', async () => {
    let finish!: () => void;
    const gate = new Promise<void>((resolve) => {
      finish = resolve;
    });
    const load = () => gate.then(() => ({ default: DecisionGraph }));
    renderPart(<LazyDecisionGraph load={load} />, await detail());
    const loading = await screen.findByTestId('u4-graph-loading');
    expect(loading.textContent).toBe('불러오는 중…');
    expect(screen.queryByTestId('u4-graph-lane')).toBeNull();
    finish();
    expect(await screen.findAllByTestId('u4-graph-lane')).toHaveLength(1);
    expect(screen.queryByTestId('u4-graph-loading')).toBeNull();
  });

  it('loads the default import() path to the same graph, with 12px axis and lane texts', async () => {
    renderPart(<LazyDecisionGraph />, await detail());
    expect(await screen.findByTestId('u4-graph-svg')).toBeTruthy();
    const lane = screen.getAllByTestId('u4-graph-lane');
    expect(lane).toHaveLength(1);
    // U37 (BR373.2, functional-spec.md 3.3): the axis and lane texts use the small step.
    expect(SMALL_TEXT_PX).toBe(12);
    const texts = [...lane[0]!.querySelectorAll('text')].map((t) => t.getAttribute('font-size'));
    expect(texts).toEqual(['12', '12']);
  });

  it.each<['ko' | 'en', string, string]>([
    ['ko', '불러오지 못함', '다시 시도'],
    ['en', 'Could not load', 'Retry'],
  ])(
    'shows the %s failure text and [retry] for a failed chunk; [retry] loads it again',
    async (lang, failed, retry) => {
      const user = userEvent.setup();
      const load = vi
        .fn<() => Promise<{ default: typeof DecisionGraph }>>()
        .mockRejectedValueOnce(new Error(SECRET))
        .mockResolvedValue({ default: DecisionGraph });
      renderPart(<LazyDecisionGraph load={load} />, await detail(), { lang });
      expect((await screen.findByTestId('u4-graph-failed')).textContent).toBe(failed);
      await user.click(screen.getByRole('button', { name: retry }));
      expect(await screen.findAllByTestId('u4-graph-lane')).toHaveLength(1);
      expect(load).toHaveBeenCalledTimes(2);
      expect(screen.queryByTestId('u4-graph-failed')).toBeNull();
    },
  );

  it('logs the place name and the error name only (SC-6)', async () => {
    const load = (): Promise<{ default: typeof DecisionGraph }> =>
      Promise.reject(new TypeError(SECRET));
    renderPart(<LazyDecisionGraph load={load} />, await detail());
    expect(await screen.findByTestId('u4-graph-failed')).toBeTruthy();
    const ours = errorSpy.mock.calls.filter((c) => c[0] === 'u4-graph-failed');
    expect(ours).toEqual([['u4-graph-failed', 'TypeError']]);
    expect(ours.flat().join(' ')).not.toContain(SECRET);
  });
});
