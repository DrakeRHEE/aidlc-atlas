// U12 HeroSlot (BR89.3, BR89.4; AC2.1.1, AC2.1.5, AC2.1.6; NFR3.21, NFR6.23): four cards in
// order with their meaning, the current-week hollow point, the no-cost state, [표로 보기] with
// focus, the first loading state, the last values while reloading, the error with [다시 시도]
// and an answer of the wrong shape.
import { act, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ApiClientError, apiGet, apiSend } from '../../../src/web/api/client.ts';
import { HeroSlot } from '../../../src/web/u8-reports-analytics/HeroSlot.tsx';
import { cost, emptyHeroData, heroData, humanShare } from '../fixtures/hero-answer.ts';
import { heroHandlers, makeHeroFake, renderInShell, type HeroFake } from './helpers.tsx';

vi.mock('../../../src/web/api/client.ts', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../../src/web/api/client.ts')>();
  return { ...actual, apiGet: vi.fn(), apiSend: vi.fn() };
});

let hero: HeroFake;
beforeEach(() => {
  hero = makeHeroFake();
  const handlers = heroHandlers(hero);
  vi.mocked(apiGet).mockImplementation(handlers.apiGet as typeof apiGet);
  vi.mocked(apiSend).mockImplementation(handlers.apiSend as typeof apiSend);
});

const renderHero = () => renderInShell(<HeroSlot slotId="dashboard.hero" context={{}} />);
const cards = () => screen.getAllByTestId('hero-metric-card');
const ready = () => waitFor(() => expect(screen.getByTestId('hero').dataset.phase).toBe('ready'));

/** Changes the snapshot /status reports and asks it again (the shell's dataVersion moves). */
async function newSnapshot(id: string) {
  hero.snapshotId = id;
  const button = screen.getByTestId('refresh-status');
  const before = button.dataset.version;
  await act(async () => button.click());
  await waitFor(() => expect(button.dataset.version).not.toBe(before));
}

