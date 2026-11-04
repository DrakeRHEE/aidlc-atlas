// Synthetic cost records, made in code with a fixed seed and never written to the repository
// (unit-test-instructions.md, scalability-requirements.md NFR1.49). `designLimitWorld` is the
// design-limit scale: 2,000 intents, about 20,000 audit entries, 4,000 STAGE_COMPLETED entries
// with Cost USD, and one intent with 30 clones. `randomWorld` gives the small random worlds of
// the property test. Entries have the C9 AuditEntry shape the record reader produces.
import type { AuditEntry, IntentSummary } from '../../../src/shared/contracts/index.ts';
import type { IntentRecord } from '../../../src/server/record-reader/index.ts';
import type { Snapshot } from '../../../src/server/snapshot/index.ts';
import {
  intentRecord,
  snapshotOf,
  spaceRecord,
  workspace,
} from '../../u3-hierarchy-people/fixtures/snapshot-builder.ts';
import { summariesOf } from './cost-builder.ts';

/** mulberry32: a small seeded generator (no new dependency). */
export function seeded(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4_294_967_296;
  };
}

const MODELS = ['opus-5-5', 'sonnet-5-5', 'haiku-5-5', 'future-model-9'];
const AGENTS = ['main', 'aidlc-product-lead-agent', 'aidlc-architect-agent', 'aidlc-quality-agent'];
const STAGES = [
  'intent-capture',
  'requirements-analysis',
  'user-stories',
  'application-design',
  'units-generation',
  'functional-design',
  'code-generation',
  'build-and-test',
];

const pad = (n: number, width: number): string => String(n).padStart(width, '0');
const usd = (cents: number): string => `${Math.floor(cents / 100)}.${pad(cents % 100, 2)}`;

/** A clone id of the made-up form 12hex-12hex. */
const cloneOf = (i: number, c: number): string => `5e7700${pad(i, 6)}-0000${pad(c, 8)}`;

interface EntryMaker {
  readonly sourceId: string;
  readonly dirName: string;
  counters: Map<string, number>;
}

function entry(
  maker: EntryMaker,
  cloneId: string,
  event: string,
  stage: string,
  timestamp: string,
  fields: Record<string, string> = {},
): AuditEntry {
  const n = (maker.counters.get(cloneId) ?? 0) + 1;
  maker.counters.set(cloneId, n);
  return {
    recordId: `${maker.sourceId}:aidlc/spaces/default/intents/${maker.dirName}/audit/${cloneId}.md#${n}`,
    cloneId,
    stage,
    timestamp,
    event,
    fields: { Timestamp: timestamp, Event: event, Stage: stage, ...fields },
    line: n * 6,
  };
}

/** Cost fields of one completion, split over 1-2 models and agents (sometimes 'null'). */
function costFields(rand: () => number, cents: number): Record<string, string> {
  const unpriced = rand() < 0.05;
  const first = Math.floor(cents * (0.5 + rand() * 0.4));
  const second = cents - first;
  const [m1, m2] = [MODELS[Math.floor(rand() * 3)]!, MODELS[3]!];
  const agent = AGENTS[1 + Math.floor(rand() * 3)]!;
  return {
    'Tokens In': String(Math.floor(rand() * 500)),
    'Tokens Out': String(Math.floor(rand() * 60_000)),
    'Cache Read': String(Math.floor(rand() * 9_000_000)),
    'Cache Write': String(Math.floor(rand() * 300_000)),
    'Cost USD': usd(cents),
    'By Model': unpriced
      ? `${m1}=${usd(cents)}; ${m2}=null`
      : `${m1}=${usd(first)}; sonnet-5-5=${usd(second)}`,
    'By Agent': second > 0 ? `main=${usd(first)}; ${agent}=${usd(second)}` : `main=${usd(first)}`,
  };
}

function timeAt(rand: () => number): string {
  const ms = Date.parse('2026-01-01T00:00:00Z') + Math.floor(rand() * 300) * 86_400_000;
  // The reader writes UTC ISO 8601 with milliseconds (AuditEntry.timestamp).
  return new Date(ms + Math.floor(rand() * 86_400) * 1000).toISOString();
}

export interface SynthOptions {
  readonly seed?: number;
  readonly projects?: number;
  readonly spacesPerProject?: number;
  readonly intentsPerSpace?: number;
  /** Cost completions per ordinary intent. */
  readonly costPerIntent?: number;
  /** Extra plain entries per ordinary intent. */
  readonly plainPerIntent?: number;
  /** Intents (from the end) with no cost at all. */
  readonly noCostIntents?: number;
  /** Clones of the first intent (one cost completion each). */
  readonly bigClones?: number;
  /** Every entry is a priced STAGE_COMPLETED (memory worst case, NFR1.50). */
  readonly allCost?: boolean;
  readonly snapshotId?: string;
}

export interface SynthWorld {
  readonly snapshot: Snapshot;
  readonly intents: IntentSummary[];
  readonly entryCount: number;
  readonly costCount: number;
}

