// Fixed demo dataset checks (BR3.2, BR3.4, NFR4.1, AC1.4.3). U7 (NFR4.5): the made-up value
// check covers every file under demo/ (workspaces, demo-guide.json, people-mapping.json,
// plugin-catalog.json), and the mapping table's names come from a made-up list.
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { DEMO_ROOT, SAMPLE_ROOT, listDirs, listFiles, readJson } from './helpers/demo.ts';

const EMAIL = /[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g;
const URL_LIKE = /\b[a-z][a-z0-9+.-]*:\/\/[^\s"'<>)]+/gi;
const ALLOWED_EMAIL_DOMAIN =
  /@(?:[A-Za-z0-9-]+\.)*(?:example\.com|example\.org|[A-Za-z0-9-]+\.test)$/i;
const ALLOWED_URL = /^https:\/\/github\.com\/demo-[A-Za-z0-9-]+(?:\/[A-Za-z0-9._-]*)*$/;
/** U7: the plugin catalog's document links (made-up docs.example.com pages). */
const ALLOWED_DOC_URL = /^https:\/\/docs\.example\.com(?:\/[A-Za-z0-9._-]*)*$/;
/** U7 (AC1.4.3): the made-up people of demo/people-mapping.json. */
const MADE_UP_NAMES = ['Kim Minji', 'Lee Jun', 'Park Seoyeon', 'park seoyeon'];

interface IntentEntry {
  slug?: unknown;
  status?: unknown;
  dirName?: unknown;
}

function intentsFiles(): string[] {
  return listFiles(DEMO_ROOT).filter((f) => f.endsWith('/intents/intents.json'));
}

describe('fixed demo dataset', () => {
  it('contains only made-up emails and github.com/demo-* addresses (NFR4.1)', () => {
    const offenders: string[] = [];
    const files = listFiles(SAMPLE_ROOT);
    // U7 (NFR4.5): the whole demo/ folder, not only demo/workspaces.
    expect(files).toEqual(expect.arrayContaining(['demo-guide.json', 'people-mapping.json']));
    for (const file of files) {
      const text = readFileSync(join(SAMPLE_ROOT, file), 'utf8');
      for (const email of text.match(EMAIL) ?? []) {
        if (!ALLOWED_EMAIL_DOMAIN.test(email)) offenders.push(`${file}: ${email}`);
      }
      for (const url of text.match(URL_LIKE) ?? []) {
        if (!ALLOWED_URL.test(url) && !ALLOWED_DOC_URL.test(url)) offenders.push(`${file}: ${url}`);
      }
    }
    expect(offenders).toEqual([]);
  });

  it('names only made-up people in the sample mapping table (AC1.4.3)', () => {
    const mapping = readJson(join(SAMPLE_ROOT, 'people-mapping.json')) as {
      people: { displayName: string; emails: string[] }[];
    };
    expect(mapping.people.length).toBeGreaterThan(0);
    for (const person of mapping.people) {
      expect(MADE_UP_NAMES, person.displayName).toContain(person.displayName);
      for (const email of person.emails) expect(email).toMatch(/@example\.com$/);
    }
  });

  // U15 (BR114.1, BR114.5): the studio workspace adds 1 project, 1 team and 1 in-flight intent.
  it('has 2 organizations plus unassigned, 5 projects, 7 teams and 10 intents (BR3.4, U7 BR54.1, U8 BR68.3, U15 BR114.1)', () => {
    const workspaces = listDirs(DEMO_ROOT);
    const owners = new Set<string>();
    let unassigned = 0;
    let teams = 0;
    const statuses: string[] = [];
    let teamsWithoutIntents = 0;
    for (const ws of workspaces) {
      const marker = join(DEMO_ROOT, ws, 'atlas-workspace.json');
      if (existsSync(marker)) {
        const remote = (readJson(marker) as { remote: string }).remote;
        owners.add(new URL(remote).pathname.split('/')[1] ?? '');
      } else {
        unassigned += 1;
      }
      for (const space of listDirs(join(DEMO_ROOT, ws, 'aidlc', 'spaces'))) {
        teams += 1;
        const list = join(DEMO_ROOT, ws, 'aidlc', 'spaces', space, 'intents', 'intents.json');
        if (!existsSync(list)) {
          teamsWithoutIntents += 1;
          continue;
        }
        for (const entry of readJson(list) as IntentEntry[]) statuses.push(String(entry.status));
      }
    }
    expect(workspaces).toEqual(['billing', 'insights', 'orders', 'sandbox', 'studio']);
    expect([...owners].sort()).toEqual(['demo-data', 'demo-platform']);
    expect(unassigned).toBe(1);
    expect(teams).toBe(7);
    expect(teamsWithoutIntents).toBe(1);
    expect(statuses).toHaveLength(10);
    expect(statuses.filter((s) => s === 'in-flight')).toHaveLength(6);
    expect(statuses.filter((s) => s === 'complete')).toHaveLength(4);
  });

  it('stores every intents.json as a JSON array of entries with slug, status and a record folder', () => {
    const files = intentsFiles();
    // U15: studio adds one intents.json.
    expect(files.length).toBe(6);
    for (const file of files) {
      const parsed = readJson(join(DEMO_ROOT, file));
      expect(Array.isArray(parsed), file).toBe(true);
      for (const entry of parsed as IntentEntry[]) {
        expect(typeof entry.slug).toBe('string');
        expect(typeof entry.status).toBe('string');
        const recordDir = join(DEMO_ROOT, file, '..', String(entry.dirName));
        expect(
          existsSync(join(recordDir, 'aidlc-state.md')),
          `${file} ${String(entry.dirName)}`,
        ).toBe(true);
      }
    }
  });

  it('uses State Version 8 in every state file', () => {
    const stateFiles = listFiles(DEMO_ROOT).filter((f) => f.endsWith('/aidlc-state.md'));
    // U15: the studio intent adds one state file.
    expect(stateFiles).toHaveLength(10);
    for (const file of stateFiles) {
      const text = readFileSync(join(DEMO_ROOT, file), 'utf8');
      expect(text, file).toMatch(/^- \*\*State Version\*\*: 8$/m);
      expect(text, file).toMatch(/^- \*\*Start Date\*\*: \d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}Z$/m);
    }
  });

  it('writes workspace markers with schemaVersion 1 and an https remote', () => {
    for (const ws of ['orders', 'insights', 'billing']) {
      const marker = readJson(join(DEMO_ROOT, ws, 'atlas-workspace.json')) as Record<
        string,
        unknown
      >;
      expect(marker.schemaVersion).toBe(1);
      expect(typeof marker.remote).toBe('string');
      expect(String(marker.remote)).toMatch(ALLOWED_URL);
      expect(String(marker.remote).length).toBeLessThanOrEqual(2048);
    }
  });

  it('keeps sandbox without a marker file or Git folder so it stays unassigned', () => {
    const sandbox = join(DEMO_ROOT, 'sandbox');
    expect(existsSync(join(sandbox, 'atlas-workspace.json'))).toBe(false);
    expect(existsSync(join(sandbox, '.git'))).toBe(false);
    expect(
      existsSync(join(sandbox, 'aidlc', 'spaces', 'experiments', 'intents', 'intents.json')),
    ).toBe(false);
  });
});
