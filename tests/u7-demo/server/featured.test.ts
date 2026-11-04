// U7 featured targets (BR55.1, BR55.2, NFR8.7, NFR6.62, NFR2.40): the guide's keys in sample
// mode, the automatic choice in real mode (human decisions + 5 for a cost record, then the
// latest activity in UTC, then the key), and selfIncluded.
import { describe, expect, it } from 'vitest';
import {
  ALPHA,
  CHECKOUT_INTENT,
  GUIDE,
  ORDERS_PROJECT,
  alphaIntent,
  intentAt,
  realSnapshot,
  sampleSnapshot,
  snapshotOf,
  spaceRecord,
  u7Setup,
  workspace,
} from '../fixtures/u7-setup.ts';

describe('U7 featured targets', () => {
  it('uses demo-guide.json as written in sample mode (basis config) and logs mode, basis and ms only', async () => {
    const setup = u7Setup(await sampleSnapshot());
    const { targets } = await setup.demo.featured();
    expect(targets).toEqual({
      mode: 'demo',
      featuredProjectKey: ORDERS_PROJECT,
      featuredIntentKey: CHECKOUT_INTENT,
      featuredPersonId: null,
      basis: 'config',
      selfIncluded: false,
    });
    // The guide needs no U4 or U5 work.
    expect(setup.doors.decisions.calls + setup.doors.cost.calls).toBe(0);
    const line = setup.log.lines().find((l) => l.msg === 'demo-featured')!;
    expect(line).toMatchObject({ event: 'demo-featured', mode: 'demo', basis: 'config' });
    expect(typeof line.ms).toBe('number');
    expect(setup.log.text()).not.toContain('orders');
  });

  it('gives null for a guide key the current snapshot does not hold, keeping the other', async () => {
    const setup = u7Setup(await sampleSnapshot(), {
      guide: { projectKey: ORDERS_PROJECT, intentKey: `${ORDERS_PROJECT}/default/261099-missing` },
    });
    const { targets } = await setup.demo.featured();
    expect(targets).toMatchObject({
      featuredProjectKey: ORDERS_PROJECT,
      featuredIntentKey: null,
      basis: 'config',
    });
    const none = u7Setup(await sampleSnapshot(), {
      guide: { projectKey: 'github.com/demo-x/nope', intentKey: null },
    });
    expect((await none.demo.featured()).targets).toMatchObject({
      featuredProjectKey: null,
      featuredIntentKey: null,
      basis: 'config',
    });
  });

  it('scores real-mode intents by human decisions plus 5 for a cost record (BR55.2)', async () => {
    const snapshot = realSnapshot([
      intentAt('many-decisions', '2026-10-05T00:00:00Z'),
      intentAt('with-cost', '2026-10-01T00:00:00Z'),
      intentAt('newest', '2026-10-30T00:00:00Z'),
    ]);
    const setup = u7Setup(snapshot, {
      human: { [alphaIntent('many-decisions')]: 4, [alphaIntent('with-cost')]: 1 },
      withCost: [alphaIntent('with-cost')],
    });
    const { targets } = await setup.demo.featured();
    expect(targets).toEqual({
      mode: 'real',
      featuredProjectKey: ALPHA,
      featuredIntentKey: alphaIntent('with-cost'),
      featuredPersonId: null,
      basis: 'auto',
      selfIncluded: false,
    });
  });

  it('breaks score ties by the latest activity, then by intent key (no activity last)', async () => {
    const tied = u7Setup(
      realSnapshot([
        intentAt('b-old', '2026-10-01T00:00:00Z'),
        intentAt('c-new', '2026-10-20T00:00:00Z'),
        intentAt('a-none', null),
      ]),
    );
    expect((await tied.demo.featured()).targets.featuredIntentKey).toBe(alphaIntent('c-new'));
    const sameTime = u7Setup(
      realSnapshot([
        intentAt('zeta', '2026-10-20T00:00:00Z'),
        intentAt('alpha', '2026-10-20T00:00:00Z'),
      ]),
    );
    expect((await sameTime.demo.featured()).targets.featuredIntentKey).toBe(alphaIntent('alpha'));
  });

  it('compares the latest activity as UTC instants, not as text (NFR8.7)', async () => {
    // 08:00+09:00 is 23:00Z the day before: earlier than 23:30Z although it sorts later as text.
    const setup = u7Setup(
      realSnapshot([
        intentAt('offset', '2026-10-02T08:00:00+09:00'),
        intentAt('utc', '2026-10-01T23:30:00Z'),
      ]),
    );
    expect((await setup.demo.featured()).targets.featuredIntentKey).toBe(alphaIntent('utc'));
  });

  it('answers basis none with no keys when there is no intent, without asking U4 or U5', async () => {
    const setup = u7Setup(realSnapshot([]));
    expect((await setup.demo.featured()).targets).toMatchObject({
      featuredProjectKey: null,
      featuredIntentKey: null,
      basis: 'none',
    });
    expect(setup.doors.decisions.calls + setup.doors.cost.calls).toBe(0);
  });

  it('tells whether the snapshot holds the app repository itself (selfIncluded, BR58.2)', async () => {
    const withSelf = u7Setup(
      realSnapshot([intentAt('one', '2026-10-01T00:00:00Z')], { self: true }),
    );
    expect((await withSelf.demo.featured()).targets.selfIncluded).toBe(true);
    const sampleWithSelf = snapshotOf(
      [
        workspace({
          sourceId: 'demo:self',
          remote: 'https://github.com/demo-self/atlas-app',
          spaces: [spaceRecord('default', [intentAt('one', '2026-10-01T00:00:00Z')])],
        }),
      ],
      { dataMode: 'demo', snapshotId: 'snap-self' },
    );
    const demo = u7Setup(sampleWithSelf, { guide: GUIDE });
    expect((await demo.demo.featured()).targets).toMatchObject({
      selfIncluded: true,
      basis: 'config',
      featuredProjectKey: null,
    });
    expect((await u7Setup(await sampleSnapshot()).demo.featured()).targets.selfIncluded).toBe(
      false,
    );
  });
});
