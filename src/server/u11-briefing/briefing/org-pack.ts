// U44 organization fact layers (functional-design rules.md BR442.1-BR442.5, BR442.7; nfr-design
// performance-design.md PD-3, security-design.md SD-2, logical-components.md LC-7). Pure: no
// clock, no file system, no network (ESLint briefing pure block); imports fact-drafts.ts only, so
// the direction is fact-pack -> org-pack -> fact-drafts with no cycle. Three layers (Q1 A):
//   1. the organization totals - the space totals' kinds and sources over every intent, the two
//      counts and each trace state labelled 'organization:<status>' (review R-08); at most six
//      trace states, so at most 18 facts; never dropped by the limit (review R-09);
//   2. the organization anomalies, highest first, at most five facts each (kind, severity and at
//      most three evidence values that are not time);
//   3. one summary per space in the team status order (U43 BR434.1): in progress, complete,
//      blocked, the longest wait (none without an in-progress intent) and the cost total.
// The limit (150) drops whole groups from the back of layers 2-3 (limitLayers), so the least
// urgent spaces go first. No person layer (Q3 A): a name inside a label becomes a pseudonym
// through the caller's name table, which gets both label candidates of every kept space
// ('<space>' and '<project>/<space>'). The space labels are chosen on their FINAL text (cleaned,
// pseudonyms in, 120 code points; review R-02): the name when no other kept space renders the
// same and it is not 'organization', else '<project>/<space>', and a label still shared gets
// ' #k' in space key order (k >= 2), cut first so the suffix stays within the 120 code points.
// A cut never splits a pseudonym '사람 N' (it goes whole), so a cut label never names another one.
import {
  anomalyGroup,
  draft,
  limitLayers,
  totalFacts,
  wholeHours,
  type AnomalyPackInput,
  type CostInput,
  type Draft,
  type Subject,
  type TotalsInput,
} from './fact-drafts.ts';

/** BR441.2: the org scope's label (and the totals' subject label). */
export const ORG_LABEL = 'organization';
/** BR442.1: the size bounds the tests fix. */
export const ORG_TOTALS_MAX = 18;
export const ORG_ANOMALY_FACTS_MAX = 5;
export const ORG_TRACE_STATES_MAX = 6;
/** U34 LABEL_MAX_CODE_POINTS (privacy.ts): the longest final label. */
const LABEL_MAX = 120;
const PSEUDONYM = /사람 [1-9][0-9]*/gu;

/** One space of the organization pack, in the team status order. */
export interface OrgSpaceInput {
  readonly spaceKey: string;
  /** The space display name (the team status label). */
  readonly name: string;
  /**
   * The project's name (never its key: a key can be a local folder path); null when the snapshot
   * has no summary of it - the second candidate is then the space name alone (code review R-02).
   */
  readonly project: string | null;
  readonly inProgress: number;
  readonly complete: number;
  /** U43 BR431.1 over the whole anomaly index at the pack's reference hour. */
  readonly blocked: number;
  /** The longest wait of the space's in-progress intents; null when there is none. */
  readonly waitMaxHours: number | null;
  /** The space's cost total (cents null: no intent of it has a known cost). */
  readonly cost: CostInput;
}

export interface OrgPackInput {
  readonly totals: TotalsInput;
  readonly spaces: readonly OrgSpaceInput[];
}

/** What buildFactPack needs of the organization layers. */
export interface OrgDrafts {
  /** Layers 1 and 2 after the limit, with raw labels (the name table closes them). */
  readonly drafts: Draft[];
  /** Both label candidates of every kept space (they go into the name table). */
  readonly candidates: string[];
  /** Layer 3 after the limit with the final labels (already closed: never render them again). */
  spaceDrafts(render: (raw: string) => string): Draft[];
}

const textCompare = (a: string, b: string): number => (a < b ? -1 : a > b ? 1 : 0);
const sumOf = (groups: readonly (readonly Draft[])[]): number =>
  groups.reduce((n, g) => n + g.length, 0);

/** Layer 1: the totals with status labels, the six largest trace states. */
export function orgTotals(t: TotalsInput): Draft[] {
  const traceStates = [...t.traceStates]
    .sort((a, b) => b.count - a.count || textCompare(a.state, b.state))
    .slice(0, ORG_TRACE_STATES_MAX);
  return totalFacts({ kind: 'org', label: ORG_LABEL }, { ...t, traceStates }, true);
}

/**
 * Layer 3: one space's summary under `label` (at most five facts). The two status labels keep
 * their ':<status>' within the 120 code points (the label in front is cut first).
 */
