// C11 DirectoryQuery: the only door other units (U4, U5, U6, U8) use to ask about the
// hierarchy and people (BR25.1; ESLint keeps every other U3 file out of their reach).
// Results follow the current snapshot and the current mode's mapping table. Keys have the
// C2 shapes (projectKey, spaceKey = projectKey/name, intentKey = spaceKey/folder name).
import type { AttributionBasis, IntentSummary, Person } from '../../shared/contracts/index.ts';
import type { U3Cache } from './cache.ts';
import { filterIntents } from './directory/query.ts';
import { cloneKey } from './people/resolve.ts';

export interface IntentContext {
  readonly intentKey: string;
  readonly spaceKey: string;
  readonly projectKey: string;
  readonly orgKey: string;
}

export interface IntentListFilter {
  readonly orgKey?: string;
  readonly projectKey?: string;
  readonly spaceKey?: string;
  /** YYYY-MM-DD, inclusive (local start date, NFR8.3). */
  readonly from?: string;
  readonly to?: string;
}

export interface CloneResolution {
  readonly personId: string | null;
  /** Added to C11 by U3. */
  readonly displayName: string | null;
  readonly basis: AttributionBasis;
  readonly isBot: boolean;
}

/**
 * Added to C11 by U4 (NFR6.35): the cache key and a synchronous resolver taken from one and the
 * same U3 people state (snapshot + mapping mirror + resolution). A caller that builds from
 * `resolve` without awaiting in between can store the result under (snapshotId,
 * mappingVersion) and never mix an old key with new names.
 */
export interface PeopleView {
  readonly snapshotId: string;
  readonly mappingVersion: number;
  resolve(projectKey: string, cloneId: string): CloneResolution;
}

/** Added to C11 by U6: where a project's workspace was read from (demo-* sources are 'demo'). */
export type ProjectSourceKind = 'local' | 'git-hosting' | 'demo';

/**
 * Added to C11 by U6 (BR46.0, W27): every project of the current snapshot - those without
 * intents too - with its U3 name, its organization (assignments applied, display name with
 * the BR16.6 suffix) and the sources it was read from.
 */
export interface ProjectListing {
  readonly projectKey: string;
  readonly label: string;
  readonly orgKey: string;
  readonly orgName: string;
  readonly sources: readonly { readonly sourceId: string; readonly kind: ProjectSourceKind }[];
}

export interface DirectoryQuery {
  intentContext(intentKey: string): Promise<IntentContext | null>;
  listIntents(filter?: IntentListFilter): Promise<IntentSummary[]>;
  resolveClone(projectKey: string, cloneId: string): Promise<CloneResolution>;
  person(personId: string): Promise<Person | null>;
  peopleView(): Promise<PeopleView>;
  /** Added by U6: the projects of the current snapshot in U3's project order. */
  listProjects(): Promise<ProjectListing[]>;
}

/**
 * The project source kind of a workspace source. U15 (BR107.5): plugin folder sources are
 * never project sources (they never reach the directory), so only the workspace kinds map:
 * local and git-hosting as they are, the demo-* workspace kinds to 'demo'.
 */
const sourceKindOf = (kind: string): ProjectSourceKind =>
  kind === 'local' || kind === 'git-hosting' ? kind : 'demo';

const UNRESOLVED: CloneResolution = Object.freeze({
  personId: null,
  displayName: null,
  basis: 'unresolved',
  isBot: false,
});

type PeopleState = Awaited<ReturnType<U3Cache['people']>>;

/** BR18.1 lookup on one people state (synchronous). */
function resolveIn(state: PeopleState, projectKey: string, cloneId: string): CloneResolution {
  const { people, mapping } = state;
  const found = people.byClone.get(cloneKey(projectKey, cloneId));
  if (found) {
    return {
      personId: found.personId,
      displayName: found.displayName,
      basis: found.basis,
      isBot: found.isBot,
    };
  }
  // A clone not in the snapshot can still be linked in the mapping table (BR18.1 (1)).
  const link = mapping.mapping.cloneLinks.find((l) => l.cloneId === cloneId);
  const linked = link ? people.personById.get(link.personId) : undefined;
  if (!linked) return UNRESOLVED;
  return {
    personId: linked.personId,
    displayName: linked.displayName,
    basis: 'mapping',
    isBot: false,
  };
}

export function createDirectoryQuery(cache: U3Cache): DirectoryQuery {
  return {
    async intentContext(intentKey) {
      const { dir } = await cache.directory();
      const intent = dir.intentByKey.get(intentKey)?.detail;
      if (!intent) return null;
      return {
        intentKey: intent.intentKey,
        spaceKey: intent.spaceKey,
        projectKey: intent.projectKey,
        orgKey: intent.orgKey,
      };
    },
    async listIntents(filter = {}) {
      const { dir } = await cache.directory();
      return filterIntents(dir, filter).map((i) => i.summary);
    },
    async listProjects() {
      const { dir } = await cache.directory();
      return dir.projects.map((p) => ({
        projectKey: p.projectKey,
        label: p.name,
        orgKey: p.orgKey,
        orgName: p.orgName,
        sources: p.sources.map((s) => ({ sourceId: s.sourceId, kind: sourceKindOf(s.kind) })),
      }));
    },
    async resolveClone(projectKey, cloneId) {
      return resolveIn(await cache.people(), projectKey, cloneId);
    },
    async peopleView() {
      const state = await cache.people();
      // Memoised per clone: one people state never changes, so answers can be kept.
      const memo = new Map<string, CloneResolution>();
      return {
        snapshotId: state.snapshot.snapshotId,
        mappingVersion: state.mapping.version,
        resolve(projectKey, cloneId) {
          const key = cloneKey(projectKey, cloneId);
          let answer = memo.get(key);
          if (!answer) {
            answer = resolveIn(state, projectKey, cloneId);
            memo.set(key, answer);
          }
          return answer;
        },
      };
    },
    async person(personId) {
      const { people } = await cache.people();
      const found = people.personById.get(personId);
      if (!found) return null;
      return {
        personId: found.personId,
        displayName: found.displayName,
        emails: found.emails,
        origin: found.origin,
      };
    },
  };
}
