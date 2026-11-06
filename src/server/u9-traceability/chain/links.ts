// U9 links of the FR side (BR91.2-BR91.4) over one read of the records (C18).
//   BR91.2 a coverage line's status: OK -> the target split at commas (empty pieces dropped; OK
//          with none left is unknown "OK, target 없음"), N/A -> not-applicable, Deferred ->
//          deferred (detail = target), anything else -> unknown (detail = the value as written).
//   BR91.3 requirement -> story (user-stories) -> component (domain-design) and unit
//          (units-generation) as two side branches of the story; U{n} or a folder name finds
//          the unit folder (exactly one), otherwise unit-not-found.
//   BR91.4 story -> AC (from the units' functional-design and code-generation IDs, AC{a}.{b}.{c}
//          under US{a}.{b}, one row per unit) -> business rules (functional-design) and files
//          (code-generation); a BR row -> its files (code-generation). A missing file follows
//          BR91.1 (stage-state.ts), an existing file without the ID line is a break.
// The records are indexed once (stage -> unit -> id -> lines), so each link is a map lookup
// (NFR1.37).
import type {
  StageChecklistItem,
  TraceFileKind,
  TraceNodeKind,
  TraceNodeStatus,
} from '../../../shared/contracts/index.ts';
import type { IntentTraceRecords, TraceCoverageLine } from '../../record-reader/index.ts';
import { child, type DraftNode } from './merge.ts';
import { missingStatus, stageState } from './stage-state.ts';

export const NO_TARGET_DETAIL = 'OK, target 없음';
/** Stages of the two side branches; a skipped one never makes a requirement "cannot judge". */
export const SIDE_BRANCH_STAGES: ReadonlySet<string> = new Set([
  'domain-design',
  'units-generation',
]);
/** Stages whose coverage lines the chain reads (unknown values are counted for these only). */
export const CHAIN_STAGES: ReadonlySet<string> = new Set([
  'user-stories',
  'domain-design',
  'units-generation',
  'functional-design',
  'nfr-requirements',
  'code-generation',
]);
const AC_ID = /^AC(\d+)\.(\d+)\.(\d+)$/;
const UNIT_SHORT = /^U(\d+)$/;

export interface AcPlace {
  readonly ac: string;
  readonly unit: string;
}

export interface RecordIndex {
  readonly checklist: readonly StageChecklistItem[] | null;
  readonly unitFolders: readonly string[];
  readonly requirementIds: readonly { id: string; kind: string; of: string | null }[];
  hasFile(stage: string, unit: string | null): boolean;
  lines(stage: string, unit: string | null, id: string): readonly TraceCoverageLine[];
  /** AC IDs of a unit's functional-design file (upstream and coverage). */
  fdAcs(unit: string): ReadonlySet<string>;
  /** AC rows by story id (US{a}.{b}), and the ACs whose name has no story. */
  readonly acsByStory: ReadonlyMap<string, readonly AcPlace[]>;
  readonly acsWithoutStory: readonly AcPlace[];
  readonly coverageLines: number;
}

const unitKey = (unit: string | null): string => unit ?? '';
const naturalCompare = new Intl.Collator('en', { numeric: true }).compare;

/** One pass over the records: the lookups every link uses. */
export function indexRecords(
  records: IntentTraceRecords,
  checklist: readonly StageChecklistItem[] | null,
): RecordIndex {
  const byStage = new Map<string, Map<string, Map<string, TraceCoverageLine[]>>>();
  const acIds = new Map<string, Set<string>>();
  const fdAcs = new Map<string, Set<string>>();
  let coverageLines = 0;
  let requirementIds: RecordIndex['requirementIds'] = [];
  for (const file of records.files) {
    const units = byStage.get(file.stage) ?? new Map<string, Map<string, TraceCoverageLine[]>>();
    byStage.set(file.stage, units);
    const ids = units.get(unitKey(file.unit)) ?? new Map<string, TraceCoverageLine[]>();
    units.set(unitKey(file.unit), ids);
    for (const line of file.coverage) {
      const list = ids.get(line.id);
      if (list) list.push(line);
      else ids.set(line.id, [line]);
    }
    coverageLines += file.coverage.length;
    if (
      file.stage === 'requirements-analysis' &&
      file.unit === null &&
      requirementIds.length === 0
    ) {
      requirementIds = file.ids;
    }
    if (
      file.unit !== null &&
      (file.stage === 'functional-design' || file.stage === 'code-generation')
    ) {
      const found = [...file.upstreamIds, ...file.coverage.map((c) => c.id)].filter((id) =>
        id.startsWith('AC'),
      );
      for (const ac of found) {
        const set = acIds.get(ac) ?? new Set<string>();
        set.add(file.unit);
        acIds.set(ac, set);
      }
      if (file.stage === 'functional-design') {
        const set = fdAcs.get(file.unit) ?? new Set<string>();
        for (const ac of found) set.add(ac);
        fdAcs.set(file.unit, set);
      }
    }
  }
  const acsByStory = new Map<string, AcPlace[]>();
  const acsWithoutStory: AcPlace[] = [];
  for (const ac of [...acIds.keys()].sort(naturalCompare)) {
    const units = [...acIds.get(ac)!].sort(naturalCompare);
    const match = AC_ID.exec(ac);
    for (const unit of units) {
      if (!match) {
        acsWithoutStory.push({ ac, unit });
        continue;
      }
      const story = `US${match[1]}.${match[2]}`;
      const list = acsByStory.get(story) ?? [];
      list.push({ ac, unit });
      acsByStory.set(story, list);
    }
  }
  const empty = new Set<string>();
  return {
    checklist,
    unitFolders: records.unitFolders,
    requirementIds,
    hasFile: (stage, unit) => byStage.get(stage)?.has(unitKey(unit)) ?? false,
    lines: (stage, unit, id) => byStage.get(stage)?.get(unitKey(unit))?.get(id) ?? [],
    fdAcs: (unit) => fdAcs.get(unit) ?? empty,
    acsByStory,
    acsWithoutStory,
    coverageLines,
  };
}

