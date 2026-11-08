// U21 plugin spread (C39; BR131.1-BR131.2, NFR1.212, NFR6.211): one pass over the C34
// per-project adoption summary (U16's judgement - no new judgement, no file read here) folds,
// per organization, the judgeable and unknown project counts and, per (organization, plugin),
// the adopted count. Two emit branches (review R-1):
//   (a) a pair with adopted >= 1 (Q2 A - a plugin no project of that organization enabled gets
//       no row);
//   (b) an organization with judgeable 0 and unknownCount > 0 emits one row per C34 `plugins`
//       column name (adopted 0, judgeable 0) - an unknown project always has an empty
//       enabled[], so branch (a) alone could never show that organization.
// The server never divides (review R-5): the screen formats '3/4 (75%)' and '— (분모 0)' from
// the three integers. Total function: every input gives a row list (possibly empty), outside
// calc/** so that folder's coverage owner list is unchanged (NFR11.211).
import type { AidlcAdoptionSummary, PluginSpreadRow } from '../../shared/contracts/index.ts';
import { byCodeUnit } from './calc/inputs.ts';

/**
 * The fallback display name for an organization key the directory does not list, so orgName is
 * never blank (BR131.2; the server-side Korean label follows the summary's '미분류' precedent).
 */
export const NO_ORG_NAME = '조직 없음';

interface OrgFold {
  judgeable: number;
  unknownCount: number;
  /** adopted per plugin name (names from enabled[], stamp-sourced names included). */
  readonly adopted: Map<string, number>;
}

/**
 * BR131.1: the C39 rows of one adoption summary. `orgNameOf` is the U3 directory's
 * orgKey -> display name map (the same source org-comparison uses). Sorted by orgName then
 * plugin (code units), ties broken by orgKey so the order is total.
 */
export function spreadRows(
  summary: AidlcAdoptionSummary,
  orgNameOf: ReadonlyMap<string, string>,
): PluginSpreadRow[] {
  const orgs = new Map<string, OrgFold>();
  for (const project of summary.projects) {
    let fold = orgs.get(project.orgKey);
    if (!fold) {
      fold = { judgeable: 0, unknownCount: 0, adopted: new Map() };
      orgs.set(project.orgKey, fold);
    }
    if (project.unknown) fold.unknownCount += 1;
    else fold.judgeable += 1;
    for (const name of project.enabled) {
      fold.adopted.set(name, (fold.adopted.get(name) ?? 0) + 1);
    }
  }
  const rows: PluginSpreadRow[] = [];
  for (const [orgKey, fold] of orgs) {
    const orgName = orgNameOf.get(orgKey) ?? NO_ORG_NAME;
    // Branch (a): only the pairs the organization actually uses (Q2 A).
    for (const [plugin, adopted] of fold.adopted) {
      if (adopted < 1) continue;
      rows.push({
        orgKey,
        orgName,
        plugin,
        adopted,
        judgeable: fold.judgeable,
        unknownCount: fold.unknownCount,
      });
    }
    if (fold.judgeable === 0 && fold.unknownCount > 0) {
      // Branch (b): one row per C34 column name, adopted 0 and judgeable 0 (review R-1). A name
      // branch (a) already emitted (cannot happen with C34 input - an unknown project has an
      // empty enabled[] - but the function stays total) is not doubled.
      for (const plugin of summary.plugins) {
        if (fold.adopted.has(plugin)) continue;
        rows.push({
          orgKey,
          orgName,
          plugin,
          adopted: 0,
          judgeable: 0,
          unknownCount: fold.unknownCount,
        });
      }
    }
  }
  rows.sort(
    (a, b) =>
      byCodeUnit(a.orgName, b.orgName) ||
      byCodeUnit(a.orgKey, b.orgKey) ||
      byCodeUnit(a.plugin, b.plugin),
  );
  return rows;
}
