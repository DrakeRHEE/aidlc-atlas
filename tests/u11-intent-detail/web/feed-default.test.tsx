// U11 feed view (BR87.1, BR84.4; AC5.2.1): the feed opens on people's decisions, [전체 보기]
// shows every event without a new request, a ?event= row that is not a person's decision
// (an automatic approval) opens "전체 보기" with that row shown, and the kind, person and stage
// filters still apply together with the view.
import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { DecisionEvent } from '../../../src/shared/contracts/index.ts';
import { apiGet, apiSend } from '../../../src/web/api/client.ts';
import { DecisionFeed } from '../../../src/web/u4-decisions-time/feed/DecisionFeed.tsx';
import { makeFake } from '../../u3-hierarchy-people/web/helpers.ts';
import { approval, at, event, rejection } from '../../u4-decisions-time/fixtures/time-inputs.ts';
import {
  CLONE_KIM,
  detailOf,
  fixture,
  makeU4Fake,
  timelineOf,
  u4Handlers,
  type FakeU4,
} from '../../u4-decisions-time/web/helpers.ts';
import { renderPart } from './helpers.tsx';

vi.mock('../../../src/web/api/client.ts', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../../src/web/api/client.ts')>();
  return { ...actual, apiGet: vi.fn(), apiSend: vi.fn() };
});

let fake: FakeU4;
beforeEach(() => {
  fake = makeU4Fake();
  const handlers = u4Handlers(fake, makeFake());
  vi.mocked(apiGet).mockImplementation(handlers.apiGet as typeof apiGet);
  vi.mocked(apiSend).mockImplementation(handlers.apiSend as typeof apiSend);
});

const park = { personKey: 'p-park', personId: 'p-park', displayName: 'Park Seoyeon' };
const EVENTS: DecisionEvent[] = [
  approval('A1', at('10:00')),
  rejection('R1', at('10:05'), 'p-park'),
  event({ eventId: 'a1', occurredAt: at('10:10'), stage: 'user-stories', ...park }),
  {
    ...approval('auto', at('10:20')),
    subkind: 'autonomous',
    actorKind: 'agent',
    personKey: 'agent',
  },
  event({
    eventId: 'rv',
    occurredAt: at('10:30'),
    kind: 'review',
    letter: 'RV',
    subkind: null,
    actorKind: 'ai-reviewer',
    personKey: 'ai:reviewer',
    personId: null,
    personBasis: null,
    displayName: 'reviewer',
  }),
];

async function renderFeed(overrides: Parameters<typeof detailOf>[1] = {}) {
  const t = await timelineOf({ audit: { [CLONE_KIM]: fixture('ac-3-1-1.md') } });
  renderPart(<DecisionFeed />, detailOf(t, { events: EVENTS, segments: [], ...overrides }));
}

const rowIds = () =>
  screen.queryAllByTestId('u4-feed-row').map((r) => r.getAttribute('data-event-id'));
const scopeButton = (name: string) => screen.getByRole('button', { name });

describe("feed view: people's decisions by default (BR87.1)", () => {
  it("opens on people's decisions only (AC5.2.1)", async () => {
    await renderFeed();
    expect(rowIds()).toEqual(['A1', 'R1', 'a1']);
    expect(scopeButton('사람 결정만').getAttribute('aria-pressed')).toBe('true');
  });

  it('shows every event with [전체 보기] and goes back, without asking the server again', async () => {
    await renderFeed();
    const before = fake.gets.length;
    fireEvent.click(scopeButton('전체 보기'));
    expect(rowIds()).toEqual(['A1', 'R1', 'a1', 'auto', 'rv']);
    fireEvent.click(scopeButton('사람 결정만'));
    expect(rowIds()).toEqual(['A1', 'R1', 'a1']);
    expect(fake.gets.length).toBe(before);
  });

  it('opens "전체 보기" with the target row when ?event= names an automatic approval (BR30.3)', async () => {
    await renderFeed({ eventId: 'auto' });
    expect(scopeButton('전체 보기').getAttribute('aria-pressed')).toBe('true');
    expect(rowIds()).toContain('auto');
    const all = await waitFor(() => screen.getAllByTestId('u4-feed-row'));
    expect(all.length).toBe(5);
  });

  it('applies the kind and person filters together with the view', async () => {
    await renderFeed();
    const user = userEvent.setup();
    await user.click(within(screen.getByTestId('u4-feed-person')).getByRole('button'));
    await user.click(await screen.findByRole('option', { name: 'Park Seoyeon' }));
    await waitFor(() => expect(rowIds()).toEqual(['R1', 'a1']));
    await user.click(within(screen.getByTestId('u4-feed-kind')).getByRole('button'));
    await user.click(await screen.findByRole('option', { name: '변경 요청' }));
    await waitFor(() => expect(rowIds()).toEqual(['R1']));
  });

  it('applies the stage selection together with the view (BR84.4)', async () => {
    await renderFeed({ selection: { stage: 'user-stories', unit: null } });
    expect(rowIds()).toEqual(['a1']);
    fireEvent.click(scopeButton('전체 보기'));
    expect(rowIds()).toEqual(['a1']);
  });
});
