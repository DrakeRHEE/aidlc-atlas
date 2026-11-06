// U14 progress lookup (performance-design.md section 1, NFR1.51): one walk of the snapshot's
// records per snapshot object, keyed exactly like the U3 directory index (C2 intentKey).
// Made-up records only (NFR4.51).
import { describe, expect, it } from 'vitest';
import { buildDirectory } from '../../../src/server/u3-hierarchy-people/directory/build.ts';
import {
  lookupBuilds,
  recordsByIntentKey,
} from '../../../src/server/u3-hierarchy-people/directory/progress.ts';
import {
  intentRecord,
  snapshotOf,
  spaceRecord,
  workspace,
} from '../../u3-hierarchy-people/fixtures/snapshot-builder.ts';

function smallSnapshot(snapshotId: string) {
  return snapshotOf(
    [
      workspace({
        sourceId: 'local-a',
        remote: 'https://github.com/made-up-org/app-a',
        spaces: [
          spaceRecord('default', [
            intentRecord({ slug: 'first' }),
            intentRecord({ slug: 'second' }),
          ]),
          spaceRecord('platform', [intentRecord({ slug: 'third', status: 'complete' })]),
        ],
      }),
      workspace({
        sourceId: 'local-b',
        spaces: [spaceRecord('team', [intentRecord({ slug: 'x' })])],
      }),
    ],
    { snapshotId },
  );
}

describe('U14 recordsByIntentKey', () => {
  it('walks a snapshot once and reuses the table for later requests', () => {
    const snapshot = smallSnapshot('snap-1');
    const before = lookupBuilds.count;
    const first = recordsByIntentKey(snapshot);
    const second = recordsByIntentKey(snapshot);
    expect(second).toBe(first);
    expect(lookupBuilds.count - before).toBe(1);
    expect(first.size).toBe(4);
  });

  it('builds a separate table for a different snapshot object', () => {
    const one = smallSnapshot('snap-a');
    const two = smallSnapshot('snap-b');
    const before = lookupBuilds.count;
    expect(recordsByIntentKey(one)).not.toBe(recordsByIntentKey(two));
    expect(lookupBuilds.count - before).toBe(2);
  });

  it('uses the same intentKey as the directory index for every intent', () => {
    const snapshot = smallSnapshot('snap-keys');
    const records = recordsByIntentKey(snapshot);
    const dir = buildDirectory(snapshot, []);
    expect([...records.keys()].sort()).toEqual([...dir.intentByKey.keys()].sort());
    const third = [...dir.intentByKey.values()].find((i) => i.detail.label === 'third');
    expect(records.get(third!.detail.intentKey)?.slug).toBe('third');
  });

  it('answers undefined for a key that is not in the snapshot', () => {
    const records = recordsByIntentKey(smallSnapshot('snap-missing'));
    expect(records.get('github.com/made-up-org/app-a/default/261001-nothing')).toBeUndefined();
    expect(records.get('')).toBeUndefined();
  });
});
