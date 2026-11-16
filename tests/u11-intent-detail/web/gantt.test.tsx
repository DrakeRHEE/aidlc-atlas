// U11 horizontal Gantt (BR85.1-BR85.4, BR87.3, NFR2.12, NFR3.13, NFR3.14, NFR8.11; AC3.1.1-
// AC3.1.4, AC3.2.1): bar length by elapsed time, hatched waits with their legend, the open run
// marked "진행 중", folded unit rows behind aria-expanded buttons, the tooltip with the times in
// the app language, the keyboard (arrows, Enter, Esc), the empty state, and phase colours that
// always come with their names - on the U17 phase head now rather than on the row (BR130.4,
// BR130.5) - while record text stays text.
import { fireEvent, screen, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { StageRun } from '../../../src/shared/contracts/index.ts';
import { apiGet, apiSend } from '../../../src/web/api/client.ts';
import { formatDateTime } from '../../../src/web/app-shell/visual/index.ts';
import { GanttTimeline } from '../../../src/web/u4-decisions-time/timeline/GanttTimeline.tsx';
import { makeFake } from '../../u3-hierarchy-people/web/helpers.ts';
import { row } from '../../u4-decisions-time/fixtures/timeline-builder.ts';
import { at, run } from '../../u4-decisions-time/fixtures/time-inputs.ts';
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

const ZONE = Intl.DateTimeFormat().resolvedOptions().timeZone;
const done = (id: string, stage: string, from: string, to: string, extra: Partial<StageRun> = {}) =>
  run({
    stageRunId: id,
    stage,
    startedAt: at(from),
    completedAt: at(to),
    outcome: 'approved',
    ...extra,
  });

const RUNS: StageRun[] = [
  done('r1', 'intent-capture', '07:00', '08:00', { phase: 'ideation' }),
  done('r2', 'requirements-analysis', '08:00', '11:00', {
    phase: 'inception',
    waitIntervals: [{ start: at('10:00'), end: at('11:00'), closedBy: 'A1' }],
  }),
  done('r3', 'code-generation', '11:00', '12:00', { unit: 'u1', phase: 'construction' }),
  done('r4', 'code-generation', '12:00', '13:00', { unit: 'u2', phase: 'construction' }),
  run({ stageRunId: 'r5', stage: 'build-and-test', startedAt: at('13:00'), phase: 'construction' }),
];
const CHECKLIST = [
  row('intent-capture', 'x', 'ideation'),
  row('requirements-analysis', 'x', 'inception'),
  row('code-generation', 'x', 'construction'),
  row('build-and-test', '-', 'construction'),
];

async function renderGantt(runs = RUNS, checklist = CHECKLIST, extra = {}) {
  const t = await timelineOf({ audit: { [CLONE_KIM]: fixture('ac-3-1-1.md') } });
  const select = vi.fn();
  const data = detailOf(t, {
    runs,
    checklist,
    now: Date.parse(at('15:00')),
    select,
    ...extra,
  });
  renderPart(<GanttTimeline />, data);
  // U40 (NFR9.403): the body loads from the lazy `gantt` chunk; wait for the chart or the
  // empty place.
  const drawn = runs.length === 0 ? 'u4-gantt-empty' : 'u4-gantt-chart';
  await screen.findByTestId(drawn, {}, { timeout: 4000 });
  return { select };
}

const bars = () => screen.getAllByTestId('u4-gantt-bar');
const barOf = (stage: string) => bars().find((b) => b.getAttribute('data-stage') === stage)!;
const widthOf = (el: HTMLElement) => Number.parseFloat(el.style.width);

describe('Gantt (BR85)', () => {
  it('draws one row per stage with bars as long as the elapsed time (AC3.1.1)', async () => {
    await renderGantt();
    expect(screen.getAllByTestId('u4-gantt-lane')).toHaveLength(4);
    // 1 h vs 3 h on an axis from 07:00 to now (15:00).
    expect(widthOf(barOf('requirements-analysis')) / widthOf(barOf('intent-capture'))).toBeCloseTo(
      3,
      5,
    );
    expect(barOf('intent-capture').style.left).toBe('0%');
  });

  it('hatches the approval wait inside its bar and names the hatching in the legend', async () => {
    await renderGantt();
    const waits = within(barOf('requirements-analysis')).getAllByTestId('u4-gantt-wait');
    expect(waits).toHaveLength(1);
    expect(waits[0]!.getAttribute('fill')).toBe('url(#u4-gantt-hatch)');
    expect(waits[0]!.getAttribute('x')).toBe('66.667%');
    expect(document.querySelector('pattern#u4-gantt-hatch')).not.toBeNull();
    expect(screen.getByRole('list', { name: '범례' }).textContent).toContain('승인 대기');
  });

  it("draws an open run to now with '→ 진행 중' (AC3.1.3)", async () => {
    await renderGantt();
    const open = barOf('build-and-test');
    expect(open.getAttribute('data-open')).toBe('true');
    expect(within(open).getByTestId('u4-gantt-open').textContent).toBe('→ 진행 중');
    expect(open.getAttribute('aria-label')).toContain('지금까지(진행 중)');
    expect(Number.parseFloat(open.style.left) + widthOf(open)).toBeCloseTo(100, 3);
  });

  it('folds the unit rows of a Construction stage behind an aria-expanded button', async () => {
    await renderGantt();
    const toggle = screen.getByTestId('u4-gantt-expand');
    expect(toggle.getAttribute('aria-expanded')).toBe('false');
    expect(bars().filter((b) => b.getAttribute('data-unit') !== '')).toHaveLength(0);
    fireEvent.click(toggle);
    expect(toggle.getAttribute('aria-expanded')).toBe('true');
    expect(
      bars()
        .map((b) => b.getAttribute('data-unit'))
        .filter(Boolean),
    ).toEqual(['u1', 'u2']);
  });

  it('opens the tooltip on focus with stage, times in the app language, elapsed and wait (AC3.1.2)', async () => {
    await renderGantt();
    const bar = barOf('requirements-analysis');
    fireEvent.focus(bar);
    const tip = screen.getByTestId('u4-gantt-tooltip');
    expect(tip.textContent).toBe(
      `requirements-analysis · ${formatDateTime(at('08:00'), 'ko', ZONE)} → ${formatDateTime(at('11:00'), 'ko', ZONE)} · 경과 3.0h · 대기 1.0h`,
    );
    expect(bar.getAttribute('aria-describedby')).toBe(tip.id);
    fireEvent.blur(bar);
    expect(screen.queryByTestId('u4-gantt-tooltip')).toBeNull();
  });

  it('moves with the arrow keys, chooses a stage with Enter and closes only the tooltip with Esc', async () => {
    const { select } = await renderGantt();
    const first = barOf('intent-capture');
    expect(first.tabIndex).toBe(0);
    expect(bars().filter((b) => b.tabIndex === 0)).toHaveLength(1);
    first.focus();
    fireEvent.keyDown(first, { key: 'ArrowDown' });
    const second = barOf('requirements-analysis');
    expect(document.activeElement).toBe(second);
    fireEvent.keyDown(second, { key: 'Escape' });
    expect(screen.queryByTestId('u4-gantt-tooltip')).toBeNull();
    expect(document.activeElement).toBe(second);
    fireEvent.keyDown(second, { key: 'Enter' });
    expect(select).toHaveBeenCalledWith('requirements-analysis', null);
    fireEvent.keyDown(second, { key: 'End' });
    expect(document.activeElement).toBe(barOf('build-and-test'));
  });

  it("says '아직 시작한 단계가 없습니다' without runs and still offers the table (AC3.1.4)", async () => {
    await renderGantt([], CHECKLIST);
    // U46 (BR461.1): the sentence is the empty-state kit's title now.
    expect(
      (await within(screen.getByTestId('u4-gantt-empty')).findByTestId('empty-state-title'))
        .textContent,
    ).toBe('아직 시작한 단계가 없습니다');
    expect(screen.queryByTestId('u4-gantt-bar')).toBeNull();
    // U40 (BR403.4): the U38 TableViewToggle of the gantt header.
    fireEvent.click(
      within(screen.getByTestId('u4-timeline')).getByTestId('table-view-toggle-button'),
    );
    expect(screen.getAllByTestId('u4-timeline-row')).toHaveLength(4);
  });

  // U17 (BR130.4, BR130.5): the phase name moved from the row to the phase head, so the same
  // assertions read the head labels instead of the per-row chip (values and selectors only).
  it('pairs each phase colour with its name on the phase head, gives unknown phases "기타" and draws markup as text (AC3.2.1, NFR2.12)', async () => {
    await renderGantt(
      [
        done('r1', 'intent-capture', '07:00', '08:00', { phase: 'ideation' }),
        done('r2', MARKUP, '08:00', '09:00', { phase: 'testing' }),
      ],
      [],
    );
    const heads = screen.getAllByTestId('u4-gantt-row-head');
    expect(screen.getAllByTestId('u4-gantt-group-head').map((h) => h.textContent)).toEqual([
      '아이디어 (1)',
      '기타 (1)',
    ]);
    expect(barOf('intent-capture').style.background).toBe('var(--atlas-g-phase-ideation)');
    expect(barOf(MARKUP).style.background).toBe('var(--atlas-g-neutral)');
    expect(heads[1]!.textContent).toContain(MARKUP);
    expect(document.querySelector('.u4-gantt img')).toBeNull();
  });
});
