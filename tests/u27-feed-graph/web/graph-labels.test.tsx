// U27 graph stage-label layer (BR252.1-BR252.4, NFR1.272, NFR3.271, NFR8.271; AC8.1.1, AC8.1.2):
// one role=group with a role=button hit area per boundary named by the stage (the role=img
// boundaries and their native <title> are retired), a crowded label hidden while the shown ones
// keep the whole name, one roving Tab stop moved by ←→ (zoom keys left alone), hover and focus
// opening the name as a tooltip that Esc closes, the language feeding the visibility, and a
// range change closing the tooltip and moving a roving label that left the range to the first.
// Made-up runs and events.
import { act, fireEvent, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { DecisionEvent, StageRun } from '../../../src/shared/contracts/index.ts';
import { apiGet, apiSend } from '../../../src/web/api/client.ts';
import { DecisionGraph } from '../../../src/web/u4-decisions-time/graph/DecisionGraph.tsx';
import { labelVisibility } from '../../../src/web/u4-decisions-time/graph/label-visibility.ts';
import { renderPart } from '../../u11-intent-detail/web/helpers.tsx';
import { makeFake } from '../../u3-hierarchy-people/web/helpers.ts';
import { at, event, run } from '../../u4-decisions-time/fixtures/time-inputs.ts';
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

beforeEach(() => {
  const handlers = u4Handlers(makeU4Fake(), makeFake());
  vi.mocked(apiGet).mockImplementation(handlers.apiGet as typeof apiGet);
  vi.mocked(apiSend).mockImplementation(handlers.apiSend as typeof apiSend);
});

/** 29 characters: about 209 drawing units, so it covers the next boundary but not the third. */
const LONG = 'requirements-analysis-made-up';
const EVENTS: DecisionEvent[] = ['10:00', '12:00', '14:00', '16:00', '18:00'].map((hhmm, i) =>
  event({ eventId: `e${i}`, occurredAt: at(hhmm) }),
);
/** Two boundaries 5 minutes apart (crowded), then three far apart. */
const RUNS: StageRun[] = [
  run({ stageRunId: 'r1', stage: LONG, startedAt: at('10:00') }),
  run({ stageRunId: 'r2', stage: 'user-stories', startedAt: '2026-05-06T10:05:00.000Z' }),
  run({ stageRunId: 'r3', stage: 'domain-design', startedAt: at('13:00') }),
  run({ stageRunId: 'r4', stage: '', startedAt: at('15:00') }),
  run({ stageRunId: 'r5', stage: 'code-generation', startedAt: at('17:30') }),
];

async function renderGraph(lang: 'ko' | 'en' = 'ko') {
  const t = await timelineOf({ audit: { [CLONE_KIM]: fixture('ac-3-1-1.md') } });
  // The clock stops at 19:00 so the drawn range is this one day.
  const data = detailOf(t, {
    events: EVENTS,
    segments: [],
    runs: RUNS,
    now: Date.parse(at('19:00')),
  });
  return renderPart(<DecisionGraph />, data, { lang });
}

const labels = () => screen.getAllByTestId('u4-graph-boundary');
const names = () => labels().map((l) => l.getAttribute('aria-label'));
const tooltip = () => screen.queryByTestId('u4-graph-label-tooltip');
const stop = () => labels().filter((l) => l.tabIndex === 0);

describe('graph stage-label layer (BR252)', () => {
  it('puts one group of button hit areas named by the stage, without role=img or <title>', async () => {
    await renderGraph();
    const group = screen.getByTestId('u4-graph-labels');
    expect(group.getAttribute('role')).toBe('group');
    expect(group.getAttribute('aria-label')).toBe('단계 라벨, 좌우 화살표로 이동');
    expect(labels()).toHaveLength(5);
    expect(labels().every((l) => l.getAttribute('role') === 'button')).toBe(true);
    expect(names()).toEqual([
      LONG,
      'user-stories',
      'domain-design',
      '(단계 없음)',
      'code-generation',
    ]);
    const svg = screen.getByTestId('u4-graph-svg');
    // U40 (NFR3.406): the axis ticks carry their whole time as <title>; the label layer none.
    expect(group.querySelectorAll('title')).toHaveLength(0);
    expect(svg.querySelectorAll('[role="img"]')).toHaveLength(0);
  });

  it('hides the crowded label and shows the others whole, never cut with … (AC8.1.1)', async () => {
    await renderGraph();
    const shown = labels().map((l) => l.getAttribute('data-visible'));
    expect(shown).toEqual(['true', 'false', 'true', 'true', 'true']);
    expect(labels()[0]!.querySelector('text')?.textContent).toBe(LONG);
    expect(labels()[1]!.querySelector('text')).toBeNull();
    // The hidden label keeps its dotted line and a hit area.
    expect(labels()[1]!.querySelector('rect')).not.toBeNull();
    expect(screen.getByTestId('u4-graph-svg').textContent).not.toContain('…');
  });

  it('keeps one Tab stop moved by ← → over shown and hidden labels, leaving zoom keys alone', async () => {
    await renderGraph();
    expect(stop()).toEqual([labels()[0]]);
    act(() => labels()[0]!.focus());
    fireEvent.keyDown(labels()[0]!, { key: 'ArrowRight' });
    expect(document.activeElement).toBe(labels()[1]);
    expect(stop()).toEqual([labels()[1]]);
    fireEvent.keyDown(labels()[1]!, { key: 'ArrowLeft' });
    fireEvent.keyDown(labels()[0]!, { key: 'ArrowLeft' });
    expect(document.activeElement).toBe(labels()[0]);
    const range = screen.getByTestId('u4-graph-range').textContent;
    fireEvent.keyDown(labels()[0]!, { key: '+' });
    expect(screen.getByTestId('u4-graph-range').textContent).toBe(range);
  });

  it('opens the whole name as a tooltip on focus and hover, Esc closes it (AC8.1.2)', async () => {
    await renderGraph();
    act(() => labels()[1]!.focus());
    expect(tooltip()?.textContent).toBe('user-stories');
    expect(tooltip()?.getAttribute('role')).toBe('tooltip');
    expect(labels()[1]!.getAttribute('aria-describedby')).toBe(tooltip()?.id);
    fireEvent.keyDown(labels()[1]!, { key: 'Escape' });
    expect(tooltip()).toBeNull();
    fireEvent.keyDown(labels()[1]!, { key: 'Enter' });
    expect(tooltip()?.textContent).toBe('user-stories');
    act(() => labels()[1]!.blur());
    fireEvent.mouseEnter(labels()[4]!);
    expect(tooltip()?.textContent).toBe('code-generation');
    expect(tooltip()?.className).toContain('u4-gantt-tooltip-end');
    fireEvent.mouseLeave(labels()[4]!);
    expect(tooltip()).toBeNull();
  });

  it('works the visibility out from the names of the language (NFR8.271)', async () => {
    const xs = () =>
      // U40 (BR404.2): the boundaries are the short ticks of the label row now.
      screen.getAllByTestId('u4-graph-boundary-tick').map((l) => Number(l.getAttribute('x1')));
    const { unmount } = await renderGraph('ko');
    expect(labels().map((l) => l.getAttribute('data-visible') === 'true')).toEqual(
      labelVisibility(xs(), names() as string[]),
    );
    unmount();
    await renderGraph('en');
    expect(screen.getByTestId('u4-graph-labels').getAttribute('aria-label')).toBe(
      'Stage labels, move with the left and right arrow keys',
    );
    expect(names()[3]).toBe('(no stage)');
    expect(labels().map((l) => l.getAttribute('data-visible') === 'true')).toEqual(
      labelVisibility(xs(), names() as string[]),
    );
  });

  it('gives the tooltip back to the focused label after hovering another one (review R-01)', async () => {
    await renderGraph();
    act(() => labels()[1]!.focus());
    expect(tooltip()?.textContent).toBe('user-stories');
    fireEvent.mouseEnter(labels()[4]!);
    expect(tooltip()?.textContent).toBe('code-generation');
    fireEvent.mouseLeave(labels()[4]!);
    expect(tooltip()?.textContent).toBe('user-stories');
    expect(labels()[1]!.getAttribute('aria-describedby')).toBe(tooltip()?.id);
  });

  it('closes the tooltip on a range change and moves a roving label that left the range to the first (BR252.4)', async () => {
    await renderGraph();
    act(() => labels()[4]!.focus());
    expect(tooltip()?.textContent).toBe('code-generation');
    fireEvent.click(screen.getByTestId('u4-graph-zoom-in'));
    expect(tooltip()).toBeNull();
    expect(names()).not.toContain('code-generation');
    expect(stop()).toEqual([labels()[0]]);
  });
});
