// U36 blocked warnings (BR369.8, BR366.2, BR367.1, BR365.3; AC4.4.1, AC4.4.2): a blocked preview
// opens no modal and shows one warning in the card - consent with its settings link, the count with
// the next time, the tokens with the limit, and off (which asks the state again) - while the
// anomaly list stays under the card; a blocked POST answer shows the same warning. Made-up values.
import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { BriefingPreview } from '../../../src/shared/contracts/index.ts';
import { apiGet, apiSend } from '../../../src/web/api/client.ts';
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

const USAGE = { used: 20, limit: 20, periodDays: 1, nextAt: '2026-11-05T09:00:00.000Z' };
const blockedPreview = (
  code: NonNullable<BriefingPreview['blocked']>['code'],
  extra: Partial<BriefingPreview> = {},
): BriefingPreview => ({
  packHash: HASH,
  factCounts: [],
  pseudonymCount: 0,
  estimatedInputTokens: 41_234,
  model: 'fake',
  usage: USAGE,
  blocked: { code },
  ...extra,
});

const states = vi.fn<() => unknown>();
const previews = vi.fn<() => unknown>();
const posted = vi.fn<(body: unknown) => unknown>();
beforeEach(() => {
  states.mockReset().mockReturnValue(state());
  previews.mockReset();
  posted.mockReset();
  vi.mocked(apiGet).mockImplementation(
    briefingGet((path) =>
      path.startsWith('/briefings/preview') ? previews() : states(),
    ) as typeof apiGet,
  );
  vi.mocked(apiSend).mockImplementation(briefingSend(posted) as typeof apiSend);
});
afterEach(() => vi.restoreAllMocks());

async function warningOf(preview: BriefingPreview) {
  previews.mockReturnValue(preview);
  const view = renderPart(
    <SpaceBriefingPlace slotId="space-detail.briefing" context={{ spaceKey: SPACE }} />,
  );
  fireEvent.click(await screen.findByTestId('briefing-create'));
  const warning = await screen.findByTestId('briefing-blocked');
  expect(screen.queryByTestId('briefing-preview-lead')).toBeNull();
  expect(screen.getByTestId('anomaly-slot')).toBeTruthy();
  return Object.assign(warning, { unmount: view.unmount });
}

describe('U36 blocked warnings (BR369.8)', () => {
  it('asks for the consent again with a link to the settings', async () => {
    const warning = await warningOf(blockedPreview('consent-required'));
    expect(warning.getAttribute('aria-live')).toBe('polite');
    expect(warning.textContent).toContain('설정에서 다시 동의해 주세요.');
    const link = within(warning).getByTestId('briefing-consent-link');
    expect(link.getAttribute('href')).toBe('/settings#briefing');
  });

  it('says the period count is used up and when the next one can be made', async () => {
    const warning = await warningOf(blockedPreview('count-limit'));
    expect(warning.textContent).toContain('이번 기간 생성 20/20회를 모두 썼습니다.');
    expect(warning.textContent).toMatch(/다음 생성은 .+ 이후에 됩니다\./);
    expect(posted).not.toHaveBeenCalled();
  });

  it('names the estimated tokens and the limit, then off asks the state again', async () => {
    const token = await warningOf({
      ...blockedPreview('token-limit'),
      blocked: { code: 'token-limit', maxInputTokens: 40_000 },
    });
    expect(token.textContent).toContain(
      '보낼 사실이 너무 많아 보내지 않았습니다(어림 41234 토큰, 상한 40000).',
    );
    token.unmount();
    const before = vi.mocked(apiGet).mock.calls.length;
    const off = await warningOf(blockedPreview('disabled'));
    expect(off.textContent).toContain('브리핑이 꺼졌습니다.');
    await waitFor(() => expect(vi.mocked(apiGet).mock.calls.length).toBeGreaterThan(before + 2));
  });

  it('shows the warning of a blocked POST answer over the ready card', async () => {
    states.mockReturnValue(state({ sample: true }));
    posted.mockReturnValue(
      state({ sample: true, state: 'blocked', outcome: { code: 'count-limit' }, usage: USAGE }),
    );
    renderPart(<SpaceBriefingPlace slotId="space-detail.briefing" context={{ spaceKey: SPACE }} />);
    fireEvent.click(await screen.findByTestId('briefing-create'));
    const warning = await screen.findByTestId('briefing-blocked');
    expect(warning.dataset.code).toBe('count-limit');
    expect(screen.getByTestId('briefing-card').dataset.state).toBe('ready');
  });
});