describe('U12 HeroSlot', () => {
  it('AC2.1.1: draws the four cards in order, each with its value and one-line meaning', async () => {
    renderHero();
    await ready();
    expect(screen.getByTestId('hero-heading').textContent).toBe('핵심 지표');
    expect(screen.getByTestId('hero-period').textContent).toBe(
      '최근 8주 · 샘플 데이터 · 서버 시간대 Asia/Seoul',
    );
    expect(cards().map((c) => within(c).getAllByText(/./)[0]!.textContent)).toEqual([
      '사람 차례',
      '비용 (추정)',
      '사람 결정 추적률',
      '자동화율',
    ]);
    expect(cards().map((c) => within(c).getByTestId('hero-metric-meaning').textContent)).toEqual([
      '전체 경과 중 사람 차례',
      '단계가 끝난 날 기준',
      '결정마다 책임자가 남음',
      '단계 승인 중 자동',
    ]);
    expect(within(cards()[0]!).getByTestId('hero-metric-value').textContent).toContain('25%');
    expect(screen.getAllByTestId('sparkline')).toHaveLength(4);
  });

  it('AC2.1.5: draws the current week as a hollow point named "이번 주 진행 중"', async () => {
    renderHero();
    await ready();
    const first = within(cards()[0]!);
    const dots = first.getAllByTestId('sparkline-dot');
    expect(dots[dots.length - 1]!.getAttribute('data-hollow')).toBe('true');
    expect(dots.filter((d) => d.getAttribute('data-hollow') === 'true')).toHaveLength(1);
    expect(first.getByTestId('sparkline').getAttribute('aria-label')).toContain(
      '이번 주 진행 중 15',
    );
    expect(first.getByTestId('sparkline').getAttribute('aria-label')).toContain('기록 없음');
  });

  it('AC2.1.6: shows "비용 정보 없음" when there never was a cost record', async () => {
    hero.replies.push({ data: emptyHeroData() });
    renderHero();
    await ready();
    const costCard = cards()[1]!;
    expect(costCard.dataset.state).toBe('no-cost');
    expect(costCard.textContent).toContain('비용 정보 없음');
    expect(costCard.textContent).toContain('Claude Code 작업이 없어 비용 정보가 없습니다');
    expect(cards()[3]!.dataset.state).toBe('empty');
    expect(cards()[3]!.textContent).toContain('—');
  });

  // U39 (BR394.2): [표로 보기] is the U38 TableViewToggle now - the table takes the cards' place,
  // the focus stays on the toggle and one polite line names the table (was: an expandable
  // section whose title got the focus).
  it('switches [표로 보기] to one table of the eight weeks in the cards place, the focus kept', async () => {
    const user = userEvent.setup();
    renderHero();
    await ready();
    const toggle = screen.getByRole('button', { name: '표로 보기' });
    expect(toggle.getAttribute('aria-controls')).toBe('dashboard-hero-view');
    await user.click(toggle);
    expect(screen.queryAllByTestId('hero-metric-card')).toHaveLength(0);
    await waitFor(() => expect(document.activeElement).toBe(toggle));
    expect(screen.getByTestId('table-view-toggle-live').textContent).toBe('표로 바뀜');
    expect(screen.getByTestId('hero-table-title').textContent).toBe('핵심 지표 주별 값');
    const table = screen.getByRole('table');
    const rows = within(table).getAllByRole('row');
    expect(rows).toHaveLength(9);
    expect(rows[8]!.textContent).toContain('이번 주(진행 중)');
    expect(rows[1]!.textContent).toContain('기록 없음');
  });

  it('shows the four cards loading until the first answer arrives', async () => {
    hero.replies.push('hold');
    renderHero();
    await waitFor(() => expect(hero.held).toHaveLength(1));
    expect(screen.getByTestId('hero').dataset.phase).toBe('loading');
    expect(cards().map((c) => c.dataset.state)).toEqual([
      'loading',
      'loading',
      'loading',
      'loading',
    ]);
    act(() => hero.held.shift()!());
    await ready();
  });

  it('keeps the last values while it reads again after a snapshot change, then shows the new ones', async () => {
    renderHero();
    await ready();
    const next = heroData([humanShare({ value: 0.5 }), cost(), ...heroData().metrics.slice(2)]);
    hero.replies.push({ hold: next });
    await newSnapshot('snap-u3-2');
    await waitFor(() => expect(screen.getByTestId('hero').dataset.phase).toBe('refreshing'));
    expect(screen.getByTestId('hero').getAttribute('aria-busy')).toBe('true');
    expect(within(cards()[0]!).getByTestId('hero-metric-value').textContent).toContain('25%');
    act(() => hero.held.shift()!());
    await ready();
    expect(within(cards()[0]!).getByTestId('hero-metric-value').textContent).toContain('50%');
    expect(hero.calls).toBe(2);
  });

  it('shows the error state with one [다시 시도] that asks again', async () => {
    const user = userEvent.setup();
    hero.replies.push(new ApiClientError('READ_IN_PROGRESS', 409, null));
    renderHero();
    await waitFor(() => expect(screen.getByTestId('hero').dataset.phase).toBe('error'));
    expect(cards().map((c) => c.dataset.state)).toEqual(['error', 'error', 'error', 'error']);
    expect(screen.getAllByTestId('hero-retry')).toHaveLength(1);
    await user.click(screen.getByTestId('hero-retry'));
    await ready();
    expect(hero.calls).toBe(2);
    // A failed reload drops the old values instead of showing them as new (review R-05).
    hero.replies.push(new ApiClientError('INTERNAL', 500, null));
    await newSnapshot('snap-u3-3');
    await waitFor(() => expect(screen.getByTestId('hero').dataset.phase).toBe('error'));
    expect(screen.queryByText('25%')).toBeNull();
  });

  it('shows the error state for an answer that is not four metrics of eight points', async () => {
    hero.replies.push({ data: heroData([humanShare(), cost()]) });
    renderHero();
    await waitFor(() => expect(screen.getByTestId('hero').dataset.phase).toBe('error'));
    expect(screen.queryByTestId('hero-period')).toBeNull();
    expect(screen.queryByRole('button', { name: '표로 보기' })).toBeNull();
  });
});
