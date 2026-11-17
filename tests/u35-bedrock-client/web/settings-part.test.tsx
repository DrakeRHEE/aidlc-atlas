// U35 settings briefing part (BR357.3, BR355.1-BR355.3; AC4.3.1, AC4.3.2, AC4.3.5; Q3 A; C53): three
// named fields and no key field, the suggested global profiles with their names, the four 400
// wordings under their fields with the `default` wording, the saved line, the one line of sample
// mode, the load failure with [다시 시도], and the place that loads the part lazily. The axe check
// of both themes runs in the e2e spec (the browser draws the themes). Made-up values.
import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { BriefingSettingsView } from '../../../src/shared/contracts/index.ts';
import { MODEL_SUGGESTIONS } from '../../../src/shared/briefing-models.ts';
import { ApiClientError, apiGet, apiSend } from '../../../src/web/api/client.ts';
import { BriefingSettingsPlace } from '../../../src/web/u11-briefing/settings/boundary.tsx';
import { BriefingSettingsPart } from '../../../src/web/u11-briefing/settings/BriefingSettingsPart.tsx';
import { SETTINGS_MESSAGES } from '../../../src/web/u11-briefing/settings/settings-messages.ts';
import { BRIEFING_MESSAGES } from '../../../src/web/u11-briefing/briefing/briefing-messages.ts';
import { envelope, renderPart } from '../../u32-anomalies/web/helpers.tsx';

vi.mock('../../../src/web/api/client.ts', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../../src/web/api/client.ts')>();
  return { ...actual, apiGet: vi.fn(), apiSend: vi.fn() };
});

const REAL: BriefingSettingsView = {
  sampleMode: false,
  profileName: 'atlas-test',
  region: 'us-east-1',
  modelId: 'global.anthropic.claude-opus-5-5',
};
let answer: () => unknown = () => REAL;
beforeEach(() => {
  answer = () => REAL;
  vi.mocked(apiGet).mockImplementation((async () => {
    const value = answer();
    if (value instanceof Error) throw value;
    return envelope(value);
  }) as typeof apiGet);
});
afterEach(() => vi.restoreAllMocks());

const reasons = (fields: Array<{ field: string; reason: string }>) =>
  new ApiClientError('INVALID_INPUT', 400, null, { fields });

