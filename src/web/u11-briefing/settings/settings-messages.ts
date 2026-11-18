// U35 lazy wordings of the settings briefing part (BR357.3, BR355.3; performance-design.md section
// 5): imported only by the part, so they load with the `briefing-settings` chunk instead of the
// entry bundle (the briefing-messages.ts way). ko and en carry the same keys; the part picks one
// with the shell's current language. No wording carries an emoji (U37).
import { formatMessage, useT, type Translate } from '../../app-shell/messages.ts';
import { useShell } from '../../app-shell/shell-context.tsx';
import { bundlesOf } from '../messages.ts';

export const SETTINGS_PREFIX = 'u11.briefing-settings.';

export const SETTINGS_MESSAGES = bundlesOf(
  {
    title: ['브리핑', 'Briefing'],
    description: [
      '실제 모드의 상황 브리핑이 Amazon Bedrock을 부를 때 쓰는 프로필, 리전과 모델입니다.',
      'The profile, Region and model the situation briefing uses to call Amazon Bedrock in real mode.',
    ],
    'field.profileName': ['프로필 이름', 'Profile name'],
    'field.region': ['리전', 'Region'],
    'field.modelId': ['모델', 'Model'],
    'field.modelId.hint': [
      '목록에 없는 모델 id도 넣을 수 있습니다.',
      'A model id that is not in the list can be typed too.',
    ],
    guide: [
      '자격 증명은 이 프로필에서만 읽습니다. 관리자 권한 프로필 대신 bedrock:InvokeModel만 가진 전용 프로필을 쓰세요(README).',
      'Credentials are read from this profile only. Use a profile of its own with bedrock:InvokeModel only, not an administrator profile (README).',
    ],
    save: ['저장', 'Save'],
    saved: ['저장했습니다', 'Saved'],
    'save-failed': ['저장하지 못했습니다. 다시 시도하세요.', 'Could not save. Try again.'],
    loading: ['브리핑 설정을 불러오는 중', 'Loading the briefing settings'],
    'load-failed': ['브리핑 설정을 불러오지 못했습니다.', 'Could not load the briefing settings.'],
    retry: ['다시 시도', 'Try again'],
    sample: ['샘플 모드에서는 바깥으로 보내지 않습니다', 'Sample mode sends nothing outside'],
    // U42 (PD-3, NFR6.421): the controls module could not be loaded. The first failure reuses
    // the entry's lazy-place wording u2.lazy.failed; these two are shortened (requester A,
    // 2026-11-18, the briefing-settings chunk was over its limit).
    'controls.reload': ['페이지를 새로 고쳐 주세요', 'Reload the page'],
    'controls.recipient': ['지금은 받는 곳을 바꿀 수 없습니다', 'The recipient cannot change now'],
    // U42 (SD-1): switching on with an empty profile (U36 BR361.2).
    'reason.empty': ['프로필 이름을 넣어 주세요', 'Enter a profile name'],
    'reason.invalid': [
      '프로필 이름은 영문, 숫자와 _ . @ + = - 로 64자까지 씁니다.',
      'A profile name has up to 64 letters, digits and _ . @ + = -.',
    ],
    'reason.default': [
      '기본 프로필(default)은 쓰지 않습니다. 전용 프로필 이름을 넣으세요',
      'The default profile is not used. Enter the name of a profile of its own',
    ],
    'reason.unknown-region': [
      '리전 꼴이 아닙니다(예: us-east-1).',
      'This is not a Region (for example us-east-1).',
    ],
    'reason.invalid-model': [
      'anthropic. 으로 시작하는 모델 id나 추론 프로필 id를 넣으세요.',
      'Enter a model id or an inference profile id with anthropic. in it.',
    ],
    'reason.secret-like': [
      '키처럼 보이는 값은 저장하지 않습니다. 키는 프로필에만 두세요.',
      'A value that looks like a key is not saved. Keep keys in the profile only.',
    ],
  },
  SETTINGS_PREFIX,
);

/** The part's translate function (this file first, every other key through useT). */
export function useSettingsT(): Translate {
  const t = useT();
  const { lang } = useShell();
  const bundle = SETTINGS_MESSAGES[lang];
  return (key, params) => {
    const template = bundle[key];
    return template === undefined ? t(key, params) : formatMessage(template, params);
  };
}
