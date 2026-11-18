// U33 briefing card (AC3.1.1, AC3.1.4, AC3.3.1-AC3.3.3, AC3.2.3; BR339.2, BR339.3, BR333.3, BR334.2,
// BR334.3; observability-design.md O5; security-design.md S10): ready, generating, the five failure
// lines, done with the four verdict badges (an unknown one neutral), the removed summary line, the
// dropped count, data changed, all dropped without a verdict badge, the AI badge explanation, the
// English wording, and markup-looking model text drawn as text. Made-up values.
import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { BriefingState } from '../../../src/shared/contracts/index.ts';
import { apiGet } from '../../../src/web/api/client.ts';
import { BriefingCard } from '../../../src/web/u11-briefing/briefing/BriefingCard.tsx';
import { briefingGet, done, renderPart, sentence, SPACE, state } from './helpers.tsx';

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

describe('U33 briefing card states (BR339.2, BR339.3)', () => {
  it('shows the title, the AI badge and [브리핑 만들기] when ready', () => {
    onCreate.mockReset();
    card(state());
    expect(screen.getByTestId('briefing-card').dataset.state).toBe('ready');
    expect(screen.getByText('상황 브리핑')).toBeTruthy();
    expect(screen.getByTestId('briefing-ai-badge').textContent).toBe('AI 생성');
    fireEvent.click(screen.getByTestId('briefing-create'));
    expect(onCreate).toHaveBeenCalledWith(false);
  });

  it('shows a named progress line while generating and no button', () => {
    card(state({ state: 'generating' }));
    const progress = screen.getByTestId('briefing-generating');
    expect(progress.textContent).toContain('브리핑을 만드는 중입니다');
    expect(screen.queryByTestId('briefing-create')).toBeNull();
  });

  it('shows one line per failure code with [다시 시도]; an unknown code reads as a service error', () => {
    const lines: Record<string, string> = {
      refusal: '모델이 답을 거부했습니다',
      timeout: '시간이 초과되었습니다',
      credentials: '자격 증명을 확인하세요',
      'invalid-output': '답의 형식이 맞지 않았습니다',
      'service-error': '서비스 오류가 났습니다',
    };
    for (const [code, text] of Object.entries(lines)) {
      const { unmount } = card(state({ state: 'failed', outcome: { code: code as 'refusal' } }));
      expect(screen.getByTestId(`briefing-failed-${code}`).textContent).toBe(text);
      expect(screen.getByTestId('briefing-retry').textContent).toBe('다시 시도');
      unmount();
    }
    card(state({ state: 'failed', outcome: { code: 'disabled' } }));
    expect(screen.getByTestId('briefing-failed-service-error')).toBeTruthy();
  });

  it('shows the verdict badge, the four parts, the time and the model when done', () => {
    card(done());
    const badge = screen.getByTestId('briefing-verdict');
    expect(badge.textContent).toBe('주의');
    // U36 (BR369.4): every verdict is a neutral badge now; the words carry the meaning.
    expect(badge.dataset.meaning).toBe('neutral');
    for (const part of ['summary', 'items', 'anomalyNotes', 'nextDecisions']) {
      expect(screen.getByTestId(`briefing-${part}`)).toBeTruthy();
    }
    const items = within(screen.getByTestId('briefing-items'));
    expect(items.getAllByTestId('briefing-sentence')).toHaveLength(3);
    // U35 (BR357.1, Q2 A): the head adds the cost; the fake model has none ("비용 모름").
    expect(screen.getByTestId('briefing-meta').textContent).toMatch(/ · fake · 비용 모름$/);
    // U36 (BR369.3): the dropped count is always shown, 0 too.
    expect(screen.getByTestId('briefing-dropped').textContent).toBe('검증에서 버린 문장 0개');
  });

  // U36 (BR369.4): the four verdicts keep their words; every badge meaning is neutral.
  it('maps the four verdicts to their badges and draws an unknown one neutral', () => {
    const expected = [
      ['on-track', '순조', 'neutral'],
      ['watch', '주의', 'neutral'],
      ['at-risk', '위험', 'neutral'],
      ['unclear', '판단 어려움', 'neutral'],
      ['great', 'great', 'neutral'],
    ];
    for (const [verdict, text, meaning] of expected) {
      const { unmount } = card(done({ verdict: verdict! }));
      const badge = screen.getByTestId('briefing-verdict');
      expect([badge.textContent, badge.dataset.meaning]).toEqual([text, meaning]);
      unmount();
    }
  });

  it('keeps the place of a removed summary and counts the removed sentences (AC3.3.1, AC3.3.3)', () => {
    card(done({ summary: null, droppedCount: 2, items: [sentence('하나'), sentence('둘')] }));
    expect(screen.getByTestId('briefing-summary-dropped').textContent).toBe(
      '요약 문장이 근거와 맞지 않아 버렸습니다',
    );
    const dropped = screen.getByTestId('briefing-dropped');
    expect(dropped.textContent).toBe('검증에서 버린 문장 2개');
    const items = within(screen.getByTestId('briefing-items'));
    expect(items.getAllByTestId('briefing-sentence')).toHaveLength(2);
  });

  // U36 (BR369.2): the line's button moved to the head's [다시 만들기] (regenerate false).
  it('shows the data-changed line with [다시 만들기] over the earlier briefing (BR336.4)', () => {
    onCreate.mockReset();
    card(done({}, { dataChanged: true }));
    expect(screen.getByTestId('briefing-data-changed').textContent).toBe(
      '데이터가 바뀌었습니다. 새 데이터로 다시 만들 수 있습니다',
    );
    fireEvent.click(screen.getByTestId('briefing-regenerate'));
    expect(onCreate).toHaveBeenCalledWith(false);
    expect(screen.getByTestId('briefing-verdict')).toBeTruthy();
  });

  it('shows "만들지 못함", the anomaly list and [다시 만들기] without a verdict badge (AC3.3.2)', async () => {
    onCreate.mockReset();
    const empty = { summary: null, items: [], anomalyNotes: [], nextDecisions: [] };
    card(done({ ...empty, allDropped: true, droppedCount: 5 }, { regenerateAllowed: true }));
    const line = screen.getByTestId('briefing-all-dropped');
    expect(line.textContent).toBe('만들지 못함 — 버린 문장 5개');
    expect(screen.queryByTestId('briefing-verdict')).toBeNull();
    expect(await screen.findByTestId('anomaly-slot')).toBeTruthy();
    fireEvent.click(screen.getByTestId('briefing-regenerate'));
    expect(onCreate).toHaveBeenCalledWith(true);
  });

  it('explains what the checks cover in the AI badge popover (BR333.3)', async () => {
    card(done());
    fireEvent.click(screen.getByText('AI 생성'));
    const about = await screen.findByTestId('briefing-ai-about');
    expect(about.textContent).toContain('상태 판정은 확인하지 않으니');
  });

  it('speaks English with the shell language', () => {
    card(done({ verdict: 'at-risk', droppedCount: 1 }), 'en');
    expect(screen.getByText('Situation briefing')).toBeTruthy();
    expect(screen.getByTestId('briefing-verdict').textContent).toBe('At risk');
    expect(screen.getByTestId('briefing-dropped').textContent).toBe(
      '1 sentences removed by the checks',
    );
  });

  it('draws markup-looking model text as text (S10)', async () => {
    const markup = '<b>굵게</b> [x](y) <script>x</script>';
    card(done({ summary: sentence(markup) }));
    const summary = within(screen.getByTestId('briefing-summary'));
    const text = summary.getByTestId('briefing-sentence-text');
    expect(text.textContent).toBe(markup);
    const cardElement = screen.getByTestId('briefing-card');
    await waitFor(() => expect(cardElement.querySelector('b, script, a[href="y"]')).toBeNull());
  });
});
