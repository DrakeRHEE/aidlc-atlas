// U25 HeroSlot chips and leverage (BR234.1-BR234.6; NFR1.252, NFR3.251, NFR7.251, NFR8.251):
// a chip per state right after the number (lazy, `delta-chip`), points and relative percent,
// the period line with and without chips, the leverage short form with its screen-reader
// sentence and the earlier line as fallback, no chip on a card without a value, no extra
// request (no /value/insights), and an old answer without delta drawing no chip.
// The chunk-failure case is hero-chip-failure.test.tsx (its module mock is file-wide).
import { screen, waitFor, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { HeroMetric } from '../../../src/shared/contracts/index.ts';
import { apiGet, apiSend } from '../../../src/web/api/client.ts';
import { HeroSlot } from '../../../src/web/u8-reports-analytics/HeroSlot.tsx';
import {
  automationRate,
  cost,
  heroData,
  humanShare,
  traceRate,
} from '../../u12-dashboard-hero/fixtures/hero-answer.ts';
import {
  heroHandlers,
  makeHeroFake,
  renderInShell,
  type HeroFake,
} from '../../u12-dashboard-hero/web/helpers.tsx';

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

const renderHero = (lang: 'ko' | 'en' = 'ko') =>
  renderInShell(<HeroSlot slotId="dashboard.hero" context={{}} />, lang);
const cards = () => screen.getAllByTestId('hero-metric-card');
const ready = () => waitFor(() => expect(screen.getByTestId('hero').dataset.phase).toBe('ready'));
const withDelta = (metric: HeroMetric, delta: unknown) => ({ ...metric, delta }) as HeroMetric;

/** The four states: human-share up 2.34 pp, cost down 3%, trace none, automation new. */
const fourStates = () =>
  heroData([
    withDelta(humanShare(), { state: 'up', pct: 2.34, unit: 'pp', goodDirection: 'down' }),
    withDelta(cost(), { state: 'down', pct: -3, goodDirection: 'down' }),
    withDelta(traceRate(), { state: 'none', goodDirection: 'up' }),
    withDelta(automationRate(), { state: 'new', goodDirection: 'up' }),
  ]);

describe('U25 HeroSlot chips (BR234.1, BR234.6)', () => {
  it('draws one chip per card right after its number, in the four states', async () => {
    hero.replies.push({ data: fourStates() });
    renderHero();
    await ready();
    const chips = await screen.findAllByTestId('delta-chip');
    expect(chips.map((c) => c.dataset.state)).toEqual(['up', 'down', 'none', 'new']);
    for (const card of cards()) {
      const number = card.querySelector('.atlas-number')!;
      const aside = within(card).getByTestId('metric-value-aside');
      expect(number.nextElementSibling).toBe(aside);
      expect(within(aside).getByTestId('delta-chip')).toBeTruthy();
    }
    // The hero chip has no period label and no note.
    expect(screen.queryByTestId('delta-chip-period')).toBeNull();
    expect(screen.queryByTestId('delta-chip-note-trigger')).toBeNull();
  });

  it('writes rates in points and the cost as a relative percent, coloured by the good direction', async () => {
    hero.replies.push({ data: fourStates() });
    renderHero();
    await ready();
    await screen.findAllByTestId('delta-chip');
    const pcts = screen.getAllByTestId('delta-chip-pct').map((p) => p.textContent);
    // U38 (BR386.3): no sign before the figures ("+2.3%p" -> "2.3%p", "-3%" -> "3%").
    expect(pcts).toEqual(['2.3%p', '3%']);
    const meanings = screen.getAllByTestId('delta-chip-body').map((b) => b.dataset.meaning);
    expect(meanings).toEqual(['delta.bad', 'delta.good', 'delta.neutral', 'delta.neutral']);
    expect(screen.getAllByTestId('delta-chip-state').map((s) => s.textContent)).toEqual([
      '증가',
      '감소',
      '변화 없음',
      '신규',
    ]);
  });

  it('names the comparison in the period line when a chip is shown, in Korean and English', async () => {
    hero.replies.push({ data: fourStates() });
    const { unmount } = renderHero();
    await ready();
    expect(screen.getByTestId('hero-period').textContent).toBe(
      '최근 8주 · 변화는 직전 8주 대비 · 샘플 데이터 · 서버 시간대 Asia/Seoul',
    );
    unmount();
    hero.replies.push({ data: fourStates() });
    renderHero('en');
    await ready();
    expect(screen.getByTestId('hero-period').textContent).toBe(
      'Last 8 weeks · changes vs the prior 8 weeks · sample data · server time zone Asia/Seoul',
    );
    expect((await screen.findAllByTestId('delta-chip-pct'))[0]!.textContent).toBe('2.3 pp');
  });

  it('writes the human-share leverage line: short form for the eye, the sentence for screen readers', async () => {
    hero.replies.push({ data: fourStates() });
    renderHero();
    await ready();
    const line = within(cards()[0]!).getByTestId('hero-leverage');
    const visible = within(line).getByTestId('hero-leverage-visible');
    expect(visible.textContent).toBe('사람 2.5h → 10h · ×4');
    expect(visible.getAttribute('aria-hidden')).toBe('true');
    const spoken = line.querySelector('.atlas-visually-hidden')!;
    expect(spoken.textContent).toBe('사람 2.5시간으로 10시간 분량 진행, 4배');
    // The 25% and its meaning are unchanged (BR234.4); the other cards keep their lines.
    expect(within(cards()[0]!).getByTestId('hero-metric-value').textContent).toContain('25%');
    expect(cards()[2]!.textContent).toContain('결정 8건 중 6건 책임자 확인');
  });

  it('keeps the earlier human-share line when the leverage cannot be said (BR234.3)', async () => {
    hero.replies.push({
      data: heroData([
        humanShare({ numerator: 0, denominator: 10 }),
        cost(),
        traceRate(),
        automationRate(),
      ]),
    });
    renderHero();
    await ready();
    expect(screen.queryByTestId('hero-leverage')).toBeNull();
    expect(cards()[0]!.textContent).toContain('사람을 기다린 시간 0시간 / 전체 10시간');
  });

  it('draws the cost without cents and no chip on a card without a value', async () => {
    hero.replies.push({
      data: heroData([
        withDelta(
          humanShare({ value: null, points: Array(8).fill(null), emptyReason: 'no-runs' }),
          {
            state: 'up',
            pct: 1,
            unit: 'pp',
          },
        ),
        withDelta(cost(), { state: 'up', pct: 12 }),
        traceRate(),
        automationRate(),
      ]),
    });
    renderHero();
    await ready();
    expect((await screen.findAllByTestId('delta-chip')).map((c) => c.dataset.state)).toEqual([
      'up',
    ]);
    expect(within(cards()[0]!).queryByTestId('metric-value-aside')).toBeNull();
    expect(within(cards()[1]!).getByTestId('hero-metric-value').textContent).toContain('$141');
    expect(within(cards()[1]!).getByTestId('hero-metric-value').textContent).not.toContain('.74');
  });

  it('draws no chip and the earlier period line for an old answer without delta (NFR7.251)', async () => {
    renderHero();
    await ready();
    expect(screen.getByTestId('hero-period').textContent).toBe(
      '최근 8주 · 샘플 데이터 · 서버 시간대 Asia/Seoul',
    );
    expect(screen.queryAllByTestId('metric-value-aside')).toHaveLength(0);
    expect(screen.queryAllByTestId('delta-chip')).toHaveLength(0);
  });

  it('asks /metrics/hero once and never /value/insights (NFR1.252)', async () => {
    hero.replies.push({ data: fourStates() });
    renderHero();
    await ready();
    await screen.findAllByTestId('delta-chip');
    const paths = vi.mocked(apiGet).mock.calls.map(([path]) => String(path));
    expect(paths.filter((p) => p.startsWith('/metrics/hero'))).toHaveLength(1);
    expect(paths.filter((p) => p.startsWith('/value/'))).toEqual([]);
    expect(hero.calls).toBe(1);
  });
});
