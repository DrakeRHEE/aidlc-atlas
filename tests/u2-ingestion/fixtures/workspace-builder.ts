// Small AI-DLC workspaces with audit logs, built as real files in temporary folders.
// Reuses the U1 builders for intents.json and state files; adds the 2.x audit log format
// ('## <title>' + '**Field**: value' lines + '---').
import { join } from 'node:path';
import {
  addSpace,
  makeTmpDir,
  makeWorkspace,
  removeDir,
  stateFile,
  writeFiles,
} from '../../u1-walking-skeleton/server/helpers/workspace.ts';

export { addSpace, makeTmpDir, makeWorkspace, removeDir, stateFile, writeFiles };

export interface EntrySpec {
  readonly title?: string;
  readonly timestamp?: string | null;
  readonly event?: string | null;
  readonly stage?: string | null;
  readonly fields?: Readonly<Record<string, string>>;
  /** Leave the closing '---' off (an entry still being written). */
  readonly unterminated?: boolean;
}

const TITLES: Readonly<Record<string, string>> = {
  WORKFLOW_STARTED: 'Workflow Start',
  STAGE_STARTED: 'Stage Start',
  STAGE_COMPLETED: 'Stage Completion',
  QUESTION_REPLIED: 'Question Replied',
  QUESTION_ANSWERED: 'Question Answered',
  GATE_APPROVED: 'Gate Approved',
  GATE_REJECTED: 'Gate Rejected',
  HUMAN_TURN: 'Human Turn',
};

/** One audit entry in the real 2.x layout. */
export function auditEntry(spec: EntrySpec = {}): string {
  const event = spec.event === undefined ? 'STAGE_STARTED' : spec.event;
  const lines = [`## ${spec.title ?? (event ? (TITLES[event] ?? event) : 'Entry')}`];
  const timestamp = spec.timestamp === undefined ? '2026-10-01T00:00:00Z' : spec.timestamp;
  if (timestamp !== null) lines.push(`**Timestamp**: ${timestamp}`);
  if (event !== null) lines.push(`**Event**: ${event}`);
  const stage = spec.stage === undefined ? 'requirements-analysis' : spec.stage;
  if (stage !== null) lines.push(`**Stage**: ${stage}`);
  for (const [name, value] of Object.entries(spec.fields ?? {}))
    lines.push(`**${name}**: ${value}`);
  lines.push('');
  if (!spec.unterminated) lines.push('---', '', '');
  return lines.join('\n');
}

export const AUDIT_HEADER = '# AI-DLC Audit Log\n\n';

export function auditFile(entries: readonly EntrySpec[]): string {
  return AUDIT_HEADER + entries.map(auditEntry).join('');
}

export interface IntentWithAudit {
  readonly space?: string;
  readonly slug: string;
  readonly dirName: string;
  readonly uuid?: string;
  /** Audit file name (without .md) -> its text. */
  readonly audit?: Readonly<Record<string, string>>;
  readonly extraFiles?: Readonly<Record<string, string>>;
}

/** A workspace with one space and the given intents (each with its audit files). */
export function buildWorkspace(
  parent: string,
  name: string,
  intents: readonly IntentWithAudit[],
  options: { marker?: string; harness?: readonly string[] } = {},
): string {
  const root = makeWorkspace(parent, name, options);
  const bySpace = new Map<string, IntentWithAudit[]>();
  for (const intent of intents) {
    const space = intent.space ?? 'default';
    bySpace.set(space, [...(bySpace.get(space) ?? []), intent]);
  }
  for (const [space, list] of bySpace) {
    addSpace(
      root,
      space,
      list.map((i) => ({
        slug: i.slug,
        dirName: i.dirName,
        ...(i.uuid !== undefined ? { uuid: i.uuid } : {}),
      })),
    );
    for (const intent of list) {
      const recordRel = join('aidlc', 'spaces', space, 'intents', intent.dirName);
      const files: Record<string, string> = {};
      for (const [cloneId, text] of Object.entries(intent.audit ?? {})) {
        files[join(recordRel, 'audit', `${cloneId}.md`)] = text;
      }
      for (const [rel, text] of Object.entries(intent.extraFiles ?? {})) {
        files[join(recordRel, rel)] = text;
      }
      writeFiles(root, files);
    }
  }
  return root;
}

export { makeTmpDir as makeTmpFolder };
export const auditRel = (dirName: string, cloneId: string, space = 'default'): string =>
  `aidlc/spaces/${space}/intents/${dirName}/audit/${cloneId}.md`;
export const cleanupDir = removeDir;
