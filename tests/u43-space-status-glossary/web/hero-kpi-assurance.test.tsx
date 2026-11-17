// U43 explanation buttons in their places (rules.md BR437.2; security-design.md SD-5; AC11.1.1,
// AC11.1.3): the four hero cards with data each have one button with the card's term beside the
// label (and none in the loading and error frames, none on the leverage line); the card's
// accessible name (aria-labelledby) stays the label alone; the intent detail's leverage cell has
// its button outside the focusable label span; the assurance card's h2 is still named "감사
// 가능성" with the button beside it, outside the heading. Made-up answers only.
import { screen, waitFor, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ApiClientError, apiGet, apiSend } from '../../../src/web/api/client.ts';
import {
  AssurancePlace,
  LeverageCellFrame,
} from '../../../src/web/u10-value-insights/boundary.tsx';
import { resetValueInsightsCache } from '../../../src/web/u10-value-insights/use-value-insights.ts';
import { HeroSlot } from '../../../src/web/u8-reports-analytics/HeroSlot.tsx';
import {
  heroHandlers,
  makeHeroFake,
  renderInShell,
  type HeroFake,
} from '../../u12-dashboard-hero/web/helpers.tsx';
import {
  makeValueFake,
  renderValuePart,
  valueHandlers,
} from '../../u24-value-dashboard/web/helpers.tsx';

vi.mock('../../../src/web/api/client.ts', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../../src/web/api/client.ts')>();
  return { ...actual, apiGet: vi.fn(), apiSend: vi.fn() };
});

let hero: HeroFake;
beforeEach(() => {
  resetValueInsightsCache();
  hero = makeHeroFake();
  const heroSide = heroHandlers(hero);
  const handlers = valueHandlers(makeValueFake(), undefined, {
    apiGet: heroSide.apiGet,
    apiSend: heroSide.apiSend as never,
  });
  vi.mocked(apiGet).mockImplementation(handlers.apiGet as typeof apiGet);
  vi.mocked(apiSend).mockImplementation(handlers.apiSend as typeof apiSend);
});

const heroSlot = <HeroSlot slotId="dashboard.hero" context={{}} />;
const phase = (value: string) =>
  waitFor(() => expect(screen.getByTestId('hero').dataset.phase).toBe(value));

describe('U43 hero buttons (BR437.2, AC11.1.3)', () => {
  it('puts one button with the card term beside each of the four labels', async () => {
    renderInShell(heroSlot);
    await phase('ready');
    const cards = screen.getAllByTestId('hero-metric-card');
    expect(cards).toHaveLength(4);
    expect(cards.map((c) => within(c).getByTestId('glossary-popover').dataset.term)).toEqual([
      'human-turn',
      'cost',
      'trace-rate',
      'automation-rate',
    ]);
    expect(
      cards.map((c) => within(c).getByTestId('glossary-trigger').getAttribute('aria-label')),
    ).toEqual(['사람 차례 풀이', '비용 (추정) 풀이', '사람 결정 추적률 풀이', '자동화율 풀이']);
    // None on the leverage line of the human-turn card (its visible text is aria-hidden).
    const leverage = within(cards[0]!).queryByTestId('hero-leverage');
    if (leverage !== null) expect(within(leverage).queryByTestId('glossary-trigger')).toBeNull();
  });

  it('keeps each card named by its label alone (the button is outside the label span)', async () => {
    renderInShell(heroSlot);
    await phase('ready');
    for (const card of screen.getAllByTestId('hero-metric-card')) {
      const id = card.getAttribute('aria-labelledby')!;
      const label = document.getElementById(id)!;
      expect(label.textContent).not.toContain('풀이');
      expect(label.contains(within(card).getByTestId('glossary-trigger'))).toBe(false);
      // The region's accessible name is the label text exactly.
      expect(screen.getByRole('region', { name: label.textContent! })).toBe(card);
    }
  });

  it('draws no button in the loading and error frames', async () => {
    hero.replies.push('hold');
    const view = renderInShell(heroSlot);
    await phase('loading');
    expect(screen.getAllByTestId('hero-metric-card')).toHaveLength(4);
    expect(screen.queryAllByTestId('glossary-trigger')).toHaveLength(0);
    view.unmount();
    hero.replies.push(new ApiClientError('READ_IN_PROGRESS', 409, 'r-1'));
    renderInShell(heroSlot);
    await phase('error');
    expect(screen.queryAllByTestId('glossary-trigger')).toHaveLength(0);
  });
});

describe('U43 leverage and assurance buttons (BR437.2, SD-5)', () => {
  it('puts the leverage button outside the focusable label span', () => {
    const ref = { current: null as HTMLSpanElement | null };
    renderValuePart(<LeverageCellFrame value="×4.1" labelRef={ref} />);
    const trigger = screen.getByRole('button', { name: '지렛대 풀이' });
    expect(ref.current?.textContent).toBe('지렛대');
    expect(ref.current?.contains(trigger)).toBe(false);
    expect(screen.getByTestId('glossary-popover').dataset.term).toBe('leverage');
  });

  it('keeps the assurance heading named by its title, the button beside it', async () => {
    renderValuePart(<AssurancePlace slotId="dashboard.assurance" context={{}} />);
    const card = await screen.findByTestId('u10-assurance');
    const heading = within(card).getByRole('heading', { level: 2 });
    expect(heading.textContent).toBe('감사 가능성');
    expect(within(card).getByRole('heading', { name: '감사 가능성' })).toBe(heading);
    const trigger = within(card).getByRole('button', { name: '감사 가능성 풀이' });
    expect(heading.contains(trigger)).toBe(false);
  });
});
