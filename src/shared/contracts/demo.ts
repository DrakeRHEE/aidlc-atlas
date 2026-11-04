// C8 demo API (U7 additions, contract-summary.md C8): the targets the demo scenes point at.
// Only keys travel (no names or titles, NFR2.40). Scene definitions are fixed data inside the
// web UI (src/web/u7-demo/scenes.ts); the role is kept in the browser only (BR57.2).
import type { DataMode } from './common.ts';

/** BR55: config = demo/demo-guide.json, auto = chosen from the snapshot, none = nothing to choose. */
export type FeaturedBasis = 'config' | 'auto' | 'none';

export const FEATURED_BASES: readonly FeaturedBasis[] = ['config', 'auto', 'none'];

/** GET /demo/featured data. A null key means "this mode has no data to show" (BR56.3). */
export interface FeaturedTargets {
  readonly mode: DataMode;
  readonly featuredProjectKey: string | null;
  readonly featuredIntentKey: string | null;
  /** Always null: no scene points at a person (C8 U7 addition). */
  readonly featuredPersonId: null;
  readonly basis: FeaturedBasis;
  /** The current snapshot holds the app repository's own records (source demo:self, BR58.2). */
  readonly selfIncluded: boolean;
}

/** Every field the answer carries, in contract order (route tests compare against it). */
export const DEMO_REQUIRED_FIELDS = [
  'mode',
  'featuredProjectKey',
  'featuredIntentKey',
  'featuredPersonId',
  'basis',
  'selfIncluded',
] as const satisfies readonly (keyof FeaturedTargets)[];

/** demo/demo-guide.json (BR55.1). Read loosely: anything else falls back to auto. */
export interface DemoGuideConfig {
  readonly schemaVersion: 1;
  readonly featuredProjectKey: string;
  readonly featuredIntentKey: string;
  /**
   * U8 (BR61.1): the sample reference period of the report screen. Optional; read loosely by
   * U7 loadReportPeriod() (loadDemoGuide ignores it).
   */
  readonly reportPeriod?: { readonly from: string; readonly to: string };
}

/** The longest key demo-guide.json may carry (NFR2.40, the C1 key limit). */
export const MAX_DEMO_GUIDE_KEY_LENGTH = 4096;

/** BR57.1 audience roles; 'none' leaves the page where it is. */
export const ROLE_IDS = [
  'none',
  'executive',
  'team-lead',
  'adoption',
  'auditor',
  'developer',
] as const;

export type RoleId = (typeof ROLE_IDS)[number];
