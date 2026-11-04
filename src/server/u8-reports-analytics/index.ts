// U8 reports and analytics door (C8 /reports/summary, /analytics/{kind}; BR68.1, NFR6.63,
// NFR1.64). Each request reads the clock once, then runs one pass of the request order (like
// U5, U6 and U7 index.ts):
//   1. id = store.get().snapshotId;
//   2. await only what the answer needs - U4 view() (stage runs and points), U5
//      summary({ level: 'org', from, to }) (the summary only), U6 view() (org-comparison
//      only) and U3 listProjects() (organizations);
//   3. compare: U4 slot.snapshotId, U5 answer.view.snapshot.snapshotId, U6
//      view.snapshot.snapshotId and, for U3 whose answer has no id, store.get().snapshotId
//      after every await - all must equal id;
//   4. no await after that comparison: the calc/ functions run synchronously.
// A mismatch starts over, at most 5 times, then 409 READ_IN_PROGRESS. Analytics answers are
// kept per (snapshotId, kind, from, to), the latest 8; a new snapshot empties the cache. The
// summary is not cached (its periods vary). U3-U7 are reached through their doors only.
import {
  dateInZone,
  UNASSIGNED_ORG_KEY,
  type AnalyticsData,
  type AnalyticsKind,
  type DecisionEvent,
  type DefaultPeriod,
  type PeriodSummary,
  type StageRun,
} from '../../shared/contracts/index.ts';
import { HttpError } from '../http/errors.ts';
import type { Snapshot, SnapshotStore } from '../snapshot/index.ts';
import type { ProjectListing } from '../u3-hierarchy-people/directory.ts';
import { analyzeBottleneck } from './calc/bottleneck.ts';
import type { CalcIntent, CalcOrg } from './calc/inputs.ts';
import { compareOrganizations, type JudgementLines } from './calc/org-comparison.ts';
import {
  checkPeriodQuery,
  defaultPeriod,
  periodBounds,
  type PeriodQuery,
  type SamplePeriod,
} from './calc/period.ts';
import { analyzeQuality } from './calc/quality.ts';
import { analyzeRuleSpread, type RuleSpace } from './calc/rule-spread.ts';
import { summarizePeriod, type CostCents } from './calc/summary.ts';

const MAX_ATTEMPTS = 5;
/** NFR1.64: analytics answers kept (Map insertion order drops the oldest). */
export const ANALYTICS_CACHE_SIZE = 8;

/** The pino methods U8 uses (the U1 logger in the app, a memory stream in tests). */
export interface ReportLogger {
  debug(obj: object, msg: string): void;
  info(obj: object, msg: string): void;
  warn(obj: object, msg: string): void;
}

/** The timeline part U8 reads (U4 Timeline: runs and points). */
export interface TimelineRead {
  readonly runs: readonly StageRun[];
  readonly events: readonly DecisionEvent[];
}

/** The part of U4's DecisionIndex (src/server/u4-decisions-time/index.ts) U8 uses. */
export interface DecisionsDoor {
  view(): Promise<{
    readonly snapshotId: string;
    timeline(intentKey: string): TimelineRead | null;
  }>;
}

/** The part of U5's CostLedger (src/server/u5-cost/index.ts) U8 uses. */
export interface CostDoor {
  summary(query: { level: 'org'; from?: string; to?: string }): Promise<{
    readonly summary: CostCents;
    readonly view: { readonly snapshot: { readonly snapshotId: string } };
  } | null>;
}

/** The part of U6's Governance (src/server/u6-governance/index.ts) U8 uses. */
export interface GovernanceDoor {
  view(): Promise<{
    readonly snapshot: { readonly snapshotId: string };
    readonly judgement: JudgementLines;
  }>;
}

/** The part of U3's C11 DirectoryQuery U8 uses. */
export interface DirectoryDoor {
  listProjects(): Promise<ProjectListing[]>;
}

export interface ReportsOptions {
  readonly store: SnapshotStore;
  readonly decisions: DecisionsDoor;
  readonly cost: CostDoor;
  readonly governance: GovernanceDoor;
  readonly directory: DirectoryDoor;
  /** U7 loadReportPeriod(): the sample reference period, read once at start-up. */
  readonly reportPeriod: Promise<SamplePeriod | null>;
  /** The server's time zone (U5 CostLedger.timeZone, decided once by main.ts). */
  readonly timeZone: string;
  readonly logger?: ReportLogger;
  /** The clock (tests); default Date.now. */
  readonly now?: () => number;
}

export interface SummaryAnswer {
  readonly data: PeriodSummary;
  readonly snapshot: Snapshot;
  readonly defaultPeriod: DefaultPeriod;
  readonly intents: number;
}

export interface AnalyticsAnswer<K extends AnalyticsKind = AnalyticsKind> {
  readonly data: AnalyticsData[K];
  readonly snapshot: Snapshot;
  readonly cached: boolean;
  readonly intents: number;
}