export interface LineLinks {
  readonly targets: string[];
  readonly markers: { status: TraceNodeStatus; detail: string }[];
}

/** BR91.2: the lines of one id (several lines of the same id are taken together). */
export function linkLines(lines: readonly TraceCoverageLine[]): LineLinks {
  const targets: string[] = [];
  const markers: LineLinks['markers'] = [];
  for (const line of lines) {
    const status = line.status.trim();
    if (status === 'OK') {
      const pieces = line.target
        .split(',')
        .map((p) => p.trim())
        .filter((p) => p !== '');
      if (pieces.length === 0) markers.push({ status: 'unknown', detail: NO_TARGET_DETAIL });
      for (const p of pieces) if (!targets.includes(p)) targets.push(p);
    } else if (status === 'N/A') {
      markers.push({ status: 'not-applicable', detail: line.target });
    } else if (status === 'Deferred') {
      markers.push({ status: 'deferred', detail: line.target });
    } else {
      markers.push({ status: 'unknown', detail: line.status });
    }
  }
  return { targets, markers };
}

/** True when a line's value has no known meaning (C15 unknownValueCount). */
export function isUnknownLine(line: TraceCoverageLine): boolean {
  const status = line.status.trim();
  if (status === 'N/A' || status === 'Deferred') return false;
  if (status !== 'OK') return true;
  return line.target.split(',').every((p) => p.trim() === '');
}

export const fileKindOf = (path: string): TraceFileKind =>
  path.startsWith('src/') ? 'code' : path.startsWith('tests/') ? 'test' : 'other';

/** The building state shared by the FR and NFR sides. */
export interface ChainContext {
  readonly index: RecordIndex;
  /** Distinct broken record links: (missing stage, ID, unit) (BR91.6). */
  readonly broken: Set<string>;
  /** Story ids that got a row somewhere (the rest of their ACs go to the group). */
  readonly storiesShown: Set<string>;
}

/** A marker row for a missing next record (BR91.1). */
export function addMissing(
  ctx: ChainContext,
  parent: DraftNode,
  stage: string,
  unit: string | null,
  parentId: string,
  kind: TraceNodeKind,
): void {
  const status = missingStatus(stageState(ctx.index.checklist, stage));
  if (status === 'broken') ctx.broken.add(`${stage}|${parentId}|${unit ?? ''}`);
  child(parent, kind, stage, unit, {
    own: status,
    statusDetail: stage,
    markerStage: stage,
    label: stage,
  });
}

/** A break: the next stage's file exists but has no line for the ID. */
export function addBroken(
  ctx: ChainContext,
  parent: DraftNode,
  stage: string,
  unit: string | null,
  parentId: string,
  kind: TraceNodeKind,
): void {
  ctx.broken.add(`${stage}|${parentId}|${unit ?? ''}`);
  child(parent, kind, stage, unit, {
    own: 'broken',
    statusDetail: stage,
    markerStage: stage,
    label: stage,
  });
}

/**
 * The next link of `parentId` in `stage`: its OK targets, with marker rows under `parent` for a
 * missing file (BR91.1), a missing line (break) and the N/A, Deferred and unknown lines.
 */
