// U44 panel split (BR446.5, BR447.1; LC-17): after BriefingSlot hands its drawing to BriefingPanel
// the team detail place keeps its test ids and behaviour - the anomaly list beside a ready card,
// the card alone once done, the list with its footer while off - and its card head stays an h2
// with an id, and no h3 card head appears (the org card is an h2 too, requester choice A; tested in
// org-line.test.tsx). Made-up answers only.
import { screen, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { apiGet, apiSend } from '../../../src/web/api/client.ts';
import { SpaceBriefingPlace } from '../../../src/web/u11-briefing/boundary.tsx';
import {
  briefingGet,
  briefingSend,
  done,
  renderPart,
  SPACE,
  state,
} from '../../u33-briefing-thread/web/helpers.tsx';

vi.mock('../../../src/web/api/client.ts', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../../src/web/api/client.ts')>();
  return { ...actual, apiGet: vi.fn(), apiSend: vi.fn() };
});

const answer = vi.fn<(path: string) => unknown>();
beforeEach(() => {
  answer.mockReset();
  vi.mocked(apiGet).mockImplementation(briefingGet(answer) as typeof apiGet);
  vi.mocked(apiSend).mockImplementation(briefingSend(() => state()) as typeof apiSend);
});

const place = () =>
  renderPart(<SpaceBriefingPlace slotId="space-detail.briefing" context={{ spaceKey: SPACE }} />);

describe('U44 BriefingSlot over BriefingPanel (LC-17)', () => {
  it('keeps the place ids: list beside a ready card with an h2 head, list alone while off', async () => {
    answer.mockReturnValue(state());
    const first = place();
    const slot = await screen.findByTestId('briefing-slot');
    expect(await within(slot).findByTestId('briefing-card')).toBeTruthy();
    expect(await within(slot).findByTestId('anomaly-slot')).toBeTruthy();
    const heading = within(slot).getByRole('heading', { level: 2, name: /상황 브리핑/ });
    expect(heading.querySelector('[data-testid="briefing-head"]')?.id).not.toBe('');
    expect(within(slot).queryByRole('heading', { level: 3, name: /브리핑/ })).toBeNull();
    first.unmount();
    answer.mockReturnValue(state({ state: 'off', packHash: '' }));
    place();
    expect(await screen.findByTestId('anomaly-slot')).toBeTruthy();
    expect(screen.queryByTestId('briefing-card')).toBeNull();
  });

  it('draws a done card alone (no list beside it)', async () => {
    answer.mockReturnValue(done());
    place();
    expect(await screen.findByTestId('briefing-verdict')).toBeTruthy();
    expect(screen.queryByTestId('anomaly-slot')).toBeNull();
  });
});
