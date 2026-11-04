// BR45.1 matching (Q1 A): the harness's plugin id exactly, else the name before '@' in NFKC +
// lower case; enabled wins and the first key in code-unit order is shown.
import { describe, expect, it } from 'vitest';
import {
  findKey,
  indexPlugins,
  matchState,
  matchTargetOf,
  pluginNameOf,
} from '../../../src/server/u6-governance/rules/match.ts';

describe('catalog matching (BR45.1)', () => {
  it('matches by plugin id exactly, case-sensitive, and never falls back to the name', () => {
    const index = indexPlugins(['jira-sync@company', 'Jira-Sync@other']);
    expect(findKey(matchTargetOf('anything', 'jira-sync@company'), index)).toEqual({
      matchedBy: 'id',
      pluginKey: 'jira-sync@company',
    });
    expect(findKey(matchTargetOf('jira-sync', 'JIRA-SYNC@company'), index)).toBeNull();
  });

  it('matches by name when the id is empty or missing', () => {
    const index = indexPlugins(['jira-sync@company']);
    expect(findKey(matchTargetOf('jira-sync', ''), index)).toEqual({
      matchedBy: 'name',
      pluginKey: 'jira-sync@company',
    });
    expect(findKey(matchTargetOf('jira-sync', undefined), index)?.matchedBy).toBe('name');
    expect(findKey(matchTargetOf('jira', undefined), index)).toBeNull();
  });

  it('compares names in NFKC and lower case', () => {
    const index = indexPlugins(['Ｊｉｒａ-Sync@company']);
    expect(pluginNameOf('Ｊｉｒａ-Sync@company')).toBe('jira-sync');
    expect(findKey(matchTargetOf('JIRA-sync', undefined), index)?.pluginKey).toBe(
      'Ｊｉｒａ-Sync@company',
    );
  });

  it('uses the whole key when it has no @', () => {
    const index = indexPlugins(['figma-handoff']);
    expect(pluginNameOf('figma-handoff')).toBe('figma-handoff');
    expect(findKey(matchTargetOf('Figma-Handoff', undefined), index)?.pluginKey).toBe(
      'figma-handoff',
    );
  });

  it('prefers enabled over installed-disabled and shows the first key in code-unit order', () => {
    const target = matchTargetOf('jira-sync', undefined);
    const both = matchState(
      target,
      indexPlugins(['jira-sync@zeta', 'jira-sync@alpha']),
      indexPlugins(['jira-sync@beta']),
    );
    expect(both).toEqual({ state: 'enabled', matchedBy: 'name', pluginKey: 'jira-sync@alpha' });
    const offOnly = matchState(
      target,
      indexPlugins([]),
      indexPlugins(['jira-sync@m2', 'jira-sync@m1']),
    );
    expect(offOnly).toEqual({
      state: 'installed-disabled',
      matchedBy: 'name',
      pluginKey: 'jira-sync@m1',
    });
    expect(matchState(target, indexPlugins(), indexPlugins())).toBeNull();
  });
});
