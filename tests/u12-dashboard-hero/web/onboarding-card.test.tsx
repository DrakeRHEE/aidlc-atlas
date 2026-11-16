// U12 OnboardingCard (BR89.2; AC2.2.1-AC2.2.3; NFR2.24, NFR3.21): the buttons per mode, [닫기]
// that holds across a new drawing and moves the focus to the "핵심 지표" heading, [샘플 모드
// 켜기] saving the sample mode, and no [시연 시작] when no unit fills its number slot. The U7
// filler is replaced by a stub here (its guide provider is under test in demo-start).
import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { apiGet, apiSend } from '../../../src/web/api/client.ts';
import { loadRegistrations, type UnitRegistration } from '../../../src/web/app-shell/registry.ts';
import {
  OnboardingCard,
  type OnboardingCardProps,
} from '../../../src/web/u3-hierarchy-people/OnboardingCard.tsx';
import { ONBOARDING_DISMISS_KEY } from '../../../src/web/u3-hierarchy-people/onboarding.ts';
import { heroHandlers, makeHeroFake, renderInShell } from './helpers.tsx';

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

const StubStart = () => (
  <button type="button" data-testid="demo-start-stub">
    ▶ 시연 시작
  </button>
);

/** The real registrations with the U7 demo button stubbed, or without it. */
function registrations(withDemo = true): UnitRegistration[] {
  return loadRegistrations().map((r) => {
    if (r.unit !== 'u7-demo') return r;
    const { 'dashboard.onboarding.demo': _demo, ...rest } = r.slots ?? {};
    return { ...r, slots: withDemo ? { ...rest, 'dashboard.onboarding.demo': StubStart } : rest };
  });
}

const REAL: OnboardingCardProps = {
  dataMode: 'real',
  sourceCount: 0,
  intentCount: 5,
  empty: false,
};

function renderCard(props: OnboardingCardProps = REAL, withDemo = true) {
  return renderInShell(
    <>
      {/* U39 (A-4): the hero section stand-in is the focus target; its heading is hidden. */}
      <section id="dashboard-hero" tabIndex={-1}>
        <h2 className="atlas-visually-hidden">핵심 지표</h2>
      </section>
      <OnboardingCard {...props} />
    </>,
    'ko',
    registrations(withDemo),
  );
}

const buttonsIn = (card: HTMLElement) =>
  [...card.querySelectorAll('button')].map((b) => b.textContent?.trim() ?? '');

describe('U12 OnboardingCard', () => {
  it('AC2.2.1: has [출처 등록], [샘플 모드 켜기] and [시연 시작] in real mode without sources', () => {
    renderCard();
    const card = screen.getByTestId('onboarding-card');
    expect(card.textContent).toContain('시작하기');
    expect(buttonsIn(card).filter((b) => b !== '')).toEqual([
      '출처 등록',
      '샘플 모드 켜기',
      '▶ 시연 시작',
    ]);
    expect(screen.getByRole('button', { name: '안내 닫기' })).toBeTruthy();
  });

  it('AC2.2.3: has [출처 등록] and [시연 시작] only in sample mode with two intents', () => {
    renderCard({ dataMode: 'demo', sourceCount: null, intentCount: 2, empty: false });
    expect(screen.getByTestId('onboarding-settings')).toBeTruthy();
    expect(screen.queryByTestId('onboarding-demo-mode')).toBeNull();
    expect(screen.getByTestId('demo-start-stub')).toBeTruthy();
  });

  it('AC2.2.2: stays closed after [닫기] when the dashboard is drawn again', async () => {
    const user = userEvent.setup();
    const { unmount } = renderCard();
    await user.click(screen.getByRole('button', { name: '안내 닫기' }));
    expect(screen.queryByTestId('onboarding-card')).toBeNull();
    expect(window.localStorage.getItem(ONBOARDING_DISMISS_KEY)).toBe('1');
    unmount();
    renderCard();
    expect(screen.queryByTestId('onboarding-card')).toBeNull();
  });

  // U39 (A-4): the target moved from the (now visually hidden) heading to the visible section.
  it('moves the focus to the hero section named "핵심 지표" after [닫기]', async () => {
    const user = userEvent.setup();
    renderCard();
    await user.click(screen.getByRole('button', { name: '안내 닫기' }));
    expect(document.activeElement?.id).toBe('dashboard-hero');
    expect(document.activeElement?.textContent).toBe('핵심 지표');
  });

  it('saves the sample mode with [샘플 모드 켜기] and asks the status again', async () => {
    const user = userEvent.setup();
    renderCard();
    const before = vi.mocked(apiGet).mock.calls.filter(([p]) => p === '/status').length;
    await user.click(screen.getByTestId('onboarding-demo-mode'));
    expect(vi.mocked(apiSend)).toHaveBeenCalledWith('PUT', '/settings', { dataMode: 'demo' });
    await waitFor(() =>
      expect(vi.mocked(apiGet).mock.calls.filter(([p]) => p === '/status').length).toBeGreaterThan(
        before,
      ),
    );
  });

  it('draws no [시연 시작] when no unit fills dashboard.onboarding.demo', () => {
    renderCard(REAL, false);
    expect(screen.queryByTestId('slot-dashboard.onboarding.demo')).toBeNull();
    expect(screen.getByTestId('onboarding-settings')).toBeTruthy();
    expect(screen.getByTestId('onboarding-demo-mode')).toBeTruthy();
  });
});
