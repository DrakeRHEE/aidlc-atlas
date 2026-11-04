// Design-limit snapshot built in memory (performance-requirements.md "설계 한계 규모"):
// 200 projects, 600 teams, 2,000 intents, 2,000 clones, 4,000 audit files (first author 80%,
// bot 5%, none 15%), 500 people and 500 clone links. Fixed seed, nothing is written to disk
// or committed (cicd-pipeline.md item 4). All names and e-mails are made up (example.com).
import type {
  AuditFile,
  GitLookupReason,
  PeopleMapping,
} from '../../../src/shared/contracts/index.ts';
import type { IntentRecord, WorkspaceRecord } from '../../../src/server/record-reader/index.ts';
import type { Snapshot } from '../../../src/server/snapshot/index.ts';
import { intentRecord, snapshotOf, spaceRecord, workspaceRecord } from './snapshot-builder.ts';

export const SYNTH_SCALE = {
  projects: 200,
  spacesPerProject: 3,
  intentsPerProject: 10,
  filesPerClone: 2,
  authors: 600,
  people: 500,
  cloneLinks: 500,
  owners: 20,
} as const;

/** mulberry32: small deterministic PRNG (same as the demo audit generator). */
export function makeRandom(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const pad = (n: number, width: number): string => String(n).padStart(width, '0');
const STATUSES = ['in-flight', 'complete', 'archived', 'paused'];
const SCOPES = ['mvp', 'feature', 'bugfix', 'poc'];
const REASONS: GitLookupReason[] = ['no-git', 'shallow', 'not-committed', 'git-timeout'];

export const authorOf = (n: number) => ({
  name: `Synth Person ${pad(n, 3)}`,
  email: `person-${pad(n, 3)}@example.com`,
});
const BOT = { name: 'ci-bot[bot]', email: 'ci-bot@example.com' };

export interface SynthDirectory {
  readonly workspaces: readonly WorkspaceRecord[];
  readonly snapshot: Snapshot;
  readonly mapping: PeopleMapping;
  readonly cloneIds: readonly string[];
}

function remoteFor(p: number, random: () => number): { remote: string | null; repos?: string[] } {
  const owner = `owner-${pad(p % SYNTH_SCALE.owners, 2)}`;
  if (p % 10 === 9) return { remote: null };
  const remote = `https://github.com/${owner}/repo-${pad(p, 3)}`;
  if (p % 20 === 3) {
    // A repos.json bundle; one in two mixes two organizations.
    const other = random() < 0.5 ? owner : `owner-${pad((p + 1) % SYNTH_SCALE.owners, 2)}`;
    return { remote, repos: [remote, `https://github.com/${other}/repo-${pad(p, 3)}-api`] };
  }
  return { remote };
}

function filesFor(cloneId: string, random: () => number): AuditFile[] {
  const files: AuditFile[] = [];
  for (let f = 0; f < SYNTH_SCALE.filesPerClone; f += 1) {
    const roll = random();
    const file = `aidlc/spaces/s/intents/i/audit/${cloneId}.md#${f}`;
    if (roll < 0.8) {
      const author = authorOf(Math.floor(random() * SYNTH_SCALE.authors));
      files.push({ file, cloneId, firstCommitAuthor: author });
    } else if (roll < 0.85) {
      files.push({ file, cloneId, firstCommitAuthor: BOT });
    } else {
      const reason = REASONS[Math.floor(random() * REASONS.length)] ?? 'no-git';
      files.push({ file, cloneId, firstCommitAuthor: null, authorUnknownReason: reason });
    }
  }
  return files;
}

export function synthDirectory(seed = 20261103): SynthDirectory {
  const random = makeRandom(seed);
  const workspaces: WorkspaceRecord[] = [];
  const cloneIds: string[] = [];
  for (let p = 0; p < SYNTH_SCALE.projects; p += 1) {
    const spaces = Array.from({ length: SYNTH_SCALE.spacesPerProject }, (_, s) => ({
      name: `team-${s}`,
      intents: [] as IntentRecord[],
    }));
    for (let i = 0; i < SYNTH_SCALE.intentsPerProject; i += 1) {
      const cloneId = `${pad(p, 4)}${pad(i, 4)}abcd-${pad(p * 100 + i, 12)}`;
      cloneIds.push(cloneId);
      const day = 1 + Math.floor(random() * 28);
      const month = 1 + Math.floor(random() * 10);
      spaces[i % SYNTH_SCALE.spacesPerProject]!.intents.push(
        intentRecord({
          slug: `synth-${pad(p, 3)}-${pad(i, 2)}`,
          dirName: `26${pad(month, 2)}${pad(day, 2)}-synth-${pad(p, 3)}-${pad(i, 2)}`,
          status: STATUSES[Math.floor(random() * STATUSES.length)] ?? 'in-flight',
          scope: SCOPES[Math.floor(random() * SCOPES.length)] ?? 'mvp',
          startedAt: `2026-${pad(month, 2)}-${pad(day, 2)}T${pad(Math.floor(random() * 24), 2)}:00:00.000Z`,
          auditFiles: filesFor(cloneId, random),
        }),
      );
    }
    const { remote, repos } = remoteFor(p, random);
    workspaces.push(
      workspaceRecord({
        sourceId: `local-${pad(p, 12)}`,
        rootPath: `/synth/project-${pad(p, 3)}`,
        realRootPath: `/synth/project-${pad(p, 3)}`,
        folderName: `project-${pad(p, 3)}`,
        remote,
        remoteSource: remote ? 'marker' : 'none',
        ...(repos ? { repositories: repos } : {}),
        spaces: spaces.map((s) => spaceRecord(s.name, s.intents)),
      }),
    );
  }
  const people = Array.from({ length: SYNTH_SCALE.people }, (_, n) => ({
    personId: `p-${pad(n, 12)}`,
    displayName: authorOf(n).name,
    emails: [authorOf(n).email],
  }));
  const cloneLinks = cloneIds
    .filter((_, i) => i % 4 === 0)
    .slice(0, SYNTH_SCALE.cloneLinks)
    .map((cloneId, i) => ({ cloneId, personId: `p-${pad(i % SYNTH_SCALE.people, 12)}` }));
  const mapping: PeopleMapping = { people, cloneLinks, botOverrides: [], updatedAt: null };
  return {
    workspaces,
    snapshot: snapshotOf(workspaces, { snapshotId: `synth-${seed}` }),
    mapping,
    cloneIds,
  };
}
