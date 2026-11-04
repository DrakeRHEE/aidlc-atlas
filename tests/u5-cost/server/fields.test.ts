// STAGE_COMPLETED cost fields (BR36.3-BR36.5, NFR6.41): nothing throws, broken pieces count.
import { describe, expect, it } from 'vitest';
import { readCost, readShares, readTokens } from '../../../src/server/u5-cost/ledger/fields.ts';
import { parseAudit } from '../../u4-decisions-time/fixtures/timeline-builder.ts';
import { CLONE_A, readFixture } from '../fixtures/cost-builder.ts';

describe('U5 cost fields', () => {
  it('reads Cost USD in its three recorded states and as broken (BR36.3)', () => {
    expect(readCost({ 'Cost USD': '4.76' })).toEqual({
      value: { state: 'value', cents: 476 },
      broken: 0,
    });
    expect(readCost({ 'Cost USD': 'null' })).toEqual({ value: { state: 'null' }, broken: 0 });
    expect(readCost({ Stage: 'x' })).toEqual({ value: { state: 'absent' }, broken: 0 });
    expect(readCost({ 'Cost USD': '4.761' })).toEqual({ value: { state: 'broken' }, broken: 1 });
    expect(readCost({ 'Cost USD': '' })).toEqual({ value: { state: 'broken' }, broken: 1 });
  });

  it('splits By Model at the last "=", keeps null shares and skips broken pieces (BR36.4)', () => {
    expect(readShares({ 'By Model': 'opus-5-5=4.33; sonnet-5-5=0.42' }, 'By Model', true)).toEqual({
      value: [
        { name: 'opus-5-5', cents: 433 },
        { name: 'sonnet-5-5', cents: 42 },
      ],
      broken: 0,
    });
    expect(readShares({ 'By Model': 'odd=name=1.00; x=null' }, 'By Model', true).value).toEqual([
      { name: 'odd=name', cents: 100 },
      { name: 'x', cents: null },
    ]);
    // Empty pieces, a missing name and a bad amount are broken.
    expect(readShares({ 'By Model': 'a=1.00;; =2.00; b=1e3; c' }, 'By Model', true)).toEqual({
      value: [{ name: 'a', cents: 100 }],
      broken: 4,
    });
  });

  it('takes numbers only for By Agent and counts its broken pieces (BR36.5)', () => {
    expect(
      readShares({ 'By Agent': 'main=1.00; reviewer=null; =3; bad=x' }, 'By Agent', false),
    ).toEqual({ value: [{ name: 'main', cents: 100 }], broken: 3 });
  });

  it('gives no shares for a missing or blank field', () => {
    expect(readShares({}, 'By Model', true)).toEqual({ value: [], broken: 0 });
    expect(readShares({ 'By Agent': '   ' }, 'By Agent', false)).toEqual({ value: [], broken: 0 });
  });

  it('reads the four token counts and nulls a bad one', () => {
    expect(
      readTokens({
        'Tokens In': '120',
        'Tokens Out': '41200',
        'Cache Read': '9100000',
        'Cache Write': '201000',
      }),
    ).toEqual({
      value: { in: 120, out: 41200, cacheRead: 9100000, cacheWrite: 201000 },
      broken: 0,
    });
    expect(readTokens({ 'Tokens In': '1.5', 'Tokens Out': '7' })).toEqual({
      value: { in: null, out: 7, cacheRead: null, cacheWrite: null },
      broken: 1,
    });
    expect(readTokens({})).toEqual({ value: null, broken: 0 });
  });

  it('reads the real-shape fragments as the U2 parser hands them over', async () => {
    const [completion] = (await parseAudit(readFixture('rounding-4-76.md'), CLONE_A)).filter(
      (e) => e.event === 'STAGE_COMPLETED' && e.stage === 'intent-capture',
    );
    expect(readCost(completion!.fields).value).toEqual({ state: 'value', cents: 476 });
    expect(readShares(completion!.fields, 'By Agent', false).value).toEqual([
      { name: 'main', cents: 433 },
      { name: 'aidlc-product-lead-agent', cents: 42 },
    ]);
    const broken = (await parseAudit(readFixture('broken-values.md'), CLONE_A)).map((e) =>
      readCost(e.fields),
    );
    expect(broken.map((b) => b.value.state)).toEqual([
      'broken',
      'broken',
      'broken',
      'broken',
      'value',
    ]);
  });
});
