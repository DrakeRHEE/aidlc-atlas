// U31 (BR318.1, BR318.2, security-design.md SC-9): the only fields an error log line keeps - the
// error's name, a safe code and the kind of the value. Never the message, String(value) or the
// stack: a JSON parse error's message, for one, can quote record text. Pure: no imports, no I/O,
// no clock (ESLint B2).

export type ErrorKind =
  'error' | 'string' | 'number' | 'boolean' | 'null' | 'undefined' | 'array' | 'object' | 'other';

export interface ErrorFields {
  readonly name: string | null;
  readonly code: string | null;
  readonly kind: ErrorKind;
}

/** BR318.1: a code is kept only when it is short and made of [A-Za-z0-9_.-]. */
const SAFE_CODE = /^[A-Za-z0-9_.-]{1,64}$/;
/** Error names are identifiers; anything else (a name holding text) is not kept. */
const SAFE_NAME = /^[A-Za-z_$][A-Za-z0-9_$]{0,63}$/;

function kindOf(value: unknown): ErrorKind {
  if (value === null) return 'null';
  if (Array.isArray(value)) return 'array';
  const type = typeof value;
  if (type === 'string' || type === 'number' || type === 'boolean' || type === 'undefined') {
    return type;
  }
  return type === 'object' ? 'object' : 'other';
}

/** The `{ name, code, kind }` of any thrown or rejected value. */
export function errorFields(value: unknown): ErrorFields {
  if (!(value instanceof Error)) return { name: null, code: null, kind: kindOf(value) };
  const code = (value as { code?: unknown }).code;
  return {
    name: SAFE_NAME.test(value.name) ? value.name : null,
    code: typeof code === 'string' && SAFE_CODE.test(code) ? code : null,
    kind: 'error',
  };
}
