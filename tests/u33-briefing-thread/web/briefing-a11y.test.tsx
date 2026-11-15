// U33 briefing keyboard and names (NFR3.331; frontend-components.md section 4): [근거] is a button
// that Enter and Space open and close with aria-expanded, named with its sentence's place; the
// evidence rows carry the fact's name, value, unit and source; the progress line has a name.
// Made-up values.
import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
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

const card = (s = done()) =>
  renderPart(
    <BriefingCard
      state={s}
      scope={{ spaceKey: SPACE }}
      reloaded={false}
      postFailed={false}
      onCreate={() => undefined}
    />,
  );

describe('U33 briefing keyboard (NFR3.331)', () => {
  it('opens and closes [근거] with Enter and Space, saying so with aria-expanded', async () => {
    const user = userEvent.setup();
    card();
    const toggle = screen.getByRole('button', { name: '주요 안건 2의 근거' });
    expect(toggle.getAttribute('aria-expanded')).toBe('false');
    toggle.focus();
    await user.keyboard('{Enter}');
    expect(toggle.getAttribute('aria-expanded')).toBe('true');
    const rows = screen.getAllByTestId('briefing-evidence-row');
    expect(rows).toHaveLength(1);
    expect(rows[0]!.textContent).toBe('대기 시간 · 261101-a: 12 시간 (u4.aggregate.waitHours)');
    await user.keyboard(' ');
    expect(toggle.getAttribute('aria-expanded')).toBe('false');
    expect(screen.queryByTestId('briefing-evidence-row')).toBeNull();
  });

  it('names every [근거] button with its section and place', () => {
    card();
    const names = screen
      .getAllByTestId('briefing-evidence-toggle')
      .map((b) => b.getAttribute('aria-label'));
    expect(names).toEqual([
      '한 줄 요약 1의 근거',
      '주요 안건 1의 근거',
      '주요 안건 2의 근거',
      '주요 안건 3의 근거',
      '특이점 설명 1의 근거',
      '다음 결정 1의 근거',
    ]);
  });

  it('gives the progress line a readable name and shows booleans as words', async () => {
    const user = userEvent.setup();
    const { unmount } = card(state({ state: 'generating' }));
    expect(
      within(screen.getByTestId('briefing-generating')).getByText('브리핑을 만드는 중입니다'),
    ).toBeTruthy();
    unmount();
    card(
      done({
        summary: {
          text: '가격 모름',
          evidence: [
            {
              factId: 'f-2',
              label: 'default',
              value: true,
              unit: 'none',
              source: 'u5.ledger.hasUnpriced',
            },
          ],
        },
      }),
    );
    await user.click(screen.getByRole('button', { name: '한 줄 요약 1의 근거' }));
    expect(screen.getByTestId('briefing-evidence-row').textContent).toBe(
      '가격 모름 포함 · default: 예 (u5.ledger.hasUnpriced)',
    );
  });
});
