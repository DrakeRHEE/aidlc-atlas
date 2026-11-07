// The demo mapping table demo/people-mapping.json (BR18.8, NFR4.3, functional-spec.md
// section 6). The U1 demo check scans demo/workspaces/ only, so this file is checked here
// with the same e-mail and URL rules (cicd-pipeline.md item 5).
import { readFileSync } from 'node:fs';
import { basename, join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { PERSON_ID_PATTERN } from '../../../src/shared/contracts/index.ts';
import { compactName } from '../../../src/server/u3-hierarchy-people/directory/text.ts';
import { APP_ROOT, DEMO_ROOT, listFiles } from '../../u1-walking-skeleton/server/helpers/demo.ts';

const MAPPING_FILE = join(APP_ROOT, 'demo', 'people-mapping.json');
const EMAIL = /[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g;
const URL_LIKE = /\b[a-z][a-z0-9+.-]*:\/\/[^\s"'<>)]+/gi;
const ALLOWED_EMAIL_DOMAIN = /@example\.com$/i;

interface DemoMapping {
  schemaVersion: number;
  people: Array<{ personId: string; displayName: string; emails: string[] }>;
  cloneLinks: Array<{ cloneId: string; personId: string }>;
  botOverrides: Array<{ email: string; isBot: boolean }>;
}

const text = (): string => readFileSync(MAPPING_FILE, 'utf8');
const mapping = (): DemoMapping => JSON.parse(text()) as DemoMapping;

/** Clone ids of the demo audit logs: the file names without .md (C14). */
function demoCloneIds(): string[] {
  return listFiles(DEMO_ROOT)
    .filter((f) => /\/audit\/[^/]+\.md$/.test(f))
    .map((f) => basename(f, '.md'));
}

describe('demo mapping table', () => {
  it('has the C4/C16 shape: schemaVersion 1, people, clone links and bot overrides', () => {
    const m = mapping();
    expect(m.schemaVersion).toBe(1);
    expect(m.people.length).toBeGreaterThan(0);
    for (const p of m.people) {
      expect(p.personId).toMatch(PERSON_ID_PATTERN);
      expect(p.displayName.trim().length).toBeGreaterThan(0);
      expect(p.emails.every((e) => e === e.toLowerCase())).toBe(true);
    }
    const ids = new Set(m.people.map((p) => p.personId));
    expect(m.cloneLinks.every((l) => ids.has(l.personId))).toBe(true);
    expect(Array.isArray(m.botOverrides)).toBe(true);
  });

  it('contains only made-up example.com e-mails and no addresses (NFR4.3)', () => {
    const offenders = (text().match(EMAIL) ?? []).filter((e) => !ALLOWED_EMAIL_DOMAIN.test(e));
    expect(offenders).toEqual([]);
    expect(text().match(URL_LIKE) ?? []).toEqual([]);
    expect(mapping().people.map((p) => p.displayName)).toEqual([
      'Kim Minji',
      'Lee Jun',
      'Park Seoyeon',
      'park seoyeon',
    ]);
  });

  it('links only clone ids that are demo audit file names', () => {
    const known = new Set(demoCloneIds());
    expect(known.size).toBe(12); // U15: + the studio clone
    const linked = mapping().cloneLinks.map((l) => l.cloneId);
    expect(linked.filter((id) => !known.has(id))).toEqual([]);
    expect(new Set(linked).size).toBe(linked.length);
  });

  // U15 (BR114.1): the studio clone is not in the sample mapping table either (the table is
  // not one of the U15 sample files), so it is the fourth unlinked clone.
  it('leaves four demo clones unlinked: one of refund-automation, one of billing (U7), the sandbox one and the studio one (U15)', () => {
    const linked = new Set(mapping().cloneLinks.map((l) => l.cloneId));
    const unlinked = listFiles(DEMO_ROOT)
      .filter((f) => /\/audit\/[^/]+\.md$/.test(f) && !linked.has(basename(f, '.md')))
      .map((f) => f.split('/')[0] + ':' + f.split('/').at(-3));
    expect(unlinked.sort()).toEqual([
      'billing:261021-tax-rule-update',
      'orders:261020-refund-automation',
      'sandbox:261028-prompt-playground',
      'studio:261103-prd-pilot',
    ]);
  });

  it('has two people whose names normalize to the same value (merge suggestion demo)', () => {
    const groups = new Map<string, string[]>();
    for (const p of mapping().people) {
      const key = compactName(p.displayName);
      groups.set(key, [...(groups.get(key) ?? []), p.personId]);
    }
    const pairs = [...groups.entries()].filter(([, ids]) => ids.length > 1);
    expect(pairs).toEqual([['parkseoyeon', ['p-2a9e4f7b3d58', 'p-3c5d8e1f6a73']]]);
  });
});
