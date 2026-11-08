// Inputs and outputs of the U4 timeline builder (W17; logical-components.md "이벤트 만들기").
import type {
  DecisionEvent,
  IntentOutputs,
  PluginAttribution,
  PluginStageNode,
  StageChecklistItem,
  StageRun,
} from '../../../shared/contracts/index.ts';
import type { IntentRecord } from '../../record-reader/index.ts';
import type { CloneResolution } from '../../u3-hierarchy-people/directory.ts';

/** One intent of the snapshot with the keys U4 needs (C9 + C2 key shapes). */
export interface TimelineIntent {
  readonly intentKey: string;
  readonly projectKey: string;
  readonly record: IntentRecord;
  /** Workspace root of the intent's source (for /outputs/content); null in pure tests. */
  readonly rootPath?: string | null;
  /**
   * U17 (BR129.1, review R-6): the plugin stage nodes of the `.claude` harness record of THIS
   * intent's own workspace, filled by intentsOf(). Absent or empty = no attribution anywhere.
   */
  readonly pluginNodes?: readonly PluginStageNode[];
}

/** Synchronous C11 people lookup taken from one U3 state (peopleView().resolve). */
export type ResolveClone = (projectKey: string, cloneId: string) => CloneResolution;

export interface TimelineMeta {
  /** Entries whose stage could not be found (NFR6.40). */
  readonly unplacedEvents: number;
  /** Approvals whose Review Finding Dispositions could not be read (BR26.9, NFR6.40). */
  readonly brokenDispositions: number;
}

export interface Timeline {
  readonly intentKey: string;
  readonly projectKey: string;
  readonly runs: readonly StageRun[];
  /** Every event in BR26.7 order (questions and awaiting-approval included). */
  readonly events: readonly DecisionEvent[];
  readonly outputs: IntentOutputs;
  readonly checklist: readonly StageChecklistItem[];
  readonly hasAudit: boolean;
  readonly meta: TimelineMeta;
  /**
   * U17 (C35, NFR1.177, performance-design.md section 1): the attributable plugin stages of
   * this intent. Its OWN field, never part of `meta`: /intents/{key}/events spreads
   * `timeline.meta` into its answer, and /stages is the only route that adds this (NFR7.171).
   */
  readonly pluginStages: readonly PluginAttribution[];
  /** Workspace root for /outputs/content (null when unknown). */
  readonly rootPath: string | null;
  /** Openable output paths (stage outputs and review copies, BR31.2). */
  readonly openable: ReadonlySet<string>;
}

/** Where an audit entry belongs after the BR26.3 scan. */
export interface Placement {
  readonly stage: string;
  readonly unit: string | null;
}

/** Minimal logger surface (pino-compatible). */
export interface TimelineLogger {
  debug(obj: object, msg: string): void;
  warn(obj: object, msg: string): void;
}
