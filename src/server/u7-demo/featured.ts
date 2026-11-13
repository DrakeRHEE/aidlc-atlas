// U7 featured targets (BR55.1, BR55.2, NFR6.58, NFR2.40, NFR8.7): pure functions over one
// consistent snapshot. index.ts gathers the inputs (the demo guide file, U4's aggregates and
// U5's intent costs) and calls these synchronously.
//
//   - Sample mode: the keys of demo/demo-guide.json, each kept only when it is a string of at
//     most 4,096 characters that the current snapshot holds (else that key is null, basis
//     config). A missing or broken file means automatic choice.
//   - Real mode (or no usable file): every intent scores its human decisions (U4) plus 5 when
//     U5 has a cost record for it; the highest score wins, then the latest audit activity
//     (UTC milliseconds, Date.parse), then the intent key in code-unit order.
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import {
  MAX_DEMO_GUIDE_KEY_LENGTH,
  type FeaturedBasis,
  type FeaturedTargets,
} from '../../shared/contracts/index.ts';
import type { Snapshot } from '../snapshot/index.ts';
import { SELF_SOURCE_ID } from '../u1-walking-skeleton/demo-sources.ts';

/** BR55.2: a cost record adds this much to an intent's score. */
export const COST_SCORE = 5;

/** The pino methods U7 uses (the U1 logger in the app, a memory stream in tests). */
export interface DemoLogger {
  debug(obj: object, msg: string): void;
  warn(obj: object, msg: string): void;
}

/** Why demo-guide.json could not be used (the warn line carries the code only, NFR2.40). */
export type GuideUnreadableReason = 'missing' | 'read-error' | 'broken-json' | 'bad-shape';

/** Keys of a usable demo guide; null for a key that is not a string within the limit. */
export interface GuideKeys {
  readonly projectKey: string | null;
  readonly intentKey: string | null;
}

export type GuideParse =
  | { readonly ok: true; readonly keys: GuideKeys; readonly invalidKeys: number }
  | { readonly ok: false; readonly reason: GuideUnreadableReason };

export const DEMO_GUIDE_FILE = join('demo', 'demo-guide.json');

const keyOrNull = (value: unknown): string | null =>
  typeof value === 'string' && value !== '' && value.length <= MAX_DEMO_GUIDE_KEY_LENGTH
    ? value
    : null;

/** Loose parse of demo-guide.json text (schemaVersion 1 object; keys checked one by one). */
export function parseDemoGuide(text: string): GuideParse {
  let value: unknown;
  try {
    value = JSON.parse(text);
  } catch {
    return { ok: false, reason: 'broken-json' };
  }
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    return { ok: false, reason: 'bad-shape' };
  }
  const record = value as Record<string, unknown>;
  if (record.schemaVersion !== 1) return { ok: false, reason: 'bad-shape' };
  const projectKey = keyOrNull(record.featuredProjectKey);
  const intentKey = keyOrNull(record.featuredIntentKey);
  const invalidKeys = (projectKey === null ? 1 : 0) + (intentKey === null ? 1 : 0);
  return { ok: true, keys: { projectKey, intentKey }, invalidKeys };
}

/**
 * Reads demo-guide.json once (read only, NFR5.9). Returns null when the file cannot be used;
 * then the featured targets are chosen automatically. One warn line with a reason code.
 */
export async function loadDemoGuide(
  appRoot: string,
  logger?: DemoLogger,
): Promise<GuideKeys | null> {
  let text: string;
  try {
    text = await readFile(join(appRoot, DEMO_GUIDE_FILE), 'utf8');
  } catch (err) {
    const reason: GuideUnreadableReason =
      (err as { code?: unknown }).code === 'ENOENT' ? 'missing' : 'read-error';
    logger?.warn({ event: 'demo-guide-unreadable', reason }, 'demo-guide-unreadable');
    return null;
  }
  const parsed = parseDemoGuide(text);
  if (!parsed.ok) {
    logger?.warn(
      { event: 'demo-guide-unreadable', reason: parsed.reason },
      'demo-guide-unreadable',
    );
    return null;
  }
  if (parsed.invalidKeys > 0) {
    logger?.warn(
      { event: 'demo-guide-unreadable', reason: 'invalid-key', keys: parsed.invalidKeys },
      'demo-guide-unreadable',
    );
  }
  return parsed.keys;
}

