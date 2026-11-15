// U33 code review R-07 (NFR3.331): the card's polite live region says "브리핑을 만들었습니다" or
// "브리핑을 만들지 못했습니다" once a briefing it showed as generating is done or failed, in the
// shell language, and says nothing for a briefing that was already there. Made-up values.
import { fireEvent, screen } from '@testing-library/react';
import { useState } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { BriefingState } from '../../../src/shared/contracts/index.ts';
import { apiGet } from '../../../src/web/api/client.ts';
import { BriefingCard } from '../../../src/web/u11-briefing/briefing/BriefingCard.tsx';
import { briefingGet, done, renderPart, SPACE, state } from './helpers.tsx';

vi.mock('../../../src/web/api/client.ts', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../../src/web/api/client.ts')>();
  return { ...actual, apiGet: vi.fn() };
});
beforeEach(() => {
  vi.mocked(apiGet).mockImplementation(briefingGet(() => state()) as typeof apiGet);
});
afterEach(() => vi.restoreAllMocks());

/** The card from `first`, switched to `then` by a test-only button (inside the providers). */
function Switch({ first, then }: { first: BriefingState; then: BriefingState }) {
  const [current, setCurrent] = useState(first);
  return (
    <>
      <button type="button" data-testid="switch" onClick={() => setCurrent(then)}>
        switch
      </button>
      <BriefingCard
        state={current}
        scope={{ spaceKey: SPACE }}
        reloaded={false}
        postFailed={false}
        onCreate={() => undefined}
      />
    </>
  );
}

const generating = state({ state: 'generating' });
const announced = () => screen.getByTestId('briefing-announce').textContent;

describe('U33 briefing announcements (R-07)', () => {
  it('announces done after generating, in a polite status region', () => {
    renderPart(<Switch first={generating} then={done()} />);
    const region = screen.getByTestId('briefing-announce');
    expect(region.getAttribute('aria-live')).toBe('polite');
    expect(region.getAttribute('role')).toBe('status');
    expect(region.textContent).toBe('');
    fireEvent.click(screen.getByTestId('switch'));
    expect(announced()).toBe('브리핑을 만들었습니다');
  });

  it('announces a failure after generating', () => {
    const failed = state({ state: 'failed', outcome: { code: 'timeout' } });
    renderPart(<Switch first={generating} then={failed} />);
    fireEvent.click(screen.getByTestId('switch'));
    expect(announced()).toBe('브리핑을 만들지 못했습니다');
  });

  it('says nothing for a briefing that was already done', () => {
    renderPart(<Switch first={done()} then={done({ droppedCount: 1 })} />);
    fireEvent.click(screen.getByTestId('switch'));
    expect(announced()).toBe('');
  });

  it('speaks the English wording', () => {
    renderPart(<Switch first={generating} then={done()} />, { lang: 'en' });
    fireEvent.click(screen.getByTestId('switch'));
    expect(announced()).toBe('The briefing was created');
  });
});
