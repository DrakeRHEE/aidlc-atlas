// U43 explanation in the briefing evidence (rules.md BR438.3, BR436.2; AC11.2.1): an evidence row
// whose fact carries a termId shows the explanation button right after its source name (named
// "{source name} 풀이") and opens the glossary line of that term; a row without a termId has no
// button and keeps its text. Made-up briefing answers.
import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { GLOSSARY } from '../../../src/shared/glossary/glossary.ts';
import { apiGet } from '../../../src/web/api/client.ts';
import { resetGlossaryLoad } from '../../../src/web/app-shell/visual/GlossaryPopover.tsx';
import { BriefingCard } from '../../../src/web/u11-briefing/briefing/BriefingCard.tsx';
import {
  briefingGet,
  done,
  renderPart,
  SPACE,
  state,
} from '../../u33-briefing-thread/web/helpers.tsx';

vi.mock('../../../src/web/api/client.ts', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../../src/web/api/client.ts')>();
  return { ...actual, apiGet: vi.fn() };
});
beforeEach(() => {
  resetGlossaryLoad();
  vi.mocked(apiGet).mockImplementation(briefingGet(() => state()) as typeof apiGet);
});
afterEach(() => vi.restoreAllMocks());

const summary = {
  text: '비용과 대기',
  evidence: [
    {
      factId: 'f-1',
      label: 'default',
      value: 476,
      unit: 'cents',
      source: 'u5.ledger.spaceTotalCents',
      termId: 'cost',
    },
    {
      factId: 'f-2',
      label: '261101-a',
      value: 12,
      unit: 'hours',
      source: 'u4.aggregate.waitHours',
    },
  ],
};

async function openSummaryEvidence() {
  const user = userEvent.setup();
  renderPart(
    <BriefingCard
      state={done({ summary })}
      scope={{ spaceKey: SPACE }}
      reloaded={false}
      postFailed={false}
      onCreate={() => undefined}
    />,
  );
  await user.click(screen.getByRole('button', { name: '한 줄 요약 1의 근거' }));
  return { user, rows: screen.getAllByTestId('briefing-evidence-row') };
}

describe('U43 evidence explanation (BR438.3)', () => {
  it('puts the button after the source name of a termed row and opens that term', async () => {
    const { user, rows } = await openSummaryEvidence();
    expect(rows).toHaveLength(2);
    const trigger = within(rows[0]!).getByRole('button', { name: '팀 비용 합계 풀이' });
    expect(within(rows[0]!).getByTestId('glossary-popover').dataset.term).toBe('cost');
    await user.click(trigger);
    expect((await within(rows[0]!).findByTestId('glossary-text')).textContent).toBe(
      GLOSSARY.terms.find((t) => t.termId === 'cost')!.ko,
    );
  });

  it('draws no button on a row without a term and keeps its text', async () => {
    const { rows } = await openSummaryEvidence();
    expect(within(rows[1]!).queryByTestId('glossary-trigger')).toBeNull();
    expect(rows[1]!.textContent).toBe('대기 시간 · 261101-a: 12 시간 (u4.aggregate.waitHours)');
  });
});