/** A 400 with the field name only (BR61.3, NFR2.41: no value travels back). */
export class ReportInputError extends HttpError {
  readonly field: string;
  constructor(field: string) {
    super(400, 'INVALID_INPUT', { fields: [{ field, reason: 'invalid' }] });
    this.field = field;
  }
}

/** The 409 after five snapshot mismatches (the route logs report-retry-exhausted). */
export class ReportRetryError extends HttpError {
  constructor() {
    super(409, 'READ_IN_PROGRESS');
  }
}

/** Ascending audit times per intentKey of one snapshot (kept while the snapshot is current). */
function auditTimesOf(snapshot: Snapshot): Map<string, Float64Array> {
  const out = new Map<string, Float64Array>();
  for (const ws of snapshot.workspaces) {
    for (const space of ws.spaces) {
      for (const record of space.intents) {
        const times = (record.auditEntries ?? [])
          .map((e) => Date.parse(e.timestamp))
          .filter((t) => Number.isFinite(t));
        out.set(
          `${ws.projectKey}/${space.name}/${record.dirName}`,
          Float64Array.from(times).sort(),
        );
      }
    }
  }
  return out;
}

/** U3 organizations (one row per orgKey, its display name) and projectKey -> orgKey. */
function organizationsOf(projects: readonly ProjectListing[]): {
  orgs: CalcOrg[];
  orgOfProject: Map<string, string>;
} {
  const orgs = new Map<string, CalcOrg>();
  const orgOfProject = new Map<string, string>();
  for (const p of projects) {
    orgOfProject.set(p.projectKey, p.orgKey);
    if (!orgs.has(p.orgKey)) orgs.set(p.orgKey, { orgKey: p.orgKey, orgName: p.orgName });
  }
  return { orgs: [...orgs.values()], orgOfProject };
}

const EMPTY_TIMELINE: TimelineRead = { runs: [], events: [] };
const EMPTY_TIMES = new Float64Array(0);

export class ReportsAnalytics {
  private readonly options: ReportsOptions;
  private cache = new Map<string, unknown>();
  private cacheSnapshotId: string | null = null;
  private audit: { snapshotId: string; times: Map<string, Float64Array> } | null = null;
  /** How many analytics answers were computed (cache tests). */
  builds = 0;

  constructor(options: ReportsOptions) {
    this.options = options;
  }

  get timeZone(): string {
    return this.options.timeZone;
  }

  /** Cached analytics answers (cache tests). */
  get cacheSize(): number {
    return this.cache.size;
  }

  private now(): number {
    return this.options.now?.() ?? Date.now();
  }

  private auditTimes(snapshot: Snapshot): Map<string, Float64Array> {
    if (this.audit?.snapshotId !== snapshot.snapshotId) {
      this.audit = { snapshotId: snapshot.snapshotId, times: auditTimesOf(snapshot) };
    }
    return this.audit.times;
  }

  /** The intents of the snapshot with their U4 timelines and U3 organization. */
  private intentsOf(
    snapshot: Snapshot,
    slot: Awaited<ReturnType<DecisionsDoor['view']>> | null,
    orgOfProject: ReadonlyMap<string, string>,
  ): CalcIntent[] {
    const times = this.auditTimes(snapshot);
    return snapshot.intents.map((i) => {
      const timeline = slot?.timeline(i.intentKey) ?? EMPTY_TIMELINE;
      return {
        intentKey: i.intentKey,
        projectKey: i.projectKey,
        orgKey: orgOfProject.get(i.projectKey) ?? UNASSIGNED_ORG_KEY,
        status: i.status,
        runs: timeline.runs,
        events: timeline.events,
        auditTimes: times.get(i.intentKey) ?? EMPTY_TIMES,
      };
    });
  }

