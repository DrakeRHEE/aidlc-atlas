// BR46.0 representative clone (NFR6.50): local sources first - never decided by installedHere -
// then the smallest sourceId; other clones only add clonesDiffer.
import { describe, expect, it } from 'vitest';
import {
  chooseRepresentatives,
  type CloneRecord,
} from '../../../src/server/u6-governance/rules/representative.ts';
import { harness, stamp } from '../fixtures/governance-builder.ts';

const clone = (
  sourceId: string,
  kind: CloneRecord['kind'],
  harnesses = [harness('.claude')],
): CloneRecord => ({ sourceId, kind, harnesses });

describe('representative clone (BR46.0)', () => {
  it('takes the local clone over the Git hosting one', () => {
    const [choice] = chooseRepresentatives([
      clone('git-aaaa', 'git-hosting', [harness('.claude', { enabledPlugins: ['a@m'] })]),
      clone('local-zzzz', 'local', [harness('.claude', { enabledPlugins: ['b@m'] })]),
    ]);
    expect(choice).toMatchObject({ sourceId: 'local-zzzz', kind: 'local', pluginsDiffer: true });
    expect(choice?.record.enabledPlugins).toEqual(['b@m']);
  });

  it('still takes a local clone first when it has no install record (installedHere null)', () => {
    const [choice] = chooseRepresentatives([
      clone('git-aaaa', 'git-hosting', [harness('.claude', { installedHere: null })]),
      clone('local-bbbb', 'local', [harness('.claude', { installedHere: null })]),
    ]);
    expect(choice?.sourceId).toBe('local-bbbb');
    // The demo fixtures count as local sources too.
    expect(
      chooseRepresentatives([clone('git-0', 'git-hosting'), clone('demo-x', 'demo')])[0]?.sourceId,
    ).toBe('demo-x');
  });

  it('takes the smallest sourceId among clones of the same kind', () => {
    const [choice] = chooseRepresentatives([
      clone('local-b', 'local', [harness('.claude', { stamp: stamp('2.11.2') })]),
      clone('local-a', 'local', [harness('.claude', { stamp: stamp('2.10.0') })]),
    ]);
    expect(choice).toMatchObject({ sourceId: 'local-a', stampDiffers: true, pluginsDiffer: false });
    expect(choice?.record.stamp?.frameworkVersion).toBe('2.10.0');
  });

  it('marks clonesDiffer only when a value differs, per harness', () => {
    const same = chooseRepresentatives([
      clone('local-a', 'local', [
        harness('.claude', { enabledPlugins: ['a@m', 'b@m'], disabledPlugins: ['c@m'] }),
        harness('.kiro'),
      ]),
      clone('git-b', 'git-hosting', [
        harness('.claude', { enabledPlugins: ['b@m', 'a@m'], disabledPlugins: ['c@m'] }),
      ]),
    ]);
    expect(same.map((c) => [c.harness, c.sourceId, c.pluginsDiffer, c.stampDiffers])).toEqual([
      ['claude', 'local-a', false, false],
      ['kiro', 'local-a', false, false],
    ]);
    const differ = chooseRepresentatives([
      clone('local-a', 'local', [harness('.claude', { disabledPlugins: ['c@m'] })]),
      clone('git-b', 'git-hosting', [harness('.claude', { disabledPlugins: [] })]),
    ]);
    expect(differ[0]?.pluginsDiffer).toBe(true);
    expect(chooseRepresentatives([clone('local-a', 'local', [])])).toEqual([]);
  });

  it('gives the same choice whatever order the sources come in (NFR6.50)', () => {
    const clones = [
      clone('git-c', 'git-hosting', [harness('.claude'), harness('.kiro')]),
      clone('local-b', 'local', [harness('.kiro')]),
      clone('local-a', 'local', [harness('.claude', { enabledPlugins: ['x@m'] })]),
    ];
    const expected = chooseRepresentatives(clones).map((c) => [c.harness, c.sourceId]);
    expect(expected).toEqual([
      ['claude', 'local-a'],
      ['kiro', 'local-b'],
    ]);
    for (const order of [
      [2, 1, 0],
      [1, 0, 2],
      [0, 2, 1],
    ]) {
      const shuffled = order.map((i) => clones[i]!);
      expect(chooseRepresentatives(shuffled).map((c) => [c.harness, c.sourceId])).toEqual(expected);
    }
  });
});
