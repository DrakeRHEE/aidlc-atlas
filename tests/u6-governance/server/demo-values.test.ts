// U6 demo fragments hold made-up values only (NFR4.4, security-design.md): the catalog's links
// go to example.com hosts, no file carries an e-mail address, and the workspace fragments carry
// no URL at all (U1's demo-data test allows only https://github.com/demo-* inside
// demo/workspaces).
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { APP_ROOT } from '../../u1-walking-skeleton/server/helpers/demo.ts';

const FRAGMENTS = {
  catalog: 'demo/plugin-catalog.json',
  settings: 'demo/workspaces/orders/.claude/settings.json',
  documents: 'demo/workspaces/orders/aidlc/spaces/default/knowledge/documentkb/index.json',
} as const;

const EMAIL = /[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g;
const URL_LIKE = /\b[a-z][a-z0-9+.-]*:\/\/[^\s"'<>)]+/gi;
const read = (rel: string): string => readFileSync(join(APP_ROOT, rel), 'utf8');

describe('U6 demo fragments (NFR4.4)', () => {
  it('link only to example.com hosts, carry no e-mail, and keep URLs out of the workspace', () => {
    const catalog = JSON.parse(read(FRAGMENTS.catalog)) as {
      entries: Array<{ name: string; docLink?: string }>;
    };
    expect(catalog.entries.map((e) => e.name)).toEqual([
      'jira-sync',
      'confluence-publish',
      'figma-handoff',
      'slack-digest',
    ]);
    const hosts = (read(FRAGMENTS.catalog).match(URL_LIKE) ?? []).map((u) => new URL(u).hostname);
    expect(hosts.length).toBe(4);
    for (const host of hosts)
      expect(host === 'example.com' || host.endsWith('.example.com')).toBe(true);
    for (const rel of Object.values(FRAGMENTS)) {
      expect(read(rel).match(EMAIL) ?? [], rel).toEqual([]);
    }
    expect(read(FRAGMENTS.settings).match(URL_LIKE) ?? []).toEqual([]);
    expect(read(FRAGMENTS.documents).match(URL_LIKE) ?? []).toEqual([]);
    const settings = JSON.parse(read(FRAGMENTS.settings)) as { enabledPlugins: object };
    expect(settings.enabledPlugins).toEqual({
      'jira-sync@demo-market': true,
      'figma-handoff@demo-market': false,
    });
  });
});
