// Organization assignments (OrgDirectory; BR16.3-BR16.5, BR16.8, NFR3.3, NFR3.4, NFR6.23,
// NFR6.24, NFR6.26, NFR6.29).
// - One section per data mode: real -> org-assignments, demo -> org-assignments-demo, so
//   changes made in demo mode never reach the real data (BR16.8).
// - A mirror (value + version) per mode: filled once with readParsedSection, then replaced only
//   by the value updateSection saved, in the same synchronous step that raises the version.
//   A failed save leaves mirror and version unchanged (reliability-design.md NFR6.23).
// - Saving and removing are one updateSection each that change only that project's line, so
//   assignments of different projects sent at the same time both stay (NFR6.26).
import {
  ADMIN_ORG_PREFIX,
  MAX_ORG_NAME_LENGTH,
  UNASSIGNED_ORG_KEY,
  type DataMode,
  type FieldReasonCode,
  type OrgSummary,
} from '../../../shared/contracts/index.ts';
import { HttpError } from '../../http/errors.ts';
import type { U3Logger, U3Settings } from '../settings-port.ts';
import { hasControlChar, slugOf } from './text.ts';

export interface StoredAssignment {
  readonly projectKey: string;
  readonly orgKey: string;
  readonly orgName: string;
  /** UTC ISO 8601. */
  readonly assignedAt: string;
}

export interface AssignmentsSection {
  readonly assignments: readonly StoredAssignment[];
}

export const ASSIGNMENT_SECTIONS: Readonly<Record<DataMode, string>> = {
  real: 'org-assignments',
  demo: 'org-assignments-demo',
};

const EMPTY: AssignmentsSection = { assignments: [] };
const MAX_KEY = 4096;

const isText = (v: unknown, max: number): v is string =>
  typeof v === 'string' && v !== '' && v.length <= max;

/** C16 org-assignments.json; any malformed line makes the whole file broken (BR6.4). */
export function parseAssignments(raw: Record<string, unknown>): AssignmentsSection | null {
  if (raw.assignments === undefined) return EMPTY;
  if (!Array.isArray(raw.assignments)) return null;
  const byProject = new Map<string, StoredAssignment>();
  for (const item of raw.assignments as unknown[]) {
    if (typeof item !== 'object' || item === null) return null;
    const a = item as Record<string, unknown>;
    if (!isText(a.projectKey, MAX_KEY) || !isText(a.orgKey, MAX_KEY)) return null;
    if (!isText(a.orgName, 1000) || !isText(a.assignedAt, 64)) return null;
    byProject.set(a.projectKey, {
      projectKey: a.projectKey,
      orgKey: a.orgKey,
      orgName: a.orgName,
      assignedAt: a.assignedAt,
    });
  }
  return { assignments: [...byProject.values()] };
}

export interface AssignmentMirror {
  readonly assignments: readonly StoredAssignment[];
  readonly byProject: ReadonlyMap<string, StoredAssignment>;
  /** Goes up by one after every successful save of this mode. */
  readonly version: number;
}

function mirrorOf(assignments: readonly StoredAssignment[], version: number): AssignmentMirror {
  const frozen = Object.freeze(assignments.map((a) => Object.freeze({ ...a })));
  return Object.freeze({
    assignments: frozen,
    byProject: new Map(frozen.map((a) => [a.projectKey, a])),
    version,
  });
}

export interface AssignmentRequest {
  readonly projectKey: string;
  readonly orgKey?: string | undefined;
  readonly orgName?: string | undefined;
}

export type AssignmentCheck =
  | { readonly ok: true; readonly orgKey: string; readonly orgName: string }
  | { readonly ok: false; readonly field: 'orgKey' | 'orgName'; readonly reason: FieldReasonCode };

/** The name saved with the earliest assignment of an organization key, if any. */
function firstNameOf(stored: readonly StoredAssignment[], orgKey: string): string | null {
  let first: StoredAssignment | null = null;
  for (const a of stored) {
    if (a.orgKey === orgKey && (first === null || a.assignedAt < first.assignedAt)) first = a;
  }
  return first?.orgName ?? null;
}

/**
 * BR16.3: (a) an orgKey of an existing organization (automatic or administrator) wins and
 * orgName is ignored; the saved name is that organization's name. (b) Otherwise orgName
 * (trimmed, 1-100 characters, no control characters) names the administrator organization
 * 'admin/<slug>'; when that slug exists, its first saved name is kept. Automatic organizations
 * with the same name are never merged. 'unassigned' is never accepted.
 */
