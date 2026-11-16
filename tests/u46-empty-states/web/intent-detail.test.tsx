// U46 intent detail empty states (US12.1 AC12.1.1; BR461.1, BR462.1; S3): the decision graph,
// the Gantt, the stage timeline and the outputs draw the U22 kit inside their existing test ids,
// with today's sentence as the title and the one-line description of functional-spec.md
// section 3, and the other parts of each card stay. Made-up records (the U4 builders).
import { fireEvent, screen, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { apiGet, apiSend } from '../../../src/web/api/client.ts';
import { DecisionGraph } from '../../../src/web/u4-decisions-time/graph/DecisionGraph.tsx';
import { StageOutputs } from '../../../src/web/u4-decisions-time/outputs/StageOutputs.tsx';
import { GanttTimeline } from '../../../src/web/u4-decisions-time/timeline/GanttTimeline.tsx';
import { StageTimeline } from '../../../src/web/u4-decisions-time/timeline/StageTimeline.tsx';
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

beforeEach(() => {
  const handlers = u4Handlers(makeU4Fake(), makeFake());
  vi.mocked(apiGet).mockImplementation(handlers.apiGet as typeof apiGet);
  vi.mocked(apiSend).mockImplementation(handlers.apiSend as typeof apiSend);
});

const sample = () => timelineOf({ audit: { [CLONE_KIM]: fixture('ac-3-1-1.md') } });

/** The kit inside a place's test id, once the lazy chunk is in. */
async function kitIn(testId: string) {
  // The lazy chunk's first transform can take a moment on a loaded runner (U16 way).
  // U40 (NFR9.403): the gantt's empty place is in the lazy `gantt` chunk, so wait for it too.
  const place = await screen.findByTestId(testId, {}, { timeout: 4000 });
  return within(place).findByTestId('empty-state', {}, { timeout: 4000 });
}

describe('U46 intent detail empty states (AC12.1.1)', () => {
  it('draws the empty decision graph as the kit, with no toolbar or minimap', async () => {
    const t = await sample();
    renderPart(<DecisionGraph />, detailOf(t, { events: [], segments: [], runs: [] }));
    const kit = await kitIn('u4-graph-empty');
    expect(within(kit).getByTestId('empty-state-title').textContent).toBe(
      '이 인텐트에는 의사결정 기록이 없습니다',
    );
    expect(within(kit).getByTestId('empty-state-description').textContent).toBe(
      '승인·변경 요청·지적 처리가 기록되면 여기에 점으로 나타납니다',
    );
    expect(kit.dataset.positive).toBe('false');
    expect(screen.queryByTestId('u4-graph-toolbar')).toBeNull();
  });

  it('draws the empty Gantt as the kit and still opens the stage table', async () => {
    const t = await sample();
    renderPart(<GanttTimeline />, detailOf(t, { runs: [] }));
    const kit = await kitIn('u4-gantt-empty');
    expect(within(kit).getByTestId('empty-state-title').textContent).toBe(
      '아직 시작한 단계가 없습니다',
    );
    expect(within(kit).getByTestId('empty-state-description').textContent).toBe(
      '단계가 시작되면 시작과 끝이 막대로 보입니다',
    );
    // [표로 보기] still opens the stage table; without a stage list it is the timeline's place.
    // U40 (BR403.4): the U38 TableViewToggle of the gantt header.
    fireEvent.click(
      within(screen.getByTestId('u4-timeline')).getByTestId('table-view-toggle-button'),
    );
    expect(await kitIn('u4-timeline-empty')).toBeTruthy();
  });

  it('draws the stage timeline without a stage list as the kit', async () => {
    const t = await sample();
    renderPart(<StageTimeline />, detailOf(t, { checklist: [], runs: [] }));
    const kit = await kitIn('u4-timeline-empty');
    expect(within(kit).getByTestId('empty-state-title').textContent).toBe(
      '상태 파일에 단계 목록이 없습니다.',
    );
    expect(within(kit).getByTestId('empty-state-description').textContent).toBe(
      '상태 파일에 단계 목록이 생기면 여기에 표로 보입니다',
    );
    expect(screen.queryByTestId('u4-timeline-row')).toBeNull();
  });

  it('draws the outputs without documents as the kit under the three numbers', async () => {
    const t = await sample();
    const outputs = { groups: [], units: null, codeChanges: null, documents: 0, paths: [] };
    renderPart(<StageOutputs />, detailOf(t, { outputs }));
    const kit = await kitIn('u4-outputs-empty');
    expect(within(kit).getByTestId('empty-state-title').textContent).toBe(
      '이 단계에는 산출물이 없습니다',
    );
    expect(within(kit).getByTestId('empty-state-description').textContent).toBe(
      '이 단계가 문서나 리뷰를 남기면 여기에 모입니다',
    );
    // The counts above the empty list stay.
    expect(screen.getByTestId('u4-output-counts')).toBeTruthy();
  });

  it('uses the English sentence and description in en', async () => {
    const t = await sample();
    renderPart(<DecisionGraph />, detailOf(t, { events: [], segments: [], runs: [] }), {
      lang: 'en',
    });
    const kit = await kitIn('u4-graph-empty');
    expect(within(kit).getByTestId('empty-state-title').textContent).toBe(
      'This intent has no decision records',
    );
    expect(within(kit).getByTestId('empty-state-description').textContent).toBe(
      'Approvals, change requests and finding handling appear here as points once recorded',
    );
  });
});
