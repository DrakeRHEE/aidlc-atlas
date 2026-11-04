// BR44.1 entry checks and the BR44.2 read-time re-check (NFR2.33-NFR2.35): every problem comes
// back as { field, reason } with fixed words, never the value sent.
import { describe, expect, it } from 'vitest';
import {
  checkEntry,
  isCatalogId,
  toSafeHttpUrl,
  type CheckContext,
} from '../../../src/server/u6-governance/catalog/validate.ts';
import { readEntries } from '../../../src/server/u6-governance/catalog/demo.ts';
import { nfkcLower } from '../../../src/server/u6-governance/rules/text.ts';

const TOKEN = 'tok_made_up_value_123456';
const ctx = (taken: string[] = []): CheckContext => ({
  takenNames: new Set(taken.map(nfkcLower)),
  secrets: [TOKEN],
});
const valid = { name: 'jira-sync', tool: '지라', harnessAvailability: { claude: true } };
const problems = (input: unknown, taken: string[] = []) => {
  const result = checkEntry(input, ctx(taken));
  return result.ok ? [] : result.fields;
};

describe('catalog entry checks (BR44.1)', () => {
  it('needs a trimmed name and tool of 1 to 100 characters', () => {
    expect(problems({ ...valid, name: '   ' })).toEqual([{ field: 'name', reason: 'required' }]);
    expect(problems({ ...valid, name: 'a'.repeat(101) })).toEqual([
      { field: 'name', reason: 'too-long' },
    ]);
    expect(problems({ harnessAvailability: {} })).toEqual([
      { field: 'name', reason: 'required' },
      { field: 'tool', reason: 'required' },
    ]);
    const ok = checkEntry({ ...valid, name: `  ${'가'.repeat(100)}  ` }, ctx());
    expect(ok.ok && ok.entry.name).toBe('가'.repeat(100));
    expect(ok.ok && ok.entry.harnessAvailability).toEqual({
      claude: true,
      kiro: false,
      codex: false,
      cursor: false,
      opencode: false,
      copilot: false,
    });
  });

  it('counts name, tool and description in characters (code points), links in ASCII length', () => {
    const emoji = '😀';
    expect(emoji.length).toBe(2);
    expect(problems({ ...valid, name: emoji.repeat(100) })).toEqual([]);
    expect(problems({ ...valid, name: emoji.repeat(101) })).toEqual([
      { field: 'name', reason: 'too-long' },
    ]);
    expect(problems({ ...valid, tool: emoji.repeat(100) })).toEqual([]);
    expect(problems({ ...valid, description: emoji.repeat(500) })).toEqual([]);
    expect(problems({ ...valid, description: emoji.repeat(501) })).toEqual([
      { field: 'description', reason: 'too-long' },
    ]);
    expect(problems({ ...valid, pluginIds: { claude: 'a'.repeat(100) } })).toEqual([]);
  });

  it('refuses a name that differs from another only in case or width (NFKC)', () => {
    expect(problems({ ...valid, name: 'JIRA-Sync' }, ['jira-sync'])).toEqual([
      { field: 'name', reason: 'duplicate' },
    ]);
    expect(problems({ ...valid, name: 'ｊｉｒａ-sync' }, ['jira-sync'])).toEqual([
      { field: 'name', reason: 'duplicate' },
    ]);
    expect(problems({ ...valid, name: 'jira-sync-2' }, ['jira-sync'])).toEqual([]);
  });

  it('keeps only ASCII http(s) links without user info', () => {
    expect(problems({ ...valid, docLink: 'javascript:alert(1)' })).toEqual([
      { field: 'docLink', reason: 'not-http-url' },
    ]);
    expect(problems({ ...valid, docLink: 'https://u:p@docs.example.com/x' })).toEqual([
      { field: 'docLink', reason: 'has-credentials' },
    ]);
    expect(problems({ ...valid, docLink: 'https://문서.example.com/' })).toEqual([
      { field: 'docLink', reason: 'not-ascii' },
    ]);
    expect(problems({ ...valid, docLink: 'not a url' })).toEqual([
      { field: 'docLink', reason: 'not-http-url' },
    ]);
    expect(toSafeHttpUrl('HTTPS://docs.example.com/a b')).toEqual({
      ok: true,
      href: 'https://docs.example.com/a%20b',
    });
  });

  it('refuses unknown harness keys, __proto__ included, without changing any prototype', () => {
    const body = JSON.parse(
      '{"name":"x","tool":"y","harnessAvailability":{"__proto__":{"polluted":true}},' +
        '"pluginIds":{"vim":"a@b"}}',
    ) as unknown;
    expect(problems(body)).toEqual([
      { field: 'harnessAvailability', reason: 'unknown-harness' },
      { field: 'pluginIds', reason: 'unknown-harness' },
    ]);
    const ok = checkEntry({ ...valid, pluginIds: { claude: ' jira-sync@co ' } }, ctx());
    expect(ok.ok && Object.getPrototypeOf(ok.entry.pluginIds)).toBeNull();
    expect(ok.ok && ok.entry.pluginIds.claude).toBe('jira-sync@co');
    expect(({} as { polluted?: unknown }).polluted).toBeUndefined();
  });

  it('checks every value type itself (Ajv coercion is not trusted)', () => {
    expect(problems({ ...valid, name: 123 })).toEqual([{ field: 'name', reason: 'type' }]);
    expect(problems({ ...valid, harnessAvailability: { claude: 'yes' } })).toEqual([
      { field: 'harnessAvailability.claude', reason: 'type' },
    ]);
    expect(problems({ ...valid, harnessAvailability: [true] })).toEqual([
      { field: 'harnessAvailability', reason: 'type' },
    ]);
    expect(problems({ ...valid, pluginIds: { claude: 'has space' } })).toEqual([
      { field: 'pluginIds.claude', reason: 'not-ascii' },
    ]);
    expect(problems({ ...valid, pluginIds: { kiro: 'a'.repeat(101) } })).toEqual([
      { field: 'pluginIds.kiro', reason: 'too-long' },
    ]);
    expect(problems([valid])).toEqual([{ field: 'entry', reason: 'type' }]);
  });

  it('refuses control characters, but lets a description keep line breaks', () => {
    expect(problems({ ...valid, name: 'a\u0007b' })).toEqual([
      { field: 'name', reason: 'control-char' },
    ]);
    expect(problems({ ...valid, description: 'line one\nline two' })).toEqual([]);
    expect(problems({ ...valid, description: 'tab\there' })).toEqual([
      { field: 'description', reason: 'control-char' },
    ]);
    expect(problems({ ...valid, description: 'x'.repeat(501) })).toEqual([
      { field: 'description', reason: 'too-long' },
    ]);
  });

  it('refuses a token value in any text field, naming the field only (NFR2.35)', () => {
    const found = problems({
      name: `a${TOKEN}`,
      tool: TOKEN,
      description: `see ${TOKEN}`,
      docLink: `https://docs.example.com/?t=${TOKEN}`,
      pluginIds: { claude: TOKEN },
    });
    expect(found).toEqual([
      { field: 'name', reason: 'contains-token' },
      { field: 'tool', reason: 'contains-token' },
      { field: 'description', reason: 'contains-token' },
      { field: 'docLink', reason: 'contains-token' },
      { field: 'pluginIds.claude', reason: 'contains-token' },
    ]);
    expect(JSON.stringify(found)).not.toContain(TOKEN);
  });

  it('re-checks a hand-edited saved list: bad entries out, bad links blanked (BR44.2)', () => {
    const base = {
      catalogId: 'cat-aaaaaaaaaaaa',
      name: 'keep',
      tool: 't',
      harnessAvailability: { claude: true },
      updatedAt: '2026-10-01T00:00:00.000Z',
    };
    const { entries, dropped } = readEntries([
      { ...base, docLink: 'javascript:alert(1)' },
      { ...base, catalogId: 'cat-bbbbbbbbbbbb', name: 'KEEP' },
      { ...base, catalogId: 'bad-id', name: 'other' },
      { ...base, catalogId: 'cat-cccccccccccc', name: 'third', harnessAvailability: { vim: true } },
      { ...base, catalogId: 'cat-dddddddddddd', name: 'fine', updatedAt: 'yesterday' },
      'not an object',
      { ...base, catalogId: 'cat-eeeeeeeeeeee', name: 'ok', docLink: 'https://docs.example.com' },
    ]);
    expect(entries.map((e) => [e.catalogId, e.name, e.docLink])).toEqual([
      ['cat-aaaaaaaaaaaa', 'keep', null],
      ['cat-eeeeeeeeeeee', 'ok', 'https://docs.example.com/'],
    ]);
    expect(dropped).toBe(5);
    expect(isCatalogId('cat-ABCDEFGHIJKL')).toBe(false);
  });
});