export function nextLink(
  ctx: ChainContext,
  parent: DraftNode,
  stage: string,
  unit: string | null,
  parentId: string,
  kind: TraceNodeKind,
  options: { missingMarker?: boolean } = {},
): string[] {
  if (!ctx.index.hasFile(stage, unit)) {
    if (options.missingMarker !== false) addMissing(ctx, parent, stage, unit, parentId, kind);
    return [];
  }
  const lines = ctx.index.lines(stage, unit, parentId);
  if (lines.length === 0) {
    addBroken(ctx, parent, stage, unit, parentId, kind);
    return [];
  }
  const link = linkLines(lines);
  for (const m of link.markers) {
    child(parent, kind, stage, unit, {
      own: m.status,
      statusDetail: m.detail,
      markerStage: stage,
      label: stage,
    });
  }
  return link.targets;
}

/** File rows of OK targets; true when one is a code or test file. */
export function addFiles(
  parent: DraftNode,
  paths: readonly string[],
  unit: string | null,
): boolean {
  let reach = false;
  for (const path of paths) {
    const fileKind = fileKindOf(path);
    child(parent, 'file', path, unit, { own: 'linked', fileKind, label: path });
    if (fileKind !== 'other') reach = true;
  }
  return reach;
}

/** BR91.4: one AC row of one unit, its BR rows and file rows. */
export function addAc(ctx: ChainContext, parent: DraftNode, place: AcPlace): DraftNode {
  const { ac, unit } = place;
  const node = child(parent, 'ac', ac, unit, { upstreamId: ac, unitName: unit });
  let reach = false;
  for (const br of nextLink(ctx, node, 'functional-design', unit, ac, 'br')) {
    const brNode = child(node, 'br', br, unit, { upstreamId: br, unitName: unit });
    if (addFiles(brNode, nextLink(ctx, brNode, 'code-generation', unit, br, 'file'), unit))
      reach = true;
  }
  if (addFiles(node, nextLink(ctx, node, 'code-generation', unit, ac, 'file'), unit)) reach = true;
  const cg = ctx.index.lines('code-generation', unit, ac);
  const cgNotApplicable = cg.length > 0 && cg.every((l) => l.status.trim() === 'N/A');
  node.ac = { id: ac, reach: reach || (node.ac?.reach ?? false), cgNotApplicable };
  return node;
}

/** U{n} or a folder name -> the one unit folder it names, else null (BR91.3). */
export function resolveUnit(fragment: string, unitFolders: readonly string[]): string | null {
  if (unitFolders.includes(fragment)) return fragment;
  const short = UNIT_SHORT.exec(fragment);
  if (!short) return null;
  const found = unitFolders.filter((f) => f.startsWith(`u${short[1]}-`));
  return found.length === 1 ? found[0]! : null;
}

/** BR91.3 + BR91.4: a story row's component and unit branches and its AC rows. */
export function addStory(ctx: ChainContext, parent: DraftNode, story: string): void {
  const node = child(parent, 'story', story, null, { upstreamId: story });
  ctx.storiesShown.add(story);
  for (const c of nextLink(ctx, node, 'domain-design', null, story, 'component')) {
    child(node, 'component', c, null, { own: 'linked', upstreamId: null });
  }
  const acs = ctx.index.acsByStory.get(story) ?? [];
  for (const fragment of nextLink(ctx, node, 'units-generation', null, story, 'unit')) {
    const folder = resolveUnit(fragment, ctx.index.unitFolders);
    if (folder === null) {
      ctx.broken.add(`units-generation|${fragment}|`);
      child(node, 'unit', fragment, null, {
        own: 'unit-not-found',
        statusDetail: fragment,
        upstreamId: fragment,
      });
      continue;
    }
    const unitNode = child(node, 'unit', folder, null, { upstreamId: fragment, unitName: folder });
    if (!ctx.index.hasFile('functional-design', folder)) {
      addMissing(ctx, unitNode, 'functional-design', folder, story, 'ac');
    } else {
      const inFd = ctx.index.fdAcs(folder);
      if (!acs.some((a) => inFd.has(a.ac)))
        addBroken(ctx, unitNode, 'functional-design', folder, story, 'ac');
    }
    if (unitNode.children.length === 0) {
      unitNode.own = 'linked';
      unitNode.status = 'linked';
    }
  }
  for (const place of acs) addAc(ctx, node, place);
}

/** The requirement's story links (BR91.3); `parent` is the sub FR row (or a top FR without subs). */
export function addRequirementLinks(
  ctx: ChainContext,
  parent: DraftNode,
  requirement: string,
): void {
  for (const story of nextLink(ctx, parent, 'user-stories', null, requirement, 'story')) {
    addStory(ctx, parent, story);
  }
}
