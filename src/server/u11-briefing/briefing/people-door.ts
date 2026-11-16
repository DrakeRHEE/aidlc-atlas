// U34 PeopleDoor (nfr-design/security-design.md section 6, logical-components.md LC8; rules.md
// BR346.1, NFR2.347). The U3 people as this unit sees them: a structural type with the fields
// used - the snapshot id, the mapping version (the U3 mapping mirror's version), every person's
// id, display name and e-mails, and every clone's attributed person and Git authors. main.ts
// passes the U3 people cache through guardPeopleDoor, so this folder imports no U3 file.
//   guardPeopleDoor turns any failure of the read into BriefingPeopleDoorError: a fixed message
//   and no cause, so the server's 500 log line carries that name and no record text (a U3 error
//   message may hold a name or an e-mail). The briefing request stops before the model port.

/** The U3 people cache answer, the part used (structural: this folder never imports U3). */
export interface BriefingPeopleAnswer {
  readonly snapshotId: string;
  /** The U3 mapping mirror's version: a saved mapping change gives a new one (review R-01). */
  readonly mappingVersion: number;
  readonly people: readonly {
    readonly personId: string;
    readonly displayName: string;
    readonly emails: readonly string[];
  }[];
  readonly clones: readonly {
    readonly cloneId: string;
    readonly personId: string | null;
    readonly gitAuthors: readonly { readonly name: string; readonly email: string }[];
  }[];
}

export type BriefingPeopleDoor = () => Promise<BriefingPeopleAnswer>;

/** NFR2.347 (a): the one error a failed people read becomes (fixed message, no cause). */
export class BriefingPeopleDoorError extends Error {
  constructor() {
    super('briefing people door failed');
    this.name = 'BriefingPeopleDoorError';
  }
}

/** Wraps the U3 read: its answer passes as it is, any failure becomes BriefingPeopleDoorError. */
export function guardPeopleDoor(read: () => Promise<BriefingPeopleAnswer>): BriefingPeopleDoor {
  return async () => {
    try {
      return await read();
    } catch {
      throw new BriefingPeopleDoorError();
    }
  };
}
