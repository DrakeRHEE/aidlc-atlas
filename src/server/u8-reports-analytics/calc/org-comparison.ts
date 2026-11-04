// Organization comparison (BR66.1, BR66.2, FR16.3), all time. Per organization: the intents
// that are not archived, the complete ones, the completion rate (U5 one-decimal rule), the
// average C12 intentTotal elapsed time of the complete intents (the U4 totals' value), and the
// plugin adoption rate over the U6 judgement's cell lines of the organization's projects:
// enabled / (enabled + installed-disabled + not-applied); unknown lines are counted apart and
// not-offered ones not at all.
import {
  PLUGIN_STATES,
  toStatusGroup,
  type OrgComparisonAnalytics,
  type OrgComparisonRow,
} from '../../../shared/contracts/index.ts';
import { intentTotal } from '../../../shared/time-rules/index.ts';
import { compareOrgs, percentOf, type CalcIntent, type CalcOrg } from './inputs.ts';

/** The part of U6's Judgement the comparison reads (one state code per cell line). */
export interface JudgementLines {
  readonly entries: readonly unknown[];
  readonly projects: ReadonlyMap<
    string,
    { readonly lines: readonly unknown[]; readonly base: number }
  >;
  readonly states: Uint8Array;
}

export interface OrgComparisonInput {
  readonly intents: readonly CalcIntent[];
  readonly orgs: readonly CalcOrg[];
  /** projectKey -> orgKey (U3). */
  readonly orgOfProject: ReadonlyMap<string, string>;
  readonly judgement: JudgementLines;
  readonly now: number;
}

interface OrgTally {
  intents: number;
  completed: number;
  elapsed: number;
  enabled: number;
  counted: number;
  unknown: number;
}

const tally = (): OrgTally => ({
  intents: 0,
  completed: 0,
  elapsed: 0,
  enabled: 0,
  counted: 0,
  unknown: 0,
});

function addPluginLines(t: OrgTally, judgement: JudgementLines, projectKey: string): void {
  const project = judgement.projects.get(projectKey);
  if (!project) return;
  const count = project.lines.length * judgement.entries.length;
  for (let i = project.base; i < project.base + count; i += 1) {
    const state = PLUGIN_STATES[judgement.states[i] ?? 0];
    if (state === 'enabled') {
      t.enabled += 1;
      t.counted += 1;
    } else if (state === 'installed-disabled' || state === 'not-applied') t.counted += 1;
    else if (state === 'unknown') t.unknown += 1;
  }
}

export function compareOrganizations(input: OrgComparisonInput): OrgComparisonAnalytics {
  const tallies = new Map<string, OrgTally>(input.orgs.map((o) => [o.orgKey, tally()]));
  const orgs = new Map(input.orgs.map((o) => [o.orgKey, o]));
  const of = (orgKey: string): OrgTally => {
    let t = tallies.get(orgKey);
    if (!t) {
      t = tally();
      tallies.set(orgKey, t);
      orgs.set(orgKey, { orgKey, orgName: orgKey });
    }
    return t;
  };
  for (const intent of input.intents) {
    const group = toStatusGroup(intent.status);
    if (group === 'archived') continue;
    const t = of(intent.orgKey);
    t.intents += 1;
    if (group === 'complete') {
      t.completed += 1;
      t.elapsed += intentTotal(intent.runs, input.now).elapsedHours;
    }
  }
  for (const [projectKey, orgKey] of input.orgOfProject) {
    addPluginLines(of(orgKey), input.judgement, projectKey);
  }
  const rows = [...orgs.values()].sort(compareOrgs).map((org): OrgComparisonRow => {
    const t = tallies.get(org.orgKey)!;
    return {
      orgKey: org.orgKey,
      orgName: org.orgName,
      intentCount: t.intents,
      completedCount: t.completed,
      completionRate: percentOf(t.completed, t.intents),
      avgElapsedHours: t.completed > 0 ? t.elapsed / t.completed : null,
      pluginAdoptionRate: percentOf(t.enabled, t.counted),
      pluginLinesCounted: t.counted,
      pluginLinesUnknown: t.unknown,
    };
  });
  return { rows };
}
