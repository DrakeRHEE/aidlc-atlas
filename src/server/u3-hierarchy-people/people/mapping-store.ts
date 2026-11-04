// The people mapping table (PeopleResolver; BR18.6, BR18.8, NFR3.3, NFR3.4, NFR6.23-NFR6.26,
// NFR6.29).
// - One section per data mode: real -> people-mapping, demo -> people-mapping-demo (BR16.8).
// - Demo mode: the read-only <app root>/demo/people-mapping.json is the base; a saved demo
//   section replaces it as a whole, and clearing the demo section brings the base back
//   (BR18.8). A broken demo file gives an empty table and `demoBroken` (NFR6.25).
// - Saving checks the whole table first (validateMapping), then compares baseUpdatedAt with
//   the saved updatedAt inside updateSection's change: a different value throws 409 and
//   nothing is written (NFR6.26). The mirror and version change only after a successful save.
import { readFile, stat } from 'node:fs/promises';
import { join } from 'node:path';
import {
  MAX_CLONE_ID_LENGTH,
  MAX_DISPLAY_NAME_LENGTH,
  MAX_EMAIL_LENGTH,
  PERSON_ID_PATTERN,
  type BotOverride,
  type CloneLink,
  type DataMode,
  type FieldReasonCode,
  type MappingPerson,
  type PeopleMapping,
} from '../../../shared/contracts/index.ts';
import { HttpError } from '../../http/errors.ts';
import type { U3Logger, U3Settings } from '../settings-port.ts';
import { hasControlChar } from '../directory/text.ts';

export const MAPPING_SECTIONS: Readonly<Record<DataMode, string>> = {
  real: 'people-mapping',
  demo: 'people-mapping-demo',
};
export const DEMO_MAPPING_FILE = join('demo', 'people-mapping.json');
export const EMPTY_MAPPING: PeopleMapping = Object.freeze({
  people: [],
  cloneLinks: [],
  botOverrides: [],
  updatedAt: null,
});
const MAX_ITEMS = 100_000;

type Table = Omit<PeopleMapping, 'updatedAt'>;

const isObject = (v: unknown): v is Record<string, unknown> =>
  typeof v === 'object' && v !== null && !Array.isArray(v);
const isStringArray = (v: unknown): v is string[] =>
  Array.isArray(v) && v.every((x) => typeof x === 'string');

/** Shape check of a saved section (C16); semantic rules are checked when saving. */
export function parseMapping(raw: Record<string, unknown>): PeopleMapping | null {
  const people = raw.people ?? [];
  const cloneLinks = raw.cloneLinks ?? [];
  const botOverrides = raw.botOverrides ?? [];
  if (!Array.isArray(people) || !Array.isArray(cloneLinks) || !Array.isArray(botOverrides)) {
    return null;
  }
  const outPeople: MappingPerson[] = [];
  for (const p of people as unknown[]) {
    if (!isObject(p) || typeof p.personId !== 'string' || typeof p.displayName !== 'string')
      return null;
    if (!isStringArray(p.emails)) return null;
    outPeople.push({ personId: p.personId, displayName: p.displayName, emails: p.emails });
  }
  const outLinks: CloneLink[] = [];
  for (const l of cloneLinks as unknown[]) {
    if (!isObject(l) || typeof l.cloneId !== 'string' || typeof l.personId !== 'string')
      return null;
    outLinks.push({ cloneId: l.cloneId, personId: l.personId });
  }
  const outBots: BotOverride[] = [];
  for (const b of botOverrides as unknown[]) {
    if (!isObject(b) || typeof b.email !== 'string' || typeof b.isBot !== 'boolean') return null;
    outBots.push({ email: b.email, isBot: b.isBot });
  }
  const updatedAt = raw.updatedAt;
  if (updatedAt !== undefined && updatedAt !== null && typeof updatedAt !== 'string') return null;
  return {
    people: outPeople,
    cloneLinks: outLinks,
    botOverrides: outBots,
    updatedAt: typeof updatedAt === 'string' ? updatedAt : null,
  };
}

