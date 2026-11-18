// U36 settings controls (BR361.5, BR362.1, BR362.3, BR362.4, BR366.6; requester decision A: a
// radio group, one lazy chunk): choosing "켜짐" without a consent opens the consent modal from the
// lazily loaded controls module and [취소] sends no PUT; [동의하고 켜기] sends one PUT with the
// consent and the shown recipient; the limit refuses 0 and 1.5 under the field; the three consent
// lines; saving another recipient while on asks first; a 409 consent-stale shows the modal again
// with the new values. Made-up answers only.
import { fireEvent, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { BriefingSettingsView } from '../../../src/shared/contracts/index.ts';
import { ApiClientError, apiGet, apiSend } from '../../../src/web/api/client.ts';
import { BriefingSettingsPart } from '../../../src/web/u11-briefing/settings/BriefingSettingsPart.tsx';
import { loadBriefingControls } from '../../../src/web/u11-briefing/settings/boundary.tsx';
import { envelope, renderPart } from '../../u32-anomalies/web/helpers.tsx';

vi.mock('../../../src/web/api/client.ts', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../../src/web/api/client.ts')>();
  return { ...actual, apiGet: vi.fn(), apiSend: vi.fn() };
});

const OPUS = 'global.anthropic.claude-opus-5-5';
type Real = Extract<BriefingSettingsView, { sampleMode: false }>;
const real = (overrides: Partial<Real> = {}): Real => ({
  sampleMode: false,
  profileName: 'atlas-test',
  region: 'us-east-1',
  modelId: OPUS,
  enabled: false,
  periodLimit: 20,
  periodDays: 1,
  packSchemaVersion: 3,
  consent: { state: 'none' },
  recipient: {
    profileName: 'atlas-test',
    region: 'us-east-1',
    modelId: OPUS,
    routing: 'global',
    crossRegion: true,
  },
  ...overrides,
});

const VALID = { state: 'valid', consentedAt: '2026-11-17T09:00:00.000Z' } as const;
const forOf = (region: string) => ({
  profileName: 'atlas-test',
  region,
  modelId: OPUS,
  packSchemaVersion: 3,
});

let answer: () => unknown = () => real();
beforeEach(() => {
  answer = () => real();
  vi.mocked(apiGet).mockImplementation((async () => envelope(answer())) as typeof apiGet);
  vi.mocked(apiSend).mockReset();
});
afterEach(() => vi.restoreAllMocks());

const part = () => renderPart(<BriefingSettingsPart loadControls={loadBriefingControls} />);
const puts = () => vi.mocked(apiSend).mock.calls.map((c) => c[2]);

