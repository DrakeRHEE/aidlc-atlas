// U42 briefing settings with one [저장] (BR425.3, requester FD Q2 A; AC9.13.3, AC9.13.4;
// security-design.md SD-1 table and the 400 / 409 table; performance-design.md PD-3; NFR1.422,
// NFR2.421, NFR2.423, NFR4.421, NFR6.421): the seven ways (a)-(g) of switching and saving -
// the consent modal comes first and consents to the values it shows, a limit-only change needs
// none, a wrong limit sends nothing, [취소] and switching off keep the form's edits; a limit-only
// save in needs-renewal; 400 errors under their inputs together; 409 consent-stale and
// consent-required; the three load states of the controls module with [다시 시도] and the
// reload hint; the save without the module; text with tags; the ko / en pairs. The loader and
// the PUT are injected (no server). Made-up values.
import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { BriefingSettingsView } from '../../../src/shared/contracts/index.ts';
import { ApiClientError, apiGet, apiSend } from '../../../src/web/api/client.ts';
import { BriefingSettingsPart } from '../../../src/web/u11-briefing/settings/BriefingSettingsPart.tsx';
import { CONSENT_MESSAGES } from '../../../src/web/u11-briefing/settings/consent-messages.ts';
import { SETTINGS_MESSAGES } from '../../../src/web/u11-briefing/settings/settings-messages.ts';
import { envelope, renderPart } from '../../u32-anomalies/web/helpers.tsx';

vi.mock('../../../src/web/api/client.ts', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../../src/web/api/client.ts')>();
  return { ...actual, apiGet: vi.fn(), apiSend: vi.fn() };
});

type ControlsModule = typeof import('../../../src/web/u11-briefing/settings/BriefingControls.tsx');
const realLoad = (): Promise<ControlsModule> =>
  import('../../../src/web/u11-briefing/settings/BriefingControls.tsx');

const OPUS = 'global.anthropic.claude-opus-5-5';
const SINGLE = 'anthropic.claude-opus-5-5';
const VALID = { state: 'valid', consentedAt: '2026-11-17T09:00:00.000Z' } as const;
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
  ...overrides,
});
const forOf = (modelId: string) => ({
  profileName: 'atlas-test',
  region: 'us-east-1',
  modelId,
  packSchemaVersion: 3,
});

let answer: () => Real = () => real();
beforeEach(() => {
  answer = () => real();
  vi.mocked(apiGet).mockImplementation((async () => envelope(answer())) as typeof apiGet);
  vi.mocked(apiSend).mockReset();
});
afterEach(() => vi.restoreAllMocks());

const part = (load: () => Promise<ControlsModule> = realLoad) =>
  renderPart(<BriefingSettingsPart loadControls={load} />);
const puts = () => vi.mocked(apiSend).mock.calls.map((c) => c[2]);
const ok = (view: Real) => vi.mocked(apiSend).mockResolvedValueOnce(envelope(view));
const switchOn = async () =>
  fireEvent.click(await screen.findByLabelText('켜짐 (바깥 모델로 보냄)'));
const save = () => fireEvent.click(screen.getByTestId('briefing-settings-save'));
/** Types a model once the controls module is in (the switch is drawn). */
const setModel = async (value: string) => {
  await screen.findByTestId('briefing-settings-switch');
  fireEvent.change(screen.getByLabelText('모델'), { target: { value } });
};
const setLimit = async (value: string) =>
  fireEvent.change(await screen.findByLabelText('기간 생성 횟수 상한'), { target: { value } });
const modal = () => screen.findByTestId('briefing-consent-rows');
const isOff = (button: HTMLElement) =>
  (button as HTMLButtonElement).disabled || button.getAttribute('aria-disabled') === 'true';
const reasons = (fields: Array<{ field: string; reason: string }>) =>
  new ApiClientError('INVALID_INPUT', 400, null, { fields });

