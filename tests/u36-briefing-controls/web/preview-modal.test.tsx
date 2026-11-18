// U36 preview modal through the briefing place (BR364.3, BR369.7; AC4.2.1, AC4.2.2): [만들기] asks
// the preview and opens the modal with the lead sentence's numbers, the kind table, the tokens and
// this period's count; the whole pack is in a closed section; [취소] sends nothing; [보내기] POSTs
// the preview's hash; a failed preview says so with [닫기]; a 409 pack-changed opens a new preview
// once; a running job opens no modal; a sample card POSTs without a preview. Made-up answers.
import { act, fireEvent, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { BriefingPreview, FactPack } from '../../../src/shared/contracts/index.ts';
import { ApiClientError, apiGet, apiSend } from '../../../src/web/api/client.ts';
import { SpaceBriefingPlace } from '../../../src/web/u11-briefing/boundary.tsx';
import {
  briefingGet,
  briefingSend,
  HASH,
  renderPart,
  SPACE,
  state,
} from '../../u33-briefing-thread/web/helpers.tsx';

vi.mock('../../../src/web/api/client.ts', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../../src/web/api/client.ts')>();
  return { ...actual, apiGet: vi.fn(), apiSend: vi.fn() };
});

const pack: FactPack = {
  schemaVersion: 3,
  scope: { kind: 'space', label: 'default' },
  asOf: '2026-11-04T00:00:00.000Z',
  stale: false,
  facts: [
    {
      id: 'f-1',
      kind: 'wait',
      subject: { kind: 'intent', label: '261101-a' },
      value: 12,
      unit: 'hours',
      source: 'u4.aggregate.waitHours',
      stale: false,
    },
  ],
};
const preview = (overrides: Partial<BriefingPreview> = {}): BriefingPreview => ({
  packHash: HASH,
  pack,
  factCounts: [
    { kind: 'wait', count: 4 },
    { kind: 'anomaly', count: 3 },
  ],
  pseudonymCount: 2,
  estimatedInputTokens: 5_321,
  model: 'global.anthropic.claude-opus-5-5',
  usage: { used: 3, limit: 20, periodDays: 1 },
  ...overrides,
});

const states = vi.fn<() => unknown>();
const previews = vi.fn<() => unknown>();
const posted = vi.fn<(body: unknown) => unknown>();
beforeEach(() => {
  states.mockReset().mockReturnValue(state());
  previews.mockReset().mockReturnValue(preview());
  posted.mockReset().mockReturnValue(state({ state: 'generating' }));
  vi.mocked(apiGet).mockImplementation(
    briefingGet((path) =>
      path.startsWith('/briefings/preview') ? previews() : states(),
    ) as typeof apiGet,
  );
  vi.mocked(apiSend).mockImplementation(briefingSend(posted) as typeof apiSend);
});
afterEach(() => vi.restoreAllMocks());

const place = () =>
  renderPart(<SpaceBriefingPlace slotId="space-detail.briefing" context={{ spaceKey: SPACE }} />);
const asked = (prefix: string) =>
  vi
    .mocked(apiGet)
    .mock.calls.map((c) => c[0])
    .filter((p) => p.startsWith(prefix));

async function openModal() {
  place();
  fireEvent.click(await screen.findByTestId('briefing-create'));
  return screen.findByTestId('briefing-preview-lead');
}

