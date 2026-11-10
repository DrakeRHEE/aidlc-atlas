// U27 feed group line (BR251.2, BR251.4, NFR3.271, NFR8.271; AC8.2.1-AC8.2.3): the folded line
// shows the kind badge (an answer record its kind name), the count and the stage, a button with
// aria-expanded worked by click, Enter and Space opens the run's own rows, a ?event= target in
// a group opens the group and that row (pinned-open), A/R/D rows stay single as before, and the
// words exist in Korean and English. Made-up events from the U4 typed builders.
import { fireEvent, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { DecisionEvent } from '../../../src/shared/contracts/index.ts';
import { apiGet, apiSend } from '../../../src/web/api/client.ts';
import { DecisionFeed } from '../../../src/web/u4-decisions-time/feed/DecisionFeed.tsx';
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

beforeEach(() => {
  const handlers = u4Handlers(makeU4Fake(), makeFake());
  vi.mocked(apiGet).mockImplementation(handlers.apiGet as typeof apiGet);
  vi.mocked(apiSend).mockImplementation(handlers.apiSend as typeof apiSend);
});

const answers = (n: number, stage = 'practices-discovery'): DecisionEvent[] =>
  Array.from({ length: n }, (_, i) =>
    event({
      eventId: `a${i + 1}`,
      occurredAt: at(`10:${String(i).padStart(2, '0')}`),
      stage,
      answerText: `Made-up answer ${i + 1}`,
    }),
  );
const record = (id: string, hhmm: string) =>
  event({
    eventId: id,
    occurredAt: at(hhmm),
    kind: 'answer-record',
    letter: null,
    subkind: null,
    answerText: `Made-up record ${id}`,
  });

async function renderFeed(
  events: DecisionEvent[],
  extra: Parameters<typeof detailOf>[1] = {},
  lang: 'ko' | 'en' = 'ko',
) {
  const t = await timelineOf({ audit: { [CLONE_KIM]: fixture('ac-3-1-1.md') } });
  return renderPart(<DecisionFeed />, detailOf(t, { events, segments: [], ...extra }), { lang });
}

const toggle = () => screen.getByTestId('u4-feed-group-toggle');
const rowIds = () =>
  screen.queryAllByTestId('u4-feed-row').map((r) => r.getAttribute('data-event-id'));

describe('feed group line (BR251.4)', () => {
  it('folds a run into one line with the badge, the count and the stage (AC8.2.1)', async () => {
    await renderFeed(answers(12));
    const groups = screen.getAllByTestId('u4-feed-group');
    expect(groups).toHaveLength(1);
    expect(groups[0]!.getAttribute('data-group-key')).toBe('a1');
    expect(groups[0]!.getAttribute('data-count')).toBe('12');
    expect(within(toggle()).getByTestId('decision-kind-badge').textContent).toBe('• a 답변');
    expect(toggle().textContent).toContain('12건 — practices-discovery');
    expect(toggle().getAttribute('aria-expanded')).toBe('false');
    expect(rowIds()).toEqual([]);
  });

  it('opens and closes the run with a click, showing every row of it', async () => {
    await renderFeed(answers(3));
    fireEvent.click(toggle());
    expect(toggle().getAttribute('aria-expanded')).toBe('true');
    expect(rowIds()).toEqual(['a1', 'a2', 'a3']);
    const controls = toggle().getAttribute('aria-controls')!;
    expect(
      document.getElementById(controls)?.querySelectorAll('[data-testid="u4-feed-row"]'),
    ).toHaveLength(3);
    fireEvent.click(toggle());
    expect(toggle().getAttribute('aria-expanded')).toBe('false');
    expect(rowIds()).toEqual([]);
  });

  it('works the toggle with Enter and Space (NFR3.271)', async () => {
    await renderFeed(answers(2));
    const user = userEvent.setup();
    toggle().focus();
    await user.keyboard('{Enter}');
    expect(toggle().getAttribute('aria-expanded')).toBe('true');
    await user.keyboard(' ');
    expect(toggle().getAttribute('aria-expanded')).toBe('false');
    expect(document.activeElement).toBe(toggle());
  });

  it('names an answer-record run by its kind instead of a badge (BR251.2, FD review R-02)', async () => {
    await renderFeed([record('r1', '10:00'), record('r2', '10:01')]);
    fireEvent.click(screen.getByRole('button', { name: '전체 보기' }));
    expect(toggle().textContent).toContain('답변 기록 2건 — intent-capture');
    expect(within(toggle()).queryByTestId('decision-kind-badge')).toBeNull();
  });

  it('opens the group and the target row of ?event= inside it (pinned-open, AC8.2.3)', async () => {
    await renderFeed(answers(4), { eventId: 'a3' });
    expect(toggle().getAttribute('aria-expanded')).toBe('true');
    const target = screen
      .getAllByTestId('u4-feed-row')
      .find((r) => r.getAttribute('data-event-id') === 'a3')!;
    expect(target.textContent).toContain('Made-up answer 3');
    // The target row starts open (BR30.3); the group's other rows start closed.
    const expanded = (id: string) =>
      screen
        .getAllByTestId('u4-feed-row')
        .find((r) => r.getAttribute('data-event-id') === id)!
        .querySelector('[aria-expanded]')!
        .getAttribute('aria-expanded');
    expect(expanded('a3')).toBe('true');
    expect(expanded('a1')).toBe('false');
    expect(screen.queryByTestId('u4-feed-not-found')).toBeNull();
  });

  it('keeps approvals as single rows with their header, as before (AC8.2.2)', async () => {
    await renderFeed([approval('A1', at('10:00')), approval('A2', at('10:01'))]);
    expect(screen.queryAllByTestId('u4-feed-group')).toHaveLength(0);
    expect(rowIds()).toEqual(['A1', 'A2']);
    const heads = screen.getAllByTestId('u4-feed-head');
    expect(within(heads[0]!).getByTestId('decision-kind-badge').textContent).toBe('● A 승인');
    expect(heads[1]!.textContent).toContain('Kim Minji');
  });

  it('writes the group line in English (NFR8.271)', async () => {
    await renderFeed(answers(3), {}, 'en');
    expect(toggle().textContent).toContain('3 entries — practices-discovery');
    fireEvent.click(screen.getByRole('button', { name: 'Show all' }));
    expect(toggle().getAttribute('aria-expanded')).toBe('false');
  });

  it('writes the answer-record run name in English', async () => {
    await renderFeed([record('r1', '10:00'), record('r2', '10:01')], {}, 'en');
    fireEvent.click(screen.getByRole('button', { name: 'Show all' }));
    expect(toggle().textContent).toContain('Answer record 2 entries — intent-capture');
  });
});