describe('U36 settings switch and consent (BR361.5, BR362.1)', () => {
  it('opens the consent modal on "켜짐" and sends no PUT on [취소]', async () => {
    part();
    const on = await screen.findByLabelText('켜짐 (바깥 모델로 보냄)');
    fireEvent.click(on);
    expect(await screen.findByTestId('briefing-consent-rows')).toBeTruthy();
    fireEvent.click(screen.getByTestId('briefing-consent-cancel'));
    await waitFor(() => expect(screen.queryByTestId('briefing-consent-rows')).toBeNull());
    expect(puts()).toEqual([]);
    expect((screen.getByLabelText('꺼짐') as HTMLInputElement).checked).toBe(true);
  });

  it('sends one PUT with the consent of the shown recipient on [동의하고 켜기]', async () => {
    vi.mocked(apiSend).mockResolvedValueOnce(envelope(real({ enabled: true, consent: VALID })));
    part();
    fireEvent.click(await screen.findByLabelText('켜짐 (바깥 모델로 보냄)'));
    fireEvent.click(await screen.findByTestId('briefing-consent-accept'));
    await waitFor(() => expect(screen.queryByTestId('briefing-consent-rows')).toBeNull());
    expect(puts()).toEqual([
      { enabled: true, consentAccepted: true, consentFor: forOf('us-east-1') },
    ]);
    expect(screen.getByTestId('briefing-settings-consent').textContent).toMatch(/^동의함 · /);
  });

  it('refuses a limit of 0 or 1.5 under the field without a PUT, and saves 5 (BR366.6)', async () => {
    vi.mocked(apiSend).mockResolvedValueOnce(envelope(real({ periodLimit: 5 })));
    const { container } = part();
    const input = await screen.findByLabelText('기간 생성 횟수 상한');
    for (const [value, text] of [
      ['0', '1 이상의 정수를 넣으세요.'],
      ['1.5', '1부터 200까지의 정수를 넣으세요.'],
    ] as const) {
      fireEvent.change(input, { target: { value } });
      // U42 (BR425.3): the one [저장] of the briefing container saves the limit ([상한 저장] gone).
      fireEvent.click(screen.getByTestId('briefing-settings-save'));
      await waitFor(() => expect(container.textContent).toContain(text));
    }
    expect(puts()).toEqual([]);
    fireEvent.change(input, { target: { value: '5' } });
    fireEvent.click(screen.getByTestId('briefing-settings-save'));
    await waitFor(() => expect(puts()).toEqual([{ periodLimit: 5 }]));
    expect(screen.getByTestId('briefing-settings-period').textContent).toBe('기간: 최근 1일');
  });

  it('shows no line for none, the time for valid and the change with [다시 동의] for needs-renewal', async () => {
    const first = part();
    await screen.findByLabelText('켜짐 (바깥 모델로 보냄)');
    expect(screen.queryByTestId('briefing-settings-consent')).toBeNull();
    first.unmount();
    answer = () => real({ enabled: true, consent: VALID });
    const second = part();
    const line = await screen.findByTestId('briefing-settings-consent');
    expect(line.textContent).toMatch(/^동의함 · /);
    second.unmount();
    answer = () =>
      real({ enabled: true, consent: { state: 'needs-renewal', changed: ['packSchemaVersion'] } });
    part();
    expect((await screen.findByTestId('briefing-settings-consent')).textContent).toBe(
      '다시 동의 필요 — 사실 묶음 판',
    );
    fireEvent.click(screen.getByTestId('briefing-settings-renew'));
    expect(await screen.findByTestId('briefing-consent-rows')).toBeTruthy();
    expect(puts()).toEqual([]);
  });

  it('asks for the consent before saving another recipient while on (BR362.3)', async () => {
    answer = () => real({ enabled: true, consent: VALID });
    const saved = real({ enabled: true, region: 'eu-west-3' });
    vi.mocked(apiSend).mockResolvedValueOnce(envelope(saved));
    part();
    fireEvent.change(await screen.findByLabelText('리전'), { target: { value: 'eu-west-3' } });
    fireEvent.click(screen.getByTestId('briefing-settings-save'));
    const region = await screen.findByTestId('briefing-consent-region');
    expect(region.textContent).toContain('eu-west-3');
    expect(puts()).toEqual([]);
    fireEvent.click(screen.getByTestId('briefing-consent-accept'));
    await waitFor(() => expect(puts()).toHaveLength(1));
    expect(puts()[0]).toEqual({
      profileName: 'atlas-test',
      region: 'eu-west-3',
      modelId: OPUS,
      consentAccepted: true,
      consentFor: forOf('eu-west-3'),
    });
  });

  it('shows the modal again with the new values after a 409 consent-stale', async () => {
    vi.mocked(apiSend).mockRejectedValueOnce(
      new ApiClientError('CONFLICT', 409, 'r', { reason: 'consent-stale' }),
    );
    part();
    fireEvent.click(await screen.findByLabelText('켜짐 (바깥 모델로 보냄)'));
    fireEvent.click(await screen.findByTestId('briefing-consent-accept'));
    answer = () => real({ modelId: 'anthropic.claude-opus-5-5' });
    await waitFor(() =>
      expect(screen.getByTestId('briefing-consent-region').dataset.routing).toBe('single'),
    );
    expect(screen.getByTestId('briefing-consent-rows')).toBeTruthy();
    expect(puts()).toHaveLength(1);
  });
});
