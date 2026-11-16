// Intent detail screen (W18; AC3.1.1-AC3.1.3, AC2.10.1-AC2.10.4, AC2.11.2, NFR2.25).
import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { apiGet, apiSend } from '../../../src/web/api/client.ts';
import { renderApp } from '../../u1-walking-skeleton/web/helpers/render.tsx';
import { row } from '../fixtures/timeline-builder.ts';
import {
  CLONE_KIM,
  CLONE_PARK,
  fixture,
  makeU4Fake,
  timelineOf,
  u4Handlers,
  type FakeU4,
} from './helpers.ts';

vi.mock('../../../src/web/api/client.ts', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../../src/web/api/client.ts')>();
  return { ...actual, apiGet: vi.fn(), apiSend: vi.fn() };
});

let fake: FakeU4;
function install(f: FakeU4) {
  fake = f;
  const handlers = u4Handlers(f);
  vi.mocked(apiGet).mockImplementation(handlers.apiGet as typeof apiGet);
  vi.mocked(apiSend).mockImplementation(handlers.apiSend as typeof apiSend);
}
beforeEach(() => install(makeU4Fake()));

const CHECKLIST = [
  row('intent-capture', 'x', 'ideation'),
  row('scope-definition', 'x', 'ideation'),
  row('market-research', ' ', 'ideation', 'SKIP'),
  row('requirements-analysis', 'x', 'inception'),
  row('user-stories', '-', 'inception'),
];

async function openDetail(audit: Record<string, string>, query = '') {
  const t = await timelineOf({
    audit,
    checklist: CHECKLIST,
    reviewCopies: [
      {
        stage: 'domain-design',
        unit: null,
        path: 'aidlc/spaces/default/intents/260501-sample/inception/domain-design/reviews/review-01.md',
      },
    ],
  });
  install(makeU4Fake([t]));
  renderApp(`/intents/${encodeURIComponent(t.intentKey)}${query}`);
  // U11: the tabs appear once the answers are in (the summary is one tab of them now).
  await screen.findByTestId('u4-tabs');
  return t;
}

// U11 (BR84.1, BR84.2): the detail is in tabs now; these tests open the tab that holds what
// they look for (same checks as before).
const openTab = async (name: string) => {
  fireEvent.click(screen.getByRole('tab', { name }));
  await waitFor(() => expect(screen.getByRole('tab', { name, selected: true })).toBeTruthy());
};
/** BR87.1: the feed opens on people's decisions; these checks look at every event. */
const showAllFeed = () => fireEvent.click(screen.getByRole('button', { name: '전체 보기' }));
/** BR86.1: the graph's points, those inside clusters included. */
const graphPoints = () =>
  screen.queryAllByTestId('u4-graph-point').length +
  screen
    .queryAllByTestId('u4-graph-cluster')
    .reduce((n, c) => n + Number(c.getAttribute('data-count')), 0);

const feedRows = () => screen.getAllByTestId('u4-feed-row');
/** U27 (BR251.4): opens every folded feed group; returns how many were opened. */
const openGroups = () => {
  const closed = screen
    .queryAllByTestId('u4-feed-group-toggle')
    .filter((b) => b.getAttribute('aria-expanded') === 'false');
  for (const toggle of closed) fireEvent.click(toggle);
  return closed.length;
};
const openRow = async (pred: (text: string) => boolean) => {
  const target = feedRows().find((r) => pred(r.textContent ?? ''))!;
  fireEvent.click(within(target).getAllByRole('button')[0]!);
  return target;
};

