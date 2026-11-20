import { installNoNetwork } from '../../u35-bedrock-client/fixtures/no-network.ts';
installNoNetwork();

// U45 the pure diff (BR453.1-BR453.3; NFR1.455, NFR1.456, NFR2.456; performance-design.md PD-1):
// the previous look-up's order and skips, the same-item table of BR453.2 (a shared target, value
// or fact id alone, the scope totals and '사람 N' labels left out, items without targets by their
// bare text, NFKC), both directions without pairing, the size bound and pseudonymsKept. Every
// value is made up.
import { describe, expect, it } from 'vitest';
import type { BriefingEvidence, BriefingSentence } from '../../../src/shared/contracts/index.ts';
import {
  briefingDiff,
  pickPrevious,
  type DiffEntry,
} from '../../../src/server/u11-briefing/briefing/diff.ts';

const SCOPE = JSON.stringify(['org', 'org', 'ko']);

const entry = (keyId: string, createdMs: number, more: Partial<DiffEntry> = {}): DiffEntry => ({
  keyId,
  scopeLang: SCOPE,
  createdMs,
  packHash: `pack-${keyId}`,
  allDropped: false,
  ...more,
});

const ev = (
  label: string,
  source = 'u4.timeline.waitMax',
  more: Partial<BriefingEvidence> = {},
) => ({
  factId: 'f-1',
  label,
  value: 58,
  unit: 'hours',
  source,
  ...more,
});

const item = (text: string, ...evidence: BriefingEvidence[]): BriefingSentence => ({
  text,
  evidence,
});

const diffOf = (
  current: readonly BriefingSentence[],
  previous: readonly BriefingSentence[],
  kept = true,
) => briefingDiff(current, previous, 'organization', '2026-11-03T09:00:00.000Z', kept);

describe('U45 pickPrevious (BR453.1, NFR1.455)', () => {
  it('takes the latest earlier entry of the same scope and language', () => {
    const shown = entry('k3', 3_000);
    const found = pickPrevious([entry('k1', 1_000), shown, entry('k2', 2_000)], shown);
    expect(found?.keyId).toBe('k2');
  });

  it('breaks a tie of the same instant by the key id, also against the shown entry', () => {
    const shown = entry('k5', 2_000);
    expect(pickPrevious([entry('k1', 1_000), entry('k2', 1_000)], shown)?.keyId).toBe('k2');
    expect(pickPrevious([entry('k4', 2_000), entry('k9', 2_000)], shown)?.keyId).toBe('k4');
  });

  it('skips all-dropped entries and entries of the same pack hash (another model)', () => {
    const shown = entry('k9', 9_000, { packHash: 'same' });
    const found = pickPrevious(
      [
        entry('k1', 1_000),
        entry('k7', 7_000, { allDropped: true }),
        entry('k8', 8_000, { packHash: 'same' }),
      ],
      shown,
    );
    expect(found?.keyId).toBe('k1');
  });

  it('ignores other scopes, other languages and entries made after the shown one', () => {
    const shown = entry('k5', 5_000);
    const others = [
      entry('a', 4_000, { scopeLang: JSON.stringify(['org', 'org', 'en']) }),
      entry('b', 4_500, { scopeLang: JSON.stringify(['space', 's', 'ko']) }),
      entry('c', 6_000),
    ];
    expect(pickPrevious(others, shown)).toBeNull();
    expect(pickPrevious([], shown)).toBeNull();
    expect(pickPrevious([shown], shown)).toBeNull();
  });
});