describe('U35 settings briefing part (BR357.3)', () => {
  it('shows three named fields, the guide and no key or token field (AC4.3.1)', async () => {
    renderPart(<BriefingSettingsPart />);
    const form = await screen.findByTestId('briefing-settings-form');
    expect(screen.getByRole('heading', { level: 2 }).textContent).toBe('브리핑');
    for (const name of ['프로필 이름', '리전', '모델']) {
      expect(within(form).getByLabelText(name)).toBeTruthy();
    }
    expect(form.querySelectorAll('input')).toHaveLength(3);
    expect(form.querySelector('input[type="password"]')).toBeNull();
    expect(form.textContent).not.toMatch(/키|토큰|secret|token/i);
    const guide = screen.getByTestId('briefing-settings-guide').textContent;
    expect(guide).toContain('bedrock:InvokeModel');
    const profile = within(form).getByLabelText('프로필 이름') as HTMLInputElement;
    expect(profile.value).toBe('atlas-test');
    expect(document.getElementById('briefing')).not.toBeNull();
  });

  it('suggests the global profiles with their names (Q3 A)', async () => {
    renderPart(<BriefingSettingsPart />);
    const model = await screen.findByLabelText('모델');
    fireEvent.focus(model);
    fireEvent.change(model, { target: { value: 'global' } });
    await waitFor(() => expect(screen.getAllByText('Claude Opus 5.5').length).toBeGreaterThan(0));
    for (const s of MODEL_SUGGESTIONS.slice(0, 3)) {
      expect(screen.getAllByText(s.label).length).toBeGreaterThan(0);
    }
  });

  it('shows each 400 reason under its field and the default wording (AC4.3.2)', async () => {
    vi.mocked(apiSend).mockRejectedValueOnce(
      reasons([
        { field: 'profileName', reason: 'invalid' },
        { field: 'region', reason: 'unknown-region' },
        { field: 'modelId', reason: 'invalid-model' },
      ]),
    );
    renderPart(<BriefingSettingsPart />);
    const profile = await screen.findByLabelText('프로필 이름');
    fireEvent.change(profile, { target: { value: 'default' } });
    fireEvent.click(screen.getByTestId('briefing-settings-save'));
    const form = screen.getByTestId('briefing-settings-form');
    await waitFor(() => expect(form.textContent).toContain('기본 프로필(default)은 쓰지 않습니다'));
    expect(form.textContent).toContain('리전 꼴이 아닙니다');
    expect(form.textContent).toContain('anthropic. 으로 시작하는');
    const secretLike = reasons([{ field: 'profileName', reason: 'secret-like' }]);
    vi.mocked(apiSend).mockRejectedValueOnce(secretLike);
    fireEvent.change(profile, { target: { value: 'atlas-other' } });
    fireEvent.click(screen.getByTestId('briefing-settings-save'));
    await waitFor(() => expect(form.textContent).toContain('키처럼 보이는 값은 저장하지 않습니다'));
    expect(form.textContent).not.toContain('기본 프로필(default)');
    expect(vi.mocked(apiSend).mock.calls[0]).toEqual([
      'PUT',
      '/briefings/settings',
      { profileName: 'default', region: 'us-east-1', modelId: 'global.anthropic.claude-opus-5-5' },
    ]);
  });

  it('says it saved, and a save failure without fields says so in the form', async () => {
    vi.mocked(apiSend).mockResolvedValueOnce(envelope({ ...REAL, region: 'eu-west-3' }));
    renderPart(<BriefingSettingsPart />);
    const region = await screen.findByLabelText('리전');
    fireEvent.change(region, { target: { value: 'eu-west-3' } });
    fireEvent.click(screen.getByTestId('briefing-settings-save'));
    expect((await screen.findByTestId('briefing-settings-saved')).textContent).toBe('저장했습니다');
    vi.mocked(apiSend).mockRejectedValueOnce(new ApiClientError('INTERNAL', 500, null));
    fireEvent.click(screen.getByTestId('briefing-settings-save'));
    const form = screen.getByTestId('briefing-settings-form');
    await waitFor(() => expect(form.textContent).toContain('저장하지 못했습니다'));
    expect(screen.queryByTestId('briefing-settings-saved')).toBeNull();
  });

  it('shows one line in sample mode and the load failure with a retry', async () => {
    answer = () => ({ sampleMode: true });
    const { unmount } = renderPart(<BriefingSettingsPart />);
    expect((await screen.findByTestId('briefing-settings-sample')).textContent).toBe(
      '샘플 모드에서는 바깥으로 보내지 않습니다',
    );
    expect(screen.queryByTestId('briefing-settings-form')).toBeNull();
    unmount();
    answer = () => new ApiClientError('NETWORK', null, null);
    renderPart(<BriefingSettingsPart />, { lang: 'en' });
    expect((await screen.findByTestId('briefing-settings-load-failed')).textContent).toBe(
      'Could not load the briefing settings.',
    );
    answer = () => REAL;
    fireEvent.click(screen.getByRole('button', { name: 'Try again' }));
    expect(await screen.findByTestId('briefing-settings-form')).toBeTruthy();
  });

  it('loads the part through the settings place (lazy chunk door)', async () => {
    renderPart(<BriefingSettingsPlace />);
    expect(await screen.findByTestId('briefing-settings-form')).toBeTruthy();
  });

  it('pairs every new wording in Korean and English, none empty (NFR4.351)', () => {
    for (const bundles of [SETTINGS_MESSAGES, BRIEFING_MESSAGES]) {
      expect(Object.keys(bundles.en).sort()).toEqual(Object.keys(bundles.ko).sort());
    }
    const cardKeys = [
      'cost.estimated',
      'cost.unknown',
      'failed.credentials.guide',
      'failed.credentials.link',
      'failed.service-error.guide',
    ].map((k) => `u11.briefing.${k}`);
    const pairs = [
      ...Object.keys(SETTINGS_MESSAGES.ko).map((k) => [
        SETTINGS_MESSAGES.ko[k],
        SETTINGS_MESSAGES.en[k],
      ]),
      ...cardKeys.map((k) => [BRIEFING_MESSAGES.ko[k], BRIEFING_MESSAGES.en[k]]),
    ];
    expect(pairs.length).toBeGreaterThan(20);
    expect(pairs.filter(([ko, en]) => !ko || !en)).toEqual([]);
  });
});