// U8 (BR61.1, C8 U8 addition): the sample reference period of the report screen, the optional
// `reportPeriod: { from, to }` of demo-guide.json. Read loosely and separately, so the shape
// loadDemoGuide returns stays as it was. Anything unusable gives null (the report screen then
// starts with last week).

/** A YYYY-MM-DD that names a real calendar day within 2000-01-01 ~ 2100-12-31 (NFR2.41). */
function isReportDate(value: unknown): value is string {
  if (typeof value !== 'string' || value.length !== 10) return false;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  if (value < '2000-01-01' || value > '2100-12-31') return false;
  const time = Date.parse(`${value}T00:00:00Z`);
  return !Number.isNaN(time) && new Date(time).toISOString().slice(0, 10) === value;
}

export interface ReportPeriodDates {
  readonly from: string;
  readonly to: string;
}

/** The reportPeriod of demo-guide.json text; null when missing or not two real dates from <= to. */
export function parseReportPeriod(text: string): ReportPeriodDates | null {
  let value: unknown;
  try {
    value = JSON.parse(text);
  } catch {
    return null;
  }
  const period = (value as { reportPeriod?: unknown } | null)?.reportPeriod;
  if (typeof period !== 'object' || period === null) return null;
  const { from, to } = period as { from?: unknown; to?: unknown };
  if (!isReportDate(from) || !isReportDate(to) || from > to) return null;
  return { from, to };
}

/**
 * Reads demo-guide.json once for its reportPeriod (read only, NFR5.9). A missing or broken file
 * is already reported by loadDemoGuide; here only a present but unusable reportPeriod logs one
 * warn line (reason code only, no values).
 */
export async function loadReportPeriod(
  appRoot: string,
  logger?: DemoLogger,
): Promise<ReportPeriodDates | null> {
  let text: string;
  try {
    text = await readFile(join(appRoot, DEMO_GUIDE_FILE), 'utf8');
  } catch {
    return null;
  }
  const period = parseReportPeriod(text);
  if (period === null && text.includes('"reportPeriod"')) {
    logger?.warn(
      { event: 'demo-guide-unreadable', reason: 'invalid-report-period' },
      'demo-guide-unreadable',
    );
  }
  return period;
}

// U32 (BR323.1, BR328.1; reliability-design.md section 4): the fixed reference instant of the
// sample-mode anomalies, the optional `anomalyAsOf` of demo-guide.json. Read loosely and
// separately like reportPeriod, so the shape loadDemoGuide returns stays as it was. main.ts
// passes the Promise to the anomaly service, which never imports U7.

/** A UTC ISO 8601 instant (`...Z`) that names a real moment within the years 2000-2100. */
export function isAnomalyAsOf(value: unknown): value is string {
  if (typeof value !== 'string' || value.length < 20 || value.length > 30) return false;
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d{1,3})?Z$/.test(value)) return false;
  const year = value.slice(0, 4);
  if (year < '2000' || year > '2100') return false;
  const time = Date.parse(value);
  if (Number.isNaN(time)) return false;
  // A real calendar moment: the parsed instant prints back to the same date and time.
  return new Date(time).toISOString().slice(0, 19) === value.slice(0, 19);
}

/** The anomalyAsOf of demo-guide.json text; null when missing or not a usable instant. */
export function parseAnomalyAsOf(text: string): string | null {
  let value: unknown;
  try {
    value = JSON.parse(text);
  } catch {
    return null;
  }
  const asOf = (value as { anomalyAsOf?: unknown } | null)?.anomalyAsOf;
  return isAnomalyAsOf(asOf) ? asOf : null;
}

/**
 * Reads demo-guide.json once for its anomalyAsOf (read only, NFR5.9). A missing or broken file
 * is already reported by loadDemoGuide; here only a present but unusable anomalyAsOf logs one
 * warn line (reason code only, no value - NFR6.326).
 */
