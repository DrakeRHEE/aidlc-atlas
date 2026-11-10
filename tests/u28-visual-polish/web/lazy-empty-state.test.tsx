// U28 lazy empty state (BR263.1-BR263.4; NFR1.281, NFR6.281; performance-design.md section 1):
// the fallback line (today's wording + the place's old action button) until the chunk arrives,
// the EmptyStateKit after, the fallback line again when the chunk or its render fails (other
// elements untouched, no retry button), a new attempt on the next mount, and ko / en wording.
import { act, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { ComponentType } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import EmptyStates from '../../../src/web/app-shell/empty-states/EmptyStates.tsx';
import {
  LazyEmptyState,
  lazyEmptyState,
  type EmptyStatesProps,
} from '../../../src/web/app-shell/empty-states/LazyEmptyState.tsx';
import { renderInShell } from '../../u14-polish-fixes/web/helpers.tsx';

type Module = { default: ComponentType<EmptyStatesProps> };

/** A loader whose promise the test settles by hand. */
function controlledLoader() {
  const pending: Array<{ resolve(m: Module): void; reject(e: Error): void }> = [];
  const load = vi.fn(
    () =>
      new Promise<Module>((resolve, reject) => {
        pending.push({ resolve, reject });
      }),
  );
  return { load, pending };
}

let warn: ReturnType<typeof vi.spyOn>;
let error: ReturnType<typeof vi.spyOn>;
beforeEach(() => {
  warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
  error = vi.spyOn(console, 'error').mockImplementation(() => undefined);
});
afterEach(() => vi.restoreAllMocks());

describe('U28 LazyEmptyState (BR263.3, NFR1.281, NFR6.281)', () => {
  it('shows the fallback line with the old action button until the chunk arrives, then the kit', async () => {
    const user = userEvent.setup();
    const onClick = vi.fn();
    const { load, pending } = controlledLoader();
    const Place = lazyEmptyState(load);
    renderInShell(
      <Place
        place="intents.list"
        fallback="조건에 맞는 인텐트가 없습니다"
        action={{ label: '필터 지우기', onClick, fallbackTestId: 'u3-intent-clear' }}
        testId="u3-intent-empty"
      />,
    );
    const wrapper = screen.getByTestId('u3-intent-empty');
    expect(within(wrapper).getByTestId('empty-state-fallback').textContent).toContain(
      '조건에 맞는 인텐트가 없습니다',
    );
    await user.click(within(wrapper).getByTestId('u3-intent-clear'));
    expect(onClick).toHaveBeenCalledTimes(1);
    await waitFor(() => expect(load).toHaveBeenCalledTimes(1));
    await act(async () => pending[0]!.resolve({ default: EmptyStates }));
    expect(within(wrapper).getByTestId('empty-state-title').textContent).toBe(
      '조건에 맞는 인텐트가 없습니다',
    );
    expect(within(wrapper).getByTestId('empty-state-description').textContent).toBe(
      '필터를 바꾸거나 지우면 다시 보입니다',
    );
    expect(within(wrapper).queryByTestId('u3-intent-clear')).toBeNull();
    await user.click(within(wrapper).getByTestId('empty-state-action'));
    expect(onClick).toHaveBeenCalledTimes(2);
  });

  it('loads the real chunk and draws the positive ✓ tone for unresolved clones', async () => {
    renderInShell(
      <LazyEmptyState
        place="people.unresolved"
        fallback="미확인 클론이 없습니다"
        testId="people-unresolved-empty"
      />,
    );
    const wrapper = screen.getByTestId('people-unresolved-empty');
    const kit = await within(wrapper).findByTestId('empty-state');
    expect(kit.dataset.positive).toBe('true');
    expect(within(kit).getByTestId('empty-state-check').getAttribute('aria-hidden')).toBe('true');
    expect(within(kit).getByTestId('empty-state-title').textContent).toBe(
      '모든 클론이 사람과 연결됐습니다',
    );
    expect(within(kit).queryByTestId('empty-state-action')).toBeNull();
  });

  it('keeps the fallback line and its working button when the chunk fails, other elements stay', async () => {
    const user = userEvent.setup();
    const onClick = vi.fn();
    const Place = lazyEmptyState(() => Promise.reject(new TypeError('chunk failed')));
    renderInShell(
      <div>
        <p data-testid="sibling">table header</p>
        <Place
          place="intents.list"
          fallback="조건에 맞는 인텐트가 없습니다"
          action={{ label: '필터 지우기', onClick, fallbackTestId: 'u3-intent-clear' }}
          testId="u3-intent-empty"
        />
      </div>,
    );
    await waitFor(() =>
      expect(warn).toHaveBeenCalledWith('u28-empty-state-failed', 'intents.list', 'TypeError'),
    );
    const wrapper = screen.getByTestId('u3-intent-empty');
    expect(within(wrapper).getByTestId('empty-state-fallback').textContent).toContain(
      '조건에 맞는 인텐트가 없습니다',
    );
    expect(within(wrapper).queryByTestId('empty-state')).toBeNull();
    await user.click(within(wrapper).getByTestId('u3-intent-clear'));
    expect(onClick).toHaveBeenCalledTimes(1);
    expect(screen.getByTestId('sibling').textContent).toBe('table header');
    // No retry button of its own (the empty state is a secondary form).
    expect(screen.getAllByRole('button')).toHaveLength(1);
  });

  it('tries again on the next mount after a failure', async () => {
    let calls = 0;
    const Place = lazyEmptyState(() => {
      calls += 1;
      return calls === 1
        ? Promise.reject(new Error('offline'))
        : Promise.resolve({ default: EmptyStates });
    });
    const first = renderInShell(<Place place="cost.table" fallback="비용이 없습니다" testId="t" />);
    await waitFor(() =>
      expect(warn).toHaveBeenCalledWith('u28-empty-state-failed', 'cost.table', 'Error'),
    );
    expect(screen.getByTestId('empty-state-fallback').textContent).toBe('비용이 없습니다');
    first.unmount();
    renderInShell(<Place place="cost.table" fallback="비용이 없습니다" testId="t" />);
    expect(await screen.findByTestId('empty-state-description')).toBeTruthy();
    expect(screen.getByTestId('empty-state-title').textContent).toBe('비용이 없습니다');
    expect(calls).toBe(2);
  });

  it('keeps the fallback line when the chunk renders with an error (boundary per place)', async () => {
    const Broken: ComponentType<EmptyStatesProps> = () => {
      throw new RangeError('render failed');
    };
    const Place = lazyEmptyState(() => Promise.resolve({ default: Broken }));
    renderInShell(
      <>
        <Place place="trace.list" fallback="인텐트가 없습니다" testId="broken" />
        <LazyEmptyState place="space.intents" fallback="팀 인텐트 없음" testId="healthy" />
      </>,
    );
    await waitFor(() =>
      expect(warn).toHaveBeenCalledWith('u28-empty-state-failed', 'trace.list', 'RangeError'),
    );
    expect(
      within(screen.getByTestId('broken')).getByTestId('empty-state-fallback').textContent,
    ).toBe('인텐트가 없습니다');
    expect(await within(screen.getByTestId('healthy')).findByTestId('empty-state')).toBeTruthy();
  });

  it('ignores a chunk that resolves right after unmount: no warning, error or state update', async () => {
    const { load, pending } = controlledLoader();
    const rendered = vi.fn();
    const Counting: ComponentType<EmptyStatesProps> = (props) => {
      rendered(props.place);
      return <EmptyStates {...props} />;
    };
    const Place = lazyEmptyState(load);
    const view = renderInShell(<Place place="cost.table" fallback="비용이 없습니다" testId="t" />);
    await waitFor(() => expect(load).toHaveBeenCalledTimes(1));
    view.unmount();
    await act(async () => pending[0]!.resolve({ default: Counting }));
    expect(rendered).not.toHaveBeenCalled();
    expect(error).not.toHaveBeenCalled();
    expect(warn).not.toHaveBeenCalled();
  });

  it('draws the kit on the first render of a later mount, with no new load', async () => {
    const { load, pending } = controlledLoader();
    const Place = lazyEmptyState(load);
    const first = renderInShell(<Place place="cost.table" fallback="비용이 없습니다" testId="t" />);
    await waitFor(() => expect(load).toHaveBeenCalledTimes(1));
    await act(async () => pending[0]!.resolve({ default: EmptyStates }));
    expect(screen.getByTestId('empty-state-title').textContent).toBe('비용이 없습니다');
    first.unmount();
    renderInShell(<Place place="cost.table" fallback="비용이 없습니다" testId="t" />);
    // Synchronously after render: the kit, never the fallback line.
    expect(screen.getByTestId('empty-state')).toBeTruthy();
    expect(screen.queryByTestId('empty-state-fallback')).toBeNull();
    await act(async () => undefined);
    expect(load).toHaveBeenCalledTimes(1);
  });

  it('uses the English wording in en and the fallback line for an unknown place', async () => {
    renderInShell(
      <LazyEmptyState place="explorer.first" fallback="Pick something" testId="explorer" />,
      { lang: 'en' },
    );
    const wrapper = screen.getByTestId('explorer');
    expect((await within(wrapper).findByTestId('empty-state-title')).textContent).toBe(
      'Pick an organization to start',
    );
    expect(within(wrapper).getByTestId('empty-state-description').textContent).toBe(
      'Choose an organization or project in the tree to see its details',
    );
    renderInShell(<EmptyStates place="people.nowhere" fallback="old line" />);
    expect(screen.getAllByTestId('empty-state-fallback').at(-1)!.textContent).toBe('old line');
  });
});