export function validateAssignment(
  request: AssignmentRequest,
  orgs: readonly OrgSummary[],
  stored: readonly StoredAssignment[],
): AssignmentCheck {
  if (request.orgKey !== undefined && request.orgKey !== '') {
    const org = orgs.find((o) => o.orgKey === request.orgKey && o.kind !== 'unassigned');
    if (!org || org.orgKey === UNASSIGNED_ORG_KEY) {
      return { ok: false, field: 'orgKey', reason: 'unknown-org' };
    }
    return { ok: true, orgKey: org.orgKey, orgName: org.name };
  }
  if (request.orgName === undefined) return { ok: false, field: 'orgKey', reason: 'required' };
  const name = request.orgName.trim();
  if (name === '' || name.length > MAX_ORG_NAME_LENGTH) {
    return { ok: false, field: 'orgName', reason: 'length' };
  }
  if (hasControlChar(name)) return { ok: false, field: 'orgName', reason: 'format' };
  const orgKey = `${ADMIN_ORG_PREFIX}${slugOf(name)}`;
  return { ok: true, orgKey, orgName: firstNameOf(stored, orgKey) ?? name };
}

export interface AssignmentStoreOptions {
  readonly settings: U3Settings;
  readonly logger: U3Logger;
  readonly now?: () => Date;
}

export class AssignmentStore {
  private readonly mirrors = new Map<DataMode, AssignmentMirror>();
  private readonly loading = new Map<DataMode, Promise<void>>();
  private readonly settings: U3Settings;
  private readonly logger: U3Logger;
  private readonly now: () => Date;

  constructor(options: AssignmentStoreOptions) {
    this.settings = options.settings;
    this.logger = options.logger;
    this.now = options.now ?? (() => new Date());
  }

  /** Fills the mode's mirror on first use (a broken file is recovered by U2, NFR6.24). */
  ensure(mode: DataMode): Promise<void> {
    if (this.mirrors.has(mode)) return Promise.resolve();
    let pending = this.loading.get(mode);
    if (!pending) {
      pending = this.settings
        .readParsedSection(ASSIGNMENT_SECTIONS[mode], parseAssignments, EMPTY)
        .then((section) => {
          if (!this.mirrors.has(mode)) this.mirrors.set(mode, mirrorOf(section.assignments, 0));
        })
        .finally(() => this.loading.delete(mode));
      this.loading.set(mode, pending);
    }
    return pending;
  }

  /** The mode's mirror, read synchronously; undefined until ensure(mode) has finished. */
  peek(mode: DataMode): AssignmentMirror | undefined {
    return this.mirrors.get(mode);
  }

  /** Saves one project's assignment; `check` runs on the latest saved list (BR16.3). */
  async assign(
    mode: DataMode,
    request: AssignmentRequest,
    orgs: readonly OrgSummary[],
  ): Promise<StoredAssignment> {
    await this.ensure(mode);
    let saved: StoredAssignment | undefined;
    const next = await this.settings.updateSection(
      ASSIGNMENT_SECTIONS[mode],
      parseAssignments,
      EMPTY,
      (current) => {
        const checked = validateAssignment(request, orgs, current.assignments);
        if (!checked.ok) {
          throw new HttpError(400, 'INVALID_INPUT', {
            fields: [{ field: checked.field, reason: checked.reason }],
          });
        }
        saved = {
          projectKey: request.projectKey,
          orgKey: checked.orgKey,
          orgName: checked.orgName,
          assignedAt: this.now().toISOString(),
        };
        const others = current.assignments.filter((a) => a.projectKey !== request.projectKey);
        return { assignments: [...others, saved] };
      },
    );
    this.commit(mode, next.assignments);
    this.logger.info(
      { event: 'org-assignment-saved', mode, assignments: next.assignments.length },
      'organization assignment saved',
    );
    return saved!;
  }

  /** BR16.4: removes one project's assignment; 404 when there is none. */
  async remove(mode: DataMode, projectKey: string): Promise<void> {
    await this.ensure(mode);
    const next = await this.settings.updateSection(
      ASSIGNMENT_SECTIONS[mode],
      parseAssignments,
      EMPTY,
      (current) => {
        if (!current.assignments.some((a) => a.projectKey === projectKey)) {
          throw new HttpError(404, 'NOT_FOUND');
        }
        return { assignments: current.assignments.filter((a) => a.projectKey !== projectKey) };
      },
    );
    this.commit(mode, next.assignments);
    this.logger.info(
      { event: 'org-assignment-removed', mode, assignments: next.assignments.length },
      'organization assignment removed',
    );
  }

  /** The saved value becomes the mirror and the version goes up in one synchronous step. */
  private commit(mode: DataMode, assignments: readonly StoredAssignment[]): void {
    const version = (this.mirrors.get(mode)?.version ?? 0) + 1;
    this.mirrors.set(mode, mirrorOf(assignments, version));
  }
}
