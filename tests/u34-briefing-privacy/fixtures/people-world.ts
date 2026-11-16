// U34 people world (nfr-design/performance-design.md section 3; NFR1.341-NFR1.347): the U33 perf
// worlds (the U32 2,000-intent world and the same intents in one space) with 2,000 made-up people -
// a Korean display name, an e-mail, a Latin Git author name and e-mail each, plus 100 unresolved
// clones - and their human decisions: every human event of the world is given to one of them (by
// its event id). The people door answers the current snapshot id with one prepared answer, and
// the U4 door maps each timeline's events once (kept by array). Every name and e-mail is made up.
import type { DecisionEvent } from '../../../src/shared/contracts/index.ts';
import type { Snapshot } from '../../../src/server/snapshot/index.ts';
import type { BriefingDoors } from '../../../src/server/u11-briefing/briefing/materials.ts';
import type {
  BriefingPeopleAnswer,
  BriefingPeopleDoor,
} from '../../../src/server/u11-briefing/briefing/people-door.ts';
import {
  briefingWorld,
  oneSpaceWorld,
  type BriefingWorld,
} from '../../u33-briefing-thread/fixtures/briefing-world.ts';

export const PEOPLE = 2_000;
const SURNAMES = ['김', '이', '박', '최', '정', '강', '조', '윤', '장', '임'];
const SYLLABLES = '민서준지현우윤하도은수예진영호연재성주원'.split('');
const FIRSTS = ['Robin', 'Avery', 'Jordan', 'Morgan', 'Casey', 'Riley', 'Quinn', 'Rowan'];

/** The made-up name of person i (unique for i < 4,000). */
export function koreanName(i: number): string {
  return `${SURNAMES[i % 10]}${SYLLABLES[Math.floor(i / 10) % 20]}${SYLLABLES[Math.floor(i / 200) % 20]}`;
}

const latinName = (i: number): string => `${FIRSTS[i % FIRSTS.length]} Ash${i}`;

const ANSWER: Omit<BriefingPeopleAnswer, 'snapshotId'> = {
  mappingVersion: 1,
  people: Array.from({ length: PEOPLE }, (_, i) => ({
    personId: `p-${i}`,
    displayName: koreanName(i),
    emails: [`user${i}@example.invalid`],
  })),
  clones: [
    ...Array.from({ length: PEOPLE }, (_, i) => ({
      cloneId: `clone-${i}`,
      personId: `p-${i}`,
      gitAuthors: [{ name: latinName(i), email: `ash${i}@example.invalid` }],
    })),
    ...Array.from({ length: 100 }, (_, i) => ({
      cloneId: `loose-${i}`,
      personId: null,
      gitAuthors: [{ name: `Loose Writer${i}`, email: `loose${i}@example.invalid` }],
    })),
  ],
};

export const peopleDoorOf =
  (store: { get(): Snapshot }): BriefingPeopleDoor =>
  async () => ({ ...ANSWER, snapshotId: store.get().snapshotId });

/** A stable small hash of an event id (which person decided it). */
function personOf(eventId: string): number {
  let h = 0;
  for (let i = 0; i < eventId.length; i += 1) h = (h * 31 + eventId.charCodeAt(i)) >>> 0;
  return h % PEOPLE;
}

const assign = (e: DecisionEvent): DecisionEvent => {
  if (e.actorKind !== 'human') return e;
  const n = personOf(e.eventId);
  return { ...e, personKey: `p-${n}`, personId: `p-${n}`, displayName: koreanName(n) };
};

/** The world's doors with the people: U4 events given to them, the people door answering. */
function withPeople(doors: BriefingDoors, store: { get(): Snapshot }): BriefingDoors {
  const mapped = new WeakMap<readonly DecisionEvent[], DecisionEvent[]>();
  const eventsOf = (events: readonly DecisionEvent[]): DecisionEvent[] => {
    let out = mapped.get(events);
    if (out === undefined) {
      out = events.map(assign);
      mapped.set(events, out);
    }
    return out;
  };
  return {
    ...doors,
    decisions: {
      async view() {
        const v = await doors.decisions.view();
        return {
          snapshotId: v.snapshotId,
          timeline: (key: string) => {
            const t = v.timeline(key);
            return t === null ? null : { runs: t.runs, events: eventsOf(t.events) };
          },
        };
      },
    },
    people: peopleDoorOf(store),
  };
}

/** The U33 2,000-intent world with the 2,000 people. */
export function peopleWorld(): BriefingWorld {
  const world = briefingWorld();
  return { ...world, doors: withPeople(world.doors, world.store) };
}

/** The same intents in one space with the 2,000 people (the worst space scope). */
export function peopleOneSpace(): BriefingWorld & { readonly spaceKey: string } {
  const world = oneSpaceWorld();
  return { ...world, doors: withPeople(world.doors, world.store) };
}
