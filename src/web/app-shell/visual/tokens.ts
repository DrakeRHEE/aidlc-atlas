// U37 spacing and type token table (BR371.1, BR371.2, BR376.3; logical-components.md LC2): the
// same names and values as the variables of tokens.css. Screens never import this file - they
// write the var(--atlas-space-*) / var(--atlas-font-*) references - so the table stays out of
// the first-screen bundle; only tests and the static style test read it. The table carries its
// own marker text (`id`), a value inside the table object rather than a separate export, so
// tree shaking cannot drop it while the table is reached, and check:bundle fails a build whose
// entry holds that text (ENTRY_FORBIDDEN_TEXTS, NFR8.373).

/** The seven spacing steps (style guide 2.1, the Cloudscape spacing step names). */
export type SpaceStep = 'xxs' | 'xs' | 's' | 'm' | 'l' | 'xl' | 'xxl';
/** The four type steps with their own variables (style guide 2.2). */
export type TypeStep = 'display' | 'metric' | 'body' | 'small';
/** The three heading steps Cloudscape Header draws (no variable of their own). */
export type HeadingStep = 'h1' | 'h2' | 'h3';
/** U42: the two layout widths with their own variables (--atlas-size-*). */
export type SizeStep = 'field' | 'explorerTree';

export interface TypeToken {
  /** e.g. '32px'. */
  readonly size: string;
  /** e.g. '40px'. */
  readonly lineHeight: string;
  readonly bold: boolean;
}

export const TOKEN_TABLE = {
  id: 'atlas-token-table-v1',
  space: {
    xxs: '4px',
    xs: '8px',
    s: '12px',
    m: '16px',
    l: '20px',
    xl: '24px',
    xxl: '32px',
  } satisfies Record<SpaceStep, string>,
  type: {
    display: { size: '32px', lineHeight: '40px', bold: true },
    metric: { size: '24px', lineHeight: '30px', bold: true },
    body: { size: '14px', lineHeight: '20px', bold: false },
    small: { size: '12px', lineHeight: '16px', bold: false },
  } satisfies Record<TypeStep, TypeToken>,
  heading: {
    h1: 'cloudscape-header',
    h2: 'cloudscape-header',
    h3: 'cloudscape-header',
  } satisfies Record<HeadingStep, 'cloudscape-header'>,
  // U42 (BR424.2, BR425.1; performance-design.md PD-4): the two layout widths - every settings
  // field (480 px at the 16 px root) and the explorer tree pane's first width (320 px).
  size: {
    field: '30rem',
    explorerTree: '20rem',
  } satisfies Record<SizeStep, string>,
} as const;

/** SPACE: step -> px value. */
export const SPACE = TOKEN_TABLE.space;
/** TYPE: the seven type steps - four with variables, three drawn by Cloudscape Header. */
export const TYPE: Readonly<
  Record<TypeStep, TypeToken> & Record<HeadingStep, 'cloudscape-header'>
> = { ...TOKEN_TABLE.type, ...TOKEN_TABLE.heading };

/** '--atlas-space-xs' for 'xs'. */
export const spaceVar = (step: SpaceStep): string => `--atlas-space-${step}`;
/** '--atlas-font-body-size' / '--atlas-font-body-line-height'. */
export const fontVar = (step: TypeStep, part: 'size' | 'line-height'): string =>
  `--atlas-font-${step}-${part}`;

/** U42: '--atlas-size-field' for 'field', '--atlas-size-explorer-tree' for 'explorerTree'. */
export const sizeVar = (step: SizeStep): string =>
  `--atlas-size-${step.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`)}`;

/** Every variable tokens.css defines, with its value, in file order. */
export function tokenVariables(): ReadonlyArray<readonly [name: string, value: string]> {
  const space = (Object.keys(SPACE) as SpaceStep[]).map(
    (step) => [spaceVar(step), SPACE[step]] as const,
  );
  const type = (Object.keys(TOKEN_TABLE.type) as TypeStep[]).flatMap((step) => [
    [fontVar(step, 'size'), TOKEN_TABLE.type[step].size] as const,
    [fontVar(step, 'line-height'), TOKEN_TABLE.type[step].lineHeight] as const,
  ]);
  const size = (Object.keys(TOKEN_TABLE.size) as SizeStep[]).map(
    (step) => [sizeVar(step), TOKEN_TABLE.size[step]] as const,
  );
  return [...space, ...type, ...size];
}
