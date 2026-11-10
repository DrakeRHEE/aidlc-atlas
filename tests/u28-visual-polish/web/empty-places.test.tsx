// U28 empty states on the screens (US10.1 AC10.1.1, AC10.1.2; BR263.1, BR263.2, BR263.4): the
// people screen's three places (unresolved clones with the ✓ tone, merge suggestions, the people
// list), the explorer's first screen, the intent list's [Clear filters] as the kit's action, and
// the team detail's intent list - each inside the place's existing (or new) test id. Made-up
// data from the existing fakes.
import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { apiGet, apiSend } from '../../../src/web/api/client.ts';
import { resetU2State } from '../../../src/web/u2-ingestion/store.ts';
import { renderApp } from '../../u1-walking-skeleton/web/helpers/render.tsx';
import {
  fakeHandlers as u2Handlers,
  makeFake as makeU2Fake,
} from '../../u2-ingestion/web/helpers.ts';
import type { SpaceSummary } from '../../../src/shared/contracts/index.ts';
import { fakeHandlers, makeFake, type FakeU3 } from '../../u3-hierarchy-people/web/helpers.ts';

/** A made-up team summary (the U3 details test's shape, typed by the C-contract). */
const space = (projectKey: string, name: string, intentCount = 1): SpaceSummary => ({
  spaceKey: `${projectKey}/${name}`,
  projectKey,
  projectName: projectKey.split('/').pop() ?? projectKey,
  name,
  intentCount,
  orgKey: 'github.com/demo-platform',
});

vi.mock('../../../src/web/api/client.ts', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../../src/web/api/client.ts')>();
  return { ...actual, apiGet: vi.fn(), apiSend: vi.fn() };
});

function use(handlers: { apiGet: unknown; apiSend: unknown }) {
  vi.mocked(apiGet).mockImplementation(handlers.apiGet as typeof apiGet);
  vi.mocked(apiSend).mockImplementation(handlers.apiSend as typeof apiSend);
}

let fake: FakeU3;
beforeEach(() => {
  fake = makeFake();
  use(fakeHandlers(fake));
});

/** The kit drawn inside a place's test id, once the lazy chunk is in. */
async function kitIn(testId: string) {
  const place = await screen.findByTestId(testId);
  return within(place).findByTestId('empty-state');
}

describe('U28 people screen empty states (BR263.1, AC10.1.2)', () => {
  it('draws the three places with their titles, descriptions and the ✓ tone for clones', async () => {
    fake.people = { ...fake.people, people: [], unresolvedClones: [], mergeSuggestions: [] };
    renderApp('/people');
    const clones = await kitIn('people-unresolved-empty');
    expect(clones.dataset.positive).toBe('true');
    expect(within(clones).getByTestId('empty-state-title').textContent).toBe(
      '모든 클론이 사람과 연결됐습니다',
    );
    expect(within(clones).getByTestId('empty-state-description').textContent).toBe(
      '새 클론이 생기면 여기에 나타납니다',
    );
    const merge = await kitIn('people-suggestions-empty');
    expect(merge.dataset.positive).toBe('false');
    expect(within(merge).getByTestId('empty-state-title').textContent).toBe('묶을 후보가 없습니다');
    const list = await kitIn('people-list-empty');
    expect(within(list).getByTestId('empty-state-title').textContent).toBe('아직 사람이 없습니다');
    expect(within(list).getByTestId('empty-state-description').textContent).toBe(
      '기록에 Git 작성자가 모이면 여기에 보입니다',
    );
    // The tables' own headers and the other parts of the screen stay.
    expect(screen.getByTestId('people-unresolved')).toBeTruthy();
    expect(screen.getByTestId('people-suggestions')).toBeTruthy();
  });
});

describe('U28 explorer first screen (BR263.1, AC10.1.1)', () => {
  it('draws "pick an organization" with its description in the explorer', async () => {
    resetU2State();
    use(u2Handlers(makeU2Fake()));
    renderApp('/explore');
    const kit = await kitIn('explorer-no-selection');
    expect(within(kit).getByTestId('empty-state-title').textContent).toBe('조직을 골라 시작하세요');
    expect(within(kit).getByTestId('empty-state-description').textContent).toBe(
      '왼쪽 트리에서 조직이나 프로젝트를 고르면 상세가 보입니다',
    );
    expect(within(kit).queryByTestId('empty-state-action')).toBeNull();
  });
});

describe('U28 frequently seen tables (BR263.2, BR263.4)', () => {
  it('moves [Clear filters] into the kit of the intent list and keeps it working', async () => {
    const user = userEvent.setup();
    renderApp(`/intents?orgKey=${encodeURIComponent('github.com/nobody')}`);
    const kit = await kitIn('u3-intent-empty');
    expect(within(kit).getByTestId('empty-state-title').textContent).toBe(
      '조건에 맞는 인텐트가 없습니다',
    );
    expect(within(kit).getByTestId('empty-state-description').textContent).toBe(
      '필터를 바꾸거나 지우면 다시 보입니다',
    );
    expect(screen.queryByTestId('u3-intent-clear')).toBeNull();
    await user.click(within(kit).getByTestId('empty-state-action'));
    await waitFor(() => expect(window.location.search).toBe(''));
  });

  it("keeps today's wording as the title of the team detail's empty intent list", async () => {
    const s = space('github.com/acme/api', 'empty', 0);
    fake.spaces[s.spaceKey] = { ...s, orgName: 'acme', intents: [] };
    renderApp(`/spaces/${encodeURIComponent(s.spaceKey)}`);
    const kit = await kitIn('space-empty');
    expect(within(kit).getByTestId('empty-state-title').textContent).toBe(
      '이 팀에는 아직 인텐트가 없습니다',
    );
    expect(within(kit).getByTestId('empty-state-description').textContent).toBe(
      '이 팀의 첫 인텐트가 기록되면 여기에 보입니다',
    );
  });
});
