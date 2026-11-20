// U45 the card's difference from the previous briefing (AC13.2.1, AC13.2.2; BR453.4, BR453.5;
// NFR2.453, NFR2.456, NFR3.451, NFR4.451; security-design.md SD-2, SD-7): the tinted '새로' badge
// before each new item only, the diff line in its two wordings, the gone items collapsed first and
// opened with the evidence button, the pseudonyms note from the server's flag, markup as text, the
// English words, and the card as it was without a diff. Made-up values.
import { fireEvent, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { BriefingDiff, BriefingState } from '../../../src/shared/contracts/index.ts';
import { apiGet } from '../../../src/web/api/client.ts';
import { BriefingCard } from '../../../src/web/u11-briefing/briefing/BriefingCard.tsx';
import {
  briefingGet,
  done,
  renderPart,
  sentence,
  SPACE,
  state,
} from '../../u33-briefing-thread/web/helpers.tsx';

vi.mock('../../../src/web/api/client.ts', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../../src/web/api/client.ts')>();
  return { ...actual, apiGet: vi.fn() };
});

beforeEach(() => {
  vi.mocked(apiGet).mockImplementation(briefingGet(() => state()) as typeof apiGet);
});
afterEach(() => vi.restoreAllMocks());

const card = (s: BriefingState, lang: 'ko' | 'en' = 'ko') =>
  renderPart(
    <BriefingCard
      state={s}
      scope={{ spaceKey: SPACE }}
      reloaded={false}
      postFailed={false}
      onCreate={() => undefined}
    />,
    { lang },
  );

const diff = (more: Partial<BriefingDiff> = {}): BriefingDiff => ({
  previousGeneratedAt: '2026-11-03T09:00:00.000Z',
  newItems: [1],
  goneItems: [sentence('billing의 막힌 단계가 풀렸습니다 <b>굵게</b>')],
  ...more,
});

const items = () => within(screen.getByTestId('briefing-items')).getAllByRole('listitem');

describe('U45 card diff (BR453.5)', () => {
  it('puts the tinted new badge before the new items only', () => {
    card(done({ diff: diff({ newItems: [0, 2] }) }));
    const badges = items().map(
      (li) => within(li).queryByTestId('briefing-new')?.textContent ?? null,
    );
    expect(badges).toEqual(['새로', null, '새로']);
    expect(screen.getAllByTestId('briefing-new')[0]!.dataset.weight).toBe('tinted');
  });

  it('writes the diff line with the counts, or that nothing is new or gone', () => {
    const first = card(done({ diff: diff() }));
    const line = screen.getByTestId('briefing-diff-line').textContent!;
    expect(line).toMatch(/^지난번\(.+\) 이후: 새 안건 1 · 사라진 안건 1$/);
    expect(line).toContain('2026');
    first.unmount();
    card(done({ diff: diff({ newItems: [], goneItems: [] }) }));
    expect(screen.getByTestId('briefing-diff-line').textContent).toMatch(
      /^지난번\(.+\) 이후 새 안건·사라진 안건이 없습니다$/,
    );
    expect(screen.queryByTestId('briefing-diff-gone')).toBeNull();
  });

  it('keeps the gone items collapsed first and shows them as text when opened', () => {
    card(done({ diff: diff() }));
    const gone = screen.getByTestId('briefing-diff-gone');
    const toggle = within(gone).getByRole('button', { name: '사라진 안건 1' });
    expect(toggle.getAttribute('aria-expanded')).toBe('false');
    fireEvent.click(toggle);
    expect(toggle.getAttribute('aria-expanded')).toBe('true');
    const text = within(gone).getByTestId('briefing-sentence-text');
    expect(text.textContent).toBe('billing의 막힌 단계가 풀렸습니다 <b>굵게</b>');
    expect(gone.querySelectorAll('b')).toHaveLength(0);
    fireEvent.click(within(gone).getByRole('button', { name: '사라진 안건 1의 근거' }));
    expect(within(gone).getByTestId('briefing-evidence-row').textContent).toContain('261101-a');
    expect(screen.queryByTestId('briefing-diff-pseudonyms')).toBeNull();
  });

  it('shows the pseudonyms note inside the gone items when the server says so', () => {
    card(done({ diff: diff({ pseudonymsKept: true }) }));
    fireEvent.click(
      within(screen.getByTestId('briefing-diff-gone')).getByRole('button', {
        name: '사라진 안건 1',
      }),
    );
    expect(screen.getByTestId('briefing-diff-pseudonyms').textContent).toBe(
      '이전 브리핑이라 사람 이름을 되돌리지 못했습니다.',
    );
  });

  it('stays as it was without a diff (AC13.2.2) and says it in English', () => {
    const plain = card(done());
    expect([
      screen.queryByTestId('briefing-diff-line'),
      screen.queryByTestId('briefing-new'),
      screen.queryByTestId('briefing-diff-gone'),
    ]).toEqual([null, null, null]);
    expect(items()).toHaveLength(3);
    plain.unmount();
    card(done({ diff: diff() }), 'en');
    expect(screen.getByTestId('briefing-diff-line').textContent).toMatch(
      /^Since last time \(.+\): 1 new items · 1 gone items$/,
    );
    expect(screen.getByTestId('briefing-new').textContent).toBe('New');
    const gone = within(screen.getByTestId('briefing-diff-gone'));
    expect(gone.getByRole('button', { name: 'Gone items 1' }).getAttribute('aria-expanded')).toBe(
      'false',
    );
  });
});
