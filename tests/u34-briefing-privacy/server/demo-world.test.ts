// U34 demo world (AC2.2.1, AC2.2.2, AC2.3.1, AC2.3.2, AC2.3.4; BR341.1, BR341.2, BR346.3,
// BR347.4; NFR2.341-NFR2.344; security-design.md section 7): briefings of every demo space and
// intent made through the real doors and the fake port, then four places searched - the packs the
// port received, the whole port requests, the cache file bytes and the log lines - for every record
// text of 10+ characters (20 or more: the demo's own, then made-up ones), every known name and
// e-mail, and every person key; the screen answers carry no person key; every pack string sits in
// a BR341.1 place. The fact and pseudonym counts are printed for the code summary.
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { BriefingState, FactPack } from '../../../src/shared/contracts/index.ts';
import { BRIEFINGS_DIR } from '../../../src/server/app-settings/index.ts';
import { UNRESOLVED_PERSON_PREFIX } from '../../../src/shared/contracts/index.ts';
import type { BriefingScopeQuery } from '../../../src/server/u11-briefing/briefing/service.ts';
import { settle } from '../../u33-briefing-thread/fixtures/briefing-doors.ts';
import { demoWorld, type DemoWorld } from '../fixtures/demo-world.ts';
import { packText, stringViolations } from '../fixtures/pack-scan.ts';

let world: DemoWorld;
const screens: BriefingState[] = [];

async function make(scope: BriefingScopeQuery): Promise<void> {
  const { packHash } = (await world.service.state(scope, 'ko')).data;
  await world.service.generate({ scope, lang: 'ko', packHash, regenerate: false });
  await settle();
  await world.service.idle();
  screens.push((await world.service.state(scope, 'ko')).data);
}

beforeAll(async () => {
  world = await demoWorld();
  for (const key of world.spaceKeys) await make({ kind: 'space', key });
  for (const key of world.intentKeys) await make({ kind: 'intent', key });
}, 120_000);
afterAll(async () => {
  await world.cleanup();
});

const packs = (): FactPack[] => world.port.calls.map((c) => c.pack);
const cacheBytes = (): string =>
  readdirSync(join(world.dataDir, BRIEFINGS_DIR))
    .map((name) => readFileSync(join(world.dataDir, BRIEFINGS_DIR, name), 'utf8'))
    .join('\n');
const latin = /^[a-z0-9 .,'_@+-]+$/u;
/** BR346.3: the known texts the index takes (short names are left out of the judgement too). */
const indexed = (text: string): boolean => {
  const t = text.normalize('NFKC').toLowerCase().trim();
  return Array.from(t).length >= (latin.test(t) ? 3 : 2);
};

function knownNames(): string[] {
  const out = new Set<string>();
  for (const p of world.people.people) {
    out.add(p.displayName);
    for (const e of p.emails) out.add(e);
  }
  for (const a of world.people.attributions) {
    for (const g of a.gitAuthors) {
      out.add(g.name);
      out.add(g.email);
    }
  }
  // Review Minor 1: the U4 lane names of human decisions are the third source (BR346.1).
  for (const lane of world.laneNames) out.add(lane);
  return [...out].filter(indexed);
}

function personKeys(): string[] {
  const out = new Set<string>();
  for (const p of world.people.people) out.add(p.personId);
  for (const a of world.people.attributions) {
    out.add(a.personId ?? `${UNRESOLVED_PERSON_PREFIX}${a.cloneId}`);
  }
  return [...out];
}

describe('U34 demo world: no record text, name or person key leaves (NFR2.341-NFR2.344)', () => {
  it('has 20+ record texts of 10+ characters, at least 10 of them from the demo data', () => {
    const { demo, madeUp } = world.rawTexts;
    console.info(`u34 demo raw texts: demo ${demo.length}, made up ${madeUp.length}`);
    expect(demo.length).toBeGreaterThanOrEqual(10);
    expect(demo.length + madeUp.length).toBeGreaterThanOrEqual(20);
    expect(packs().length).toBe(world.spaceKeys.length + world.intentKeys.length);
  });

  it('finds none of the record texts in the packs, the requests, the cache files or the logs', () => {
    const places = {
      packs: packs().map(packText).join('\n'),
      requests: JSON.stringify(world.port.calls),
      cache: cacheBytes(),
      logs: world.log.text(),
    };
    expect(places.cache.length).toBeGreaterThan(0);
    const found: string[] = [];
    for (const text of [...world.rawTexts.demo, ...world.rawTexts.madeUp]) {
      for (const [place, body] of Object.entries(places)) {
        if (body.includes(text)) found.push(`${place}: ${text}`);
      }
    }
    expect(found).toEqual([]);
  });

  it('finds no known name, e-mail or person key there, and no person key on the screen', () => {
    const names = knownNames();
    const keys = personKeys();
    expect(names.length).toBeGreaterThan(3);
    const places = {
      packs: packs().map(packText).join('\n'),
      requests: JSON.stringify(world.port.calls),
      cache: cacheBytes(),
      logs: world.log.text(),
    };
    const found: string[] = [];
    for (const [place, body] of Object.entries(places)) {
      for (const name of [...names, ...keys]) {
        if (body.includes(name)) found.push(`${place}: ${name}`);
      }
    }
    const screen = JSON.stringify(screens);
    for (const key of keys) if (screen.includes(key)) found.push(`screen: ${key}`);
    expect(found).toEqual([]);
  });

  it('keeps every pack string in a BR341.1 place and form (both scopes)', () => {
    const bad = packs().flatMap((p) => stringViolations(p).map((b) => `${p.scope.kind}: ${b}`));
    expect(bad).toEqual([]);
    expect(new Set(packs().map((p) => p.scope.kind))).toEqual(new Set(['space', 'intent']));
  });

  it('carries person facts and pseudonyms; prints the counts of every scope', () => {
    const rows = packs().map((p) => {
      const persons = p.facts.filter((f) => f.subject.kind === 'person').length;
      const pseudonyms = new Set(packText(p).match(/사람 [1-9][0-9]*/gu) ?? []).size;
      const scope = `${p.scope.kind}:${p.scope.label}`;
      return { scope, facts: p.facts.length, persons, pseudonyms };
    });
    for (const r of rows) {
      console.info(
        `u34 demo pack ${r.scope}: facts ${r.facts} (U33 ${r.facts - r.persons}), person facts ${r.persons}, pseudonyms ${r.pseudonyms}`,
      );
    }
    expect(rows.some((r) => r.persons > 0)).toBe(true);
    expect(rows.every((r) => r.pseudonyms >= r.persons)).toBe(true);
    expect(screens.every((s) => s.state === 'done')).toBe(true);
  });
});
