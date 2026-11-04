// C1 error shape and the HTTP errors route handlers raise.
import type { ApiError, ErrorCode } from '../../shared/contracts/index.ts';

/** Human-readable messages in the screen language (U1 ships Korean only, BR5.7). */
export const ERROR_MESSAGES: Readonly<Record<ErrorCode, string>> = {
  NOT_FOUND: '요청한 대상을 찾을 수 없습니다.',
  INVALID_INPUT: '요청 값이 올바르지 않습니다.',
  READ_IN_PROGRESS: '기록을 읽는 중입니다. 잠시 뒤에 다시 시도하세요.',
  CONFLICT: '요청이 현재 상태와 맞지 않습니다.',
  FORBIDDEN_ORIGIN: '이 컴퓨터의 AIDLC Atlas 화면에서 온 요청만 받습니다.',
  INTERNAL: '처리하지 못한 오류가 났습니다. 터미널 로그를 확인하세요.',
};

export class HttpError extends Error {
  readonly statusCode: number;
  readonly code: ErrorCode;
  readonly details: Readonly<Record<string, unknown>> | undefined;

  constructor(statusCode: number, code: ErrorCode, details?: Record<string, unknown>) {
    super(ERROR_MESSAGES[code]);
    this.name = 'HttpError';
    this.statusCode = statusCode;
    this.code = code;
    this.details = details;
  }
}

export function errorBody(
  code: ErrorCode,
  requestId: string,
  details: Readonly<Record<string, unknown>> = {},
): ApiError {
  return { error: { code, message: ERROR_MESSAGES[code], details: { ...details, requestId } } };
}

/** reliability-design.md: keep 4xx codes, map them to C1 codes; everything else is INTERNAL. */
export function codeForStatus(status: number): ErrorCode {
  if (status === 403) return 'FORBIDDEN_ORIGIN';
  if (status === 404) return 'NOT_FOUND';
  if (status === 409) return 'CONFLICT';
  if (status >= 400 && status < 500) return 'INVALID_INPUT';
  return 'INTERNAL';
}