describe('intent detail', () => {
  it("sums the finished runs: '경과 4.1h (대기 1.6h)' (AC3.1.1)", async () => {
    await openDetail({ [CLONE_KIM]: fixture('ac-3-1-1.md') });
    // U40 (BR402.1): elapsed and wait are two KPI cells now (number "4.1" / "1.6", unit "h").
    expect(screen.getByTestId('u4-summary-value').textContent).toBe('4.1');
    expect(screen.getByTestId('u4-summary-wait').textContent).toBe('1.6');
    expect(screen.getByTestId('intent-detail-header').textContent).toContain('sample');
    expect(fake.gets.some((p) => p.endsWith('/stages'))).toBe(true);
  });

  it('shows an open stage as text and icon, and SKIP as skipped (AC3.1.2)', async () => {
    await openDetail({ [CLONE_KIM]: fixture('ac-3-1-1.md') }, '?tab=timeline');
    // U11 (BR85.2): the stage table of before is behind [표로 보기] under the Gantt.
    // U40 (BR403.4): the U38 TableViewToggle of the gantt header.
    fireEvent.click(
      within(screen.getByTestId('u4-timeline')).getByTestId('table-view-toggle-button'),
    );
    // U40 (NFR9.403): the table is part of the lazy gantt body.
    const rows = await screen.findAllByTestId('u4-timeline-row', {}, { timeout: 4000 });
    const stories = rows.find((r) => r.getAttribute('data-stage') === 'user-stories')!;
    expect(stories.getAttribute('data-status')).toBe('in-progress');
    expect(stories.textContent).toContain('진행 중');
    expect(stories.querySelector('[class*="icon"]')).not.toBeNull();
    const skipped = rows.find((r) => r.getAttribute('data-stage') === 'market-research')!;
    expect(skipped.textContent).toContain('건너뜀');
  });

  it('filters the graph, feed and outputs by the chosen stage and clears it again (AC3.1.3)', async () => {
    await openDetail({ [CLONE_KIM]: fixture('ac-3-1-1.md') }, '?tab=decisions');
    // U37 (NFR8.372): the graph draws once its lazy decision-graph chunk has loaded.
    await waitFor(() => expect(graphPoints()).toBe(3));
    await openTab('타임라인');
    // U40 (BR403.4): the U38 TableViewToggle of the gantt header.
    fireEvent.click(
      within(screen.getByTestId('u4-timeline')).getByTestId('table-view-toggle-button'),
    );
    const scope = (await screen.findAllByTestId('u4-timeline-row', {}, { timeout: 4000 })).find(
      (r) => r.getAttribute('data-stage') === 'scope-definition',
    )!;
    fireEvent.click(within(scope).getByTestId('u4-timeline-stage'));
    await waitFor(() => expect(window.location.search).toContain('stage=scope-definition'));
    await openTab('의사결정');
    await waitFor(() => expect(graphPoints()).toBe(1));
    expect(feedRows()).toHaveLength(1);
    // The selection note at the head of the decisions tab clears it (BR84.4).
    fireEvent.click(screen.getByTestId('u4-selection-clear'));
    await waitFor(() => expect(graphPoints()).toBe(3));
  });

  it('opens a feed row to the recorded question, answer and finding dispositions with the review copy (AC2.10.1, AC2.10.2)', async () => {
    await openDetail(
      {
        [CLONE_KIM]: fixture('per-question-summary.md'),
        [CLONE_PARK]: fixture('dispositions.md'),
      },
      '?tab=decisions',
    );
    showAllFeed();
    const approval = await openRow(
      (text) => text.includes('A 승인') && text.includes('user-stories'),
    );
    expect(approval.textContent).toContain('Approve the user stories?');
    expect(approval.textContent).toContain('Looks fine now');
    // U14 (BR102.1): the row header shows the kind badge "◆ D 지적 처리" and then the count.
    const d = await openRow((text) => text.includes('D 지적 처리 5건'));
    const items = within(d)
      .getAllByTestId('u4-feed-disposition')
      .map((li) => li.textContent);
    expect(items[0]).toContain('수락한 위험');
    expect(items[1]).toContain('수정 요청');
    expect(items[4]).toContain('Parked for later');
    expect(within(d).getByTestId('u4-feed-review-copy').textContent).toContain('review-01.md');
  });

  it('shows a recorded <script> answer as text only (AC2.10.3, NFR2.25)', async () => {
    await openDetail({ [CLONE_KIM]: fixture('per-question-summary.md') }, '?tab=decisions');
    // U27 (BR251.1): the answers to Q1-Q3 are one person's run in one stage, so they fold into
    // one group line now; the group is opened before its row (same checks as before).
    expect(openGroups()).toBeGreaterThan(0);
    const scripted = await openRow((text) => text.includes('Q3 How many'));
    expect(scripted.textContent).toContain('<script>alert(1)</script>');
    expect(scripted.querySelector('script')).toBeNull();
  });

  it('filters the feed by person (AC2.10.4)', async () => {
    await openDetail(
      {
        [CLONE_KIM]: fixture('ac-3-1-1.md'),
        [CLONE_PARK]: fixture('ac-2-12-1.md'),
      },
      '?tab=decisions',
    );
    const before = feedRows().length;
    const user = userEvent.setup();
    await user.click(within(screen.getByTestId('u4-feed-person')).getByRole('button'));
    await user.click(await screen.findByRole('option', { name: 'Park Seoyeon' }));
    await waitFor(() => expect(feedRows().length).toBeLessThan(before));
    expect(feedRows().every((r) => (r.textContent ?? '').includes('Park Seoyeon'))).toBe(true);
  });

  it('opens the feed row of ?event= without the stage filter (AC2.11.2, BR30.3)', async () => {
    const t = await timelineOf({ audit: { [CLONE_KIM]: fixture('per-question-summary.md') } });
    const rejection = t.events.find((e) => e.kind === 'changes-requested')!;
    install(makeU4Fake([t]));
    renderApp(
      `/intents/${encodeURIComponent(t.intentKey)}?stage=other&event=${encodeURIComponent(rejection.eventId)}`,
    );
    const target = await waitFor(() => {
      const found = screen
        .getAllByTestId('u4-feed-row')
        .find((r) => r.getAttribute('data-event-id') === rejection.eventId);
      if (!found) throw new Error('not yet');
      return found;
    });
    expect(target.textContent).toContain('Split story 3 into two.');
    renderApp(`/intents/${encodeURIComponent(t.intentKey)}?event=missing`);
    expect(await screen.findByTestId('u4-feed-not-found')).toBeTruthy();
  });
});
