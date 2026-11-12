// U28 AC9.1.1 acceptance test (US9.1; BR261.1, BR261.3; NFR7.282). The three meaning families
// - decision kinds, phases and the plugin stage - have one shared variable per meaning, and
// every screen file under src/web draws them only through it. Two checks over every .ts, .tsx
// and .css file outside the two colour definition files:
//   (1) reference check: no family token name, and no declaration of a family variable;
//   (2) value check: no family light / dark graphic hex, except the allowlist below (a value that
//       is equal by chance in a place with another meaning, recorded in functional-spec.md
//       section 5 for Build and Test to move to the deferred backlog). A new overlap fails.
// Matching rules (security-design.md section 3): hex case-insensitive, 6 digits only (3-digit
// shorthand is not used for these values); token names end at a digit boundary
// (Categorical1(?!\d)) so the model tokens 10-19 are not caught.
import { readdirSync, readFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { describe, expect, it } from 'vitest';
import { SEMANTIC_COLORS } from '../../../src/web/app-shell/visual/theme-values.ts';
import { APP_ROOT } from '../../u1-walking-skeleton/server/helpers/demo.ts';

const WEB_ROOT = join(APP_ROOT, 'src/web');
// CI fix after U28 (NFR10.1): the token names and hex values moved from colors.ts to
// theme-values.ts (kept out of the first-screen bundle), so theme-values.ts is now the
// definition file; colors.ts holds no token or hex and is scanned like any screen file.
const DEFINITION_FILES = new Set([
  'src/web/app-shell/visual/theme-values.ts',
  'src/web/app-shell/visual/semantic-colors.css',
]);
const FAMILY_RANGES = new Set(['kind', 'phase', 'plugin']);
/** The shared neutral token (kind.autonomous border) is not a family's own colour. */
const NEUTRAL_TOKEN = 'colorChartsStatusNeutral';

interface AllowedOverlap {
  readonly file: string;
  readonly value: string;
  readonly meaning: string;
  readonly reason: string;
}

/**
 * The overlaps allowed (file + value). U37 (BR374.1, BR376.1): empty - the two rows of U28
 * (the decision graph person lane colour #c33d69 = phase.inception light, and the settings
 * switch "on" background #2ea597 = phase.construction light) were removed when U37 moved the
 * person lanes to --atlas-g-person-* and the switch to --atlas-shell-interactive. Adding a row
 * needs the requester's approval (team.md Code Style Q7 A).
 */
const ALLOWLIST: readonly AllowedOverlap[] = [];

interface SourceFile {
  readonly path: string;
  readonly text: string;
}

const family = SEMANTIC_COLORS.filter((c) => FAMILY_RANGES.has(c.range));
const familyTokens = [
  ...new Set(family.map((c) => c.graphic.sourceToken).filter((t) => t !== NEUTRAL_TOKEN)),
];
const familyHexes = new Map(
  family
    .filter((c) => c.graphic.sourceToken !== NEUTRAL_TOKEN)
    .flatMap((c) => [
      [c.graphic.light, c.meaning],
      [c.graphic.dark, c.meaning],
    ]),
);

/** Token name pattern that ends at a digit boundary: Categorical1 never matches Categorical12. */
const tokenPattern = (token: string) => new RegExp(`${token}(?!\\d)`);
/** Six-digit hex values in a text, lower-cased; a longer hex run is not a colour of ours. */
const hexesIn = (text: string) =>
  [...text.matchAll(/#([0-9a-f]{6})(?![0-9a-f])/gi)].map((m) => `#${m[1]!.toLowerCase()}`);
/** A family variable declared (not referenced) outside the definition files. */
const DECLARATION = /--atlas-[gt]-(?:kind|phase|plugin)[\w-]*\s*:/;

function screenFiles(): SourceFile[] {
  const entries = readdirSync(WEB_ROOT, { recursive: true, withFileTypes: true });
  return entries
    .filter((e) => e.isFile() && /\.(tsx?|css)$/.test(e.name))
    .map((e) => relative(APP_ROOT, join(e.parentPath, e.name)).split('\\').join('/'))
    .filter((path) => !DEFINITION_FILES.has(path))
    .map((path) => ({ path, text: readFileSync(join(APP_ROOT, path), 'utf8') }));
}

/** (1) Every family token name or variable declaration found, as "file: what". */
function referenceViolations(files: readonly SourceFile[]): string[] {
  return files.flatMap((f) => [
    ...familyTokens.filter((t) => tokenPattern(t).test(f.text)).map((t) => `${f.path}: ${t}`),
    ...(DECLARATION.test(f.text) ? [`${f.path}: declares a family variable`] : []),
  ]);
}

/** (2) Every family hex found outside the allowlist, as "file: value (meaning)". */
function valueViolations(
  files: readonly SourceFile[],
  allowlist: readonly AllowedOverlap[],
): string[] {
  const allowed = new Set(allowlist.map((a) => `${a.file} ${a.value}`));
  return files.flatMap((f) =>
    [...new Set(hexesIn(f.text))]
      .filter((hex) => familyHexes.has(hex) && !allowed.has(`${f.path} ${hex}`))
      .map((hex) => `${f.path}: ${hex} (${familyHexes.get(hex)})`),
  );
}

describe('AC9.1.1 meaning family colours drawn only through the shared variables (BR261.1)', () => {
  it('finds no family token name or variable declaration in any screen file', () => {
    const files = screenFiles();
    // The scan really reads the screens (not an empty folder).
    expect(files.length).toBeGreaterThan(100);
    expect(familyTokens).toHaveLength(11);
    expect(referenceViolations(files)).toEqual([]);
  });

  it('finds family hex values nowhere outside the two definition files (empty allowlist)', () => {
    const files = screenFiles();
    expect(valueViolations(files, ALLOWLIST)).toEqual([]);
    // U37 (BR376.1): the loop over the two allowlisted rows became these replacement checks -
    // the two old values are in no screen file, and each is still a family value (so the
    // checks above would catch it if it came back).
    const holders = (hex: string) =>
      files.filter((f) => hexesIn(f.text).includes(hex)).map((f) => f.path);
    expect(holders('#c33d69')).toEqual([]);
    expect(holders('#2ea597')).toEqual([]);
    expect(familyHexes.get('#c33d69')).toBe('phase.inception');
    expect(familyHexes.get('#2ea597')).toBe('phase.construction');
    expect(ALLOWLIST).toHaveLength(0);
  });

  it('matches hex case-insensitively and token names at a digit boundary', () => {
    expect(hexesIn('a { color: #C33D69; b: #c33d6900; c: #fff }')).toEqual(['#c33d69']);
    expect(
      tokenPattern('colorChartsPaletteCategorical1').test('colorChartsPaletteCategorical1,'),
    ).toBe(true);
    expect(
      tokenPattern('colorChartsPaletteCategorical1').test('colorChartsPaletteCategorical17'),
    ).toBe(false);
    expect(tokenPattern('colorChartsPaletteCategorical12').test('Categorical12')).toBe(false);
    expect(DECLARATION.test('.x { --atlas-g-phase-ideation: red; }')).toBe(true);
    expect(DECLARATION.test('.x { color: var(--atlas-g-phase-ideation); }')).toBe(false);
  });

  it('fails a new overlap or token outside the allowlist', () => {
    const fake: SourceFile[] = [
      { path: 'src/web/u9-x/new.css', text: '.lane { fill: #E07F9D; }' },
      { path: 'src/web/u4-decisions-time/graph/GraphParts.tsx', text: "'#c33d69', '#03524a'" },
      { path: 'src/web/u9-x/token.ts', text: 'colorChartsPaletteCategorical25' },
    ];
    // U37: with the empty allowlist the old person lane value is a violation too.
    expect(valueViolations(fake, ALLOWLIST)).toEqual([
      'src/web/u9-x/new.css: #e07f9d (phase.inception)',
      'src/web/u4-decisions-time/graph/GraphParts.tsx: #c33d69 (phase.inception)',
      'src/web/u4-decisions-time/graph/GraphParts.tsx: #03524a (kind.A)',
    ]);
    expect(referenceViolations(fake)).toEqual([
      'src/web/u9-x/token.ts: colorChartsPaletteCategorical25',
    ]);
  });
});
