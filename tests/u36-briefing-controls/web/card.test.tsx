// U36 briefing card (BR369.1-BR369.5, BR368.6, BR368.7; AC6.5.1-AC6.5.5): the head - an h2 title,
// the tinted AI badge beside it, the meta line and [다시 만들기] in one actions row, no description;
// the body order summary -> verdict -> items -> notes -> next decisions -> dropped count; the four
// verdicts and an unknown one all neutral; the dropped count at 0; three markup samples as text;
// [다시 만들기] on for changed data (false) and for all dropped (true), off with its reason
// otherwise; and the sample head line without time or cost. Made-up values.
import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { BriefingState } from '../../../src/shared/contracts/index.ts';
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

const onCreate = vi.fn<(regenerate: boolean) => void>();
const card = (s: BriefingState, lang: 'ko' | 'en' = 'ko') =>
  renderPart(
    <BriefingCard
      state={s}
      scope={{ spaceKey: SPACE }}
      reloaded={false}
      postFailed={false}
      onCreate={onCreate}
    />,
    { lang },
  );

describe('U36 card head (BR369.1)', () => {
  it('has an h2 title with the tinted AI badge beside it and meta + [다시 만들기] on the right', () => {
    card(done());
    const heading = screen.getByRole('heading', { level: 2 });
    expect(heading.textContent).toContain('상황 브리핑');
    const badge = screen.getByTestId('briefing-ai-badge');
    expect([badge.textContent, badge.dataset.weight]).toEqual(['AI 생성', 'tinted']);
    const meta = screen.getByTestId('briefing-meta');
    const button = screen.getByTestId('briefing-regenerate');
    expect(meta.compareDocumentPosition(button) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(heading.contains(meta)).toBe(false);
    expect(screen.getByTestId('briefing-card').querySelector('[class*="description"]')).toBeNull();
  });

  it('shows "샘플 브리핑 · 바깥 호출 없음" with no time or cost, and [다시 만들기] off (BR368.6-368.7)', async () => {
    card(done({ model: 'sample', estimatedCostCents: 0 }, { sample: true }));
    expect(screen.getByTestId('briefing-meta').textContent).toBe('샘플 브리핑 · 바깥 호출 없음');
    const button = screen.getByTestId('briefing-regenerate');
    expect(button.getAttribute('aria-disabled')).toBe('true');
    fireEvent.mouseEnter(button);
    fireEvent.focus(button);
    await waitFor(() =>
      expect(document.body.textContent).toContain('샘플 브리핑은 다시 만들 필요가 없습니다'),
    );
  });
});

describe('U36 [다시 만들기] (BR369.2)', () => {
  it('is on for changed data (regenerate false) and for all dropped (true), off otherwise', async () => {
    onCreate.mockReset();
    const { unmount } = card(done({}, { dataChanged: true }));
    fireEvent.click(screen.getByTestId('briefing-regenerate'));
    expect(onCreate).toHaveBeenLastCalledWith(false);
    unmount();
    const empty = { summary: null, items: [], anomalyNotes: [], nextDecisions: [] };
    const second = card(
      done({ ...empty, allDropped: true, droppedCount: 4 }, { regenerateAllowed: true }),
    );
    fireEvent.click(screen.getByTestId('briefing-regenerate'));
    expect(onCreate).toHaveBeenLastCalledWith(true);
    second.unmount();
    card(done());
    const off = screen.getByTestId('briefing-regenerate');
    expect(off.getAttribute('aria-disabled')).toBe('true');
    fireEvent.click(off);
    expect(onCreate).toHaveBeenCalledTimes(2);
    fireEvent.focus(off);
    await waitFor(() =>
      expect(document.body.textContent).toContain('데이터가 그대로라 다시 만들 필요가 없습니다'),
    );
  });
});

describe('U36 card body (BR369.3-BR369.5)', () => {
  it('orders summary, verdict, items, notes, next decisions and the dropped count', () => {
    card(done({ droppedCount: 0 }));
    const ids = ['summary', 'verdict-row', 'items', 'anomalyNotes', 'nextDecisions', 'dropped'];
    const nodes = ids.map((id) => screen.getByTestId(`briefing-${id}`));
    for (let i = 1; i < nodes.length; i += 1) {
      const order = nodes[i - 1]!.compareDocumentPosition(nodes[i]!);
      expect([ids[i], order & Node.DOCUMENT_POSITION_FOLLOWING]).toEqual([ids[i], 4]);
    }
    expect(screen.getByTestId('briefing-items').querySelector('ol')).not.toBeNull();
    expect(within(screen.getByTestId('briefing-summary')).queryByRole('heading')).toBeNull();
    expect(screen.getByTestId('briefing-dropped').textContent).toBe('검증에서 버린 문장 0개');
  });

  it('draws the four verdicts and an unknown one as neutral badges with their words', () => {
    const expected = [
      ['on-track', '순조'],
      ['watch', '주의'],
      ['at-risk', '위험'],
      ['unclear', '판단 어려움'],
      ['great', 'great'],
    ];
    for (const [verdict, text] of expected) {
      const { unmount } = card(done({ verdict: verdict! }));
      const badge = screen.getByTestId('briefing-verdict');
      expect([badge.textContent, badge.dataset.meaning]).toEqual([text, 'neutral']);
      unmount();
    }
  });

  it('keeps three markup samples as their own text (AC6.5.5)', () => {
    const samples = ['<b>굵게</b>', '**굵게**', '[링크](http://example.invalid)'];
    card(done({ items: samples.map((s) => sentence(s)) }));
    const texts = within(screen.getByTestId('briefing-items'))
      .getAllByTestId('briefing-sentence-text')
      .map((n) => n.textContent);
    expect(texts).toEqual(samples);
    expect(
      screen.getByTestId('briefing-card').querySelector('b, a[href^="http://example"]'),
    ).toBeNull();
  });
});
