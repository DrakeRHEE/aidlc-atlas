// BR80.3 token reading procedure (rules.md): resolves a Cloudscape design token's light and
// dark values from the installed theme CSS
// node_modules/@cloudscape-design/components/internal/base-theme/styles.scoped.css.
//   (1) token name camelCase -> kebab-case (colorChartsPaletteCategorical7 ->
//       color-charts-palette-categorical-7);
//   (2) the variable is '--' + kebab + '-' + a 6-character hash; exactly one such name;
//   (3) light table = blocks whose selector is exactly 'body', dark table = blocks whose
//       selector is exactly '.awsui-dark-mode:not(#\9)'; every other context block is ignored;
//   (4) dark values resolve in the light table overlaid with the dark table; var(--x, fb)
//       follows --x, at most 10 steps to a #rrggbb value;
//   (5) a token not found or a chain that does not resolve is an error (never skipped).
// Reading only; nothing is written (NFR5.1).
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { APP_ROOT } from '../../u1-walking-skeleton/server/helpers/demo.ts';

export const THEME_CSS = join(
  APP_ROOT,
  'node_modules/@cloudscape-design/components/internal/base-theme/styles.scoped.css',
);

export const LIGHT_SELECTOR = 'body';
export const DARK_SELECTOR = '.awsui-dark-mode:not(#\\9)';
const MAX_STEPS = 10;
const HEX = /^#[0-9a-f]{6}$/i;

export class TokenError extends Error {}

export interface ThemeTables {
  readonly light: ReadonlyMap<string, string>;
  readonly dark: ReadonlyMap<string, string>;
}

/**
 * (1) colorChartsPaletteCategorical7 -> color-charts-palette-categorical-7. U37 (NFR3.371,
 * LC7): the two blue chart ranges carry their range number before the step, so
 * colorChartsBlue1300 -> color-charts-blue-1-300 and colorChartsBlue11200 ->
 * color-charts-blue-1-1200; every other name reads as before.
 */
export function kebabOf(token: string): string {
  return token
    .replace(/Blue([12])(\d{3,4})$/, 'Blue$1-$2')
    .replace(/([a-z])([A-Z])/g, '$1-$2')
    .replace(/([a-zA-Z])([0-9])/g, '$1-$2')
    .toLowerCase();
}

/** Strips comments; returns the text without them. */
const withoutComments = (css: string) => css.replace(/\/\*[\s\S]*?\*\//g, '');

/** Declarations "name:value" of one block body (nested blocks are not expected here). */
function declarations(body: string): Array<[string, string]> {
  return body
    .split(';')
    .map((d) => d.trim())
    .filter((d) => d.startsWith('--'))
    .map((d) => {
      const colon = d.indexOf(':');
      return [d.slice(0, colon).trim(), d.slice(colon + 1).trim()] as [string, string];
    });
}

/** One style rule of a stylesheet: its selector, the at-rules around it and its variables. */
export interface CssBlock {
  readonly selector: string;
  /** Enclosing at-rules, outermost first (e.g. ['@layer awsui-base-theme', '@media not print']). */
  readonly atRules: readonly string[];
  readonly declarations: ReadonlyArray<readonly [name: string, value: string]>;
}

/** Every style rule of a stylesheet in file order, at-rule groups walked into. */
export function cssBlocks(css: string): CssBlock[] {
  const text = withoutComments(css);
  const out: CssBlock[] = [];
  const walk = (from: number, to: number, atRules: readonly string[]) => {
    let i = from;
    while (i < to) {
      const open = text.indexOf('{', i);
      if (open < 0 || open >= to) return;
      const selector = text.slice(i, open).trim();
      let depth = 1;
      let j = open + 1;
      while (j < to && depth > 0) {
        if (text[j] === '{') depth += 1;
        else if (text[j] === '}') depth -= 1;
        j += 1;
      }
      if (selector.startsWith('@')) walk(open + 1, j - 1, [...atRules, selector]);
      else out.push({ selector, atRules, declarations: declarations(text.slice(open + 1, j - 1)) });
      i = j;
    }
  };
  walk(0, text.length, []);
  return out;
}

/** (3) The light and dark variable tables of a theme stylesheet. */
export function themeTables(css: string): ThemeTables {
  const light = new Map<string, string>();
  const dark = new Map<string, string>();
  for (const block of cssBlocks(css)) {
    const table =
      block.selector === LIGHT_SELECTOR ? light : block.selector === DARK_SELECTOR ? dark : null;
    for (const [k, v] of table ? block.declarations : []) table!.set(k, v);
  }
  return { light, dark };
}

/** (2) The one hashed variable name of a token. */
export function variableOf(tables: ThemeTables, token: string): string {
  const pattern = new RegExp(`^--${kebabOf(token)}-[a-z0-9]{6}$`);
  const names = new Set(
    [...tables.light.keys(), ...tables.dark.keys()].filter((n) => pattern.test(n)),
  );
  if (names.size !== 1) {
    throw new TokenError(
      `token ${token}: expected one variable --${kebabOf(token)}-<hash>, found ${names.size}`,
    );
  }
  return [...names][0]!;
}

/** (4) Follows var() chains in one table to a #rrggbb value. */
function resolveIn(table: ReadonlyMap<string, string>, name: string, token: string): string {
  let current = name;
  for (let step = 0; step <= MAX_STEPS; step += 1) {
    const value = table.get(current);
    if (value === undefined) throw new TokenError(`token ${token}: ${current} has no value`);
    if (HEX.test(value)) return value.toLowerCase();
    const ref = /^var\(\s*(--[a-z0-9-]+)\s*(?:,[^)]*)?\)$/i.exec(value);
    if (!ref) throw new TokenError(`token ${token}: ${current} = ${value} is not a #rrggbb colour`);
    current = ref[1]!;
  }
  throw new TokenError(`token ${token}: the var() chain from ${name} is longer than ${MAX_STEPS}`);
}

/** The light and dark #rrggbb values of a Cloudscape token. */
export function tokenValues(tables: ThemeTables, token: string): { light: string; dark: string } {
  const name = variableOf(tables, token);
  const overlaid = new Map([...tables.light, ...tables.dark]);
  return { light: resolveIn(tables.light, name, token), dark: resolveIn(overlaid, name, token) };
}

/** The installed theme stylesheet's tables. */
export function installedTables(): ThemeTables {
  return themeTables(readFileSync(THEME_CSS, 'utf8'));
}
