// U31 lazy wordings of the read settings and the reading rows (frontend-components.md section 5,
// NFR8.311): imported only by the parts of the `read-settings` chunk, so they load with it, not
// with the entry. Outside the registry's key check, so they keep the `u2.read.` prefix; the parts
// pick ko or en with the shell's current language, like the registered messages.
import { formatMessage, useT, type Translate } from '../../app-shell/messages.ts';
import { useShell } from '../../app-shell/shell-context.tsx';

type Pair = readonly [ko: string, en: string];

const PAIRS: Readonly<Record<string, Pair>> = {
  'u2.read.files': ['파일 {done}/{seen}', 'Files {done}/{seen}'],
  'u2.read.shown': ['지금 보이는 데이터: {time} 기준', 'Data shown: as of {time}'],
  'u2.read.large.title': ['읽지 않은 큰 파일', 'Large files not read'],
  'u2.read.large.read': ['이 파일 읽기', 'Read this file'],
  'u2.read.large.started': ['읽기를 시작했습니다', 'Reading started'],
  'u2.read.cache.title': ['읽기 캐시', 'Read cache'],
  'u2.read.cache.clear': ['읽기 캐시 지우기', 'Clear read cache'],
  'u2.read.cache.description': [
    '앱을 다시 켤 때 이어 읽으려고 저장한 읽기 결과를 지웁니다',
    'Removes the saved read results used to resume after a restart',
  ],
  'u2.read.cache.cleared': [
    '읽기 캐시를 지웠습니다. 처음부터 다시 읽습니다',
    'Read cache cleared. Reading again from the start',
  ],
  'u2.read.cache.busy': ['읽는 중이라 지금은 지울 수 없습니다', 'Cannot clear while reading'],
};

export const READ_MESSAGES = {
  ko: Object.fromEntries(Object.entries(PAIRS).map(([k, v]) => [k, v[0]])) as Record<
    string,
    string
  >,
  en: Object.fromEntries(Object.entries(PAIRS).map(([k, v]) => [k, v[1]])) as Record<
    string,
    string
  >,
};

/** This file's wording in the shell's language first, every other key through useT. */
export function useReadT(): Translate {
  const t = useT();
  const { lang } = useShell();
  const bundle = READ_MESSAGES[lang];
  return (key, params) => {
    const template = bundle[key];
    return template === undefined ? t(key, params) : formatMessage(template, params);
  };
}