describe('U42 the seven ways of switching and saving (SD-1, NFR2.421)', () => {
  it('(a) asks first when the model changes while on, and consents to the shown model', async () => {
    answer = () => real({ enabled: true, consent: VALID });
    ok(real({ enabled: true, consent: VALID, modelId: SINGLE }));
    part();
    await setModel(SINGLE);
    save();
    const rows = await modal();
    expect(rows.textContent).toContain(SINGLE);
    expect(puts()).toEqual([]);
    fireEvent.click(screen.getByTestId('briefing-consent-accept'));
    await waitFor(() => expect(puts()).toHaveLength(1));
    expect(puts()[0]).toEqual({
      profileName: 'atlas-test',
      region: 'us-east-1',
      modelId: SINGLE,
      consentAccepted: true,
      consentFor: forOf(SINGLE),
    });
  });

  it('(b) switching on with an unsaved model shows that model and sends it with the consent', async () => {
    ok(real({ enabled: true, consent: VALID, modelId: SINGLE }));
    part();
    await setModel(SINGLE);
    await switchOn();
    expect(await screen.findByTestId('briefing-consent-region')).toHaveProperty(
      'dataset.routing',
      'single',
    );
    fireEvent.click(screen.getByTestId('briefing-consent-accept'));
    await waitFor(() => expect(puts()).toHaveLength(1));
    expect(puts()[0]).toEqual({
      enabled: true,
      profileName: 'atlas-test',
      region: 'us-east-1',
      modelId: SINGLE,
      consentAccepted: true,
      consentFor: forOf(SINGLE),
    });
  });

  it('(c) a limit-only [저장] is one PUT of the limit, with no modal', async () => {
    ok(real({ periodLimit: 7 }));
    part();
    await setLimit('7');
    save();
    await waitFor(() => expect(puts()).toEqual([{ periodLimit: 7 }]));
    expect(screen.queryByTestId('briefing-consent-rows')).toBeNull();
    expect((await screen.findByTestId('briefing-settings-saved')).textContent).toBe('저장했습니다');
  });

  it('(d) switching on with a valid consent and only the limit changed needs no modal', async () => {
    answer = () => real({ consent: VALID });
    ok(real({ enabled: true, consent: VALID, periodLimit: 7 }));
    part();
    await setLimit('7');
    await switchOn();
    await waitFor(() => expect(puts()).toEqual([{ enabled: true, periodLimit: 7 }]));
    expect(screen.queryByTestId('briefing-consent-rows')).toBeNull();
  });

  it('(e) switching on with a wrong limit shows why and sends nothing', async () => {
    const { container } = part();
    await setLimit('0');
    await switchOn();
    await waitFor(() => expect(container.textContent).toContain('1 이상의 정수를 넣으세요.'));
    expect(puts()).toEqual([]);
    expect(screen.queryByTestId('briefing-consent-rows')).toBeNull();
    expect((screen.getByLabelText('꺼짐') as HTMLInputElement).checked).toBe(true);
  });

  it('(f) [취소] of the switch-on modal sends nothing and keeps the edits', async () => {
    part();
    await setModel(SINGLE);
    await switchOn();
    await modal();
    fireEvent.click(screen.getByTestId('briefing-consent-cancel'));
    await waitFor(() => expect(screen.queryByTestId('briefing-consent-rows')).toBeNull());
    expect(puts()).toEqual([]);
    expect((screen.getByLabelText('꺼짐') as HTMLInputElement).checked).toBe(true);
    expect((screen.getByLabelText('모델') as HTMLInputElement).value).toBe(SINGLE);
  });

  it('(g) switching off sends {enabled: false} only and keeps the edits', async () => {
    answer = () => real({ enabled: true, consent: VALID });
    ok(real({ enabled: false, consent: VALID }));
    part();
    await setModel(SINGLE);
    fireEvent.click(await screen.findByLabelText('꺼짐'));
    await waitFor(() => expect(puts()).toEqual([{ enabled: false }]));
    await waitFor(() =>
      expect((screen.getByLabelText('꺼짐') as HTMLInputElement).checked).toBe(true),
    );
    expect((screen.getByLabelText('모델') as HTMLInputElement).value).toBe(SINGLE);
  });
});

