// U33 briefing place (AC3.1.1, AC3.1.4; BR339.1, BR339.3; reliability-design.md section 1;
// frontend-components.md section 2): the anomaly list while the state is on its way and when it is
// off; the card once it is not off; a GET every second while generating that stops once done; a
// 409 pack-changed that asks again and says so; a failed state request that keeps the list and
// adds a retry line in this place only. Made-up answers only.
import { act, fireEvent, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ApiClientError, apiGet, apiSend } from '../../../src/web/api/client.ts';
import { SpaceBriefingPlace } from '../../../src/web/u11-briefing/boundary.tsx';
import { briefingGet, briefingSend, done, HASH, renderPart, SPACE, state } from './helpers.tsx';

vi.mock('../../../src/web/api/client.ts', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../../src/web/api/client.ts')>();
  return { ...actual, apiGet: vi.fn(), apiSend: vi.fn() };
});

const answer = vi.fn<(path: string) => unknown>();
const posted = vi.fn<(body: unknown) => unknown>();
beforeEach(() => {
  answer.mockReset();
  posted.mockReset();
  vi.mocked(apiGet).mockImplementation(briefingGet(answer) as typeof apiGet);
  vi.mocked(apiSend).mockImplementation(briefingSend(posted) as typeof apiSend);
});
afterEach(() => vi.restoreAllMocks());

const asked = () =>
  vi
    .mocked(apiGet)
    .mock.calls.map((c) => c[0])
    .filter((p) => p.startsWith('/briefings'));

const place = () =>
  renderPart(<SpaceBriefingPlace slotId="space-detail.briefing" context={{ spaceKey: SPACE }} />);

describe('U33 briefing place (BR339.1)', () => {
  it('draws the anomaly list while the state is asked and keeps it when briefings are off', async () => {
    let release: (v: unknown) => void = () => undefined;
    answer.mockReturnValueOnce(new Promise((resolve) => (release = resolve)));
    place();
    expect(await screen.findByTestId('anomaly-slot')).toBeTruthy();
    expect(asked()[0]).toBe(`/briefings?spaceKey=${encodeURIComponent(SPACE)}&lang=ko`);
    await act(async () => release(state({ state: 'off', packHash: '' })));
    expect(screen.getByTestId('anomaly-slot')).toBeTruthy();
    expect(screen.queryByTestId('briefing-card')).toBeNull();
  });

  // U36 (interaction-spec BriefingCard States: ready = the list + [만들기]): the anomaly list now
  // stays under a ready card; a done card still replaces it.
  it('swaps in the card when the state is not off', async () => {
    answer.mockReturnValue(state());
    place();
    expect(await screen.findByTestId('briefing-card')).toBeTruthy();
    expect(await screen.findByTestId('anomaly-slot')).toBeTruthy();
  });

  // U36 (BR369.7): the three POST-flow tests below answer a sample-mode ready card, whose
  // [만들기] POSTs at once; real mode and the simulation go through the preview first (tested in
  // tests/u36-briefing-controls/web/preview-modal.test.tsx).
  it('asks again every second while generating and stops once done (BR339.3)', async () => {
    answer
      .mockReturnValueOnce(state({ sample: true }))
      .mockReturnValueOnce(state({ state: 'generating' }))
      .mockReturnValue(done());
    posted.mockReturnValue(state({ state: 'generating' }));
    place();
    fireEvent.click(await screen.findByTestId('briefing-create'));
    expect(await screen.findByTestId('briefing-generating')).toBeTruthy();
    expect(posted).toHaveBeenCalledWith({ spaceKey: SPACE, lang: 'ko', packHash: HASH });
    await waitFor(() => expect(screen.getByTestId('briefing-verdict')).toBeTruthy(), {
      timeout: 4_000,
    });
    const count = asked().length;
    expect(count).toBe(3);
    await act(() => new Promise((resolve) => setTimeout(resolve, 1_300)));
    expect(asked()).toHaveLength(count);
  });

  it('asks again and says so after a 409 pack-changed', async () => {
    answer
      .mockReturnValueOnce(state({ sample: true }))
      .mockReturnValue(state({ sample: true, packHash: 'b'.repeat(64) }));
    posted.mockReturnValue(
      new ApiClientError('CONFLICT', 409, 'req-1', { reason: 'pack-changed' }),
    );
    place();
    fireEvent.click(await screen.findByTestId('briefing-create'));
    expect((await screen.findByTestId('briefing-reloaded')).textContent).toBe(
      '데이터가 바뀌어 다시 불러왔습니다',
    );
    await waitFor(() => expect(asked()).toHaveLength(2));
  });

  it('keeps the anomaly list and adds a retry line when the state request fails', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    answer
      .mockReturnValueOnce(new ApiClientError('INTERNAL', 500, 'req-2'))
      .mockReturnValue(state());
    place();
    expect((await screen.findByTestId('briefing-state-failed')).textContent).toBe(
      '브리핑 상태를 불러오지 못했습니다.',
    );
    expect(screen.getByTestId('anomaly-slot')).toBeTruthy();
    fireEvent.click(screen.getByTestId('briefing-state-retry'));
    expect(await screen.findByTestId('briefing-card')).toBeTruthy();
  });

  it('shows a failure line inside the card when a POST fails for another reason', async () => {
    answer.mockReturnValue(state({ sample: true }));
    posted.mockReturnValue(new ApiClientError('NETWORK', null, null));
    place();
    fireEvent.click(await screen.findByTestId('briefing-create'));
    expect(await screen.findByTestId('briefing-post-failed')).toBeTruthy();
    expect(asked()).toHaveLength(1);
  });
});
