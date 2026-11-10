// U27 feed groups inside DecisionFeed (BR251.3, BR251.5, NFR1.271; AC8.2.3): the kind and person
// filters show or hide whole groups and never merge two groups, a filter or view change never
// regroups (the grouping depends on the event list only), the pages count shown lines (a group
// is one line), and a ?event= target past the first page is found by its line. Made-up events.
import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { DecisionEvent } from '../../../src/shared/contracts/index.ts';
import { apiGet, apiSend } from '../../../src/web/api/client.ts';
import { DecisionFeed } from '../../../src/web/u4-decisions-time/feed/DecisionFeed.tsx';
import { buildFeedLines } from '../../../src/web/u4-decisions-time/feed/feed-groups.ts';
import { makeFake } from '../../u3-hierarchy-people/web/helpers.ts';
import { renderPart } from '../../u11-intent-detail/web/helpers.tsx';
import { approval, at, event } from '../../u4-decisions-time/fixtures/time-inputs.ts';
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
// The real grouping, counted (NFR1.271: no regrouping when a filter changes).
vi.mock('../../../src/web/u4-decisions-time/feed/feed-groups.ts', async (importOriginal) => {
  const actual =
    await importOriginal<typeof import('../../../src/web/u4-decisions-time/feed/feed-groups.ts')>();
  return { ...actual, buildFeedLines: vi.fn(actual.buildFeedLines) };
});

beforeEach(() => {
  vi.mocked(buildFeedLines).mockClear();
  const handlers = u4Handlers(makeU4Fake(), makeFake());
  vi.mocked(apiGet).mockImplementation(handlers.apiGet as typeof apiGet);
  vi.mocked(apiSend).mockImplementation(handlers.apiSend as typeof apiSend);
});

const park = { personKey: 'p-park', personId: 'p-park', displayName: 'Park Seoyeon' };
const minute = (n: number) =>
  `2026-05-06T${String(10 + Math.floor(n / 60)).padStart(2, '0')}:${String(n % 60).padStart(2, '0')}:00.000Z`;
const answer = (id: string, n: number, extra: Partial<DecisionEvent> = {}) =>
  event({ eventId: id, occurredAt: minute(n), ...extra });

/** Mockups section 7: a 2 (practices) / A / a 2 (stories, Park). */
const MIXED: DecisionEvent[] = [
  answer('a1', 0, { stage: 'practices-discovery' }),
  answer('a2', 1, { stage: 'practices-discovery' }),
  approval('A1', at('10:02')),
  answer('p1', 3, { stage: 'user-stories', ...park }),
  answer('p2', 4, { stage: 'user-stories', ...park }),
];

async function renderFeed(events: DecisionEvent[], extra: Parameters<typeof detailOf>[1] = {}) {
  const t = await timelineOf({ audit: { [CLONE_KIM]: fixture('ac-3-1-1.md') } });
  return renderPart(<DecisionFeed />, detailOf(t, { events, segments: [], ...extra }));
}

const groupKeys = () =>
  screen.queryAllByTestId('u4-feed-group').map((g) => g.getAttribute('data-group-key'));
const choose = async (testId: string, name: string) => {
  const user = userEvent.setup();
  await user.click(within(screen.getByTestId(testId)).getByRole('button'));
  await user.click(await screen.findByRole('option', { name }));
};

describe('filters on whole groups (BR251.3)', () => {
  it('keeps two answer groups apart under the kind filter "답변" (mockups 7)', async () => {
    await renderFeed(MIXED);
    expect(groupKeys()).toEqual(['a1', 'p1']);
    expect(
      screen.getAllByTestId('u4-feed-row').map((r) => r.getAttribute('data-event-id')),
    ).toEqual(['A1']);
    await choose('u4-feed-kind', '답변');
    await waitFor(() => expect(screen.queryAllByTestId('u4-feed-row')).toHaveLength(0));
    expect(groupKeys()).toEqual(['a1', 'p1']);
    expect(screen.getAllByTestId('u4-feed-group').map((g) => g.getAttribute('data-count'))).toEqual(
      ['2', '2'],
    );
  });

  it("hides another person's group under the person filter", async () => {
    await renderFeed(MIXED);
    await choose('u4-feed-person', 'Park Seoyeon');
    await waitFor(() => expect(groupKeys()).toEqual(['p1']));
    expect(screen.queryAllByTestId('u4-feed-row')).toHaveLength(0);
  });

  it('never regroups when a filter or the view changes (NFR1.271)', async () => {
    await renderFeed(MIXED);
    const calls = vi.mocked(buildFeedLines).mock.calls.length;
    expect(calls).toBeGreaterThan(0);
    fireEvent.click(screen.getByRole('button', { name: '전체 보기' }));
    await choose('u4-feed-kind', '승인');
    await waitFor(() => expect(groupKeys()).toEqual([]));
    fireEvent.click(screen.getByRole('button', { name: '사람 결정만' }));
    expect(vi.mocked(buildFeedLines).mock.calls.length).toBe(calls);
  });
});

describe('pages and targets count shown lines (BR251.5)', () => {
  it('counts a group as one line: 210 answers in 105 groups need no [더 보기]', async () => {
    const events = Array.from({ length: 210 }, (_, i) =>
      answer(`e${i}`, i, { stage: `stage-${Math.floor(i / 2)}` }),
    );
    await renderFeed(events);
    expect(screen.getAllByTestId('u4-feed-group')).toHaveLength(105);
    expect(screen.queryByTestId('u4-feed-more')).toBeNull();
  });

  it('shows the line of a ?event= target past the first page and pages by lines otherwise', async () => {
    const singles = Array.from({ length: 205 }, (_, i) => approval(`A${i}`, minute(i)));
    const tail = [answer('t1', 300), answer('t2', 301)];
    await renderFeed([...singles, ...tail], { eventId: 't2' });
    // The target's line is line 206: the second page is shown with it, its group open.
    // 205 single rows and the open group's 2 rows.
    expect(screen.getAllByTestId('u4-feed-row')).toHaveLength(207);
    expect(screen.getByTestId('u4-feed-group-toggle').getAttribute('aria-expanded')).toBe('true');
    expect(screen.queryByTestId('u4-feed-not-found')).toBeNull();
    expect(screen.queryByTestId('u4-feed-more')).toBeNull();
  });

  it('stops at 200 lines with [더 보기] and tells when the target is not there', async () => {
    const singles = Array.from({ length: 205 }, (_, i) => approval(`A${i}`, minute(i)));
    await renderFeed(singles, { eventId: 'missing' });
    expect(screen.getAllByTestId('u4-feed-row')).toHaveLength(200);
    expect(screen.getByTestId('u4-feed-more')).toBeTruthy();
    expect(screen.getByTestId('u4-feed-not-found')).toBeTruthy();
  });
});
