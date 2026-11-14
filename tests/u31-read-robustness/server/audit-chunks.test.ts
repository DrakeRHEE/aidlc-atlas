// U31 audit piece splitter (BR313.1; performance-design.md section 3): complete lines with their
// file offsets, a line across a piece boundary joined from its carry, CRLF and the BOM as before,
// an over-long line as one broken line skipped to its LF (also with no LF in the piece), and the
// carry as a copy. Small line limits keep the inputs tiny; the code path is the 4 MiB one.
import { describe, expect, it } from 'vitest';
import {
  MAX_AUDIT_LINE_BYTES,
  splitChunk,
  startState,
  type LineSpan,
} from '../../../src/server/record-reader/index.ts';

const bytes = (text: string): Uint8Array => Buffer.from(text, 'utf8');
const text = (line: LineSpan): string => Buffer.from(line.bytes).toString('utf8');
const EMPTY = new Uint8Array(0);

describe('U31 splitChunk (BR313.1)', () => {
  it('returns the complete lines with their numbers and offsets and carries the rest', () => {
    const result = splitChunk(EMPTY, bytes('ab\ncde\nfg'), startState(0, 1), 64);
    expect(result.lines.map(text)).toEqual(['ab', 'cde']);
    expect(result.lines.map((l) => [l.line, l.start, l.end])).toEqual([
      [1, 0, 3],
      [2, 3, 7],
    ]);
    expect(Buffer.from(result.carry).toString()).toBe('fg');
    expect(result.state).toMatchObject({ at: 9, line: 3, skipping: false });
    expect(result.brokenLines).toEqual([]);
  });

  it('joins a line across a piece boundary from its carry, with file offsets', () => {
    const first = splitChunk(EMPTY, bytes('one\ntw'), startState(100, 7), 64);
    const second = splitChunk(first.carry, bytes('o\nthree\n'), first.state, 64);
    expect(second.lines.map(text)).toEqual(['two', 'three']);
    expect(second.lines[0]).toMatchObject({ line: 8, start: 104, end: 108 });
    expect(second.state.at).toBe(114);
    expect(second.carry).toHaveLength(0);
  });

  it('drops a CR before LF and skips a BOM at the very start only', () => {
    const atStart = splitChunk(EMPTY, bytes('﻿head\r\nnext\n'), startState(0, 1), 64);
    expect(atStart.lines.map(text)).toEqual(['head', 'next']);
    expect(atStart.lines[0]?.start).toBe(3);
    const later = splitChunk(EMPTY, bytes('﻿x\n'), startState(50, 4), 64);
    expect(text(later.lines[0]!)).toBe('﻿x');
  });

  it('reports an over-long line as one broken line and keeps the lines after it', () => {
    const result = splitChunk(EMPTY, bytes('ok\nXXXXXXXXXXXX\nafter\n'), startState(0, 1), 8);
    expect(result.lines.map(text)).toEqual(['ok', 'after']);
    expect(result.brokenLines).toEqual([2]);
    expect(result.lines[1]).toMatchObject({ line: 3, start: 16 });
  });

  it('skips a long line that has no LF in the piece up to its LF in a later piece', () => {
    const first = splitChunk(EMPTY, bytes('a\nYYYYYYYYYY'), startState(0, 1), 8);
    expect(first.brokenLines).toEqual([2]);
    expect(first.state).toMatchObject({ skipping: true, skippedLine: 2 });
    expect(first.carry).toHaveLength(0);
    const middle = splitChunk(first.carry, bytes('YYYYYYYYYYYYYYYY'), first.state, 8);
    expect(middle.lines).toEqual([]);
    expect(middle.state).toMatchObject({ skipping: true, at: 28 });
    const last = splitChunk(middle.carry, bytes('YY\nnext\n'), middle.state, 8);
    expect(last.lines.map(text)).toEqual(['next']);
    expect(last.lines[0]).toMatchObject({ line: 3, start: 31, end: 36 });
    expect(last.brokenLines).toEqual([]);
  });

  it('counts a carry that grows past the limit without LF as one broken line', () => {
    const first = splitChunk(EMPTY, bytes('abcdef'), startState(0, 1), 8);
    expect(first.brokenLines).toEqual([]);
    const second = splitChunk(first.carry, bytes('ghij'), first.state, 8);
    expect(second.brokenLines).toEqual([1]);
    expect(second.state.skipping).toBe(true);
  });

  it('copies the carry so the caller can reuse the piece buffer', () => {
    const piece = bytes('x\npart');
    const result = splitChunk(EMPTY, piece, startState(0, 1), 64);
    piece.fill(0x5a);
    expect(Buffer.from(result.carry).toString()).toBe('part');
  });

  it('never builds a buffer larger than the line limit (4 MiB in the reader)', () => {
    expect(MAX_AUDIT_LINE_BYTES).toBe(4 * 1024 * 1024);
    const carry = bytes('c'.repeat(6));
    const result = splitChunk(carry, bytes('dd\n' + 'e'.repeat(20)), startState(6, 1), 8);
    expect(result.lines.map((l) => l.bytes.length)).toEqual([8]);
    expect(result.brokenLines).toEqual([2]);
    expect(result.carry).toHaveLength(0);
  });
});
