// U44 org world (nfr-design performance-design.md PD-5, security-design.md SD-2; unit-test-
// instructions.md "perf"): the U33 briefing world (the U32 2,000-intent world, 200 spaces, the real
// AnomalyService) with 300 made-up people on the people door (a Korean display name and an e-mail
// each) and one of their names inside every tenth intent label (200 labels). Options put names in
// more label sources (NFR2.442 (b)): space labels (the team status answer of the anomaly door),
// project names (the snapshot's project summaries), the same project and space name on two spaces
// (the ' #2' case) and an e-mail form in intent labels. Every name, e-mail and value is made up.
import type { Snapshot } from '../../../src/server/snapshot/index.ts';
import type { BriefingDoors } from '../../../src/server/u11-briefing/briefing/materials.ts';
import type { BriefingPeopleAnswer } from '../../../src/server/u11-briefing/briefing/people-door.ts';
import {
  briefingWorld,
  type BriefingWorld,
} from '../../u33-briefing-thread/fixtures/briefing-world.ts';
import { koreanName } from '../../u34-briefing-privacy/fixtures/people-world.ts';

export const ORG_PEOPLE = 300;
/** The made-up e-mail form some labels carry (never a known person's: it becomes "-"). */
export const LOOSE_EMAIL = 'loose-7f3a@example.invalid';

export interface OrgWorldOptions {
  /** Names in the labels of the eight most urgent spaces (the team status answer). */
  readonly spaceNames?: boolean;
  /** Names as the project names of every project. */
  readonly projectNames?: boolean;
  /** Two spaces of one project with one space label, first in the answer: the ' #2' case. */
  readonly sameTwice?: boolean;
  /** An e-mail form in every twentieth intent label. */
  readonly emails?: boolean;
}

export interface OrgWorld extends BriefingWorld {
  /** Every display name and e-mail of the people door (the "no real name" scans). */
  readonly names: readonly string[];
  /** How many intent labels carry a name. */
  readonly namedLabels: number;
}

const ANSWER: Omit<BriefingPeopleAnswer, 'snapshotId'> = {
  mappingVersion: 1,
  people: Array.from({ length: ORG_PEOPLE }, (_, i) => ({
    personId: `org-p-${i}`,
    displayName: koreanName(i),
    emails: [`org${i}@example.invalid`],
  })),
  clones: [],
};

/** The intents with a person's name in every tenth label (and an e-mail form, as asked). */
function renamed(snapshot: Snapshot, options: OrgWorldOptions): Snapshot {
  const intents = snapshot.intents.map((intent, i) => {
    let label = intent.label;
    if (i % 10 === 0) label = `${koreanName(i % ORG_PEOPLE)} ${label}`;
    if (options.emails === true && i % 20 === 5) label = `${label} ${LOOSE_EMAIL}`;
    return label === intent.label ? intent : { ...intent, label };
  });
  const projectByKey = { ...snapshot.index.projectByKey };
  if (options.projectNames === true) {
    Object.keys(projectByKey).forEach((key, i) => {
      projectByKey[key] = { ...projectByKey[key]!, name: `${koreanName(100 + i)} 랩` };
    });
  }
  return Object.freeze({ ...snapshot, intents, index: { ...snapshot.index, projectByKey } });
}

/**
 * The team status answer with names in space labels, as asked. `sameTwice` puts the first two
 * spaces of the first project (one project name) in front, both labelled '공용', so both stay
 * within the limit (the order itself is materials-org.test.ts's subject, not this world's).
 */
function statusesOf(world: BriefingWorld, options: OrgWorldOptions) {
  const base = world.anomalies;
  return async (o?: { asOf?: string }) => {
    const answer = await base.spaceStatuses(o);
    const twins = new Set(options.sameTwice === true ? world.spaceKeys.slice(0, 2) : []);
    const front = answer.data.items.filter((s) => twins.has(s.spaceKey));
    const rest = answer.data.items.filter((s) => !twins.has(s.spaceKey));
    const items = [
      ...front.map((s) => ({ ...s, label: '공용' })),
      ...rest.map((s, i) =>
        options.spaceNames === true && i < 8 ? { ...s, label: `${koreanName(200 + i)} 팀` } : s,
      ),
    ];
    return { ...answer, data: { items } };
  };
}

/** The org world: the briefing world with people, named labels and the optional sources. */
export function orgWorld(options: OrgWorldOptions = {}): OrgWorld {
  const world = briefingWorld();
  world.store.set(renamed(world.store.get(), options));
  const anomalies = world.anomalies;
  const doors: BriefingDoors = {
    ...world.doors,
    anomalies: {
      anomalies: (scope, o) => anomalies.anomalies(scope, o),
      spaceStatuses: statusesOf(world, options),
    },
    people: async () => ({ ...ANSWER, snapshotId: world.store.get().snapshotId }),
  };
  return {
    ...world,
    doors,
    names: ANSWER.people.flatMap((p) => [p.displayName, ...p.emails]),
    namedLabels: world.store.get().intents.filter((_, i) => i % 10 === 0).length,
  };
}
