// Message catalog frame (BR5.7, C13). U1 fills Korean only; the English bundle is an empty
// frame that U2 fills when it adds language switching. Keys of the shell (owned by U1)
// start with 'u1.shell.'.
import { createContext, useCallback, useContext } from 'react';
import type { Lang, MessageBundle, UnitRegistration } from './registry.ts';
import { VISUAL_MESSAGES } from './visual/messages.ts';

export const SHELL_MESSAGES: Readonly<Record<Lang, MessageBundle>> = {
  ko: {
    'u1.shell.appName': 'AIDLC Atlas',
    'u1.shell.dataMode.demo': '데이터: 샘플',
    'u1.shell.dataMode.real': '데이터: 실제',
    // U39 (BR391.2): the one-word data mode of the narrow top bar.
    'u1.shell.dataModeShort.demo': '샘플',
    'u1.shell.dataModeShort.real': '실제',
    'u1.shell.nav.label': '메뉴',
    'u1.shell.notFound': '이 주소에는 화면이 없습니다.',
    'u1.shell.partial.header': '일부 출처를 읽지 못했습니다 ({count})',
    'u1.shell.partial.reason.folder-missing': '폴더 없음',
    'u1.shell.partial.reason.no-aidlc-records': 'AI-DLC 기록 없음',
    'u1.shell.partial.reason.auth-failed': '인증 실패',
    'u1.shell.partial.reason.timeout': '시간 초과',
    'u1.shell.partial.reason.unsupported-format': '지원하지 않는 형식',
    'u1.shell.partial.reason.read-error': '읽기 오류',
    // U31 (BR317.2): the time of a failed source's last good data.
    'u1.shell.partial.lastGood': '마지막 정상 데이터 {time} 기준',
    'u1.shell.error.header': '데이터를 불러오지 못했습니다',
    'u1.shell.error.requestId': '요청 ID: {requestId}',
    'u1.shell.error.dismiss': '알림 닫기',
    'u1.shell.error.code.NOT_FOUND': '요청한 대상을 찾을 수 없습니다.',
    'u1.shell.error.code.INVALID_INPUT': '요청 값이 올바르지 않습니다.',
    'u1.shell.error.code.READ_IN_PROGRESS': '기록을 읽는 중입니다. 잠시 뒤에 다시 시도하세요.',
    'u1.shell.error.code.CONFLICT': '요청이 현재 상태와 맞지 않습니다.',
    'u1.shell.error.code.FORBIDDEN_ORIGIN': '이 컴퓨터의 AIDLC Atlas 화면에서 온 요청만 받습니다.',
    'u1.shell.error.code.INTERNAL': '처리하지 못한 오류가 났습니다. 터미널 로그를 확인하세요.',
    'u1.shell.error.code.TIMEOUT': '10초 안에 응답이 없습니다. 앱이 실행 중인지 확인하세요.',
    'u1.shell.error.code.NETWORK': '앱 서버에 연결하지 못했습니다. 앱이 실행 중인지 확인하세요.',
    'u1.shell.error.unknown': '알 수 없는 오류가 났습니다.',
    'u1.shell.switching': '데이터 모드를 바꾸는 중…',
    // U19 (BR121.3): the split panel's polite live line.
    'u1.shell.panel.live': '패널: {content}',
    // U10 (NFR8.2): the VisualKit meaning names and part texts (u10.visual.*).
    ...VISUAL_MESSAGES.ko,
  },
  // Filled by U2 (BR13.5).
  en: {
    'u1.shell.appName': 'AIDLC Atlas',
    'u1.shell.dataMode.demo': 'Data: Sample',
    'u1.shell.dataMode.real': 'Data: Real',
    'u1.shell.dataModeShort.demo': 'Sample',
    'u1.shell.dataModeShort.real': 'Real',
    'u1.shell.nav.label': 'Menu',
    'u1.shell.notFound': 'There is no screen at this address.',
    'u1.shell.partial.header': 'Some sources could not be read ({count})',
    'u1.shell.partial.reason.folder-missing': 'Folder missing',
    'u1.shell.partial.reason.no-aidlc-records': 'No AI-DLC records',
    'u1.shell.partial.reason.auth-failed': 'Authentication failed',
    'u1.shell.partial.reason.timeout': 'Timed out',
    'u1.shell.partial.reason.unsupported-format': 'Unsupported format',
    'u1.shell.partial.reason.read-error': 'Read error',
    'u1.shell.partial.lastGood': 'last good data as of {time}',
    'u1.shell.error.header': 'Could not load the data',
    'u1.shell.error.requestId': 'Request ID: {requestId}',
    'u1.shell.error.dismiss': 'Dismiss notice',
    'u1.shell.error.code.NOT_FOUND': 'The requested item was not found.',
    'u1.shell.error.code.INVALID_INPUT': 'The request values are not valid.',
    'u1.shell.error.code.READ_IN_PROGRESS': 'Records are being read. Try again shortly.',
    'u1.shell.error.code.CONFLICT': 'The request does not match the current state.',
    'u1.shell.error.code.FORBIDDEN_ORIGIN':
      'Only requests from AIDLC Atlas on this computer are accepted.',
    'u1.shell.error.code.INTERNAL': 'An unhandled error occurred. Check the terminal log.',
    'u1.shell.error.code.TIMEOUT': 'No answer within 10 seconds. Check that the app is running.',
    'u1.shell.error.code.NETWORK': 'Could not reach the app server. Check that the app is running.',
    'u1.shell.error.unknown': 'An unknown error occurred.',
    'u1.shell.switching': 'Switching the data mode…',
    'u1.shell.panel.live': 'Panel: {content}',
    ...VISUAL_MESSAGES.en,
  },
};

export type Translate = (key: string, params?: Readonly<Record<string, string | number>>) => string;

/** Merges shell and unit bundles for one language; Korean fills keys missing elsewhere. */
export function buildCatalog(
  registrations: readonly UnitRegistration[],
  lang: Lang,
): MessageBundle {
  const ko = Object.assign({}, SHELL_MESSAGES.ko, ...registrations.map((r) => r.messages.ko));
  if (lang === 'ko') return ko;
  return Object.assign(ko, SHELL_MESSAGES.en, ...registrations.map((r) => r.messages.en));
}

export function formatMessage(
  template: string,
  params: Readonly<Record<string, string | number>> = {},
): string {
  return template.replace(/\{(\w+)\}/g, (match, name: string) =>
    Object.hasOwn(params, name) ? String(params[name]) : match,
  );
}

export const CatalogContext = createContext<MessageBundle>(SHELL_MESSAGES.ko);

/** Returns a translate function; unknown keys render as the key so gaps are visible. */
export function useT(): Translate {
  const catalog = useContext(CatalogContext);
  return useCallback(
    (key, params) =>
      formatMessage(Object.hasOwn(catalog, key) ? (catalog[key] ?? key) : key, params),
    [catalog],
  );
}
