// C13 number slots (BR24.2, NFR11.3): places on U3 screens that later units fill through
// their own register.ts (`slots: { 'dashboard.card.cost': Component }`). A slot nobody fills
// renders nothing - no empty card, no "0", no table column.
import SpaceBetween from '@cloudscape-design/components/space-between';
import type { TableProps } from '@cloudscape-design/components/table';
import { createElement } from 'react';
import { useT } from '../app-shell/messages.ts';
import { slotListItems, type SlotComponent, type SlotProps } from '../app-shell/registry.ts';
import { useShell } from '../app-shell/shell-context.tsx';
import { NumberCell, NumberHeader } from '../app-shell/visual/index.ts';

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
  // U24 (C42, BR225.3, FD review R-01/R-04): the value-screen places, all filled by U10's
  // screens (u10-value-insights). dashboard.lead is a block (one filler only), the other two are
  // lines like the C26 number slots. U39 (BR393.4): the right-column card list became the two
  // cards' own places, the right cells of the dashboard's two grid rows.
  'dashboard.lead': 'u10-value-insights',
  'dashboard.assurance': 'u10-value-insights',
  'dashboard.savings': 'u10-value-insights',
  'intent-summary.extra-line': 'u10-value-insights',
  'dashboard.detailed.scale-row': 'u10-value-insights',
  // U40 (C59 change note, BR402.3): the leverage cell of the intent detail's KPI row (context
  // intentKey); intent-summary.extra-line keeps the scale line under that row.
  'intent.detail.leverage': 'u10-value-insights',
  // U32 (C59, BR326.1): the briefing places, filled by u11-briefing. The team detail and the
  // summary tab show the anomaly list (context spaceKey / intentKey), the dashboard the
  // organization's count line under the lead sentence (context {}).
  'space-detail.briefing': 'u11-briefing',
  'intent-summary.briefing': 'u11-briefing',
  'dashboard.lead-anomalies': 'u11-briefing',
  // U43 (C59, BR439.1): the team status cards at the bottom of the dashboard (context {}).
  'dashboard.team-status': 'u11-briefing',
  // U44 (C59, BR446.1): the org briefing line between the lead sentence and the anomaly count.
  'dashboard.org-briefing': 'u11-briefing',
  // U45 (C59, BR454.1): the org briefing section at the bottom of the report area (context
  // { timeZone }, with SlotProps.onSection handing the section to the Markdown export).
  'reports.org-briefing': 'u11-briefing',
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

export function NumberSlot(props: {
  id: SlotId;
  context?: Readonly<Record<string, string>>;
  /** U45 (ADR-U45-1): passed on as SlotProps.onSection (reports.org-briefing only). */
  onSection?: SlotProps['onSection'];
}) {
  // Registered components are fixed for the app's life (registrations never change), so
  // rendering the one found here keeps its state across renders.
  const slot = useSlot(props.id);
  if (!slot) return null;
  const { onSection } = props;
  return (
    <div data-testid={`slot-${props.id}`}>
      {createElement(slot, {
        slotId: props.id,
        context: props.context ?? {},
        ...(onSection ? { onSection } : {}),
      })}
    </div>
  );
}

/**
 * U24 (C42): a card-list slot - every registered item in order (lower first, ties in the
 * collection order), stacked with the layout's usual gap. A list nobody fills renders nothing.
 */
export function ListSlot(props: { id: SlotId; context?: Readonly<Record<string, string>> }) {
  const { registrations } = useShell();
  // Registrations are fixed for the app's life, so the items keep their identity and state.
  const items = slotListItems(registrations, props.id);
  if (items.length === 0) return null;
  const context = props.context ?? {};
  return (
    <div data-testid={`slot-${props.id}`}>
      <SpaceBetween size="l">
        {items.map((item, index) => (
          <div key={index} data-testid={`slot-${props.id}-item`}>
            {createElement(item.component, { slotId: props.id, context })}
          </div>
        ))}
      </SpaceBetween>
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
    // U38 (BR384.2): every slot column of the intent tables is a number (elapsed, cost,
    // participant count), so its header and cells are end-aligned number cells.
    columns.push({
      id: `slot:${id}`,
      header: createElement(NumberHeader, null, Slot.headerKey ? t(Slot.headerKey) : id),
      cell: (item) =>
        createElement(
          NumberCell,
          null,
          createElement(Slot, { slotId: id, context: contextOf(item) }),
        ),
    });
  }
  return columns;
}
