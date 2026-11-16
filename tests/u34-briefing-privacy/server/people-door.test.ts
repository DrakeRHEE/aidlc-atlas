// U34 people door guard (NFR2.347 (a), NFR6.341; security-design.md section 6, review R-07): any
// failure of the U3 read - an Error whose message holds a name and an e-mail, an error with a
// cause, a thrown non-Error - becomes BriefingPeopleDoorError with its fixed message and no cause;
// a good answer passes as the same object. Made-up names.
import { describe, expect, it } from 'vitest';
import {
  BriefingPeopleDoorError,
  guardPeopleDoor,
  type BriefingPeopleAnswer,
} from '../../../src/server/u11-briefing/briefing/people-door.ts';

const NAME = '홍길동 hong@example.invalid';

async function caught(read: () => Promise<BriefingPeopleAnswer>): Promise<unknown> {
  try {
    await guardPeopleDoor(read)();
  } catch (err) {
    return err;
  }
  return null;
}

describe('U34 guardPeopleDoor (NFR2.347)', () => {
  it('turns an error that names a person into the fixed error, without a cause', async () => {
    const err = await caught(async () => {
      throw new Error(`mapping of ${NAME} could not be read`);
    });
    expect(err).toBeInstanceOf(BriefingPeopleDoorError);
    expect((err as Error).name).toBe('BriefingPeopleDoorError');
    expect((err as Error).message).toBe('briefing people door failed');
    expect((err as Error).cause).toBeUndefined();
    expect(JSON.stringify(err) + String((err as Error).stack)).not.toContain('홍길동');
  });

  it('does the same for an error with a cause and for a thrown non-Error value', async () => {
    const withCause = await caught(async () => {
      throw new Error('outer', { cause: new Error(NAME) });
    });
    expect(withCause).toBeInstanceOf(BriefingPeopleDoorError);
    expect((withCause as Error).cause).toBeUndefined();
    const thrownText = await caught(() => Promise.reject(NAME));
    expect(thrownText).toBeInstanceOf(BriefingPeopleDoorError);
  });

  it('passes a good answer through as it is', async () => {
    const answer: BriefingPeopleAnswer = {
      snapshotId: 'snap-1',
      mappingVersion: 3,
      people: [{ personId: 'p-1', displayName: '홍길동', emails: [] }],
      clones: [],
    };
    expect(await guardPeopleDoor(async () => answer)()).toBe(answer);
  });

  it('keeps the error name a plain server error (no HTTP status of its own)', () => {
    const err = new BriefingPeopleDoorError();
    expect(err).toBeInstanceOf(Error);
    expect((err as { statusCode?: number }).statusCode).toBeUndefined();
  });
});
