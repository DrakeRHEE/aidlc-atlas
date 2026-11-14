// U11 graph zoom (BR86.1, BR86.2, BR86.5, BR86.6, NFR6.11; AC4.1.1, AC4.1.2, AC4.2.2, AC4.2.5):
// the five buttons, the shortcuts, Enter on a cluster, the focus after a zoom, the roving stop
// moving into a cluster, the minimap sliders, the live-region sentence and the empty graph.
import { act, fireEvent, screen, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { DecisionEvent } from '../../../src/shared/contracts/index.ts';
import { apiGet, apiSend } from '../../../src/web/api/client.ts';
import { DecisionGraph } from '../../../src/web/u4-decisions-time/graph/DecisionGraph.tsx';
import { makeFake } from '../../u3-hierarchy-people/web/helpers.ts';
import { approval, at, event } from '../../u4-decisions-time/fixtures/time-inputs.ts';
import {
  CLONE_KIM,
  detailOf,
  fixture,
  makeU4Fake,
  timelineOf,
  u4Handlers,
} from '../../u4-decisions-time/web/helpers.ts';
import { renderPart } from './helpers.tsx';

vi.mock('../../../src/web/api/client.ts', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../../src/web/api/client.ts')>();
  return { ...actual, apiGet: vi.fn(), apiSend: vi.fn() };
});

beforeEach(() => {
  const handlers = u4Handlers(makeU4Fake(), makeFake());
  vi.mocked(apiGet).mockImplementation(handlers.apiGet as typeof apiGet);
  vi.mocked(apiSend).mockImplementation(handlers.apiSend as typeof apiSend);
});

const park = { personKey: 'p-park', personId: 'p-park', displayName: 'Park Seoyeon' };
/** Kim: 10:00 and 10:00:30 (one cluster in the whole range), 14:00, 18:00; Park: 12:00. */
const EVENTS: DecisionEvent[] = [
  approval('A1', at('10:00')),
  event({ eventId: 'a-close', occurredAt: '2026-05-06T10:00:30.000Z' }),
  event({ eventId: 'p1', occurredAt: at('12:00'), ...park }),
  event({ eventId: 'k2', occurredAt: at('14:00') }),
  event({ eventId: 'k3', occurredAt: at('18:00') }),
];

async function renderGraph(events = EVENTS) {
  const t = await timelineOf({ audit: { [CLONE_KIM]: fixture('ac-3-1-1.md') } });
  return renderPart(<DecisionGraph />, detailOf(t, { events, segments: [], runs: [] }));
}

const rangeText = () => screen.getByTestId('u4-graph-range').textContent ?? '';
const button = (id: string) => screen.getByTestId(id).closest('button') ?? screen.getByTestId(id);
const press = (id: string) => fireEvent.click(button(id));
const clusters = () => screen.queryAllByTestId('u4-graph-cluster');
const points = () => screen.queryAllByTestId('u4-graph-point');
/** The mark holding the graph's one Tab stop. */
const roving = () => [...points(), ...clusters()].find((m) => m.tabIndex === 0)!;

describe('graph zoom (BR86.2)', () => {
  it('zooms with the buttons and comes back with [확대 해제] (AC4.1.2)', async () => {
    await renderGraph();
    expect(rangeText()).toContain('(전체)');
    expect(button('u4-graph-reset').hasAttribute('disabled')).toBe(true);
    expect(button('u4-graph-zoom-out').hasAttribute('disabled')).toBe(true);
    press('u4-graph-zoom-in');
    expect(rangeText()).not.toContain('(전체)');
    press('u4-graph-left');
    press('u4-graph-right');
    press('u4-graph-zoom-out');
    expect(rangeText()).toContain('(전체)');
    press('u4-graph-zoom-in');
    press('u4-graph-reset');
    expect(rangeText()).toContain('(전체)');
  });

  it('zooms with the shortcuts - + [ ] 0 on the graph', async () => {
    await renderGraph();
    fireEvent.keyDown(roving(), { key: '+' });
    const zoomed = rangeText();
    expect(zoomed).not.toContain('(전체)');
    fireEvent.keyDown(roving(), { key: '[' });
    expect(rangeText()).not.toBe(zoomed);
    fireEvent.keyDown(roving(), { key: '-' });
    fireEvent.keyDown(roving(), { key: '0' });
    expect(rangeText()).toContain('(전체)');
  });

  it('opens a cluster with Enter into its span, where its points stand apart (AC4.2.2)', async () => {
    await renderGraph();
    const cluster = clusters()[0]!;
    expect(cluster.getAttribute('data-count')).toBe('2');
    fireEvent.keyDown(cluster, { key: 'Enter' });
    expect(clusters()).toHaveLength(0);
    expect(points().map((p) => p.getAttribute('data-letter'))).toEqual(['A', 'a']);
  });

  it('puts the focus on the range text after a zoom in (BR86.5)', async () => {
    await renderGraph();
    press('u4-graph-zoom-in');
    expect(document.activeElement).toBe(screen.getByTestId('u4-graph-range'));
    fireEvent.keyDown(clusters()[0] ?? points()[0]!, { key: 'Enter' });
    expect(document.activeElement).toBe(screen.getByTestId('u4-graph-range'));
  });

  it('moves the roving stop into the cluster that takes its point in (BR86.5)', async () => {
    await renderGraph();
    fireEvent.keyDown(clusters()[0]!, { key: 'Enter' });
    const a = points().find((p) => p.getAttribute('data-letter') === 'a')!;
    act(() => a.focus());
    fireEvent.keyDown(a, { key: '0' });
    const cluster = clusters()[0]!;
    expect(cluster.tabIndex).toBe(0);
    expect(document.activeElement).toBe(cluster);
  });

  it('gives the minimap two sliders with minute values that the keys move (BR86.2)', async () => {
    await renderGraph();
    const start = screen.getByTestId('u4-graph-handle-start');
    const end = screen.getByTestId('u4-graph-handle-end');
    expect([start.getAttribute('role'), start.getAttribute('aria-label')]).toEqual([
      'slider',
      '보이는 범위 시작',
    ]);
    const min = Number(start.getAttribute('aria-valuemin'));
    expect(Number(end.getAttribute('aria-valuemax')) - min).toBe(8 * 60);
    fireEvent.keyDown(start, { key: 'PageUp' });
    expect(Number(start.getAttribute('aria-valuenow')) - min).toBe(48);
    fireEvent.keyDown(end, { key: 'ArrowLeft' });
    expect(
      Number(end.getAttribute('aria-valuemax')) - Number(end.getAttribute('aria-valuenow')),
    ).toBe(5);
    expect(start.getAttribute('aria-valuetext')).toMatch(/2026/);
  });

  it('announces the new range and its mark count in the live region', async () => {
    await renderGraph();
    expect(screen.getByTestId('u4-graph-live').textContent).toBe('');
    press('u4-graph-zoom-in');
    const marks = points().length + clusters().length;
    expect(screen.getByTestId('u4-graph-live').textContent).toMatch(
      new RegExp(`표시, 표시 ${marks}개$`),
    );
  });

  it('shows the empty sentence instead of the graph, buttons and minimap (AC4.2.5)', async () => {
    await renderGraph([]);
    // U46 (BR461.1): the sentence is the empty-state kit's title now.
    expect(
      (await within(screen.getByTestId('u4-graph-empty')).findByTestId('empty-state-title'))
        .textContent,
    ).toBe('이 인텐트에는 의사결정 기록이 없습니다');
    expect(screen.queryByTestId('u4-graph-toolbar')).toBeNull();
    expect(screen.queryByTestId('u4-graph-minimap')).toBeNull();
  });
});
