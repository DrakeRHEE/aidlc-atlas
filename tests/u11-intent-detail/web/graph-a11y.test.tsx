// U11 graph names and keyboard (BR86.3, BR86.5, BR86.6, NFR2.12, NFR3.13, NFR3.14; AC4.1.2,
// AC4.2.1, AC4.2.4): point and cluster names, one roving Tab stop moved by the arrows across
// lanes, the detail closing back to its point, record markup drawn as text, and stage boundary
// names - U27: a crowded one hidden instead of cut with '…', its whole name kept in the button
// name (the native title retired).
import { fireEvent, screen, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { DecisionEvent } from '../../../src/shared/contracts/index.ts';
import { apiGet, apiSend } from '../../../src/web/api/client.ts';
import { localDateTime } from '../../../src/web/u4-decisions-time/format.ts';
import { DecisionGraph } from '../../../src/web/u4-decisions-time/graph/DecisionGraph.tsx';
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
import { MARKUP, renderPart } from './helpers.tsx';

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
const EVENTS: DecisionEvent[] = [
  approval('A1', at('10:00')),
  event({ eventId: 'a-close', occurredAt: '2026-05-06T10:00:30.000Z' }),
  event({ eventId: 'p1', occurredAt: at('12:00'), ...park }),
  event({ eventId: 'k2', occurredAt: at('14:00') }),
  event({ eventId: 'k3', occurredAt: at('18:00') }),
];

async function renderGraph(overrides: Parameters<typeof detailOf>[1] = {}) {
  const t = await timelineOf({ audit: { [CLONE_KIM]: fixture('ac-3-1-1.md') } });
  return renderPart(
    <DecisionGraph />,
    detailOf(t, { events: EVENTS, segments: [], runs: [], ...overrides }),
  );
}

/**
 * The point time as the graph writes it (this computer's time zone, as before). U14: in the
 * app language (Korean here) through the shared format.
 */
const K2_TIME = localDateTime(at('14:00'), 'ko');

const marks = () => [
  ...screen.queryAllByTestId('u4-graph-point'),
  ...screen.queryAllByTestId('u4-graph-cluster'),
];

describe('graph names and keyboard (BR86.5)', () => {
  it('names points by kind, person, time and stage, and clusters by count and span', async () => {
    await renderGraph();
    const k2 = screen
      .getAllByTestId('u4-graph-point')
      .find((p) => (p.getAttribute('aria-label') ?? '').includes(K2_TIME))!;
    expect(k2.getAttribute('role')).toBe('button');
    expect(k2.getAttribute('aria-label')).toBe(
      `a 답변, Kim Minji (매핑표), ${K2_TIME}, intent-capture, 경과 0h (대기 0h)`,
    );
    const cluster = screen.getByTestId('u4-graph-cluster');
    expect(cluster.getAttribute('aria-label')).toMatch(/^2, 점 2개, .+~.+, 눌러서 확대$/);
    expect(cluster.textContent).toBe('2');
  });

  it('keeps one Tab stop and moves it with ←→ in a lane and ↓ to the next lane', async () => {
    await renderGraph();
    expect(marks().filter((m) => m.tabIndex === 0)).toHaveLength(1);
    const start = marks().find((m) => m.tabIndex === 0)!;
    expect(start.getAttribute('data-testid')).toBe('u4-graph-cluster');
    start.focus();
    fireEvent.keyDown(start, { key: 'ArrowRight' });
    expect(document.activeElement?.getAttribute('aria-label')).toContain(K2_TIME);
    fireEvent.keyDown(document.activeElement!, { key: 'ArrowDown' });
    expect(document.activeElement?.getAttribute('aria-label')).toContain('Park Seoyeon');
    fireEvent.keyDown(document.activeElement!, { key: 'End' });
    expect(document.activeElement?.getAttribute('aria-label')).toContain('Park Seoyeon');
    expect(marks().filter((m) => m.tabIndex === 0)).toHaveLength(1);
  });

  it('opens the detail of a point with Enter and closes it with Esc back to that point (AC4.2.4)', async () => {
    await renderGraph();
    const park = screen
      .getAllByTestId('u4-graph-point')
      .find((p) => (p.getAttribute('aria-label') ?? '').includes('Park'))!;
    park.focus();
    fireEvent.keyDown(park, { key: 'Enter' });
    const detail = screen.getByTestId('u4-graph-detail');
    expect(detail.textContent).toContain('Park Seoyeon (매핑표)');
    fireEvent.keyDown(detail, { key: 'Escape' });
    expect(screen.queryByTestId('u4-graph-detail')).toBeNull();
    expect(document.activeElement).toBe(park);
  });

  it('draws a recorded markup name as text in the lane and the point name (NFR2.12)', async () => {
    const hostile = { personKey: 'p-x', personId: 'p-x', displayName: MARKUP };
    await renderGraph({ events: [event({ eventId: 'x', occurredAt: at('10:00'), ...hostile })] });
    expect(screen.getByTestId('u4-graph-svg').textContent).toContain(MARKUP);
    expect(screen.getByTestId('u4-graph-point').getAttribute('aria-label')).toContain(MARKUP);
    expect(document.querySelector('[data-testid="u4-graph"] img')).toBeNull();
  });

  // U27 (BR252.1-BR252.3, FD review R-05): a crowded name is no longer cut with '…' - it is
  // hidden (its line and hit area stay) and shown whole as a tooltip; the native <title> and
  // role=img are retired, so the hit area is a button named by the whole stage name. The same
  // facts (one boundary per run start, the crowded name, the whole name kept) are checked on
  // the new structure, with one assertion more than before.
  it('draws a stage boundary per run start, hiding a crowded name and keeping it whole in the name (AC4.2.1)', async () => {
    const long = 'requirements-analysis-with-a-very-long-stage-name';
    await renderGraph({
      runs: [
        run({ stageRunId: 'r1', stage: 'intent-capture', startedAt: at('10:00') }),
        run({ stageRunId: 'r2', stage: long, startedAt: '2026-05-06T10:20:00.000Z' }),
        run({ stageRunId: 'r3', stage: 'user-stories', startedAt: at('11:00') }),
      ],
    });
    const boundaries = screen.getAllByTestId('u4-graph-boundary');
    expect(boundaries).toHaveLength(3);
    const second = boundaries[1]!;
    const shown = within(boundaries[0]!).getByText(
      (_, el) => el?.tagName.toLowerCase() === 'text',
    ).textContent;
    expect(shown).toBe('intent-capture');
    expect(second.getAttribute('data-visible')).toBe('false');
    expect(second.querySelector('title')).toBeNull();
    expect(second.getAttribute('aria-label')).toBe(long);
    expect(second.getAttribute('role')).toBe('button');
  });
});
