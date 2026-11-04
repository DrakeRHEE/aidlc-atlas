// Design-limit snapshot for the U4 performance and memory tests (performance-requirements.md
// "설계 한계 규모"): U3's synthetic directory (2,000 intents) widened with audit entries -
// 20,000 in total, the largest intent holding 5,000 entries from 30 clones with 2,000 decision
// points. Fixed seed; built in memory only, never written to disk or committed. Every text is
// made up.
import type { AuditEntry, AuditFile } from '../../../src/shared/contracts/index.ts';
import type { IntentRecord, WorkspaceRecord } from '../../../src/server/record-reader/index.ts';
import type { Snapshot } from '../../../src/server/snapshot/index.ts';
import { snapshotOf } from '../../u3-hierarchy-people/fixtures/snapshot-builder.ts';
import { makeRandom, synthDirectory } from '../../u3-hierarchy-people/fixtures/synth-directory.ts';

export const TIMELINE_SCALE = {
  totalEntries: 20_000,
  largestEntries: 5_000,
  largestClones: 30,
  largestPoints: 2_000,
} as const;

const STAGES = [
  'intent-capture',
  'scope-definition',
  'requirements-analysis',
  'user-stories',
  'domain-design',
  'units-generation',
];
const MINUTE = 60_000;
const pad = (n: number, width: number): string => String(n).padStart(width, '0');
const iso = (ms: number): string => new Date(ms).toISOString();

const filler = (random: () => number, words: number): string =>
  Array.from({ length: words }, () => `synthword${Math.floor(random() * 500)}`).join(' ');

interface Writer {
  readonly cloneId: string;
  readonly prefix: string;
  seq: number;
  time: number;
  readonly out: AuditEntry[];
}

function add(w: Writer, event: string, stage: string | null, fields: Record<string, string>) {
  w.seq += 1;
  w.time += MINUTE * 3;
  w.out.push({
    recordId: `${w.prefix}#${w.seq}`,
    cloneId: w.cloneId,
    stage,
    timestamp: iso(w.time),
    event,
    fields: { Timestamp: iso(w.time), Event: event, ...(stage ? { Stage: stage } : {}), ...fields },
    line: w.seq * 8,
  });
}

/** One stage of ten entries with four decision points (a, a, RV, A). */
function stageCycle(w: Writer, stage: string, random: () => number): void {
  add(w, 'STAGE_STARTED', stage, { Agent: 'aidlc-synth-agent' });
  for (let q = 0; q < 2; q += 1) {
    const question = `Synth question ${q} ${filler(random, 12)}`;
    add(w, 'DECISION_RECORDED', stage, { Decision: question, Options: 'A,B,C' });
    add(w, 'QUESTION_REPLIED', null, {
      Question: question,
      Reply: `Synth answer ${filler(random, 30)}`,
      Options: '["A","B","C"]',
    });
    add(w, 'QUESTION_ANSWERED', stage, { Details: 'A' });
  }
  add(w, 'REVIEW_COMPLETED', stage, {
    Reviewer: 'aidlc-synth-reviewer',
    Iteration: '1',
    Verdict: 'READY',
  });
  add(w, 'STAGE_AWAITING_APPROVAL', stage, {});
  // Ten entries per stage: the approval closes the cycle.
  add(w, 'GATE_APPROVED', stage, { 'User Input': 'Approve', 'Person Reply': 'Approve' });
}

function writerFor(intent: IntentRecord, sourceId: string, cloneId: string, start: number) {
  const prefix = `${sourceId}:aidlc/spaces/s/intents/${intent.dirName}/audit/${cloneId}.md`;
  return { cloneId, prefix, seq: 0, time: start, out: [] as AuditEntry[] };
}

export interface SynthTimeline {
  readonly snapshot: Snapshot;
  readonly workspaces: readonly WorkspaceRecord[];
  readonly largestIntentKey: string;
  readonly largestProjectKey: string;
  readonly totalEntries: number;
}

export function synthTimeline(seed = 20261104): SynthTimeline {
  const random = makeRandom(seed);
  const base = synthDirectory();
  let total = 0;
  let largest: { intentKey: string; projectKey: string } | null = null;
  const workspaces = base.workspaces.map((ws, p): WorkspaceRecord => {
    const projectKey = base.snapshot.workspaces[p]?.projectKey ?? '';
    return {
      ...ws,
      spaces: ws.spaces.map((space, s) => ({
        ...space,
        intents: space.intents.map((intent, i): IntentRecord => {
          const start = Date.parse(intent.startedAt ?? '2026-01-01T00:00:00.000Z');
          if (p === 0 && s === 0 && i === 0) {
            largest = { intentKey: `${projectKey}/${space.name}/${intent.dirName}`, projectKey };
            const files: AuditFile[] = [];
            const entries: AuditEntry[] = [];
            const { largestEntries, largestClones } = TIMELINE_SCALE;
            for (let c = 0; c < largestClones; c += 1) {
              // 5,000 = 30 x 166 + 20: the first 20 clones hold one entry more.
              const perClone =
                Math.floor(largestEntries / largestClones) +
                (c < largestEntries % largestClones ? 1 : 0);
              const cloneId = `big0${pad(c, 8)}-${pad(c, 12)}`;
              const w = writerFor(intent, ws.sourceId, cloneId, start + c * MINUTE);
              for (let k = 0; w.out.length + 10 <= perClone; k += 1) {
                stageCycle(w, STAGES[k % STAGES.length]!, random);
              }
              // The rest are answers (points), so the intent holds about 2,000 points.
              while (w.out.length < perClone) {
                add(w, 'QUESTION_REPLIED', null, {
                  Question: `Synth extra question ${filler(random, 10)}`,
                  Reply: `Synth extra answer ${filler(random, 20)}`,
                });
              }
              entries.push(...w.out);
              files.push({
                file: `aidlc/spaces/s/intents/${intent.dirName}/audit/${cloneId}.md`,
                cloneId,
                firstCommitAuthor: {
                  name: `Synth Person ${pad(c, 3)}`,
                  email: `person-${pad(c, 3)}@example.com`,
                },
              });
            }
            total += entries.length;
            entries.sort((a, b) =>
              a.timestamp < b.timestamp ? -1 : a.timestamp > b.timestamp ? 1 : 0,
            );
            return { ...intent, auditEntries: entries, auditFiles: files };
          }
          // The other 1,999 intents share the remaining 15,000 entries (7 or 8 each).
          const cloneId = intent.auditFiles?.[0]?.cloneId ?? `${pad(p, 4)}${pad(i, 4)}-x`;
          const w = writerFor(intent, ws.sourceId, cloneId, start);
          const want = (p * 30 + s * 10 + i) % 2 === 0 ? 8 : 7;
          stageCycle(w, STAGES[(p + i) % STAGES.length]!, random);
          const entries = w.out.slice(0, want);
          total += entries.length;
          return { ...intent, auditEntries: entries };
        }),
      })),
    };
  });
  const found = largest as { intentKey: string; projectKey: string } | null;
  if (!found) throw new Error('synth timeline: no largest intent');
  return {
    snapshot: snapshotOf(workspaces, { snapshotId: `synth-timeline-${seed}` }),
    workspaces,
    largestIntentKey: found.intentKey,
    largestProjectKey: found.projectKey,
    totalEntries: total,
  };
}