function intentEntries(
  rand: () => number,
  maker: EntryMaker,
  index: number,
  o: Required<Omit<SynthOptions, 'snapshotId' | 'seed'>> & { noCost: boolean; big: boolean },
): { entries: AuditEntry[]; costs: number } {
  const entries: AuditEntry[] = [];
  let costs = 0;
  if (o.big) {
    for (let c = 0; c < o.bigClones; c += 1) {
      const clone = cloneOf(index, c);
      const stage = STAGES[c % STAGES.length]!;
      const at = timeAt(rand);
      entries.push(entry(maker, clone, 'STAGE_STARTED', stage, at));
      entries.push(
        entry(
          maker,
          clone,
          'STAGE_COMPLETED',
          stage,
          at,
          costFields(rand, 1 + Math.floor(rand() * 2000)),
        ),
      );
      costs += 1;
    }
    return { entries, costs };
  }
  const clones = 1 + Math.floor(rand() * 3);
  const total = o.allCost ? o.costPerIntent + o.plainPerIntent : o.plainPerIntent;
  const priced = o.noCost ? 0 : o.allCost ? total : o.costPerIntent;
  for (let k = 0; k < (o.allCost ? 0 : total); k += 1) {
    const clone = cloneOf(index, Math.floor(rand() * clones));
    const kind = rand() < 0.5 ? 'STAGE_STARTED' : 'GATE_APPROVED';
    entries.push(
      entry(maker, clone, kind, STAGES[Math.floor(rand() * STAGES.length)]!, timeAt(rand)),
    );
  }
  for (let k = 0; k < priced; k += 1) {
    // Distinct (clone, stage) pairs: the stage index grows with k.
    const clone = cloneOf(index, k % clones);
    const stage = `${STAGES[k % STAGES.length]!}${k >= STAGES.length ? `-${k}` : ''}`;
    const cents = Math.floor(rand() * 2000);
    entries.push(
      entry(maker, clone, 'STAGE_COMPLETED', stage, timeAt(rand), costFields(rand, cents)),
    );
    costs += 1;
  }
  return { entries, costs };
}

/** A seeded synthetic world (sizes default to the design limit). */
export function synthWorld(options: SynthOptions = {}): SynthWorld {
  const o = {
    projects: options.projects ?? 20,
    spacesPerProject: options.spacesPerProject ?? 5,
    intentsPerSpace: options.intentsPerSpace ?? 20,
    costPerIntent: options.costPerIntent ?? 2,
    plainPerIntent: options.plainPerIntent ?? 8,
    noCostIntents: options.noCostIntents ?? 15,
    bigClones: options.bigClones ?? 30,
    allCost: options.allCost ?? false,
  };
  const rand = seeded(options.seed ?? 20261104);
  const total = o.projects * o.spacesPerProject * o.intentsPerSpace;
  let index = 0;
  let entryCount = 0;
  let costCount = 0;
  const workspaces = [];
  for (let p = 0; p < o.projects; p += 1) {
    const sourceId = `local-synth-${pad(p, 3)}`;
    const spaces = [];
    for (let s = 0; s < o.spacesPerProject; s += 1) {
      const records: IntentRecord[] = [];
      for (let i = 0; i < o.intentsPerSpace; i += 1) {
        const dirName = `2601${pad(index % 100, 2)}-synth-${pad(index, 5)}`;
        const maker: EntryMaker = { sourceId, dirName, counters: new Map() };
        const made = intentEntries(rand, maker, index, {
          ...o,
          noCost: index >= total - o.noCostIntents,
          big: index === 0 && o.bigClones > 0 && !o.allCost,
        });
        entryCount += made.entries.length;
        costCount += made.costs;
        made.entries.sort((a, b) =>
          a.timestamp < b.timestamp ? -1 : a.timestamp > b.timestamp ? 1 : 0,
        );
        records.push(
          intentRecord({
            slug: dirName.slice(7),
            dirName,
            status: rand() < 0.3 ? 'in-flight' : 'complete',
            startedAt:
              rand() < 0.1 ? null : `2026-${pad(1 + Math.floor(rand() * 9), 2)}-01T00:00:00.000Z`,
            auditEntries: made.entries,
          }),
        );
        index += 1;
      }
      spaces.push(spaceRecord(`team-${pad(s, 2)}`, records));
    }
    // A few projects without a harness folder (harness 'unknown') and one Kiro project.
    const harnessDirs = p % 7 === 3 ? [] : p % 7 === 5 ? ['.kiro'] : ['.claude'];
    workspaces.push({
      ...workspace({
        sourceId,
        remote: `https://github.com/demo-synth-${p % 4}/project-${pad(p, 3)}`,
        spaces,
      }),
      harnessDirs,
    });
  }
  const snapshot = snapshotOf(workspaces, {
    snapshotId: options.snapshotId ?? 'synth-1',
    dataMode: 'real',
  });
  return { snapshot, intents: summariesOf(snapshot), entryCount, costCount };
}

/** A small random world for the property test (seeded). */
export function randomWorld(seed: number): SynthWorld {
  const rand = seeded(seed * 7919 + 13);
  return synthWorld({
    seed,
    projects: 1 + Math.floor(rand() * 4),
    spacesPerProject: 1 + Math.floor(rand() * 3),
    intentsPerSpace: 1 + Math.floor(rand() * 4),
    costPerIntent: Math.floor(rand() * 4),
    plainPerIntent: Math.floor(rand() * 3),
    noCostIntents: Math.floor(rand() * 3),
    bigClones: rand() < 0.3 ? 1 + Math.floor(rand() * 5) : 0,
    snapshotId: `prop-${seed}`,
  });
}
