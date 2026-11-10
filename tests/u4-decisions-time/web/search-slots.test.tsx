// Decision search (BR32, AC2.11.1, AC2.11.2) and the number slots U4 fills (BR33, AC2.1.1,
// AC2.5.1, AC2.7.2).
import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { apiGet, apiSend } from '../../../src/web/api/client.ts';
import { renderApp } from '../../u1-walking-skeleton/web/helpers/render.tsx';
import { makeFake, summaries } from '../../u3-hierarchy-people/web/helpers.ts';
import {
  CLONE_KIM,
  fixture,
  hit,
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
function install(f: FakeU4, u3 = makeFake()) {
  fake = f;
  const handlers = u4Handlers(f, u3);
  vi.mocked(apiGet).mockImplementation(handlers.apiGet as typeof apiGet);
  vi.mocked(apiSend).mockImplementation(handlers.apiSend as typeof apiSend);
}

async function hits() {
  const t = await timelineOf({ audit: { [CLONE_KIM]: fixture('per-question-summary.md') } });
  return {
    t,
    list: t.events
      .filter((e) => e.letter !== null)
      .reverse()
      .map((e) => hit(e)),
  };
}

beforeEach(async () => {
  install(makeU4Fake());
});

const searches = () => fake.gets.filter((p) => p.startsWith('/decisions/search'));

describe('decision search', () => {
  it('keeps the conditions in the address and asks the server with them (BR32.1)', async () => {
    const user = userEvent.setup();
    renderApp('/decisions');
    const q = within(await screen.findByTestId('u4-search-q')).getByRole('textbox');
    await user.type(q, 'split story');
    await user.click(within(screen.getByTestId('u4-search-kind')).getByRole('button'));
    await user.click(await screen.findByRole('option', { name: 'R 변경 요청' }));
    await user.click(within(screen.getByTestId('u4-search-from')).getByRole('textbox'));
    await user.keyboard('2026-05-01');
    fireEvent.click(screen.getByTestId('u4-search-submit'));
    await waitFor(() =>
      expect(new URLSearchParams(window.location.search).get('q')).toBe('split story'),
    );
    const params = new URLSearchParams(window.location.search);
    expect(params.get('kind')).toBe('R');
    expect(params.get('from')).toBe('2026-05-01');
    await waitFor(() =>
      expect(searches().some((p) => p.includes('q=split+story') && p.includes('kind=R'))).toBe(
        true,
      ),
    );
  });

  it("says '조건에 맞는 의사결정이 없습니다' for an empty result", async () => {
    renderApp('/decisions?q=nothing');
    // U28 (BR263.2): the place now draws the empty-state kit once its lazy chunk is in; today's
    // wording is the kit's title (a one-line description is added), so the title is checked.
    const empty = await screen.findByTestId('u4-search-empty');
    expect((await within(empty).findByTestId('empty-state-title')).textContent).toBe(
      '조건에 맞는 의사결정이 없습니다',
    );
    expect(within(empty).getByTestId('empty-state-description').textContent).toBe(
      '검색어나 기간을 바꿔 보세요',
    );
  });

  it('opens a result as the intent detail with that event open (BR32.2, AC2.11.2)', async () => {
    const { t, list } = await hits();
    const f = makeU4Fake([t]);
    f.search = (params) =>
      params.get('q') === 'split' ? list.filter((h) => h.letter === 'R') : list;
    install(f);
    renderApp('/decisions?q=split');
    const link = await screen.findByTestId('u4-search-hit');
    expect(screen.getByTestId('u4-search-results').textContent).toContain(
      'demo-sample › shop › default › sample',
    );
    fireEvent.click(link);
    await waitFor(() =>
      expect(window.location.pathname).toBe(`/intents/${encodeURIComponent(t.intentKey)}`),
    );
    expect(new URLSearchParams(window.location.search).get('event')).toBe(
      list.find((h) => h.letter === 'R')!.eventId,
    );
    await screen.findByTestId('u4-feed');
  });
});

describe('number slots', () => {
  it('shows elapsed, the two decision numbers and the five recent decisions on the dashboard (AC2.1.1)', async () => {
    const { list } = await hits();
    const f = makeU4Fake();
    f.recent = list.filter((h) => ['A', 'R', 'a'].includes(h.letter ?? '')).slice(0, 5);
    install(f);
    renderApp('/');
    expect((await screen.findByTestId('u4-slot-decisions-value')).textContent).toBe(
      '의사결정 12 (사람) · AI 리뷰 3',
    );
    expect((await screen.findByTestId('u4-slot-elapsed')).textContent).toContain(
      '경과 4.1h (대기 1.6h)',
    );
    await waitFor(() => expect(screen.getAllByTestId('u4-slot-recent-item')).toHaveLength(5));
  });

  it('fills the team intent list with elapsed and participants, unresolved clones counted (AC2.5.1)', async () => {
    const u3 = makeFake();
    // Two intents of one team.
    const [first, second] = summaries();
    const spaceKey = first!.spaceKey;
    const intents = [first!, { ...second!, spaceKey, intentKey: `${spaceKey}/261002-second` }];
    u3.spaces[spaceKey] = {
      spaceKey,
      projectKey: intents[0]!.projectKey,
      projectName: intents[0]!.projectName,
      name: intents[0]!.spaceName,
      intentCount: 2,
      orgKey: intents[0]!.orgKey,
      orgName: intents[0]!.orgName,
      intents,
    };
    const f = makeU4Fake();
    f.intentTotals = [
      {
        intentKey: intents[0]!.intentKey,
        elapsedHours: 2.2,
        waitHours: 0.7,
        humanDecisions: 3,
        aiReviews: 1,
        participants: 2,
        unresolvedParticipants: 1,
      },
      {
        intentKey: intents[1]!.intentKey,
        elapsedHours: 0,
        waitHours: 0,
        humanDecisions: 0,
        aiReviews: 0,
        participants: 1,
        unresolvedParticipants: 0,
      },
    ];
    install(f, u3);
    renderApp(`/spaces/${encodeURIComponent(spaceKey)}`);
    await waitFor(() => expect(screen.getAllByTestId('u4-slot-participants')).toHaveLength(2));
    expect(screen.getAllByTestId('u4-slot-participants').map((c) => c.textContent)).toEqual([
      '2명 (미확인 1 포함)',
      '1명',
    ]);
    expect(screen.getAllByTestId('u4-slot-intent-elapsed')[0]!.textContent).toBe(
      '경과 2.2h (대기 0.7h)',
    );
    expect(screen.getByRole('columnheader', { name: '참여자' })).toBeTruthy();
    // One request for the whole table.
    expect(fake.gets.filter((p) => p.includes('perIntent=true'))).toHaveLength(1);
  });

  it("puts '의사결정에서 찾기' below the top-bar search with the typed words (AC2.7.2)", async () => {
    const user = userEvent.setup();
    renderApp('/');
    const box = within(await screen.findByTestId('u3-search')).getByRole('combobox');
    await user.type(box, 'refund 정책');
    const link = await screen.findByTestId('u4-search-footer');
    expect(link.getAttribute('href')).toBe('/decisions?q=refund+%EC%A0%95%EC%B1%85');
  });
});