describe('U45 briefingDiff same items (BR453.2)', () => {
  const checkout = item('checkout의 결정이 58시간 기다립니다.', ev('checkout-redesign'));

  it('calls two items the same when one target is shared, whatever the value or fact id', () => {
    const now = item(
      'checkout 대기가 61시간입니다.',
      ev('checkout-redesign', undefined, { value: 61, factId: 'f-9' }),
      ev('billing'),
    );
    const d = diffOf([now], [checkout]);
    expect(d).toEqual({
      previousGeneratedAt: '2026-11-03T09:00:00.000Z',
      newItems: [],
      goneItems: [],
    });
  });

  it('calls items with only the fact id or only the source in common different', () => {
    const otherLabel = item('payments 대기', ev('payments', undefined, { factId: 'f-1' }));
    const otherSource = item('checkout 비용', ev('checkout-redesign', 'u5.ledger.intentCents'));
    // A renamed '#k' label (a space whose disambiguation changed) is a known limit: different.
    const renamed = item('checkout 대기', ev('checkout-redesign #2'));
    for (const now of [otherLabel, otherSource, renamed]) {
      const d = diffOf([now], [checkout]);
      expect([d?.newItems, d?.goneItems]).toEqual([[0], [checkout]]);
    }
  });

  it('leaves the scope totals and the labels still holding 사람 N out of the targets', () => {
    const totals = (text: string) =>
      item(
        text,
        ev('organization', 'u3.directory.status'),
        ev('organization:in-progress', 'u3.directory.status'),
      );
    const d1 = diffOf([totals('막힌 인텐트 3건')], [totals('비용이 늘었습니다')]);
    expect(d1?.newItems).toEqual([0]);
    expect(d1?.goneItems).toHaveLength(1);
    const person = (text: string) => item(text, ev('사람 3', 'u4.events.humanDecisionsByPerson'));
    const d2 = diffOf([person('사람 3의 결정 두 건')], [person('결정 세 건을 기다립니다')]);
    expect([d2?.newItems, d2?.goneItems.length]).toEqual([[0], 1]);
  });

  it('compares items without targets by their text without spaces and punctuation (NFKC)', () => {
    const bare = (text: string) => item(text, ev('organization', 'u3.directory.status'));
    const same = diffOf([bare('결정 대기가 늘었습니다!')], [bare(' 결정  대기가, 늘었습니다.')]);
    expect([same?.newItems, same?.goneItems]).toEqual([[], []]);
    const other = diffOf([bare('결정 대기가 늘었습니다')], [bare('결정 대기가 줄었습니다')]);
    expect([other?.newItems, other?.goneItems.length]).toEqual([[0], 1]);
    // An item with targets never equals one without (even with the same text).
    const mixed = diffOf([item('같은 글', ev('billing'))], [bare('같은 글')]);
    expect(mixed?.newItems).toEqual([0]);
  });

  it('normalises labels with NFKC and trims them before comparing', () => {
    const wide = item('wide', ev(' ｃｈｅｃｋｏｕｔ-redesign '));
    const d = diffOf([wide], [item('plain', ev('checkout-redesign'))]);
    expect([d?.newItems, d?.goneItems]).toEqual([[], []]);
  });
});

describe('U45 briefingDiff both directions and size (BR453.3, NFR1.456)', () => {
  it('does not pair: one current item the same as two previous ones leaves none new or gone', () => {
    const now = item('checkout과 billing', ev('checkout'), ev('billing'));
    const d = diffOf([now], [item('checkout', ev('checkout')), item('billing', ev('billing'))]);
    expect([d?.newItems, d?.goneItems]).toEqual([[], []]);
  });

  it('keeps the current places in order and the previous order of the gone items', () => {
    const a = item('a', ev('a'));
    const b = item('b', ev('b'));
    const c = item('c', ev('c'));
    const x = item('x', ev('x'));
    const y = item('y', ev('y'));
    const d = diffOf([a, x, b], [y, b, c]);
    expect(d?.newItems).toEqual([0, 1]);
    expect(d?.goneItems.map((s) => s.text)).toEqual(['y', 'c']);
  });

  it('gives five new and five gone items when five and five all differ', () => {
    const now = [1, 2, 3, 4, 5].map((n) => item(`now ${n}`, ev(`now-${n}`)));
    const before = [1, 2, 3, 4, 5].map((n) => item(`before ${n}`, ev(`before-${n}`)));
    const d = diffOf(now, before);
    expect(d?.newItems).toEqual([0, 1, 2, 3, 4]);
    expect(d?.goneItems).toEqual(before);
    expect(diffOf([], before)?.goneItems).toHaveLength(5);
  });
});

describe('U45 briefingDiff pseudonymsKept and shapes (BR453.5, SD-3, RD-3)', () => {
  const gone = item('사람 2의 결정이 밀렸습니다', ev('billing'));

  it('says pseudonymsKept only when the previous table is gone and a 사람 N is left', () => {
    expect(diffOf([], [gone], false)?.pseudonymsKept).toBe(true);
    expect(Object.keys(diffOf([], [gone], true) ?? {})).toEqual([
      'previousGeneratedAt',
      'newItems',
      'goneItems',
    ]);
    const labelOnly = item('결정이 밀렸습니다', ev('사람 4'), ev('billing'));
    expect(diffOf([], [labelOnly], false)?.pseudonymsKept).toBe(true);
    expect(diffOf([], [item('이름 없음', ev('billing'))], false)?.pseudonymsKept).toBeUndefined();
  });

  it('answers null when a list is not a list of sentences (a damaged previous entry)', () => {
    const broken = [{ text: 'x' }] as unknown as BriefingSentence[];
    expect(diffOf([], broken)).toBeNull();
    expect(diffOf(undefined as unknown as BriefingSentence[], [])).toBeNull();
    expect(
      diffOf([], [{ text: 'x', evidence: [{ label: 1 }] }] as unknown as BriefingSentence[]),
    ).toBeNull();
  });
});