export function spaceGroupOf(space: OrgSpaceInput, label: string): Draft[] {
  const subject: Subject = { kind: 'space', label };
  const status = (part: string): Subject => ({
    kind: 'space',
    label: `${cutLabel(label, LABEL_MAX - part.length - 1)}:${part}`,
  });
  const out = [
    draft('intent-status', status('in-progress'), space.inProgress, 'count', 'u3.directory.status'),
    draft('intent-status', status('complete'), space.complete, 'count', 'u3.directory.status'),
    draft('intent-status', subject, space.blocked, 'count', 'u11.spaceStatus.blocked'),
  ];
  if (space.waitMaxHours !== null) {
    out.push(
      draft('wait', subject, wholeHours(space.waitMaxHours), 'hours', 'u4.timeline.waitMax'),
    );
  }
  const { cents, noInfoReason } = space.cost;
  if (cents !== null) out.push(draft('cost', subject, cents, 'cents', 'u5.ledger.spaceTotalCents'));
  else if (noInfoReason !== null) {
    out.push(draft('cost', subject, noInfoReason, 'enum', 'u5.ledger.noInfoReason'));
  }
  return out;
}

/** BR442.1: layer 1, and layers 2-3 as groups (layer 3 under the space names, sizes only). */
export function orgLayersOf(
  input: OrgPackInput,
  anomalies: readonly AnomalyPackInput[],
): { totals: Draft[]; layers: [Draft[][], Draft[][]] } {
  return {
    totals: orgTotals(input.totals),
    layers: [
      anomalies.map((a) => anomalyGroup(a).slice(0, ORG_ANOMALY_FACTS_MAX)),
      input.spaces.map((s) => spaceGroupOf(s, s.name)),
    ],
  };
}

/** The two label candidates of a space (BR442.4). */
export const candidatesOf = (space: OrgSpaceInput): [string, string] => [
  space.name,
  space.project === null ? space.name : `${space.project}/${space.name}`,
];

/** A final label cut at `max` code points, never inside a pseudonym (it goes whole). */
export function cutLabel(text: string, max: number): string {
  const points = Array.from(text);
  if (points.length <= max) return text;
  let end = points.slice(0, max).join('').length;
  for (const m of text.matchAll(PSEUDONYM)) {
    if (m.index < end && m.index + m[0].length > end) end = m.index;
  }
  return text.slice(0, end).trimEnd();
}

/** BR442.4 (review R-02, PD-3): the final label of every space, all of them different. */
export function chooseLabels(
  spaces: readonly OrgSpaceInput[],
  render: (raw: string) => string,
): string[] {
  const names = spaces.map((s) => render(s.name));
  const seen = new Map<string, number>();
  for (const name of names) seen.set(name, (seen.get(name) ?? 0) + 1);
  const chosen = spaces.map((s, i) =>
    seen.get(names[i]!) === 1 && names[i] !== ORG_LABEL ? names[i]! : render(candidatesOf(s)[1]),
  );
  const order = spaces.map((_, i) => i);
  order.sort((a, b) => textCompare(spaces[a]!.spaceKey, spaces[b]!.spaceKey));
  // Code review R-03: a suffixed label must not meet another space's own label (a space named
  // 'X #2' beside two 'X'), so k grows past every label already chosen or given out.
  const taken = new Set(chosen);
  const given = new Set<string>();
  const next = new Map<string, number>();
  const out = [...chosen];
  for (const i of order) {
    const base = chosen[i]!;
    if (!given.has(base)) {
      given.add(base);
      continue;
    }
    let k = next.get(base) ?? 2;
    const suffixed = (n: number) => `${cutLabel(base, LABEL_MAX - ` #${n}`.length)} #${n}`;
    while (taken.has(suffixed(k)) || given.has(suffixed(k))) k += 1;
    out[i] = suffixed(k);
    given.add(out[i]!);
    next.set(base, k + 1);
  }
  return out;
}

/**
 * BR442.1, BR442.5: the organization layers within `limit` facts - layer 1 whole first, then
 * layers 2-3 cut from the back (limitLayers drops whole groups from the end, so the kept space
 * groups are the first ones of layer 3).
 */
export function orgDraftsOf(
  input: OrgPackInput,
  anomalies: readonly AnomalyPackInput[],
  limit: number,
): OrgDrafts {
  const { totals, layers } = orgLayersOf(input, anomalies);
  const kept = limitLayers(layers, limit - totals.length);
  const anomalyFacts = Math.min(kept.length, sumOf(layers[0]));
  let room = kept.length - anomalyFacts;
  const spaces: OrgSpaceInput[] = [];
  for (const [i, group] of layers[1].entries()) {
    if (group.length > room) break;
    room -= group.length;
    spaces.push(input.spaces[i]!);
  }
  return {
    drafts: [...totals, ...kept.slice(0, anomalyFacts)],
    candidates: spaces.flatMap(candidatesOf),
    spaceDrafts(render) {
      const labels = chooseLabels(spaces, render);
      return spaces.flatMap((s, i) => spaceGroupOf(s, labels[i]!));
    },
  };
}
