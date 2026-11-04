// C4 people, mapping table and organization assignment shapes (contract-summary.md C4), with
// the additions of the U3 functional design (functional-spec.md section 4, "added to C4").
import type { GitLookupReason } from './records.ts';

export type AttributionBasis = 'mapping' | 'git' | 'unresolved';
/** Added by U3: a person of the mapping table, or one made from a Git commit author. */
export type PersonOrigin = 'mapping' | 'git';

/** "p-" + 12 hex digits (entities.md Person). */
export const PERSON_ID_PATTERN = /^p-[0-9a-f]{12}$/;
/** Prefix of the id of a person made from a Git author ('git:' + lower-case e-mail). */
export const GIT_PERSON_PREFIX = 'git:';

export const MAX_DISPLAY_NAME_LENGTH = 100;
export const MAX_EMAIL_LENGTH = 320;
export const MAX_CLONE_ID_LENGTH = 200;
export const MAX_ORG_NAME_LENGTH = 100;
/** NFR1.32 / NFR2.16: request body limit of PUT /people/mapping. */
export const MAX_MAPPING_BYTES = 2 * 1024 * 1024;
/** NFR2.16: request body limit of the other U3 PUT routes. */
export const MAX_SMALL_BODY_BYTES = 64 * 1024;
/** NFR1.33: people and unresolved clones are paged by 50. */
export const PEOPLE_PAGE_SIZE = 50;

export interface Person {
  readonly personId: string;
  readonly displayName: string;
  /** Lower case; one e-mail belongs to one person only (BR18.6). */
  readonly emails: readonly string[];
  /** Added by U3. */
  readonly origin: PersonOrigin;
}

/** A person of the /people list with the number of clones linked to them (added by U3). */
export interface PersonSummary extends Person {
  readonly cloneCount: number;
}

/** A person as saved in the mapping table (origin is always mapping). */
export interface MappingPerson {
  readonly personId: string;
  readonly displayName: string;
  readonly emails: readonly string[];
}

export interface CloneLink {
  readonly cloneId: string;
  readonly personId: string;
}

export interface BotOverride {
  readonly email: string;
  readonly isBot: boolean;
}

export interface PeopleMapping {
  readonly people: readonly MappingPerson[];
  readonly cloneLinks: readonly CloneLink[];
  readonly botOverrides: readonly BotOverride[];
  /** Added by U3: changes at every save; null before the first save (BR18.6). */
  readonly updatedAt: string | null;
}

/** PUT /people/mapping request (added by U3, BR18.6). */
export interface SaveMappingRequest {
  readonly mapping: Omit<PeopleMapping, 'updatedAt'>;
  /** updatedAt of the mapping table the screen received (null before the first save). */
  readonly baseUpdatedAt: string | null;
}

export interface GitAuthorCount {
  readonly name: string;
  readonly email: string;
  /** Audit files of the clone this author committed first. */
  readonly files: number;
}

export interface CloneAttribution {
  /** Added by U3. */
  readonly projectKey: string;
  /** Added by U3: the project's display name (for the people screen). */
  readonly projectName: string;
  /** The audit file name without .md (C14). */
  readonly cloneId: string;
  readonly personId: string | null;
  /** Added by U3. */
  readonly displayName: string | null;
  readonly basis: AttributionBasis;
  readonly isBot: boolean;
  /** Why this result (Korean sentence, BR18.5). */
  readonly evidence: string;
  /** Added by U3: first-commit authors found for the clone's audit files. */
  readonly gitAuthors: readonly GitAuthorCount[];
  /** Added by U3: when no author is known, the most frequent reason (BR18.5). */
  readonly unknownReason: GitLookupReason | null;
}

/** Added by U3 (BR18.7): people that may be the same person. */
export interface MergeSuggestion {
  readonly normalizedName: string;
  readonly personIds: readonly string[];
}

/** GET /people data (C4 plus attributions and mergeSuggestions, added by U3). */
export interface PeopleView {
  /** The requested page of people (50 per page). */
  readonly people: readonly PersonSummary[];
  /** The requested page of unresolved clones (50 per page). */
  readonly unresolvedClones: readonly CloneAttribution[];
  readonly attributions: readonly CloneAttribution[];
  readonly mergeSuggestions: readonly MergeSuggestion[];
}

/** Extra meta fields of GET /people (NFR6.31, NFR6.25, NFR1.33). */
export interface PeopleMetaExtra {
  readonly unresolvedClones: number;
  readonly unresolvedBots: number;
  readonly demoMappingBroken: boolean;
  readonly peoplePage: { readonly page: number; readonly pageSize: number; readonly total: number };
  readonly unresolvedPage: {
    readonly page: number;
    readonly pageSize: number;
    readonly total: number;
  };
}

export interface OrgAssignment {
  readonly projectKey: string;
  readonly orgKey: string;
  /** Added by U3: the organization name saved with the assignment (BR16.3). */
  readonly orgName: string;
  readonly assignedAt: string;
  /** Added by U3: false when the project is not in the current snapshot (BR16.5). */
  readonly inSnapshot: boolean;
}

/** PUT /org-assignments request (U3 BR16.3): orgKey or orgName; orgKey wins. */
export interface OrgAssignmentRequest {
  readonly projectKey: string;
  readonly orgKey?: string;
  readonly orgName?: string;
}

/** details.reason of a U3 409 answer. */
export type ConflictReason = 'mode-switching' | 'stale-mapping';

/** details.fields[].reason values of U3 400 answers (fixed words, never the bad value). */
export type FieldReasonCode =
  | 'required'
  | 'type'
  | 'format'
  | 'length'
  | 'duplicate'
  | 'unknown-person'
  | 'unknown-org'
  | 'empty'
  | 'after-to'
  | 'contains-token';

/** NFR9.8: fields every item of a C4 answer carries. */
export const PEOPLE_REQUIRED_FIELDS = {
  PersonSummary: ['personId', 'displayName', 'emails', 'origin', 'cloneCount'],
  CloneAttribution: [
    'projectKey',
    'cloneId',
    'personId',
    'displayName',
    'basis',
    'isBot',
    'evidence',
    'gitAuthors',
    'unknownReason',
  ],
  MergeSuggestion: ['normalizedName', 'personIds'],
  PeopleMapping: ['people', 'cloneLinks', 'botOverrides', 'updatedAt'],
  OrgAssignment: ['projectKey', 'orgKey', 'orgName', 'assignedAt', 'inSnapshot'],
  PeopleView: ['people', 'unresolvedClones', 'attributions', 'mergeSuggestions'],
} as const satisfies {
  PersonSummary: readonly (keyof PersonSummary)[];
  CloneAttribution: readonly (keyof CloneAttribution)[];
  MergeSuggestion: readonly (keyof MergeSuggestion)[];
  PeopleMapping: readonly (keyof PeopleMapping)[];
  OrgAssignment: readonly (keyof OrgAssignment)[];
  PeopleView: readonly (keyof PeopleView)[];
};