export type MappingCheck =
  | { readonly ok: true; readonly mapping: Table }
  | { readonly ok: false; readonly field: string; readonly reason: FieldReasonCode };

const fail = (field: string, reason: FieldReasonCode): MappingCheck => ({
  ok: false,
  field,
  reason,
});

/** BR18.6 e-mail form: lower case, one '@' with text on both sides, at most 320 characters. */
export function normalizeEmail(value: unknown): string | null {
  if (typeof value !== 'string') return null;
  const email = value.trim().toLowerCase();
  if (email.length === 0 || email.length > MAX_EMAIL_LENGTH || hasControlChar(email)) return null;
  const at = email.indexOf('@');
  if (at <= 0 || at !== email.lastIndexOf('@') || at === email.length - 1) return null;
  for (const ch of email) if (ch.trim() === '') return null;
  return email;
}

function isCloneId(value: unknown): value is string {
  return (
    typeof value === 'string' &&
    value.length >= 1 &&
    value.length <= MAX_CLONE_ID_LENGTH &&
    !value.includes('/') &&
    !value.includes('\\') &&
    !hasControlChar(value)
  );
}

function checkPeople(people: unknown, out: MappingPerson[]): MappingCheck | null {
  if (!Array.isArray(people)) return fail('people', 'type');
  if (people.length > MAX_ITEMS) return fail('people', 'length');
  const ids = new Set<string>();
  const owners = new Set<string>();
  for (const [i, p] of (people as unknown[]).entries()) {
    const at = `people[${i}]`;
    if (!isObject(p)) return fail(at, 'type');
    if (typeof p.personId !== 'string' || !PERSON_ID_PATTERN.test(p.personId))
      return fail(`${at}.personId`, 'format');
    if (ids.has(p.personId)) return fail(`${at}.personId`, 'duplicate');
    ids.add(p.personId);
    const name = typeof p.displayName === 'string' ? p.displayName.trim() : null;
    if (name === null) return fail(`${at}.displayName`, 'type');
    if (name === '' || name.length > MAX_DISPLAY_NAME_LENGTH)
      return fail(`${at}.displayName`, 'length');
    if (hasControlChar(name)) return fail(`${at}.displayName`, 'format');
    if (!Array.isArray(p.emails)) return fail(`${at}.emails`, 'type');
    const emails: string[] = [];
    for (const [j, raw] of (p.emails as unknown[]).entries()) {
      const email = normalizeEmail(raw);
      if (email === null) return fail(`${at}.emails[${j}]`, 'format');
      if (emails.includes(email)) continue;
      if (owners.has(email)) return fail(`${at}.emails[${j}]`, 'duplicate');
      owners.add(email);
      emails.push(email);
    }
    out.push({ personId: p.personId, displayName: name, emails });
  }
  return null;
}

function checkLinks(
  links: unknown,
  ids: ReadonlySet<string>,
  out: CloneLink[],
): MappingCheck | null {
  if (!Array.isArray(links)) return fail('cloneLinks', 'type');
  if (links.length > MAX_ITEMS) return fail('cloneLinks', 'length');
  const seen = new Set<string>();
  for (const [i, l] of (links as unknown[]).entries()) {
    const at = `cloneLinks[${i}]`;
    if (!isObject(l)) return fail(at, 'type');
    if (!isCloneId(l.cloneId)) return fail(`${at}.cloneId`, 'format');
    if (seen.has(l.cloneId)) return fail(`${at}.cloneId`, 'duplicate');
    seen.add(l.cloneId);
    if (typeof l.personId !== 'string' || !ids.has(l.personId))
      return fail(`${at}.personId`, 'unknown-person');
    out.push({ cloneId: l.cloneId, personId: l.personId });
  }
  return null;
}

