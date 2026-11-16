// U39 top-bar item list (BR391.6, LC1, NFR9.391): topBar and topBarItems of every unit become one
// list sorted by order; equal orders keep the registration order and, inside one unit, the array
// order; a topBar without topBarOrder sits at 50; the shell's data mode text (15) goes before
// the first entry of the same or a higher order. Made-up registrations only (no DOM).
import { describe, expect, it } from 'vitest';
import type { ComponentType } from 'react';
import {
  DEFAULT_TOP_BAR_ORDER,
  shellItemIndex,
  topBarEntriesOf,
  type TopBarEntry,
} from '../../../src/web/app-shell/top-bar-items.ts';
import type { UnitRegistration } from '../../../src/web/app-shell/registry.ts';

const part = (): ComponentType => () => null;

type Fields = Pick<UnitRegistration, 'unit' | 'topBar' | 'topBarOrder' | 'topBarItems'>;

const unit = (name: string, fields: Omit<Fields, 'unit'> = {}): Fields => ({
  unit: name,
  ...fields,
});

const keys = (entries: readonly TopBarEntry[]) => entries.map((e) => e.key);

/** The orders the real units use today: U3 search 10, U2 controls 20, U7 start 30, U7 info 16. */
const today = (): Fields[] => [
  unit('u2-ingestion', { topBar: part(), topBarOrder: 20 }),
  unit('u3-hierarchy-people', { topBar: part(), topBarOrder: 10 }),
  unit('u7-demo', {
    topBar: part(),
    topBarOrder: 30,
    topBarItems: [{ id: 'sample-info', component: part(), order: 16 }],
  }),
];

describe('U39 topBarEntriesOf (BR391.6)', () => {
  it('sorts topBar and topBarItems of every unit into one list by order', () => {
    expect(keys(topBarEntriesOf(today()))).toEqual([
      'u3-hierarchy-people',
      'u7-demo:sample-info',
      'u2-ingestion',
      'u7-demo',
    ]);
  });

  it('keeps the registration order on equal orders', () => {
    const entries = topBarEntriesOf([
      unit('u91-b', { topBar: part(), topBarOrder: 40 }),
      unit('u92-a', { topBarItems: [{ id: 'x', component: part(), order: 40 }] }),
      unit('u93-c', { topBar: part(), topBarOrder: 40 }),
    ]);
    expect(keys(entries)).toEqual(['u91-b', 'u92-a:x', 'u93-c']);
  });

  it('keeps the array order of one unit and puts its topBar first on a tie', () => {
    const entries = topBarEntriesOf([
      unit('u94-many', {
        topBar: part(),
        topBarOrder: 25,
        topBarItems: [
          { id: 'second', component: part(), order: 25 },
          { id: 'third', component: part(), order: 25 },
          { id: 'first', component: part(), order: 5 },
        ],
      }),
    ]);
    expect(keys(entries)).toEqual([
      'u94-many:first',
      'u94-many',
      'u94-many:second',
      'u94-many:third',
    ]);
  });

  it('puts a topBar without topBarOrder at the default 50', () => {
    const entries = topBarEntriesOf([
      unit('u95-late', { topBar: part() }),
      unit('u96-mid', { topBar: part(), topBarOrder: 49 }),
      unit('u97-end', { topBar: part(), topBarOrder: 51 }),
    ]);
    expect(DEFAULT_TOP_BAR_ORDER).toBe(50);
    expect(entries.map((e) => [e.key, e.order])).toEqual([
      ['u96-mid', 49],
      ['u95-late', 50],
      ['u97-end', 51],
    ]);
  });

  it('gives an empty list for units without top-bar parts', () => {
    expect(topBarEntriesOf([])).toEqual([]);
    expect(topBarEntriesOf([unit('u98-none'), unit('u99-empty', { topBarItems: [] })])).toEqual([]);
  });

  it('passes each component through unchanged', () => {
    const search = part();
    const info = part();
    const entries = topBarEntriesOf([
      unit('u3-hierarchy-people', { topBar: search, topBarOrder: 10 }),
      unit('u7-demo', { topBarItems: [{ id: 'sample-info', component: info, order: 16 }] }),
    ]);
    expect(entries[0]?.component).toBe(search);
    expect(entries[1]?.component).toBe(info);
  });
});

describe('U39 shellItemIndex (the data mode text at 15)', () => {
  it('places the data mode text after the search and before the info item (10 · 15 · 16 · 20 · 30)', () => {
    const entries = topBarEntriesOf(today());
    expect(shellItemIndex(entries, 15)).toBe(1);
  });

  it('puts the shell item first on a tie and last after every lower order', () => {
    const tie = topBarEntriesOf([unit('u91-tie', { topBar: part(), topBarOrder: 15 })]);
    expect(shellItemIndex(tie, 15)).toBe(0);
    const lower = topBarEntriesOf([unit('u92-low', { topBar: part(), topBarOrder: 5 })]);
    expect(shellItemIndex(lower, 15)).toBe(1);
    expect(shellItemIndex([], 15)).toBe(0);
  });
});