export async function loadAnomalyAsOf(
  appRoot: string,
  logger?: DemoLogger,
): Promise<string | null> {
  let text: string;
  try {
    text = await readFile(join(appRoot, DEMO_GUIDE_FILE), 'utf8');
  } catch {
    return null;
  }
  const asOf = parseAnomalyAsOf(text);
  if (asOf === null && text.includes('"anomalyAsOf"')) {
    logger?.warn(
      { event: 'demo-guide-unreadable', reason: 'invalid-anomaly-as-of' },
      'demo-guide-unreadable',
    );
  }
  return asOf;
}

/** BR58.2: the snapshot holds the app repository's own records. */
export const isSelfIncluded = (snapshot: Snapshot): boolean =>
  snapshot.sources.some((s) => s.sourceId === SELF_SOURCE_ID && s.status === 'ok');

/** BR55.1: the guide's keys, each kept only when the current snapshot holds it. */
export function fromGuide(snapshot: Snapshot, keys: GuideKeys): FeaturedTargets {
  const project =
    keys.projectKey !== null && Object.hasOwn(snapshot.index.projectByKey, keys.projectKey)
      ? keys.projectKey
      : null;
  const intent =
    keys.intentKey !== null && Object.hasOwn(snapshot.index.intentByKey, keys.intentKey)
      ? keys.intentKey
      : null;
  return targetsOf(snapshot, project, intent, 'config');
}

export function targetsOf(
  snapshot: Snapshot,
  featuredProjectKey: string | null,
  featuredIntentKey: string | null,
  basis: FeaturedBasis,
): FeaturedTargets {
  return {
    mode: snapshot.dataMode,
    featuredProjectKey,
    featuredIntentKey,
    featuredPersonId: null,
    basis,
    selfIncluded: isSelfIncluded(snapshot),
  };
}

/** NFR8.7: latest audit Timestamp (UTC ms) of every intent of the snapshot, by intentKey. */
export function lastActivityByIntent(snapshot: Snapshot): Map<string, number> {
  const out = new Map<string, number>();
  for (const ws of snapshot.workspaces) {
    for (const space of ws.spaces) {
      for (const record of space.intents) {
        let latest = Number.NEGATIVE_INFINITY;
        for (const entry of record.auditEntries ?? []) {
          const ms = Date.parse(entry.timestamp);
          if (Number.isFinite(ms) && ms > latest) latest = ms;
        }
        if (Number.isFinite(latest))
          out.set(`${ws.projectKey}/${space.name}/${record.dirName}`, latest);
      }
    }
  }
  return out;
}

export interface Candidate {
  readonly intentKey: string;
  readonly projectKey: string;
  readonly score: number;
  /** UTC ms of the latest audit entry; null when the intent has none. */
  readonly lastActivity: number | null;
}

/** BR55.2 order: score, then latest activity (none last), then intentKey (code units). */
export function compareCandidates(a: Candidate, b: Candidate): number {
  if (a.score !== b.score) return b.score - a.score;
  const la = a.lastActivity ?? Number.NEGATIVE_INFINITY;
  const lb = b.lastActivity ?? Number.NEGATIVE_INFINITY;
  if (la !== lb) return lb > la ? 1 : -1;
  return a.intentKey < b.intentKey ? -1 : a.intentKey > b.intentKey ? 1 : 0;
}

export interface AutoInputs {
  /** Human decisions per intentKey (U4 aggregates). */
  readonly humanDecisions: ReadonlyMap<string, number>;
  /** Intent keys U5 reports as has-cost. */
  readonly withCost: ReadonlySet<string>;
}

/** BR55.2: the automatic choice over the snapshot's intents (basis auto, or none). */
export function chooseAuto(snapshot: Snapshot, inputs: AutoInputs): FeaturedTargets {
  const activity = lastActivityByIntent(snapshot);
  let best: Candidate | null = null;
  for (const intent of snapshot.intents) {
    const candidate: Candidate = {
      intentKey: intent.intentKey,
      projectKey: intent.projectKey,
      score:
        (inputs.humanDecisions.get(intent.intentKey) ?? 0) +
        (inputs.withCost.has(intent.intentKey) ? COST_SCORE : 0),
      lastActivity: activity.get(intent.intentKey) ?? null,
    };
    if (best === null || compareCandidates(candidate, best) < 0) best = candidate;
  }
  if (best === null) return targetsOf(snapshot, null, null, 'none');
  return targetsOf(snapshot, best.projectKey, best.intentKey, 'auto');
}