describe('U42 [저장] of the limit and the answers (SD-1 400 / 409 table)', () => {
  it('saves a limit-only change in needs-renewal while on without the modal', async () => {
    const renewal = { state: 'needs-renewal', changed: ['packSchemaVersion'] } as const;
    answer = () => real({ enabled: true, consent: renewal });
    ok(real({ enabled: true, consent: renewal, periodLimit: 9 }));
    part();
    await setLimit('9');
    save();
    await waitFor(() => expect(puts()).toEqual([{ periodLimit: 9 }]));
    expect(screen.queryByTestId('briefing-consent-rows')).toBeNull();
  });

  it('refuses a limit of 0 on [저장] without a PUT', async () => {
    const { container } = part();
    await setLimit('0');
    save();
    await waitFor(() => expect(container.textContent).toContain('1 이상의 정수를 넣으세요.'));
    expect(puts()).toEqual([]);
  });

  it('shows two 400 field reasons together, the empty profile in its own words', async () => {
    vi.mocked(apiSend).mockRejectedValueOnce(
      reasons([
        { field: 'profileName', reason: 'empty' },
        { field: 'region', reason: 'unknown-region' },
        { field: 'periodLimit', reason: 'not-positive' },
      ]),
    );
    part();
    await setLimit('3');
    save();
    const form = screen.getByTestId('briefing-settings-form');
    await waitFor(() => expect(form.textContent).toContain('프로필 이름을 넣어 주세요'));
    expect(form.textContent).toContain('리전 꼴이 아닙니다');
    expect(form.textContent).toContain('1 이상의 정수를 넣으세요.');
  });

  it('shows the modal again with the new values after 409 consent-stale', async () => {
    answer = () => real({ enabled: true, consent: VALID });
    vi.mocked(apiSend).mockRejectedValueOnce(
      new ApiClientError('CONFLICT', 409, 'r', { reason: 'consent-stale' }),
    );
    part();
    await setLimit('5');
    answer = () => real({ enabled: true, consent: VALID, region: 'eu-west-3' });
    fireEvent.change(await screen.findByLabelText('프로필 이름'), {
      target: { value: 'atlas-two' },
    });
    save();
    await modal();
    fireEvent.click(screen.getByTestId('briefing-consent-accept'));
    await waitFor(() =>
      expect(screen.getByTestId('briefing-consent-region').textContent).toContain('eu-west-3'),
    );
    expect(screen.getByTestId('briefing-consent-account').textContent).toContain('atlas-two');
    expect(puts()).toHaveLength(1);
  });

  it('opens the modal on a 409 consent-required', async () => {
    answer = () => real({ consent: VALID });
    vi.mocked(apiSend).mockRejectedValueOnce(
      new ApiClientError('CONFLICT', 409, 'r', { reason: 'consent-required' }),
    );
    part();
    await switchOn();
    expect(await modal()).toBeTruthy();
    expect(puts()).toEqual([{ enabled: true }]);
  });
});

describe('U42 code review fixes (review-01 R-01, R-02)', () => {
  it('R-01: trims a padded model for the modal, the body and consentFor', async () => {
    ok(real({ enabled: true, consent: VALID, modelId: SINGLE }));
    part();
    await setModel(`${SINGLE}  `);
    await switchOn();
    const rows = await modal();
    expect(screen.getByTestId('briefing-consent-region').dataset.routing).toBe('single');
    expect(rows.textContent).toContain(`(${SINGLE})`);
    expect(rows.textContent).not.toContain(`${SINGLE} `);
    fireEvent.click(screen.getByTestId('briefing-consent-accept'));
    await waitFor(() => expect(puts()).toHaveLength(1));
    const body = puts()[0] as { modelId: string; consentFor: { modelId: string } };
    expect(body.modelId).toBe(SINGLE);
    expect(body.consentFor.modelId).toBe(SINGLE);
  });

  it('R-01: an unchanged recipient with padding is no change (no modal while on)', async () => {
    answer = () => real({ enabled: true, consent: VALID });
    ok(real({ enabled: true, consent: VALID }));
    part();
    await screen.findByTestId('briefing-settings-switch');
    fireEvent.change(screen.getByLabelText('프로필 이름'), { target: { value: ' atlas-test ' } });
    save();
    await waitFor(() => expect(puts()).toEqual([{}]));
    expect(screen.queryByTestId('briefing-consent-rows')).toBeNull();
  });

  it('R-02: choosing off while a save is in flight sends no second PUT', async () => {
    answer = () => real({ enabled: true, consent: VALID });
    let finish: (v: unknown) => void = () => undefined;
    vi.mocked(apiSend).mockReturnValueOnce(new Promise((r) => (finish = r)) as never);
    part();
    await setLimit('7');
    save();
    await waitFor(() => expect(puts()).toHaveLength(1));
    fireEvent.click(screen.getByLabelText('꺼짐'));
    expect(puts()).toEqual([{ periodLimit: 7 }]);
    finish(envelope(real({ enabled: true, consent: VALID, periodLimit: 7 })));
    expect(await screen.findByTestId('briefing-settings-saved')).toBeTruthy();
    expect(puts()).toHaveLength(1);
  });
});

