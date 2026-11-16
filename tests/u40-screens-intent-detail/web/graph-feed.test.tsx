// U40 decision tab (BR404.1-BR404.5; AC9.6.1-AC9.6.4; NFR3.405, NFR3.406): the graph has no
// full-height dotted line - a stage boundary is a short tick on the label row - and three middle
// axis ticks with the whole time as their title; [표로 보기] is the U38 toggle over the shown
// view; the feed row header is badge -> person -> stage -> time with no bold text; a folded run
// shows its count as a neutral tinted chip with the caret icon. Made-up runs and events.
import { fireEvent, screen, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { DecisionEvent, StageRun } from '../../../src/shared/contracts/index.ts';
import { apiGet, apiSend } from '../../../src/web/api/client.ts';
import { formatDateTime } from '../../../src/web/app-shell/visual/index.ts';
import { DecisionFeed } from '../../../src/web/u4-decisions-time/feed/DecisionFeed.tsx';
import { DecisionGraph } from '../../../src/web/u4-decisions-time/graph/DecisionGraph.tsx';
import { LABEL_WIDTH, RIGHT_PAD } from '../../../src/web/u4-decisions-time/graph/layout.ts';
import { renderPart } from '../../u11-intent-detail/web/helpers.tsx';
import { makeFake } from '../../u3-hierarchy-people/web/helpers.ts';
import { approval, at, event, run } from '../../u4-decisions-time/fixtures/time-inputs.ts';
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

const ZONE = Intl.DateTimeFormat().resolvedOptions().timeZone;
const EVENTS: DecisionEvent[] = ['10:00', '12:00', '14:00', '16:00'].map((hhmm, i) =>
  event({ eventId: `e${i}`, occurredAt: at(hhmm) }),
);
const RUNS: StageRun[] = [
  run({ stageRunId: 'r1', stage: 'requirements-analysis', startedAt: at('10:00') }),
  run({ stageRunId: 'r2', stage: 'user-stories', startedAt: at('13:00') }),
  run({ stageRunId: 'r3', stage: 'code-generation', startedAt: at('16:00') }),
];

async function renderGraph(events = EVENTS) {
  const t = await timelineOf({ audit: { [CLONE_KIM]: fixture('ac-3-1-1.md') } });
  const data = detailOf(t, { events, segments: [], runs: RUNS, now: Date.parse(at('18:00')) });
  return renderPart(<DecisionGraph />, data);
}

describe('decision graph axis and boundaries (BR404.1, BR404.2)', () => {
  it('draws no full-height dotted line: each boundary is a short tick on the label row', async () => {
    await renderGraph();
    const svg = screen.getByTestId('u4-graph-svg');
    expect(svg.querySelectorAll('line[stroke-dasharray="3 3"]')).toHaveLength(0);
    const ticks = screen.getAllByTestId('u4-graph-boundary-tick');
    expect(ticks).toHaveLength(3);
    expect(ticks.every((l) => l.getAttribute('y1') === '12' && l.getAttribute('y2') === '20')).toBe(
      true,
    );
    expect(ticks.every((l) => l.getAttribute('stroke') === 'var(--atlas-g-neutral)')).toBe(true);
  });

  it('draws three middle axis ticks, never at the name column or the right end', async () => {
    await renderGraph();
    const ticks = screen.getAllByTestId('u4-graph-tick');
    expect(ticks).toHaveLength(3);
    const xs = ticks.map((t) => Number(t.getAttribute('x')));
    expect(xs.some((x) => x === LABEL_WIDTH || x === 1000 - RIGHT_PAD)).toBe(false);
    expect(xs[0]).toBeGreaterThan(LABEL_WIDTH);
  });

  it('gives every tick the whole date and time as its SVG title (NFR3.406)', async () => {
    await renderGraph();
    const ticks = screen.getAllByTestId('u4-graph-tick');
    const titles = ticks.map((t) => t.querySelector('title')?.textContent);
    // The range is 10:00 - 18:00 of one day: the half tick is 14:00.
    expect(titles[1]).toBe(formatDateTime(at('14:00'), 'ko', ZONE));
    expect(ticks.every((t) => t.querySelector('title') !== null)).toBe(true);
  });
});

describe('graph table view (BR404.3)', () => {
  it('switches the graph and its table with the U38 toggle over the shown view', async () => {
    await renderGraph();
    const toggle = within(screen.getByTestId('u4-graph')).getByTestId('table-view-toggle-button');
    expect(toggle.getAttribute('aria-controls')).toBe('u4-graph-view');
    expect(document.getElementById('u4-graph-view')?.className).toBe('u4-graph-canvas');
    fireEvent.click(toggle);
    expect(screen.getByTestId('u4-graph-table').id).toBe('u4-graph-view');
    expect(screen.queryByTestId('u4-graph-svg')).toBeNull();
    fireEvent.click(toggle);
    expect(screen.getByTestId('u4-graph-svg')).toBeTruthy();
  });

  it('draws no toggle for a graph with nothing to show', async () => {
    await renderGraph([]);
    expect(within(screen.getByTestId('u4-graph')).queryByTestId('table-view-toggle')).toBeNull();
  });
});

describe('feed rows and groups (BR404.4, BR404.5, NFR3.405)', () => {
  const answer = (id: string, minute: number) =>
    event({
      eventId: id,
      occurredAt: `2026-05-06T10:${String(minute).padStart(2, '0')}:00.000Z`,
      stage: 'practices-discovery',
    });
  async function renderFeed(events: DecisionEvent[]) {
    const t = await timelineOf({ audit: { [CLONE_KIM]: fixture('ac-3-1-1.md') } });
    return renderPart(<DecisionFeed />, detailOf(t, { events, segments: [] }));
  }

  it('orders the row header badge -> person -> stage -> time, normal weight', async () => {
    await renderFeed([approval('A1', at('10:02'))]);
    const head = screen.getByTestId('u4-feed-head');
    expect(head.children).toHaveLength(4);
    // The approval builder's stage.
    expect(head.children[2]!.textContent).toBe('intent-capture');
    expect(head.children[3]!.querySelector('time, .atlas-time, span')).not.toBeNull();
    expect(head.parentElement?.className).toContain('font-weight-normal');
  });

  it('draws the stage and the time in the secondary colour', async () => {
    await renderFeed([approval('A1', at('10:02'))]);
    const head = screen.getByTestId('u4-feed-head');
    expect(head.children[2]!.className).toContain('color-text-body-secondary');
    expect(head.children[3]!.className).toContain('color-text-body-secondary');
  });

  it('shows a folded run count as a neutral tinted chip with the caret icon', async () => {
    await renderFeed([answer('a1', 0), answer('a2', 1)]);
    const group = screen.getByTestId('u4-feed-group');
    const chip = within(group).getByTestId('u4-feed-group-count');
    expect(chip.textContent).toBe('2건');
    expect(chip.dataset.weight).toBe('tinted');
    expect(chip.dataset.meaning).toBe('neutral');
    const toggle = within(group).getByTestId('u4-feed-group-toggle');
    expect(toggle.className).toBe('u4-feed-group-toggle');
    expect(within(toggle).getByTestId('u4-feed-group-caret').querySelector('svg')).not.toBeNull();
    expect(toggle.textContent).not.toMatch(/[▾▸]/);
  });
});
