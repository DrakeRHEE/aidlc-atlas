// U39 dashboard hero (BR394.1-BR394.3, A-4, NFR3.394; AC9.2.1, AC9.2.6): the "핵심 지표" heading
// stays as the section's name but visually hidden and not focusable; the period line is small and
// sits below the cards with the U38 toggle on its right; the toggle swaps cards and the weekly
// table in one place and back, the focus kept and one polite line each time; the table keeps its
// title and its five columns; the section is the onboarding card's focus target.
import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { apiGet, apiSend } from '../../../src/web/api/client.ts';
import { loadRegistrations } from '../../../src/web/app-shell/registry.ts';
import { OnboardingCard } from '../../../src/web/u3-hierarchy-people/OnboardingCard.tsx';
import { HERO_FOCUS_ID, HeroSlot } from '../../../src/web/u8-reports-analytics/HeroSlot.tsx';
import {
  heroHandlers,
  makeHeroFake,
  renderInShell,
} from '../../u12-dashboard-hero/web/helpers.tsx';

vi.mock('../../../src/web/api/client.ts', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../../src/web/api/client.ts')>();
  return { ...actual, apiGet: vi.fn(), apiSend: vi.fn() };
});

beforeEach(() => {
  window.localStorage.clear();
  const handlers = heroHandlers(makeHeroFake());
  vi.mocked(apiGet).mockImplementation(handlers.apiGet as typeof apiGet);
  vi.mocked(apiSend).mockImplementation(handlers.apiSend as typeof apiSend);
});

const hero = <HeroSlot slotId="dashboard.hero" context={{}} />;
const ready = () => waitFor(() => expect(screen.getByTestId('hero').dataset.phase).toBe('ready'));
/** a comes before b in the document. */
const before = (a: Element, b: Element): boolean =>
  (a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING) !== 0;

describe('U39 hero (BR394)', () => {
  it('names the section "핵심 지표" with a visually hidden, unfocusable h2 (BR394.1, A-4)', async () => {
    renderInShell(hero);
    await ready();
    const heading = screen.getByRole('heading', { level: 2, name: '핵심 지표' });
    expect(heading.className).toBe('atlas-visually-hidden');
    expect(heading.hasAttribute('tabindex')).toBe(false);
    expect(screen.getByRole('region', { name: '핵심 지표' })).toBe(screen.getByTestId('hero'));
  });

  it('puts the small period line below the four cards with the toggle on its right (BR394.2)', async () => {
    renderInShell(hero);
    await ready();
    const period = screen.getByTestId('hero-period');
    const cards = screen.getAllByTestId('hero-metric-card');
    expect(cards).toHaveLength(4);
    expect(before(cards[3]!, period)).toBe(true);
    expect(period.tagName).toBe('SMALL');
    const foot = period.parentElement!;
    expect(foot.className).toBe('u8-hero__foot');
    expect(before(period, within(foot).getByTestId('hero-table-toggle'))).toBe(true);
  });

  it('swaps the cards and the table in one place and back, the focus on the toggle (BR394.2)', async () => {
    const user = userEvent.setup();
    renderInShell(hero);
    await ready();
    const toggle = screen.getByRole('button', { name: '표로 보기' });
    await user.click(toggle);
    expect(screen.getByTestId('hero-view').contains(screen.getByTestId('hero-table-title'))).toBe(
      true,
    );
    expect(screen.queryAllByTestId('hero-metric-card')).toHaveLength(0);
    expect(document.activeElement).toBe(toggle);
    // Review Minor 3 (requester A): the other view is the cards, so the button says so.
    expect(toggle.textContent).toBe('카드로 보기');
    await user.click(toggle);
    expect(screen.getAllByTestId('hero-metric-card')).toHaveLength(4);
    expect(screen.queryByTestId('hero-table-title')).toBeNull();
    expect(screen.getByTestId('table-view-toggle-live').textContent).toBe('카드로 바뀜');
  });

  it('keeps the table title and the week plus four metric columns (BR394.3)', async () => {
    const user = userEvent.setup();
    renderInShell(hero);
    await ready();
    await user.click(screen.getByRole('button', { name: '표로 보기' }));
    expect(screen.getByRole('heading', { level: 3 }).textContent).toBe('핵심 지표 주별 값');
    const headers = within(screen.getByRole('table')).getAllByRole('columnheader');
    expect(headers.map((h) => h.textContent)).toEqual([
      '주',
      '사람 차례',
      '비용 (추정)',
      '사람 결정 추적률',
      '자동화율',
    ]);
  });

  it('is the visible focus target of the onboarding card [닫기] (A-4, LC16)', async () => {
    const user = userEvent.setup();
    // The card's [시연 시작] slot needs U7's guide provider, which this shell-only render lacks.
    const registrations = loadRegistrations().map((r) => {
      const { 'dashboard.onboarding.demo': _demo, ...slots } = r.slots ?? {};
      return { ...r, slots };
    });
    renderInShell(
      <>
        <OnboardingCard dataMode="real" sourceCount={0} intentCount={5} empty={false} />
        {hero}
      </>,
      'ko',
      registrations,
    );
    await ready();
    const section = screen.getByTestId('hero');
    expect(section.id).toBe(HERO_FOCUS_ID);
    expect(section.getAttribute('tabindex')).toBe('-1');
    await user.click(screen.getByRole('button', { name: '안내 닫기' }));
    expect(document.activeElement).toBe(section);
  });
});
