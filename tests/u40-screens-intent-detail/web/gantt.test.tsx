// U40 gantt (BR403.1-BR403.4; NFR3.407, NFR3.408, NFR6.401, NFR2.404; AC9.5.2-AC9.5.4): the
// header stays while the lazy body loads or fails, the failure place with [다시 시도] and its
// console line (name and error name only), the focus on the title after a retry but never on
// the first draw, the legend under the chart in phase colours (기타 only when present), the
// caret icons of the fold buttons, the table toggle (chart hidden with its fold state kept, the
// two never together) and the neutral 기타 group. Made-up runs only.
import { act, fireEvent, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { StageRun } from '../../../src/shared/contracts/index.ts';
import { apiGet, apiSend } from '../../../src/web/api/client.ts';
import { GanttTimeline } from '../../../src/web/u4-decisions-time/timeline/GanttTimeline.tsx';
import { renderPart } from '../../u11-intent-detail/web/helpers.tsx';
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

vi.mock('../../../src/web/api/client.ts', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../../src/web/api/client.ts')>();
  return { ...actual, apiGet: vi.fn(), apiSend: vi.fn() };
});

beforeEach(() => {
  const handlers = u4Handlers(makeU4Fake(), makeFake());
  vi.mocked(apiGet).mockImplementation(handlers.apiGet as typeof apiGet);
  vi.mocked(apiSend).mockImplementation(handlers.apiSend as typeof apiSend);
});
afterEach(() => vi.restoreAllMocks());

const done = (id: string, stage: string, from: string, to: string, phase: string): StageRun =>
  run({
    stageRunId: id,
    stage,
    startedAt: at(from),
    completedAt: at(to),
    outcome: 'approved',
    phase,
  });

const RUNS = [
  done('r1', 'intent-capture', '07:00', '08:00', 'ideation'),
  done('r2', 'requirements-analysis', '08:00', '11:00', 'inception'),
  done('r3', 'code-generation', '11:00', '12:00', 'construction'),
];
const CHECKLIST = [
  row('intent-capture', 'x', 'ideation'),
  row('requirements-analysis', 'x', 'inception'),
  row('code-generation', 'x', 'construction'),
];
const realLoad = () =>
  import('../../../src/web/u4-decisions-time/timeline/GanttBody.tsx').then((m) => ({
    default: m.GanttBody,
  }));

async function draw(options: { runs?: StageRun[]; load?: typeof realLoad } = {}) {
  const t = await timelineOf({ audit: { [CLONE_KIM]: fixture('ac-3-1-1.md') } });
  const data = detailOf(t, {
    runs: options.runs ?? RUNS,
    checklist: CHECKLIST,
    now: Date.parse(at('15:00')),
  });
  return renderPart(<GanttTimeline {...(options.load ? { load: options.load } : {})} />, data);
}
const chart = () => screen.findByTestId('u4-gantt-chart', {}, { timeout: 4000 });
const toggle = () =>
  within(screen.getByTestId('u4-timeline')).getByTestId('table-view-toggle-button');

describe('lazy gantt body (NFR3.407, NFR3.408)', () => {
  it('keeps the header and its title while the body loads', async () => {
    await draw({ load: () => new Promise(() => undefined) });
    expect(screen.getByTestId('u4-gantt-loading').textContent).toBe('불러오는 중…');
    expect(screen.getByRole('heading', { level: 2 }).textContent).toBe('단계 타임라인');
    expect(document.getElementById('u4-gantt-title')).not.toBeNull();
    expect(toggle().getAttribute('aria-controls')).toBe('u4-gantt-body');
  });

  it('fails the body place alone with [다시 시도], logging the place and the error name only', async () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    await draw({ load: () => Promise.reject(new TypeError('chunk failed: secret path')) });
    expect((await screen.findByTestId('u4-gantt-failed')).textContent).toBe('불러오지 못함');
    expect(screen.getByRole('heading', { level: 2 }).textContent).toBe('단계 타임라인');
    expect(error.mock.calls.filter((c) => c[0] === 'u4-gantt-failed')).toEqual([
      ['u4-gantt-failed', 'TypeError'],
    ]);
    expect(JSON.stringify(error.mock.calls)).not.toContain('secret');
  });

  it('moves the focus to the title after a successful retry', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    let calls = 0;
    await draw({ load: () => (++calls === 1 ? Promise.reject(new Error('x')) : realLoad()) });
    await screen.findByTestId('u4-gantt-failed');
    await act(async () => fireEvent.click(screen.getByRole('button', { name: '다시 시도' })));
    await chart();
    await waitFor(() => expect(document.activeElement?.id).toBe('u4-gantt-title'));
  });

  it('never takes the focus on the first draw', async () => {
    await draw();
    await chart();
    expect(document.activeElement?.id).not.toBe('u4-gantt-title');
  });
});

