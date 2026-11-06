// U12 U7 slot dashboard.onboarding.demo (C26, BR89.2): the onboarding card's [시연 시작] opens
// the demo guide like the top-bar button, says that the guide is running, and has Korean and
// English texts. The whole app with the U7 test answers; /dashboard reports two intents so the
// sample-mode card shows.
import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { DashboardCounts, Envelope } from '../../../src/shared/contracts/index.ts';
import { apiGet, apiSend } from '../../../src/web/api/client.ts';
import registration from '../../../src/web/u7-demo/register.ts';
import { U7_MESSAGES } from '../../../src/web/u7-demo/messages.ts';
import { DemoStartButton } from '../../../src/web/u7-demo/slots/DemoStartButton.tsx';
import { renderApp } from '../../u1-walking-skeleton/web/helpers/render.tsx';
import { makeU7Fake, u7Handlers, type FakeU7 } from '../../u7-demo/web/helpers.ts';
import { HERO_META, heroData } from '../fixtures/hero-answer.ts';

vi.mock('../../../src/web/api/client.ts', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../../src/web/api/client.ts')>();
  return { ...actual, apiGet: vi.fn(), apiSend: vi.fn() };
});

let fake: FakeU7;
beforeEach(() => {
  window.localStorage.clear();
  fake = makeU7Fake();
  const handlers = u7Handlers(fake);
  vi.mocked(apiGet).mockImplementation((async (path: string) => {
    if (path.startsWith('/metrics/hero')) return { data: heroData(), meta: HERO_META };
    const answer = (await handlers.apiGet(path)) as Envelope<unknown>;
    if (path !== '/dashboard') return answer;
    const counts = answer.data as DashboardCounts;
    return { ...answer, data: { ...counts, intentCount: 2 } };
  }) as typeof apiGet);
  vi.mocked(apiSend).mockImplementation(handlers.apiSend as typeof apiSend);
});

describe('U12 onboarding [시연 시작] (U7 slot)', () => {
  it('opens the demo guide panel like the top-bar button', async () => {
    const user = userEvent.setup();
    renderApp('/');
    const card = await screen.findByTestId('onboarding-card');
    await waitFor(() => expect(fake.featuredCalls).toBe(1));
    await user.click(within(card).getByTestId('u7-onboarding-demo-start'));
    await screen.findByTestId('u7-guide-panel');
    expect(screen.getByTestId('u7-guide-title').textContent).toBe('조직 전체를 한눈에');
    expect(screen.getByTestId('u7-demo-start').textContent).toBe('시연 중');
  });

  it('says the guide is running while the panel is open', async () => {
    const user = userEvent.setup();
    renderApp('/');
    const button = await screen.findByTestId('u7-onboarding-demo-start');
    expect(button.textContent).toBe('▶ 시연 시작');
    await waitFor(() => expect(fake.featuredCalls).toBe(1));
    await user.click(button);
    await screen.findByTestId('u7-guide-panel');
    await waitFor(() =>
      expect(screen.getByTestId('u7-onboarding-demo-start').textContent).toBe(
        '시연 중 — 안내 패널로',
      ),
    );
  });

  it('fills the slot from the U7 registration with Korean and English texts', () => {
    expect(registration.slots?.['dashboard.onboarding.demo']).toBe(DemoStartButton);
    expect(U7_MESSAGES.ko['u7.onboarding.start']).toBe('▶ 시연 시작');
    expect(U7_MESSAGES.en['u7.onboarding.start']).toBe('▶ Start walkthrough');
    expect(Object.keys(U7_MESSAGES.en).filter((k) => k.startsWith('u7.onboarding.'))).toEqual(
      Object.keys(U7_MESSAGES.ko).filter((k) => k.startsWith('u7.onboarding.')),
    );
  });
});
