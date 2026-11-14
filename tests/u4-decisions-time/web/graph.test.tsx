// Participant graph (BR29, AC2.12.1-AC2.12.4, AC2.13.1-AC2.13.5, NFR7.9, NFR2.25).
// Rendered without the shell provider, so the U46 empty place stays on its error-boundary line
// (today's sentence); the kit itself is checked inside the shell in tests/u46-empty-states.
import { fireEvent, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import type { DecisionEvent } from '../../../src/shared/contracts/index.ts';
import {
  DetailContext,
  type DetailData,
} from '../../../src/web/u4-decisions-time/detail-context.tsx';
import { DecisionGraph } from '../../../src/web/u4-decisions-time/graph/DecisionGraph.tsx';
import { renderWithCatalog } from '../../u1-walking-skeleton/web/helpers/render.tsx';
import { at, event } from '../fixtures/time-inputs.ts';
import { CLONE_KIM, CLONE_PARK, CLONE_UNKNOWN, detailOf, fixture, timelineOf } from './helpers.ts';

function renderGraph(data: DetailData) {
  return renderWithCatalog(
    <DetailContext.Provider value={data}>
      <DecisionGraph />
    </DetailContext.Provider>,
  );
}

const points = () => screen.getAllByTestId('u4-graph-point');

describe('participant graph', () => {
  it('draws every point with its letter and shape, not colour alone (AC2.12.2)', async () => {
    const t = await timelineOf({
      audit: {
        [CLONE_KIM]: fixture('per-question-summary.md'),
        [CLONE_PARK]: fixture('dispositions.md'),
      },
    });
    // U11 (BR86.1): points this close now form clusters, so each point is drawn on its own to
    // read its letter and shape (same points, same three checks).
    const shapes = new Map<string | null, string | null>();
    let firstD: string | null = null;
    for (const e of t.events.filter((x) => x.letter !== null)) {
      const { unmount } = renderGraph(detailOf(t, { events: [e] }));
      const [p] = points();
      shapes.set(p!.getAttribute('data-letter'), p!.getAttribute('data-shape'));
      if (e.letter === 'D' && firstD === null) firstD = p!.textContent;
      unmount();
    }
    expect(firstD).toBe('D 5');
    renderGraph(detailOf(t));
    expect(Object.fromEntries(shapes)).toEqual({
      a: 'small-circle',
      R: 'square',
      RV: 'hexagon',
      A: 'circle',
      D: 'diamond',
    });
    // The answer holding markup is a text child of the SVG, never an element.
    expect(document.querySelector('svg script')).toBeNull();
  });

  it("labels the lane '경과 2.1h (대기 0.9h)' with a solid and a dotted line (AC2.12.1)", async () => {
    const t = await timelineOf({ audit: { [CLONE_KIM]: fixture('ac-2-12-1.md') } });
    renderGraph(detailOf(t));
    const lanes = screen.getAllByTestId('u4-graph-lane');
    expect(lanes).toHaveLength(1);
    expect(within(lanes[0]!).getByTestId('u4-graph-lane-summary').textContent).toBe(
      '경과 2.1h (대기 0.9h)',
    );
    expect(lanes[0]!.textContent).toContain('Kim Minji (매핑표)');
    expect(screen.getAllByTestId('u4-graph-segment-work')).toHaveLength(1);
    expect(
      screen.getAllByTestId('u4-graph-segment-wait')[0]!.getAttribute('stroke-dasharray'),
    ).toBe('6 4');
  });

  it('opens a point with Tab and Enter, closes with Esc, and opens it in the feed (AC2.13.1)', async () => {
    const user = userEvent.setup();
    const t = await timelineOf({ audit: { [CLONE_KIM]: fixture('ac-2-12-1.md') } });
    const openEvent = vi.fn();
    renderGraph(detailOf(t, { openEvent }));
    await user.tab(); // the view switch
    while (document.activeElement?.getAttribute('data-testid') !== 'u4-graph-point')
      await user.tab();
    const first = document.activeElement as HTMLElement;
    expect(first.getAttribute('aria-label')).toContain('Kim Minji');
    await user.keyboard('{Enter}');
    const detail = screen.getByTestId('u4-graph-detail');
    expect(detail.textContent).toContain('intent-capture');
    await user.keyboard('{Escape}');
    expect(screen.queryByTestId('u4-graph-detail')).toBeNull();
    expect(document.activeElement).toBe(first);
    fireEvent.click(first);
    await user.click(screen.getByTestId('u4-graph-open-in-feed'));
    expect(openEvent).toHaveBeenCalledWith(t.events.find((e) => e.letter === 'a')!.eventId);
  });

  it("folds the 9th person on into 'others N' and opens them in place (AC2.13.2)", async () => {
    const t = await timelineOf({ audit: { [CLONE_KIM]: fixture('ac-2-12-1.md') } });
    const many: DecisionEvent[] = Array.from({ length: 10 }, (_, n) =>
      event({
        eventId: `m${n}`,
        intentKey: t.intentKey,
        occurredAt: at(`1${n}:00`),
        personKey: `p-${n}`,
        personId: `p-${n}`,
        displayName: `Person ${n}`,
        stageRunId: null,
      }),
    );
    renderGraph(detailOf(t, { events: many, segments: [] }));
    expect(screen.getAllByTestId('u4-graph-lane')).toHaveLength(9);
    expect(screen.getByTestId('u4-graph-svg').textContent).toContain('기타 2명');
    fireEvent.click(screen.getByTestId('u4-graph-others-toggle'));
    expect(screen.getAllByTestId('u4-graph-lane')).toHaveLength(10);
  });

  it('collects unresolved deciders in one lane that links to the people mapping table (AC2.13.3)', async () => {
    const t = await timelineOf({
      audit: {
        [CLONE_KIM]: fixture('ac-2-12-1.md'),
        [CLONE_UNKNOWN]: fixture('written-answer.md'),
      },
    });
    renderGraph(detailOf(t));
    const kinds = screen
      .getAllByTestId('u4-graph-lane')
      .map((l) => l.getAttribute('data-lane-kind'));
    expect(kinds).toEqual(['human', 'unresolved']);
    const link = screen.getByTestId('u4-graph-unresolved-link');
    expect(link.getAttribute('href')).toBe('/people');
  });

  it('lists the same points in the table view (AC2.13.4)', async () => {
    const t = await timelineOf({
      audit: {
        [CLONE_KIM]: fixture('per-question-summary.md'),
        [CLONE_PARK]: fixture('ac-2-12-1.md'),
      },
    });
    renderGraph(detailOf(t));
    // U11 (BR86.1, BR86.6): the drawn points plus the points inside the clusters.
    const count =
      points().length +
      screen
        .queryAllByTestId('u4-graph-cluster')
        .reduce((n, c) => n + Number(c.getAttribute('data-count')), 0);
    fireEvent.click(screen.getByText('표로 보기'));
    const table = screen.getByTestId('u4-graph-table');
    expect(within(table).getAllByRole('row')).toHaveLength(count + 1);
    expect(table.textContent).toContain('Park Seoyeon (매핑표)');
  });

  it('draws one lane for one participant and says so when nothing was decided (AC2.13.5)', async () => {
    const t = await timelineOf({ audit: { [CLONE_KIM]: fixture('ac-3-1-1.md') } });
    const { unmount } = renderGraph(detailOf(t));
    expect(screen.getAllByTestId('u4-graph-lane')).toHaveLength(1);
    unmount();
    renderGraph(detailOf(t, { events: [], segments: [] }));
    // U11 (BR86.6): the empty graph's new words.
    expect(screen.getByTestId('u4-graph-empty').textContent).toBe(
      '이 인텐트에는 의사결정 기록이 없습니다',
    );
  });
});