describe('legend, icons and groups (BR403.1-BR403.3)', () => {
  it('puts the legend under the chart: shown phases in colour, then the wait and the open run', async () => {
    await draw();
    const legend = (await chart()).querySelector('[data-testid="u4-gantt-legend"]')!;
    const scroll = (await chart()).querySelector('.u4-gantt-scroll')!;
    expect(scroll.compareDocumentPosition(legend) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    const items = within(legend as HTMLElement).getAllByTestId('u4-gantt-legend-item');
    expect(items.map((i) => i.dataset.group)).toEqual([
      'ideation',
      'inception',
      'construction',
      'wait',
      'open',
    ]);
    expect(items.map((i) => i.textContent)).toEqual([
      '아이디어',
      '인셉션',
      '구축',
      '승인 대기',
      '→진행 중(지금까지)',
    ]);
    const dots = within(legend as HTMLElement).getAllByTestId('u4-gantt-dot');
    expect(dots.map((d) => d.style.backgroundColor)).toEqual([
      'var(--atlas-g-phase-ideation)',
      'var(--atlas-g-phase-inception)',
      'var(--atlas-g-phase-construction)',
    ]);
  });

  it('adds 기타 with the neutral dot when that group exists, and draws its bars neutral', async () => {
    await draw({ runs: [...RUNS, done('r4', 'plugin-step', '12:00', '13:00', 'testing')] });
    const legend = (await chart()).querySelector('[data-testid="u4-gantt-legend"]') as HTMLElement;
    const items = within(legend).getAllByTestId('u4-gantt-legend-item');
    expect(items.map((i) => i.dataset.group)).toEqual([
      'ideation',
      'inception',
      'construction',
      'other',
      'wait',
      'open',
    ]);
    expect(items[3]!.textContent).toBe('기타');
    const head = screen
      .getAllByTestId('u4-gantt-group-head')
      .find((h) => h.dataset.group === 'other')!;
    expect(within(head).getByTestId('u4-gantt-dot').style.backgroundColor).toBe(
      'var(--atlas-g-neutral)',
    );
    const bar = screen
      .getAllByTestId('u4-gantt-bar')
      .find((b) => b.dataset.stage === 'plugin-step')!;
    expect(bar.style.background).toBe('var(--atlas-g-neutral)');
  });

  it('draws the Cloudscape caret on each fold button and flips it with aria-expanded', async () => {
    await draw();
    await chart();
    const button = screen.getAllByTestId('u4-gantt-group-toggle')[0]!;
    const caret = within(button).getByTestId('u4-gantt-caret');
    expect(caret.getAttribute('aria-hidden')).toBe('true');
    expect(caret.querySelector('svg')).not.toBeNull();
    const open = caret.innerHTML;
    expect(button.textContent).not.toMatch(/[▾▸]/);
    fireEvent.click(button);
    expect(button.getAttribute('aria-expanded')).toBe('false');
    expect(within(button).getByTestId('u4-gantt-caret').innerHTML).not.toBe(open);
  });
});

describe('table view (BR403.4, SG-30)', () => {
  it('shows the stage table instead of the chart and keeps the chart fold state', async () => {
    await draw();
    await chart();
    fireEvent.click(screen.getAllByTestId('u4-gantt-group-toggle')[0]!);
    fireEvent.click(toggle());
    expect(await screen.findByTestId('u4-timeline-table')).toBeTruthy();
    expect(screen.getByTestId('u4-gantt-chart').hidden).toBe(true);
    expect(toggle().textContent).toBe('차트로 보기');
    fireEvent.click(toggle());
    expect(screen.queryByTestId('u4-timeline-table')).toBeNull();
    expect(screen.getByTestId('u4-gantt-chart').hidden).toBe(false);
    expect(screen.getAllByTestId('u4-gantt-group-toggle')[0]!.getAttribute('aria-expanded')).toBe(
      'false',
    );
  });

  it('keeps a highlight target for demo scene 6 when the chunk fails (the header stays)', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    await draw({ load: () => Promise.reject(new Error('x')) });
    await screen.findByTestId('u4-gantt-failed');
    const target = document.querySelector('[data-testid="u4-timeline"]');
    expect(target).not.toBeNull();
    expect(target!.contains(screen.getByTestId('u4-gantt-failed'))).toBe(true);
  });
});
