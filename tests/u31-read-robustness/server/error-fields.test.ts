// U31 error log fields (BR318.1, BR318.2, AC7.4.1, AC7.4.2; security-design.md SC-9, S8): an Error
// gives its name and a safe code, a code with other characters or over 64 is null, and anything
// else gives only its kind - never a message or the text of the value.
import { describe, expect, it } from 'vitest';
import { errorFields } from '../../../src/server/error-fields.ts';

const SAMPLE = 'SAMPLE-RECORD-TEXT-7f3a';

describe('U31 errorFields (BR318.1)', () => {
  it('keeps the name and a safe code of an Error, never its message', () => {
    const err = Object.assign(new SyntaxError(`Unexpected token in ${SAMPLE}`), {
      code: 'EJSON.1',
    });
    const fields = errorFields(err);
    expect(fields).toEqual({ name: 'SyntaxError', code: 'EJSON.1', kind: 'error' });
    expect(JSON.stringify(fields)).not.toContain(SAMPLE);
  });

  it('drops a code with other characters, over 64 characters or not text', () => {
    const withCode = (code: unknown) => errorFields(Object.assign(new Error('x'), { code }));
    expect(withCode(`bad code ${SAMPLE}`).code).toBeNull();
    expect(withCode('A'.repeat(65)).code).toBeNull();
    expect(withCode('A'.repeat(64)).code).toBe('A'.repeat(64));
    expect(withCode(42).code).toBeNull();
  });

  it('drops a name that is not an identifier (a name holding text)', () => {
    const err = new Error('x');
    err.name = `${SAMPLE} with spaces`;
    expect(errorFields(err)).toEqual({ name: null, code: null, kind: 'error' });
  });

  it('gives only the kind of a rejected string, number, boolean or nothing', () => {
    expect(errorFields(SAMPLE)).toEqual({ name: null, code: null, kind: 'string' });
    expect(errorFields(7)).toEqual({ name: null, code: null, kind: 'number' });
    expect(errorFields(false)).toEqual({ name: null, code: null, kind: 'boolean' });
    expect(errorFields(null)).toEqual({ name: null, code: null, kind: 'null' });
    expect(errorFields(undefined)).toEqual({ name: null, code: null, kind: 'undefined' });
  });

  it('gives only the kind of a plain object, an array or a function', () => {
    expect(errorFields({ message: SAMPLE, name: 'Fake' })).toEqual({
      name: null,
      code: null,
      kind: 'object',
    });
    expect(errorFields([SAMPLE])).toEqual({ name: null, code: null, kind: 'array' });
    expect(errorFields(() => SAMPLE)).toEqual({ name: null, code: null, kind: 'other' });
    expect(errorFields(Symbol(SAMPLE)).kind).toBe('other');
  });
});
