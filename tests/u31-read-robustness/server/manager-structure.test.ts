// U31 the one swap place (BR312.7, NFR6.314; reliability-design.md section 2, R4): in the
// manager's source text, `this.current =` and every change of the SourceResult table
// (`this.sourceResults.set / delete / clear`) sit only in applyResults() and the constructor;
// applyResults has no await, and the earlier second swap (markFailed) is gone.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const source = readFileSync(
  new URL('../../../src/server/reread/manager.ts', import.meta.url),
  'utf8',
);
const lines = source.split('\n');
/** Class members start with two spaces of indent and a name followed by '(' or '<'. */
const MEMBER = /^ {2}(?:private |public |static |async |get )*(constructor|[A-Za-z]\w*)\s*[(<]/;

/** The class member a line belongs to (the nearest member header above it). */
function memberOf(lineIndex: number): string {
  for (let i = lineIndex; i >= 0; i -= 1) {
    const match = MEMBER.exec(lines[i] ?? '');
    if (match) return match[1]!;
  }
  return '(none)';
}

function membersWith(pattern: RegExp): string[] {
  const found: string[] = [];
  lines.forEach((line, i) => {
    if (pattern.test(line)) found.push(memberOf(i));
  });
  return found;
}

/** The body of a member: from its header to the next member header. */
function bodyOf(name: string): string {
  const start = lines.findIndex((l) => MEMBER.exec(l)?.[1] === name);
  const end = lines.findIndex((l, i) => i > start && MEMBER.test(l));
  return lines.slice(start, end === -1 ? undefined : end).join('\n');
}

describe('U31 manager structure (R4)', () => {
  it('swaps the snapshot and changes the table only in applyResults and the constructor', () => {
    const swaps = membersWith(/this\.current\s*=[^=]/);
    expect(swaps.length).toBeGreaterThan(0);
    expect(new Set(swaps)).toEqual(new Set(['constructor', 'applyResults']));
    const tableChanges = membersWith(/this\.sourceResults\.(set|delete|clear)\(/);
    expect(new Set(tableChanges)).toEqual(new Set(['applyResults']));
    expect(source).toContain('this.sourceResults = new Map();');
  });

  it('keeps applyResults synchronous and has no second swap path left', () => {
    const body = bodyOf('applyResults');
    expect(body).toContain('private applyResults(');
    expect(body).not.toMatch(/\bawait\b/);
    expect(body).not.toMatch(/\basync\b/);
    expect(source).not.toContain('markFailed');
    expect(bodyOf('execute')).not.toContain('this.current');
  });
});
