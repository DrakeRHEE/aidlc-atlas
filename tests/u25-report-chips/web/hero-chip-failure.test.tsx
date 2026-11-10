// U25 hero chip chunk failure (performance-design.md section 4, security-design.md section 3):
// when the lazy `delta-chip` chunk cannot load, only the chips go - the four cards, their
// numbers, the leverage line and the period line stay, with no error state and no retry. The
// chunk module is replaced here by one whose import fails (file-wide mock).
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
vi.mock('../../../src/web/u8-reports-analytics/HeroDeltaChip.tsx', () => {
  throw new Error('chunk failed to load');
});

let hero: HeroFake;
let warn: ReturnType<typeof vi.spyOn>;
beforeEach(() => {
  hero = makeHeroFake();
  const handlers = heroHandlers(hero);
  vi.mocked(apiGet).mockImplementation(handlers.apiGet as typeof apiGet);
  vi.mocked(apiSend).mockImplementation(handlers.apiSend as typeof apiSend);
  warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
  vi.spyOn(console, 'error').mockImplementation(() => undefined);
});

const withDelta = (metric: HeroMetric, delta: unknown) => ({ ...metric, delta }) as HeroMetric;

describe('U25 hero chip chunk failure', () => {
  it('drops only the chips and keeps the cards, numbers, leverage and period line', async () => {
    hero.replies.push({
      data: heroData([
        withDelta(humanShare(), { state: 'up', pct: 2, unit: 'pp' }),
        withDelta(cost(), { state: 'down', pct: -3 }),
        withDelta(traceRate(), { state: 'none' }),
        withDelta(automationRate(), { state: 'new' }),
      ]),
    });
    renderInShell(<HeroSlot slotId="dashboard.hero" context={{}} />);
    await waitFor(() => expect(screen.getByTestId('hero').dataset.phase).toBe('ready'));
    await waitFor(() => expect(warn).toHaveBeenCalledWith('u25-hero-chip-failed', 'Error'));
    await waitFor(() => expect(screen.queryAllByTestId('metric-value-aside')).toHaveLength(4));
    expect(screen.queryAllByTestId('delta-chip')).toHaveLength(0);
    const cards = screen.getAllByTestId('hero-metric-card');
    expect(cards).toHaveLength(4);
    expect(cards.filter((c) => ['error', 'loading'].includes(c.dataset.state ?? ''))).toEqual([]);
    expect(within(cards[0]!).getByTestId('hero-metric-value').textContent).toContain('25%');
    expect(within(cards[0]!).getByTestId('hero-leverage-visible').textContent).toBe(
      '사람 2.5h → 10h · ×4',
    );
    expect(screen.getByTestId('hero-period').textContent).toContain('변화는 직전 8주 대비');
    expect(screen.queryByTestId('hero-error')).toBeNull();
    expect(screen.queryByTestId('hero-retry')).toBeNull();
  });
});