function checkBots(bots: unknown, out: BotOverride[]): MappingCheck | null {
  if (!Array.isArray(bots)) return fail('botOverrides', 'type');
  if (bots.length > MAX_ITEMS) return fail('botOverrides', 'length');
  const seen = new Set<string>();
  for (const [i, b] of (bots as unknown[]).entries()) {
    const at = `botOverrides[${i}]`;
    if (!isObject(b)) return fail(at, 'type');
    const email = normalizeEmail(b.email);
    if (email === null) return fail(`${at}.email`, 'format');
    if (seen.has(email)) return fail(`${at}.email`, 'duplicate');
    seen.add(email);
    if (typeof b.isBot !== 'boolean') return fail(`${at}.isBot`, 'type');
    out.push({ email, isBot: b.isBot });
  }
  return null;
}

/**
 * BR18.6: checks a whole mapping table and returns it normalized (trimmed names, lower-case
 * e-mails). The first problem is returned as { field, reason } - never the bad value.
 */
export function validateMapping(input: unknown): MappingCheck {
  if (!isObject(input)) return fail('mapping', 'type');
  const people: MappingPerson[] = [];
  const cloneLinks: CloneLink[] = [];
  const botOverrides: BotOverride[] = [];
  const problem =
    checkPeople(input.people ?? [], people) ??
    checkLinks(input.cloneLinks ?? [], new Set(people.map((p) => p.personId)), cloneLinks) ??
    checkBots(input.botOverrides ?? [], botOverrides);
  return problem ?? { ok: true, mapping: { people, cloneLinks, botOverrides } };
}

/** Upper bound for demo/people-mapping.json (the saved table's own limit is 2MB, NFR1.32). */
const DEMO_MAPPING_MAX_BYTES = 2 * 1024 * 1024;

export interface DemoBase {
  readonly mapping: PeopleMapping;
  /** True when demo/people-mapping.json could not be read (NFR6.25). */
  readonly broken: boolean;
}

/** BR18.8: the repository's demo mapping table; a broken file gives an empty table. */
export async function loadDemoMapping(appRoot: string): Promise<DemoBase> {
  let text: string;
  try {
    const file = join(appRoot, DEMO_MAPPING_FILE);
    // Any read failure (missing, unreadable, a directory, too large) means an empty table.
    if ((await stat(file)).size > DEMO_MAPPING_MAX_BYTES)
      return { mapping: EMPTY_MAPPING, broken: true };
    text = await readFile(file, 'utf8');
  } catch {
    return { mapping: EMPTY_MAPPING, broken: true };
  }
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    return { mapping: EMPTY_MAPPING, broken: true };
  }
  const checked = validateMapping(raw);
  if (!checked.ok) return { mapping: EMPTY_MAPPING, broken: true };
  return { mapping: { ...checked.mapping, updatedAt: null }, broken: false };
}

export interface MappingMirror {
  /** The table in effect for the mode (demo: the saved demo section, else the demo base). */
  readonly mapping: PeopleMapping;
  readonly version: number;
  /** Demo mode only: the table is the repository's demo base (nothing saved yet). */
  readonly isDemoBase: boolean;
  readonly demoBroken: boolean;
}

export interface MappingStoreOptions {
  readonly settings: U3Settings;
  readonly logger: U3Logger;
  readonly appRoot: string;
  readonly now?: () => Date;
}

function freezeMapping(mapping: PeopleMapping): PeopleMapping {
  return Object.freeze({
    people: Object.freeze(
      mapping.people.map((p) => Object.freeze({ ...p, emails: [...p.emails] })),
    ),
    cloneLinks: Object.freeze(mapping.cloneLinks.map((l) => Object.freeze({ ...l }))),
    botOverrides: Object.freeze(mapping.botOverrides.map((b) => Object.freeze({ ...b }))),
    updatedAt: mapping.updatedAt,
  });
}

export class MappingStore {
  private readonly mirrors = new Map<DataMode, MappingMirror>();
  private readonly loading = new Map<DataMode, Promise<void>>();
  private demoBase: Promise<DemoBase> | null = null;
  /** The demo base once loaded (always loaded before a demo mirror exists). */
  private demoValue: DemoBase | null = null;
  private readonly options: MappingStoreOptions;

  constructor(options: MappingStoreOptions) {
    this.options = options;
  }