describe('U42 the controls module load states (PD-3, NFR1.422, NFR6.421)', () => {
  it('keeps [저장] off and the form busy until the module is there', async () => {
    let resolve: (m: ControlsModule) => void = () => undefined;
    const pending = new Promise<ControlsModule>((r) => (resolve = r));
    part(() => pending);
    const form = await screen.findByTestId('briefing-settings-form');
    expect(isOff(screen.getByTestId('briefing-settings-save'))).toBe(true);
    expect(form.getAttribute('aria-busy')).toBe('true');
    expect(screen.getByTestId('briefing-settings-controls-loading')).toBeTruthy();
    resolve(await realLoad());
    expect(await screen.findByTestId('briefing-settings-switch')).toBeTruthy();
    expect(isOff(screen.getByTestId('briefing-settings-save'))).toBe(false);
    expect(form.getAttribute('aria-busy')).toBe('false');
  });

  it('shows the notice with [다시 시도], saves the recipient without the limit, then loads again', async () => {
    let calls = 0;
    const load = () => (++calls === 1 ? Promise.reject(new Error('chunk')) : realLoad());
    ok(real({ region: 'eu-west-3' }));
    part(load);
    const failed = await screen.findByTestId('briefing-settings-controls-failed');
    expect(failed.textContent).toBe('이 부분을 불러오지 못했습니다');
    expect(isOff(screen.getByTestId('briefing-settings-save'))).toBe(false);
    expect(screen.queryByLabelText('기간 생성 횟수 상한')).toBeNull();
    fireEvent.change(screen.getByLabelText('리전'), { target: { value: 'eu-west-3' } });
    save();
    await waitFor(() =>
      expect(puts()).toEqual([{ profileName: 'atlas-test', region: 'eu-west-3', modelId: OPUS }]),
    );
    fireEvent.click(screen.getByTestId('briefing-settings-controls-retry'));
    expect(await screen.findByTestId('briefing-settings-switch')).toBeTruthy();
    expect(screen.queryByTestId('briefing-settings-controls-failed')).toBeNull();
  });

  it('says to reload the page after a second failure', async () => {
    part(() => Promise.reject(new Error('chunk')));
    await screen.findByTestId('briefing-settings-controls-failed');
    fireEvent.click(screen.getByTestId('briefing-settings-controls-retry'));
    await waitFor(() =>
      expect(screen.getByTestId('briefing-settings-controls-failed').textContent).toBe(
        '페이지를 새로 고쳐 주세요',
      ),
    );
  });

  it('refuses a recipient change while on without the module, and sends nothing', async () => {
    answer = () => real({ enabled: true, consent: VALID });
    part(() => Promise.reject(new Error('chunk')));
    await screen.findByTestId('briefing-settings-controls-failed');
    fireEvent.change(screen.getByLabelText('모델'), { target: { value: SINGLE } });
    save();
    const form = screen.getByTestId('briefing-settings-form');
    await waitFor(() => expect(form.textContent).toContain('지금은 받는 곳을 바꿀 수 없습니다'));
    expect(puts()).toEqual([]);
  });
});

describe('U42 text and wordings (NFR2.423, NFR4.421)', () => {
  it('keeps a typed value with tags as text in the modal', async () => {
    part();
    fireEvent.change(await screen.findByLabelText('프로필 이름'), {
      target: { value: '<b>x</b>' },
    });
    await switchOn();
    const account = within(await modal()).getByTestId('briefing-consent-account');
    expect(account.textContent).toContain('<b>x</b>');
    expect(document.querySelectorAll('[data-testid="briefing-consent-rows"] b')).toHaveLength(0);
  });

  it('pairs the new wordings in ko and en and has no separate limit save wording', () => {
    for (const bundles of [SETTINGS_MESSAGES, CONSENT_MESSAGES]) {
      expect(Object.keys(bundles.en).sort()).toEqual(Object.keys(bundles.ko).sort());
    }
    const P = 'u11.briefing-settings.';
    for (const key of ['controls.reload', 'controls.recipient', 'reason.empty']) {
      expect(SETTINGS_MESSAGES.ko[`${P}${key}`], key).toBeTruthy();
      expect(SETTINGS_MESSAGES.en[`${P}${key}`], key).toBeTruthy();
    }
    expect(CONSENT_MESSAGES.ko['u11.briefing-consent.limit.save']).toBeUndefined();
    expect(Object.values(CONSENT_MESSAGES.ko)).not.toContain('상한 저장');
  });
});
