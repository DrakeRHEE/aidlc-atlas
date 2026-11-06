// C13 number slots (BR24.2, NFR11.3): places on U3 screens that later units fill through
// their own register.ts (`slots: { 'dashboard.card.cost': Component }`). A slot nobody fills
// renders nothing - no empty card, no "0", no table column.
import type { TableProps } from '@cloudscape-design/components/table';
import { createElement } from 'react';
import { useT } from '../app-shell/messages.ts';
import type { SlotComponent } from '../app-shell/registry.ts';
import { useShell } from '../app-shell/shell-context.tsx';

/** Slot ids of the C13 number-slots table, with the unit that fills each. */
export const SLOT_OWNERS = {
  'dashboard.card.elapsed': 'u4-decisions-time',
  'dashboard.card.decisions': 'u4-decisions-time',
  'dashboard.recentDecisions': 'u4-decisions-time',
  'dashboard.card.cost': 'u5-cost',
  'project.summary.elapsed': 'u4-decisions-time',
  'project.summary.cost': 'u5-cost',
  'project.summary.pluginsEnabled': 'u6-governance',
  'project.summary.versions': 'u6-governance',
  'space.intentList.elapsed': 'u4-decisions-time',
  'space.intentList.participants': 'u4-decisions-time',
  'space.intentList.cost': 'u5-cost',
  'intentList.cost': 'u5-cost',
  'intent.detail.timeline': 'u4-decisions-time',
  'intent.detail.graph': 'u4-decisions-time',
  'intent.detail.outputs': 'u4-decisions-time',
  'intent.detail.feed': 'u4-decisions-time',
  'intent.detail.documents': 'u6-governance',
  'intent.detail.version': 'u6-governance',
  'search.footer.decisionSearch': 'u4-decisions-time',
  // U7 (C13, BR58.2): badges in the project detail header (context: projectKey, sourceIds).
  'project.header.badges': 'u7-demo',
  // U10 (C26, BR83.1): the value-visualization slots. Not drawn until a unit fills them.
  'dashboard.hero': 'u8-reports-analytics',
  'intent.detail.trace': 'u9-traceability',
  'intent.detail.traceSummary': 'u9-traceability',
  // U11 (C26, BR84.6): the cost number of the intent detail summary tab (context: intentKey).
  'intent.detail.cost': 'u5-cost',
  // U12 (C26, BR89.2): the [시연 시작] button of the dashboard onboarding card (U3 cannot
  // import U7).
  'dashboard.onboarding.demo': 'u7-demo',
} as const;

export type SlotId = keyof typeof SLOT_OWNERS;

/** The component registered for a slot, or null when no unit fills it. */
export function useSlot(id: SlotId): SlotComponent | null {
  const { registrations } = useShell();
  for (const reg of registrations) {
    const found = reg.slots?.[id];
    if (found) return found;
  }
  return null;
}

/** Ids among `ids` that some unit fills, in the given order. */
export function useFilledSlots(ids: readonly SlotId[]): SlotId[] {
  const { registrations } = useShell();
  return ids.filter((id) => registrations.some((r) => r.slots?.[id]));
}

export function NumberSlot(props: { id: SlotId; context?: Readonly<Record<string, string>> }) {
  // Registered components are fixed for the app's life (registrations never change), so
  // rendering the one found here keeps its state across renders.
  const slot = useSlot(props.id);
  if (!slot) return null;
  return (
    <div data-testid={`slot-${props.id}`}>
      {createElement(slot, { slotId: props.id, context: props.context ?? {} })}
    </div>
  );
}

/** Table columns for the filled slots only (BR24.2: an unfilled column is not drawn). */
export function useSlotColumns<T>(
  ids: readonly SlotId[],
  contextOf: (item: T) => Readonly<Record<string, string>>,
): TableProps.ColumnDefinition<T>[] {
  const t = useT();
  const { registrations } = useShell();
  const columns: TableProps.ColumnDefinition<T>[] = [];
  for (const id of ids) {
    const Slot = registrations.map((r) => r.slots?.[id]).find((s) => s !== undefined);
    if (!Slot) continue;
    columns.push({
      id: `slot:${id}`,
      header: Slot.headerKey ? t(Slot.headerKey) : id,
      cell: (item) => createElement(Slot, { slotId: id, context: contextOf(item) }),
    });
  }
  return columns;
}