  /** NFR6.25: read on first use in demo mode, then kept in memory. */
  private demo(): Promise<DemoBase> {
    this.demoBase ??= loadDemoMapping(this.options.appRoot).then(
      (base) => {
        this.demoValue = base;
        return base;
      },
      (err: unknown) => {
        // Never keep a failed load: the next request tries again.
        this.demoBase = null;
        throw err;
      },
    );
    return this.demoBase;
  }

  private async mirrorFor(
    mode: DataMode,
    stored: PeopleMapping,
    version: number,
  ): Promise<MappingMirror> {
    if (mode === 'demo' && stored.updatedAt === null) {
      const base = await this.demo();
      return {
        mapping: freezeMapping(base.mapping),
        version,
        isDemoBase: true,
        demoBroken: base.broken,
      };
    }
    const demoBroken = mode === 'demo' ? (await this.demo()).broken : false;
    return { mapping: freezeMapping(stored), version, isDemoBase: false, demoBroken };
  }

  ensure(mode: DataMode): Promise<void> {
    if (this.mirrors.has(mode)) return Promise.resolve();
    let pending = this.loading.get(mode);
    if (!pending) {
      pending = this.options.settings
        .readParsedSection(MAPPING_SECTIONS[mode], parseMapping, EMPTY_MAPPING)
        .then((stored) => this.mirrorFor(mode, stored, 0))
        .then((mirror) => {
          if (!this.mirrors.has(mode)) this.mirrors.set(mode, mirror);
        })
        .finally(() => this.loading.delete(mode));
      this.loading.set(mode, pending);
    }
    return pending;
  }

  peek(mode: DataMode): MappingMirror | undefined {
    return this.mirrors.get(mode);
  }

  private nextUpdatedAt(previous: string | null): string {
    let now = (this.options.now ?? (() => new Date()))();
    if (previous !== null && now.toISOString() <= previous) {
      now = new Date(Date.parse(previous) + 1);
    }
    return now.toISOString();
  }

  /** BR18.6: replaces the mode's table when baseUpdatedAt matches; returns the saved table. */
  async save(mode: DataMode, table: Table, baseUpdatedAt: string | null): Promise<PeopleMapping> {
    await this.ensure(mode);
    const saved = await this.options.settings.updateSection(
      MAPPING_SECTIONS[mode],
      parseMapping,
      EMPTY_MAPPING,
      (current) => {
        if (current.updatedAt !== baseUpdatedAt) {
          throw new HttpError(409, 'CONFLICT', { reason: 'stale-mapping' });
        }
        return { ...table, updatedAt: this.nextUpdatedAt(current.updatedAt) };
      },
    );
    this.commit(mode, saved);
    this.options.logger.info(
      {
        event: 'people-mapping-saved',
        mode,
        people: saved.people.length,
        cloneLinks: saved.cloneLinks.length,
        botOverrides: saved.botOverrides.length,
      },
      'people mapping saved',
    );
    return this.mirrors.get(mode)!.mapping;
  }

  /** BR18.8 [Reset the demo mapping]: clears the demo section, so the demo base applies again. */
  async resetDemo(): Promise<PeopleMapping> {
    await this.ensure('demo');
    const saved = await this.options.settings.updateSection(
      MAPPING_SECTIONS.demo,
      parseMapping,
      EMPTY_MAPPING,
      () => EMPTY_MAPPING,
    );
    this.commit('demo', saved);
    this.options.logger.info(
      { event: 'people-mapping-saved', mode: 'demo', people: 0, cloneLinks: 0, botOverrides: 0 },
      'demo people mapping reset',
    );
    return this.mirrors.get('demo')!.mapping;
  }

  /** The saved value becomes the mirror and the version goes up in one synchronous step. */
  private commit(mode: DataMode, saved: PeopleMapping): void {
    const demo = mode === 'demo' ? this.demoValue : null;
    const version = (this.mirrors.get(mode)?.version ?? 0) + 1;
    const isBase = demo !== null && saved.updatedAt === null;
    this.mirrors.set(mode, {
      mapping: freezeMapping(isBase ? demo.mapping : saved),
      version,
      isDemoBase: isBase,
      demoBroken: demo?.broken ?? false,
    });
  }
}
