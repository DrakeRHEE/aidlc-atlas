// U39 top-bar item list (BR391.6, LC1; pure, no DOM): every unit's `topBar` (one control, at
// `topBarOrder`) and every item of its `topBarItems` become one list sorted by order, lower
// first. Equal orders keep the registration order, and the items of one unit keep their array
// order (the earlier sort rule, unchanged). The shell draws its own data mode text at the
// position `shellItemIndex` gives. The shell imports no unit (C13): it only reads registrations.
import type { ComponentType } from 'react';
import type { UnitRegistration } from './registry.ts';

/** The position of a `topBar` without `topBarOrder` (the menu's default too). */
export const DEFAULT_TOP_BAR_ORDER = 50;

export interface TopBarEntry {
  /** A stable React key: the unit name for its `topBar`, `unit:id` for an item. */
  readonly key: string;
  readonly order: number;
  readonly component: ComponentType;
}

type TopBarFields = Pick<UnitRegistration, 'unit' | 'topBar' | 'topBarOrder' | 'topBarItems'>;

/** Every registered top-bar control and item, in order (ties: registration, then array order). */
export function topBarEntriesOf(registrations: readonly TopBarFields[]): TopBarEntry[] {
  const entries = registrations.flatMap((r): TopBarEntry[] => [
    ...(r.topBar
      ? [{ key: r.unit, order: r.topBarOrder ?? DEFAULT_TOP_BAR_ORDER, component: r.topBar }]
      : []),
    ...(r.topBarItems ?? []).map((item) => ({
      key: `${r.unit}:${item.id}`,
      order: item.order,
      component: item.component,
    })),
  ]);
  return entries
    .map((entry, index) => ({ entry, index }))
    .sort((a, b) => a.entry.order - b.entry.order || a.index - b.index)
    .map(({ entry }) => entry);
}

/**
 * Where a shell item of `order` goes among sorted entries: before the first entry with the same
 * or a higher order (on a tie the shell's own item comes first, as before U39).
 */
export function shellItemIndex(entries: readonly TopBarEntry[], order: number): number {
  const index = entries.findIndex((entry) => entry.order >= order);
  return index === -1 ? entries.length : index;
}