  /** GET /reports/summary (W34, BR61-BR62, BR68.1). */
  async summary(query: PeriodQuery): Promise<SummaryAnswer> {
    const { store, timeZone } = this.options;
    const checked = checkPeriodQuery(query, timeZone, true);
    if (!checked.ok) throw new ReportInputError(checked.field);
    const sample = await this.options.reportPeriod;
    const now = this.now();
    for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt += 1) {
      const id = store.get().snapshotId;
      const first = defaultPeriod(store.get().dataMode, sample, now, timeZone);
      const from = checked.from ?? first.from;
      const to = checked.to ?? first.to;
      const bounds = periodBounds(from, to, timeZone);
      if (!bounds.ok) throw new ReportInputError(bounds.field);
      const slot = await this.options.decisions.view();
      const cost = await this.options.cost.summary({ level: 'org', from, to });
      const projects = await this.options.directory.listProjects();
      // From here to the return there is no await.
      const snapshot = store.get();
      if (
        snapshot.snapshotId !== id ||
        slot.snapshotId !== id ||
        cost === null ||
        cost.view.snapshot.snapshotId !== id
      ) {
        continue;
      }
      const { orgs, orgOfProject } = organizationsOf(projects);
      const intents = this.intentsOf(snapshot, slot, orgOfProject);
      const result = summarizePeriod({
        intents,
        orgs,
        cost: cost.summary,
        startMs: bounds.bounds.startMs,
        endMs: bounds.bounds.endMs,
        now,
      });
      return {
        data: {
          period: { from, to, timeZone },
          dataMode: snapshot.dataMode,
          generatedAt: new Date(now).toISOString(),
          hasActivity: result.hasActivity,
          totals: result.totals,
          byOrg: result.byOrg,
          completedWithoutTime: result.completedWithoutTime,
        },
        snapshot,
        defaultPeriod: first,
        intents: intents.length,
      };
    }
    throw new ReportRetryError();
  }

  /** GET /analytics/{kind} (W36, BR64-BR67, BR68.1). */
  async analytics<K extends AnalyticsKind>(
    kind: K,
    query: PeriodQuery,
  ): Promise<AnalyticsAnswer<K>> {
    const { store, timeZone } = this.options;
    const takesPeriod = kind === 'bottleneck' || kind === 'quality';
    const checked = checkPeriodQuery(query, timeZone, takesPeriod);
    if (!checked.ok) throw new ReportInputError(checked.field);
    let startMs = Number.NEGATIVE_INFINITY;
    let endMs = Number.POSITIVE_INFINITY;
    if (checked.from !== null && checked.to !== null) {
      const bounds = periodBounds(checked.from, checked.to, timeZone);
      if (!bounds.ok) throw new ReportInputError(bounds.field);
      ({ startMs, endMs } = bounds.bounds);
    }
    const now = this.now();
    for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt += 1) {
      const id = store.get().snapshotId;
      // Quality without a period runs to today's bucket: today (server zone) is part of the key,
      // so a new day - and a new month bucket after a month boundary - is computed again.
      const today = kind === 'quality' && checked.from === null ? dateInZone(now, timeZone) : '';
      const key = `${id}|${kind}|${checked.from ?? ''}|${checked.to ?? ''}|${today}`;
      const hit = this.cacheSnapshotId === id ? this.cache.get(key) : undefined;
      if (hit !== undefined) {
        const snapshot = store.get();
        return {
          data: hit as AnalyticsData[K],
          snapshot,
          cached: true,
          intents: snapshot.intents.length,
        };
      }
      const slot = kind === 'rule-spread' ? null : await this.options.decisions.view();
      const governance = kind === 'org-comparison' ? await this.options.governance.view() : null;
      const projects = await this.options.directory.listProjects();
      // From here to the return there is no await.
      const snapshot = store.get();
      if (
        snapshot.snapshotId !== id ||
        (slot !== null && slot.snapshotId !== id) ||
        (governance !== null && governance.snapshot.snapshotId !== id)
      ) {
        continue;
      }
      const { orgs, orgOfProject } = organizationsOf(projects);
      const labels = new Map(projects.map((p) => [p.projectKey, p.label]));
      let data: AnalyticsData[AnalyticsKind];
      if (kind === 'rule-spread') {
        data = analyzeRuleSpread(ruleSpacesOf(snapshot, labels));
      } else {
        const intents = this.intentsOf(snapshot, slot, orgOfProject);
        if (kind === 'bottleneck') data = analyzeBottleneck({ intents, orgs, startMs, endMs, now });
        else if (kind === 'quality') {
          data = analyzeQuality({
            intents,
            from: checked.from,
            to: checked.to,
            startMs,
            endMs,
            now,
            timeZone,
          });
        } else {
          data = compareOrganizations({
            intents,
            orgs,
            orgOfProject,
            judgement: governance!.judgement,
            now,
          });
        }
      }
      this.remember(id, key, data);
      return {
        data: data as AnalyticsData[K],
        snapshot,
        cached: false,
        intents: snapshot.intents.length,
      };
    }
    throw new ReportRetryError();
  }

  private remember(snapshotId: string, key: string, data: unknown): void {
    if (this.cacheSnapshotId !== snapshotId) {
      this.cache = new Map();
      this.cacheSnapshotId = snapshotId;
    }
    this.cache.set(key, data);
    this.builds += 1;
    while (this.cache.size > ANALYTICS_CACHE_SIZE) {
      const oldest = this.cache.keys().next().value as string;
      this.cache.delete(oldest);
    }
  }
}

/** BR67.1: every space's rule lines with its U3 team key and label. */
function ruleSpacesOf(snapshot: Snapshot, labels: ReadonlyMap<string, string>): RuleSpace[] {
  const out: RuleSpace[] = [];
  for (const ws of snapshot.workspaces) {
    const projectName = labels.get(ws.projectKey) ?? ws.folderName;
    for (const space of ws.spaces) {
      out.push({
        spaceKey: `${ws.projectKey}/${space.name}`,
        label: `${projectName} / ${space.name}`,
        rules: space.rules ?? [],
      });
    }
  }
  return out;
}
