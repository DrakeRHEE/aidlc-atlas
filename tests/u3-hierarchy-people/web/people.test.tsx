// People screen (W14; BR18.4-BR18.8, AC2.9.1, AC2.9.2, NFR6.31, NFR6.32, NFR7.7).
import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { PeopleMapping, SaveMappingRequest } from '../../../src/shared/contracts/index.ts';
import { ApiClientError, apiGet, apiSend } from '../../../src/web/api/client.ts';
import { renderApp } from '../../u1-walking-skeleton/web/helpers/render.tsx';
import { attribution, fakeHandlers, makeFake, type FakeU3 } from './helpers.ts';

vi.mock('../../../src/web/api/client.ts', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../../src/web/api/client.ts')>();
  return { ...actual, apiGet: vi.fn(), apiSend: vi.fn() };
});

let fake: FakeU3;
function use(f: FakeU3) {
  fake = f;
  const handlers = fakeHandlers(fake);
  vi.mocked(apiGet).mockImplementation(handlers.apiGet as typeof apiGet);
  vi.mocked(apiSend).mockImplementation(handlers.apiSend as typeof apiSend);
}
beforeEach(() => use(makeFake()));

const lastPut = () => {
  const puts = fake.sent.filter((s) => s.method === 'PUT' && s.path === '/people/mapping');
  return puts.at(-1)?.body as SaveMappingRequest | undefined;
};

describe('people screen', () => {
  it('shows the basis as text: "(git)", "(매핑표)" and "미확인" (NFR7.7)', async () => {
    const f = makeFake();
    f.people = {
      ...f.people,
      unresolvedClones: [
        attribution({ cloneId: 'u-1' }),
        attribution({
          cloneId: 'u-2',
          basis: 'git',
          personId: 'git:a@example.com',
          displayName: 'Ann',
          gitAuthors: [{ name: 'Ann', email: 'a@example.com', files: 2 }],
          unknownReason: null,
        }),
        attribution({
          cloneId: 'u-3',
          basis: 'mapping',
          personId: 'p-000000000001',
          displayName: 'Kim Minji',
          unknownReason: null,
        }),
      ],
    };
    use(f);
    renderApp('/people');
    const table = await screen.findByTestId('people-unresolved');
    await waitFor(() => expect(within(table).getAllByTestId('u3-attribution')).toHaveLength(3));
    expect(
      within(table)
        .getAllByTestId('u3-attribution')
        .map((a) => a.textContent),
      // U38 (BR385.2): the people table's source badges lose their parentheses (tinted badge); the
      // attribution text keeps "(git)" / "(매핑표)".
    ).toEqual(['미확인', 'Ann (git)', 'Kim Minji (매핑표)']);
    const people = screen.getByTestId('people-table');
    expect(within(people).getAllByText('매핑표')).toHaveLength(2);
    expect(within(people).getByText('git')).toBeTruthy();
  });

  it('links an unresolved clone to an existing person and sends the whole table (AC2.9.1)', async () => {
    const user = userEvent.setup();
    renderApp('/people');
    const table = await screen.findByTestId('people-unresolved');
    await user.click(await within(table).findByTestId('people-link'));
    const modal = await screen.findByTestId('people-link-modal');
    await user.click(within(screen.getByTestId('people-link-person')).getByRole('button'));
    await user.click(await screen.findByRole('option', { name: /Park Seoyeon/ }));
    await user.click(screen.getByTestId('people-link-save'));
    await waitFor(() => expect(lastPut()).toBeDefined());
    expect(lastPut()).toEqual({
      mapping: {
        people: fake.mapping.people,
        cloneLinks: [
          { cloneId: 'd72960f85ba5-aadeae2f1546', personId: 'p-000000000001' },
          { cloneId: 'c21ec8c54d10-4e92ffbd550b', personId: 'p-000000000002' },
        ],
        botOverrides: [],
      },
      baseUpdatedAt: null,
    });
    expect(modal).toBeTruthy();
  });

  it('merges a "may be the same person" suggestion into one mapping-table person (AC2.9.2)', async () => {
    const user = userEvent.setup();
    renderApp('/people');
    const suggestions = await screen.findByTestId('people-suggestions');
    expect(await within(suggestions).findByTestId('people-suggestion')).toBeTruthy();
    expect(within(suggestions).getByTestId('people-suggestion').textContent).toBe(
      'park seoyeon · Park Seoyeon',
    );
    await user.click(within(suggestions).getByTestId('people-merge'));
    await waitFor(() => expect(lastPut()).toBeDefined());
    const people = lastPut()!.mapping.people;
    expect(people).toHaveLength(2);
    expect(people.find((p) => p.personId === 'p-000000000002')?.emails).toEqual([
      'park@example.com',
      'seoyeon@example.com',
    ]);
  });

  it('says the table changed elsewhere on 409 and refreshes on request (BR18.6, NFR6.32)', async () => {
    const user = userEvent.setup();
    fake.failMapping = new ApiClientError('CONFLICT', 409, 'req-409', { reason: 'stale-mapping' });
    renderApp('/people');
    await user.click(
      await within(await screen.findByTestId('people-suggestions')).findByTestId('people-merge'),
    );
    const alert = await screen.findByTestId('people-conflict');
    expect(alert.textContent).toContain('다른 곳에서 매핑표가 바뀌었습니다');
    const before = fake.gets.filter((g) => g === '/people/mapping').length;
    await user.click(within(alert).getByTestId('people-refresh'));
    await waitFor(() =>
      expect(fake.gets.filter((g) => g === '/people/mapping').length).toBe(before + 1),
    );
    await waitFor(() => expect(screen.queryByTestId('people-conflict')).toBeNull());
  });

  it('shows which field was wrong on 400 and keeps the previous table (BR18.6)', async () => {
    const user = userEvent.setup();
    fake.failMapping = new ApiClientError('INVALID_INPUT', 400, 'req-400', {
      fields: [{ field: 'people[1].emails[0]', reason: 'format' }],
    });
    const before: PeopleMapping = fake.mapping;
    renderApp('/people');
    await user.click(
      await within(await screen.findByTestId('people-suggestions')).findByTestId('people-merge'),
    );
    expect((await screen.findByTestId('people-invalid')).textContent).toContain(
      'people[1].emails[0]',
    );
    expect(fake.mapping).toBe(before);
  });

  it('offers [샘플 매핑표 처음으로] in demo mode only', async () => {
    const user = userEvent.setup();
    const { unmount } = renderApp('/people');
    await user.click(await screen.findByTestId('people-reset-demo'));
    await waitFor(() =>
      expect(fake.sent).toContainEqual({
        method: 'DELETE',
        path: '/people/mapping',
        body: undefined,
      }),
    );
    unmount();
    const real = makeFake();
    real.dataMode = 'real';
    use(real);
    renderApp('/people');
    await screen.findByTestId('people-counts');
    expect(screen.queryByTestId('people-reset-demo')).toBeNull();
  });

  it('heads the screen with the unresolved and bot counts (NFR6.31)', async () => {
    const f = makeFake();
    f.peopleMeta = { unresolvedClones: 7, unresolvedBots: 2, demoMappingBroken: true };
    use(f);
    renderApp('/people');
    expect((await screen.findByTestId('people-counts')).textContent).toBe(
      '미확인 클론 7개(봇 2개)',
    );
    expect(screen.getByTestId('people-demo-broken')).toBeTruthy();
  });
});