describe('U36 preview modal (BR364.3)', () => {
  it('shows the lead numbers, the kind table, the tokens, the period count and the pack', async () => {
    const lead = await openModal();
    expect(lead.textContent).toBe(
      '사실 7개를 Claude Opus 5.5(으)로 보냅니다. 사람 값은 가명 2명으로 보냅니다.',
    );
    const rows = within(screen.getByTestId('briefing-preview-counts')).getAllByRole('row');
    expect(rows.map((r) => r.textContent)).toEqual(['사실 종류개수', '대기4', '특이점3']);
    expect(screen.getByTestId('briefing-preview-tokens').textContent).toBe('어림 입력 토큰 5321');
    expect(screen.getByTestId('briefing-preview-usage').textContent).toBe(
      '이번 기간 생성 3/20회(최근 1일)',
    );
    fireEvent.click(screen.getByText('보낼 내용 전체(JSON)'));
    expect((await screen.findByTestId('briefing-preview-pack')).textContent).toBe(
      JSON.stringify(pack, null, 2),
    );
  });

  it('sends nothing on [취소] and POSTs the preview hash on [보내기]', async () => {
    await openModal();
    fireEvent.click(screen.getByTestId('briefing-preview-cancel'));
    await waitFor(() => expect(screen.queryByTestId('briefing-preview-lead')).toBeNull());
    expect(posted).not.toHaveBeenCalled();
    fireEvent.click(screen.getByTestId('briefing-create'));
    fireEvent.click(await screen.findByTestId('briefing-preview-send'));
    await waitFor(() => expect(posted).toHaveBeenCalledTimes(1));
    expect(posted).toHaveBeenCalledWith({ spaceKey: SPACE, lang: 'ko', packHash: HASH });
    expect(await screen.findByTestId('briefing-generating')).toBeTruthy();
  });

  // Review R-01: an answer that arrives after [취소] during loading opens nothing.
  it('keeps the modal closed when the preview answers after [취소] during loading', async () => {
    let release: (v: unknown) => void = () => undefined;
    previews.mockReturnValueOnce(new Promise((resolve) => (release = resolve)));
    place();
    fireEvent.click(await screen.findByTestId('briefing-create'));
    expect(await screen.findByTestId('briefing-preview-loading')).toBeTruthy();
    fireEvent.click(screen.getByTestId('briefing-preview-cancel'));
    await waitFor(() => expect(screen.queryByTestId('briefing-preview-loading')).toBeNull());
    await act(async () => release(preview()));
    await act(() => new Promise((r) => setTimeout(r, 0)));
    expect(screen.queryByTestId('briefing-preview-lead')).toBeNull();
    expect(posted).not.toHaveBeenCalled();
  });

  it('says a failed preview could not be prepared, with [닫기]', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    previews.mockReturnValue(new ApiClientError('INTERNAL', 500, 'req-3'));
    place();
    fireEvent.click(await screen.findByTestId('briefing-create'));
    expect((await screen.findByTestId('briefing-preview-failed')).textContent).toBe(
      '보낼 내용을 만들지 못했습니다',
    );
    expect(screen.getByTestId('briefing-preview-cancel').textContent).toBe('닫기');
    expect(screen.queryByTestId('briefing-preview-send')).toBeNull();
  });

  it('opens a new preview once after pack-changed, then says the data changed', async () => {
    posted.mockReturnValue(new ApiClientError('CONFLICT', 409, 'r', { reason: 'pack-changed' }));
    await openModal();
    fireEvent.click(screen.getByTestId('briefing-preview-send'));
    await waitFor(() => expect(asked('/briefings/preview')).toHaveLength(2));
    fireEvent.click(await screen.findByTestId('briefing-preview-send'));
    expect((await screen.findByTestId('briefing-reloaded')).textContent).toBe(
      '데이터가 바뀌어 다시 불러왔습니다',
    );
    expect(posted).toHaveBeenCalledTimes(2);
    expect(asked('/briefings/preview')).toHaveLength(2);
  });

  it('opens no modal for a running job and asks the state again', async () => {
    previews.mockReturnValue(preview({ running: true, pack: undefined }));
    states.mockReturnValueOnce(state()).mockReturnValue(state({ state: 'generating' }));
    place();
    fireEvent.click(await screen.findByTestId('briefing-create'));
    expect(await screen.findByTestId('briefing-generating')).toBeTruthy();
    expect(screen.queryByTestId('briefing-preview-lead')).toBeNull();
    await act(() => new Promise((r) => setTimeout(r, 0)));
    expect(posted).not.toHaveBeenCalled();
  });

  it('POSTs a sample card at once, with no preview request (BR368.2)', async () => {
    states.mockReturnValue(state({ sample: true }));
    posted.mockReturnValue(state({ sample: true, state: 'done' }));
    place();
    fireEvent.click(await screen.findByTestId('briefing-create'));
    await waitFor(() => expect(posted).toHaveBeenCalledTimes(1));
    expect(asked('/briefings/preview')).toHaveLength(0);
  });
});
