// U34 test helper (BR341.1, NFR2.342; security-design.md section 7): walks every string of a fact
// pack's JSON and returns the ones that are not in an allowed place in the allowed form. The
// places are the BR341.1 table: scope.kind, scope.label, asOf, staleAsOf, facts[].id / kind /
// subject.kind / subject.label / value (an enum value) / unit / source, and U43's termId (a glossary
// id). A name text holds the
// BR342.2 kept characters only, at most 120 code points; a person label is '사람 N' only.
import {
  FACT_KINDS,
  FACT_SUBJECT_KINDS,
  FACT_UNITS,
  type FactPack,
} from '../../../src/shared/contracts/index.ts';
import { FACT_SOURCES } from '../../../src/server/u11-briefing/briefing/fact-pack.ts';
import { GLOSSARY_IDS } from '../../../src/shared/glossary/glossary.ts';

const ISO = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/;
const NAME_TEXT = /^[\p{L}\p{M}\p{N} _.,:/()#&+'-]+$/u;
const PERSON = /^사람 [1-9][0-9]*$/u;
const ENUM_VALUE = /^[a-z][a-z0-9-]{0,39}$/;
const FACT_ID = /^f-[1-9][0-9]*$/;
const KINDS: ReadonlySet<string> = new Set(FACT_KINDS);
const SUBJECTS: ReadonlySet<string> = new Set(FACT_SUBJECT_KINDS);
const UNITS: ReadonlySet<string> = new Set(FACT_UNITS);
const SOURCES: ReadonlySet<string> = new Set(FACT_SOURCES);
/** U43 (security-design.md SD-2): the place facts[].termId holds a glossary id only. */
const TERM_IDS: ReadonlySet<string> = new Set(GLOSSARY_IDS);

const isNameText = (s: string): boolean => NAME_TEXT.test(s) && Array.from(s).length <= 120;

/** Every [path, string] of a JSON value (paths like facts.3.subject.label). */
function stringsOf(value: unknown, path: string, out: [string, string][]): [string, string][] {
  if (typeof value === 'string') out.push([path, value]);
  else if (Array.isArray(value)) value.forEach((v, i) => stringsOf(v, `${path}.${i}`, out));
  else if (value !== null && typeof value === 'object') {
    for (const [k, v] of Object.entries(value)) stringsOf(v, path === '' ? k : `${path}.${k}`, out);
  }
  return out;
}

/** BR341.1: the strings of the pack outside the table or in another form ([] when clean). */
export function stringViolations(pack: FactPack): string[] {
  const json = JSON.parse(JSON.stringify(pack)) as unknown;
  const bad: string[] = [];
  for (const [path, s] of stringsOf(json, '', [])) {
    const fact = /^facts\.(\d+)\.(.+)$/.exec(path);
    const field = fact ? fact[2]! : path;
    const subjectKind = fact ? pack.facts[Number(fact[1])]!.subject.kind : null;
    const ok =
      field === 'scope.kind'
        ? // U44 (SD-2): the org scope is an allowed place too (its label 'organization').
          s === 'org' || s === 'space' || s === 'intent'
        : field === 'scope.label'
          ? isNameText(s)
          : field === 'asOf' || field === 'staleAsOf'
            ? ISO.test(s) && fact === null
            : field === 'id'
              ? FACT_ID.test(s)
              : field === 'kind'
                ? KINDS.has(s)
                : field === 'subject.kind'
                  ? SUBJECTS.has(s)
                  : field === 'subject.label'
                    ? subjectKind === 'person'
                      ? PERSON.test(s)
                      : isNameText(s)
                    : field === 'value'
                      ? ENUM_VALUE.test(s)
                      : field === 'unit'
                        ? UNITS.has(s)
                        : field === 'source'
                          ? SOURCES.has(s)
                          : // U43 (BR438.1, SD-2): a term id is one of the six glossary ids.
                            field === 'termId'
                            ? TERM_IDS.has(s)
                            : false;
    if (!ok) bad.push(`${path}=${s}`);
  }
  return bad;
}

/** The pack's JSON as the model would receive it (the stableJson the tests search). */
export const packText = (pack: FactPack): string => JSON.stringify(pack);
