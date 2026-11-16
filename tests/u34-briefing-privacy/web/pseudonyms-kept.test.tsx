// U34 "names could not be restored" line (BR347.3, Q5 A; functional-spec.md section 8; NFR3.341):
// a done + dataChanged briefing whose pseudonyms were kept shows one small line under the "data
// changed" line in Korean and English, with no role or control of its own, and the line is absent
// when pseudonymsKept is missing or false. Made-up values.
import { screen } from '@testing-library/react';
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

const kept = () =>
  done({ pseudonymsKept: true, summary: sentence('사람 1이 결정 3건', 3) }, { dataChanged: true });

describe('U34 pseudonyms-kept line (BR347.3)', () => {
  it('shows the Korean line right under the "data changed" line, as plain text', () => {
    card(kept());
    const line = screen.getByTestId('briefing-pseudonyms-kept');
    expect(line.textContent).toBe('이전 브리핑이라 사람 이름을 되돌리지 못했습니다.');
    const changed = screen.getByTestId('briefing-data-changed');
    // The line follows the "data changed" row and comes before the briefing body.
    expect(changed.compareDocumentPosition(line) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    const summary = screen.getByTestId('briefing-summary');
    expect(line.compareDocumentPosition(summary) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    // No role, no control and no link of its own: one text line (NFR3.341).
    expect(line.querySelectorAll('button, a, [role]')).toHaveLength(0);
    expect(line.getAttribute('role')).toBeNull();
    // The kept pseudonym stays as it came (the server could not reverse it).
    expect(screen.getAllByTestId('briefing-sentence-text')[0]!.textContent).toBe(
      '사람 1이 결정 3건',
    );
  });

  it('shows the English line in English', () => {
    card(kept(), 'en');
    expect(screen.getByTestId('briefing-pseudonyms-kept').textContent).toBe(
      "This is an earlier briefing, so people's names could not be restored.",
    );
  });

  it('shows no line when pseudonymsKept is missing or false', () => {
    const { unmount } = card(done({}, { dataChanged: true }));
    expect(screen.queryByTestId('briefing-pseudonyms-kept')).toBeNull();
    unmount();
    card(done({ pseudonymsKept: false }));
    expect(screen.queryByTestId('briefing-pseudonyms-kept')).toBeNull();
    expect(screen.getByTestId('briefing-summary')).toBeTruthy();
  });
});
