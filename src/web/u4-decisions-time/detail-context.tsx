// Shared state of the intent detail screen (W18): the three C5 answers, the C12 segments
// computed once (useMemo), the stage selection and the opened event / output, all kept in the
// address (?stage=&unit=, ?event=, ?output=) so links and reloads restore them. The page
// provides it; the components U4 puts into the intent.detail.* slots read it.
import { createContext, useContext } from 'react';
import type {
  DecisionEvent,
  EventsMetaExtra,
  IntentDetail,
  IntentOutputs,
  PluginAttribution,
  StageChecklistItem,
  StageRun,
} from '../../shared/contracts/index.ts';
import type { Segment } from '../../shared/time-rules/index.ts';
import type { DetailFocus, DetailTab } from './detail-query.ts';

/** An element (or Cloudscape component ref) that can take the focus. */
export interface Focusable {
  focus(): void;
}

export interface Selection {
  readonly stage: string | null;
  readonly unit: string | null;
}

export interface DetailData {
  readonly intentKey: string;
  readonly intent: IntentDetail | null;
  readonly runs: readonly StageRun[];
  readonly checklist: readonly StageChecklistItem[];
  readonly hasAudit: boolean;
  /** U17 (C35 meta.pluginStages): the attributable plugin stages of this intent. */
  readonly pluginStages?: readonly PluginAttribution[];
  readonly events: readonly DecisionEvent[];
  readonly eventsMeta: EventsMetaExtra;
  readonly outputs: IntentOutputs | null;
  /** This computer's clock when the answers arrived (open runs end here). */
  readonly now: number;
  readonly segments: readonly Segment[];
  readonly selection: Selection;
  readonly eventId: string | null;
  readonly outputPath: string | null;
  /** U11 (C27): the open tab and the ?focus= value (both from the address). */
  readonly tab?: DetailTab;
  readonly focus?: DetailFocus | null;
  select(stage: string | null, unit: string | null): void;
  openEvent(eventId: string): void;
  /** Opens the output panel; `opener` gets the focus back when the panel closes. */
  openOutput(path: string, opener?: Focusable | null): void;
  closeOutput(): void;
}

export const DetailContext = createContext<DetailData | null>(null);

export function useDetail(): DetailData | null {
  return useContext(DetailContext);
}

/** True when an item of `stage` / `unit` passes the stage selection (BR30.1). */
export function inSelection(selection: Selection, stage: string, unit: string | null): boolean {
  if (selection.stage === null) return true;
  if (stage !== selection.stage) return false;
  return selection.unit === null || unit === selection.unit;
}
