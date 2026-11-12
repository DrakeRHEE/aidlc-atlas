// U37 style rule judge (BR372.1, BR373.1, BR374.1, BR375.2, BR375.3, BR376.1; logical-components
// .md LC4). Pure functions over one file's text: no file access, no app imports besides the
// token table, never imported by a screen (only the static style test and its sample tests read
// it). Each returns the places that break the style guide chapter 2 rules as findings
// (file, line, kind, value); it never changes anything (security-design.md SC-2).
//   spacing   - margin*, padding*, gap, row-gap, column-gap: every term is a spacing token
//               var(--atlas-space-*), a unit size variable var(--u<n>-*) without a fallback, a
//               calc() of those with unitless factors only, 0 (any unit), auto or inherit. The
//               badge / chip padding "0 6px" passes in visual-kit.css only.
//   font-size - font-size and the size term of the font shorthand: var(--atlas-font-*-size) or
//               inherit (font: inherit passes).
//   colour    - #rgb, #rgba, #rrggbb, #rrggbbaa (no word or # character around it) and rgb(),
//               rgba(), hsl(), hsla(); semantic-colors.css and theme-values.ts are skipped; in
//               TS / TSX only the text of string and template literals is read.
//   motion    - box-shadow, animation*, transition* declarations, any -gradient( value and
//               @keyframes (animation: none included).
//   emoji     - any \p{Extended_Pictographic} character outside comments.
// TS / TSX inline styles: the object literals of style={{ ... }} (and of every object in a
// style={cond ? {...} : {...}} expression), objects passed by name (style={NAME} -> const NAME =
// { ... }) and objects typed CSSProperties. Keys starting with margin, padding, gap, rowGap,
// columnGap or font are read as their CSS property: string values follow the CSS rules above,
// a number value passes only when it is 0 (React reads a bare number as px). SVG attributes
// (fontSize={10}) and Cloudscape props (Box fontSize="body-s") are not style objects and are not
// read (U41's part, functional-spec.md section 6). Comments are blanked to spaces first, so the
// line numbers stay; a // or /* inside a string or template literal is not a comment.
import { SPACE, TOKEN_TABLE } from './tokens.ts';

export type FindingKind = 'spacing' | 'font-size' | 'colour' | 'motion' | 'emoji';

export interface Finding {
  readonly file: string;
  readonly line: number;
  readonly kind: FindingKind;
  readonly value: string;
}

const VISUAL_DIR = 'src/web/app-shell/visual';
/** The two files colour values may live in (BR374.1); named, never imported. */
export const COLOUR_FILES: readonly string[] = [
  `${VISUAL_DIR}/semantic-colors.css`,
  `${VISUAL_DIR}/theme-values.ts`,
];
/** The one file whose padding may be "0 6px" (the badge and chip inner space, BR372.1). */
export const BADGE_PADDING_FILE = `${VISUAL_DIR}/visual-kit.css`;
const BADGE_PADDING = '0 6px';

const SPACING_PROPERTY = /^(margin|padding)(-.+)?$|^(row-|column-)?gap$/;
const MOTION_PROPERTY = /^(box-shadow|animation(-.+)?|transition(-.+)?)$/;
const INLINE_KEY = /^(margin|padding|gap|rowGap|columnGap|font)/;
const HEX = /(?<![\w#])#(?:[0-9a-f]{3,4}|[0-9a-f]{6}|[0-9a-f]{8})(?!\w)/gi;
const COLOUR_FUNCTION = /\b(?:rgba?|hsla?)\(/gi;
const EMOJI = /\p{Extended_Pictographic}/gu;
const LENGTH = /^-?(\d+\.?\d*|\.\d+)(px|em|rem|%|pt|pc|vw|vh|vmin|vmax|ex|ch|cm|mm|in|q)$/i;
const SIZE_KEYWORD =
  /^(xx-small|x-small|small|medium|large|x-large|xx-large|xxx-large|smaller|larger)$/i;
const NUMBER = /^-?(\d+\.?\d*|\.\d+)$/;
const IDENTIFIER = /^[A-Za-z_$][\w$]*$/;

const SPACE_VARS = new Set(Object.keys(SPACE).map((step) => `--atlas-space-${step}`));
const FONT_SIZE_VARS = new Set(
  Object.keys(TOKEN_TABLE.type).map((step) => `--atlas-font-${step}-size`),
);
const UNIT_SIZE_VAR = /^--u\d+-[\w-]+$/;

const normalize = (file: string): string => file.split('\\').join('/');
const isColourFile = (file: string): boolean =>
  COLOUR_FILES.some((allowed) => normalize(file).endsWith(allowed));

/** Line number (1-based) of each index of a text. */
function lineIndex(text: string): (index: number) => number {
  const starts = [0];
  for (let i = 0; i < text.length; i += 1) if (text[i] === '\n') starts.push(i + 1);
  return (index) => {
    let lo = 0;
    let hi = starts.length - 1;
    while (lo < hi) {
      const mid = (lo + hi + 1) >> 1;
      if (starts[mid]! <= index) lo = mid;
      else hi = mid - 1;
    }
    return lo + 1;
  };
}

/** Replaces every character but newlines with a space (keeps lengths and line numbers). */
const blankOut = (text: string): string => text.replace(/[^\n]/g, ' ');

/** Splits a CSS value into its top-level terms (whitespace outside parentheses). */
function terms(value: string): string[] {
  const out: string[] = [];
  let depth = 0;
  let current = '';
  for (const ch of value) {
    if (ch === '(') depth += 1;
    else if (ch === ')') depth -= 1;
    if (/\s/.test(ch) && depth === 0) {
      if (current) out.push(current);
      current = '';
    } else current += ch;
  }
  if (current) out.push(current);
  return out;
}

/** var(--name) with no fallback -> '--name'; anything else -> null. */
function varName(term: string): string | null {
  return /^var\(\s*(--[\w-]+)\s*\)$/.exec(term)?.[1] ?? null;
}

const spacingVarAllowed = (name: string): boolean =>
  SPACE_VARS.has(name) || UNIT_SIZE_VAR.test(name);

function calcAllowed(term: string): boolean {
  const inner = /^calc\((.*)\)$/is.exec(term)?.[1];
  if (inner === undefined) return false;
  let allowed = true;
  const rest = inner.replace(/var\([^()]*\)/g, (ref) => {
    const name = varName(ref);
    if (name === null || !spacingVarAllowed(name)) allowed = false;
    return ' 1 ';
  });
  // Only unitless numbers, operators and parentheses may remain (no px, %, em ...).
  return allowed && /^[\s\d.+\-*/()]*$/.test(rest);
}

function spacingTermAllowed(term: string): boolean {
  if (/^-?0([a-z%]*)$/i.test(term)) return true;
  if (term === 'auto' || term === 'inherit') return true;
  const name = varName(term);
  if (name !== null) return spacingVarAllowed(name);
  return /^calc\(/i.test(term) && calcAllowed(term);
}

function fontSizeAllowed(value: string): boolean {
  if (value === 'inherit') return true;
  const name = varName(value);
  return name !== null && FONT_SIZE_VARS.has(name);
}

function fontShorthandAllowed(value: string): boolean {
  if (/^(inherit|initial|unset|revert)$/i.test(value)) return true;
  // The size is the last term before '/' (what follows is the line height and the families).
  return terms(value.split('/')[0]!).every((size) => {
    if (LENGTH.test(size) || SIZE_KEYWORD.test(size)) return false;
    const name = varName(size);
    return name === null || !name.startsWith('--atlas-font-') || FONT_SIZE_VARS.has(name);
  });
}

interface DeclarationOptions {
  readonly file: string;
  readonly line: number;
  /** The colour and motion rules apply to CSS files only (inline styles read strings apart). */
  readonly css: boolean;
}

/** The findings of one declaration `property: value`. */
function declarationFindings(property: string, rawValue: string, o: DeclarationOptions): Finding[] {
  const prop = property.toLowerCase();
  const value = rawValue.replace(/\s*!important\s*$/i, '').trim();
  const shown = `${prop}: ${value}`;
  const found: Finding[] = [];
  const add = (kind: FindingKind, text: string) =>
    found.push({ file: o.file, line: o.line, kind, value: text });
  if (SPACING_PROPERTY.test(prop)) {
    const badge =
      normalize(o.file).endsWith(BADGE_PADDING_FILE) &&
      prop === 'padding' &&
      terms(value).join(' ') === BADGE_PADDING;
    if (!badge && !terms(value).every(spacingTermAllowed)) add('spacing', shown);
  }
  if (prop === 'font-size' && !fontSizeAllowed(value)) add('font-size', shown);
  if (prop === 'font' && !fontShorthandAllowed(value)) add('font-size', shown);
  if (!o.css) return found;
  if (MOTION_PROPERTY.test(prop) || /-gradient\(/i.test(value)) add('motion', shown);
  if (!isColourFile(o.file)) {
    for (const m of value.matchAll(HEX)) add('colour', m[0].toLowerCase());
    for (const m of value.matchAll(COLOUR_FUNCTION)) add('colour', m[0].toLowerCase());
  }
  return found;
}

function emojiFindings(file: string, text: string, lineOf: (i: number) => number): Finding[] {
  return [...text.matchAll(EMOJI)].map((m) => ({
    file,
    line: lineOf(m.index),
    kind: 'emoji' as const,
    value: m[0],
  }));
}

/** CSS: comments blanked, then every declaration and @keyframes rule judged. */
export function checkCss(file: string, text: string): Finding[] {
  const code = text.replace(/\/\*[\s\S]*?\*\//g, blankOut);
  const lineOf = lineIndex(code);
  const found: Finding[] = [];
  const declaration = /(?<=[{;]\s*)(--[\w-]+|[a-zA-Z][-a-zA-Z]*)\s*:\s*([^;{}]*?)\s*(?=[;}])/g;
  for (const m of code.matchAll(declaration)) {
    found.push(...declarationFindings(m[1]!, m[2]!, { file, line: lineOf(m.index), css: true }));
  }
  for (const m of code.matchAll(/@keyframes\s+[\w-]+/g)) {
    found.push({ file, line: lineOf(m.index), kind: 'motion', value: m[0] });
  }
  found.push(...emojiFindings(file, code, lineOf));
  return found.sort((a, b) => a.line - b.line);
}

/** One string or template literal of a TS source: its whole span and its text parts. */
interface Literal {
  readonly start: number;
  /** Index after the closing quote. */
  readonly end: number;
  readonly parts: ReadonlyArray<{ readonly start: number; readonly text: string }>;
  /** The literal's text with every ${...} as '1' (how an inline style value is judged). */
  readonly cooked: string;
}

const REGEX_AFTER = new Set([...'(,=:[!&|?{};+-*%<>~^']);
const REGEX_AFTER_WORD = /\b(return|typeof|case|do|else|in|of|void|yield|await|delete|throw|new)$/;

/**
 * Scans a TS / TSX source: comments become spaces (newlines kept) and every string and template
 * literal is listed. A '/' starts a regular expression literal (skipped whole) where an
 * expression may start; '</' and '/>' are JSX. A string ends at its quote or at the line end.
 */
function scanSource(text: string): { code: string; literals: Literal[] } {
  const chars = text.split('');
  const literals: Literal[] = [];
  const n = text.length;

  const previousSignificant = (i: number): { ch: string; at: number } => {
    let j = i - 1;
    while (j >= 0 && /\s/.test(chars[j]!)) j -= 1;
    return { ch: j >= 0 ? chars[j]! : '', at: j };
  };

  const regexStarts = (i: number): boolean => {
    const next = text[i + 1];
    if (next === '>' || next === '/' || next === '*') return false;
    const { ch, at } = previousSignificant(i);
    if (ch === '') return true;
    if (ch === '<') return false;
    if (REGEX_AFTER.has(ch)) return true;
    if (/[\w$]/.test(ch))
      return REGEX_AFTER_WORD.test(chars.slice(Math.max(0, at - 8), at + 1).join(''));
    return false;
  };

  const skipRegex = (i: number): number => {
    let j = i + 1;
    let inClass = false;
    while (j < n && text[j] !== '\n') {
      const ch = text[j];
      if (ch === '\\') j += 2;
      else {
        if (ch === '[') inClass = true;
        else if (ch === ']') inClass = false;
        else if (ch === '/' && !inClass) break;
        j += 1;
      }
    }
    j += 1;
    while (j < n && /[a-z]/i.test(text[j]!)) j += 1;
    return j;
  };

  const readString = (i: number): number => {
    const quote = text[i];
    let j = i + 1;
    let body = '';
    while (j < n && text[j] !== quote && text[j] !== '\n') {
      if (text[j] === '\\') {
        body += text.slice(j, j + 2);
        j += 2;
      } else {
        body += text[j];
        j += 1;
      }
    }
    const end = Math.min(j + 1, n);
    literals.push({ start: i, end, parts: [{ start: i + 1, text: body }], cooked: body });
    return end;
  };

  // Code until the end of the text, or (inTemplate) until the '}' closing a template's ${.
  const readCode = (from: number, inTemplate: boolean): number => {
    let i = from;
    let depth = 0;
    while (i < n) {
      const ch = text[i]!;
      const next = text[i + 1];
      if (ch === '/' && next === '/') {
        while (i < n && text[i] !== '\n') chars[i++] = ' ';
      } else if (ch === '/' && next === '*') {
        const close = text.indexOf('*/', i + 2);
        const stop = close < 0 ? n : close + 2;
        for (; i < stop; i += 1) if (chars[i] !== '\n') chars[i] = ' ';
      } else if (ch === "'" || ch === '"') {
        i = readString(i);
      } else if (ch === '`') {
        i = readTemplate(i);
      } else if (ch === '/' && regexStarts(i)) {
        i = skipRegex(i);
      } else {
        if (ch === '{') depth += 1;
        else if (ch === '}') {
          if (depth === 0 && inTemplate) return i + 1;
          depth -= 1;
        }
        i += 1;
      }
    }
    return n;
  };

  const readTemplate = (start: number): number => {
    const parts: Array<{ start: number; text: string }> = [];
    let cooked = '';
    let i = start + 1;
    let partStart = i;
    let body = '';
    while (i < n && text[i] !== '`') {
      if (text[i] === '\\') {
        body += text.slice(i, i + 2);
        i += 2;
      } else if (text[i] === '$' && text[i + 1] === '{') {
        parts.push({ start: partStart, text: body });
        cooked += `${body}1`;
        body = '';
        i = readCode(i + 2, true);
        partStart = i;
      } else {
        body += text[i];
        i += 1;
      }
    }
    parts.push({ start: partStart, text: body });
    cooked += body;
    const end = Math.min(i + 1, n);
    literals.push({ start, end, parts, cooked });
    return end;
  };

  readCode(0, false);
  literals.sort((a, b) => a.start - b.start);
  return { code: chars.join(''), literals };
}

/** The index of the bracket closing the one at `open`, literals skipped; -1 when unbalanced. */
function closing(code: string, open: number, literalAt: Map<number, Literal>): number {
  const pairs: Record<string, string> = { '{': '}', '(': ')', '[': ']' };
  const stack: string[] = [];
  for (let i = open; i < code.length; i += 1) {
    const literal = literalAt.get(i);
    if (literal) {
      i = literal.end - 1;
      continue;
    }
    const ch = code[i]!;
    if (pairs[ch]) stack.push(pairs[ch]);
    else if (ch === '}' || ch === ')' || ch === ']') {
      if (stack.pop() !== ch) return -1;
      if (stack.length === 0) return i;
    }
  }
  return -1;
}

/** Top-level comma-separated pieces [start, end) of the range (brackets and literals kept). */
function pieces(code: string, from: number, to: number, literalAt: Map<number, Literal>) {
  const out: Array<[number, number]> = [];
  let start = from;
  for (let i = from; i < to; i += 1) {
    const literal = literalAt.get(i);
    if (literal) {
      i = literal.end - 1;
    } else if ('{(['.includes(code[i]!)) {
      const end = closing(code, i, literalAt);
      if (end < 0) break;
      i = end;
    } else if (code[i] === ',') {
      out.push([start, i]);
      start = i + 1;
    }
  }
  out.push([start, to]);
  return out;
}

/** TS / TSX: colour in literals, emoji outside comments, and the inline style objects. */
export function checkSource(file: string, text: string): Finding[] {
  const { code, literals } = scanSource(text);
  const lineOf = lineIndex(code);
  const literalAt = new Map(literals.map((l) => [l.start, l]));
  const inLiteral = (index: number): boolean =>
    literals.some((l) => index >= l.start && index < l.end);
  const found: Finding[] = [];

  if (!isColourFile(file)) {
    for (const literal of literals) {
      for (const part of literal.parts) {
        const matches = [...part.text.matchAll(HEX), ...part.text.matchAll(COLOUR_FUNCTION)];
        for (const m of matches) {
          const line = lineOf(part.start + m.index);
          found.push({ file, line, kind: 'colour', value: m[0].toLowerCase() });
        }
      }
    }
  }
  found.push(...emojiFindings(file, code, lineOf));

  const objects = new Set<number>();
  const objectsIn = (from: number, to: number) => {
    for (let i = from; i < to; i += 1) {
      const literal = literalAt.get(i);
      if (literal) i = literal.end - 1;
      else if (code[i] === '{') {
        objects.add(i);
        // Inside a balanced style={...} every object closes; max() only guards the loop.
        i = Math.max(i, closing(code, i, literalAt));
      }
    }
  };
  for (const m of code.matchAll(/\bstyle=\{/g)) {
    const open = m.index + m[0].length - 1;
    if (inLiteral(open)) continue;
    const close = closing(code, open, literalAt);
    if (close < 0) continue;
    const expression = code.slice(open + 1, close).trim();
    if (IDENTIFIER.test(expression)) {
      const declared = new RegExp(
        `\\b(?:const|let|var)\\s+${expression.replace(/\$/g, '\\$')}\\b[^=;]*=\\s*\\{`,
      ).exec(code);
      if (declared) objects.add(declared.index + declared[0].length - 1);
    } else objectsIn(open + 1, close);
  }
  for (const m of code.matchAll(/:\s*(?:React\.)?CSSProperties\s*=\s*\{/g)) {
    objects.add(m.index + m[0].length - 1);
  }

  for (const open of [...objects].sort((a, b) => a - b)) {
    const close = closing(code, open, literalAt);
    if (close < 0) continue;
    for (const [start, end] of pieces(code, open + 1, close, literalAt)) {
      const entry = code.slice(start, end);
      const key = /^\s*(?:([A-Za-z_$][\w$]*)|'([^']*)'|"([^"]*)")\s*:/.exec(entry);
      if (!key) continue;
      const name = key[1] ?? key[2] ?? key[3]!;
      if (!INLINE_KEY.test(name)) continue;
      const property = name.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`);
      const valueStart = start + key[0].length;
      const raw = code.slice(valueStart, end).trim();
      const line = lineOf(start + key[0].length - key[0].trimStart().length);
      const options = { file, line, css: false };
      const inside = literals.filter((l) => l.start >= valueStart && l.end <= end);
      if (NUMBER.test(raw)) {
        // A bare number is px to React: only 0 passes, on the properties the rules read.
        const [judged] = declarationFindings(property, '1px', options);
        if (judged && Number(raw) !== 0) found.push({ ...judged, value: `${name}: ${raw}` });
        continue;
      }
      const whole = inside.length === 1 && inside[0]!.start === code.indexOf(raw, valueStart);
      const texts = whole ? [inside[0]!.cooked] : inside.map((l) => l.cooked);
      for (const value of texts) {
        for (const f of declarationFindings(property, value, options)) {
          found.push({ ...f, value: `${name}: ${raw}` });
        }
      }
    }
  }
  return found.sort((a, b) => a.line - b.line);
}

/** Dispatches by extension: .css -> checkCss, .ts / .tsx -> checkSource, others -> none. */
export function checkFile(file: string, text: string): Finding[] {
  if (file.endsWith('.css')) return checkCss(file, text);
  if (/\.tsx?$/.test(file)) return checkSource(file, text);
  return [];
}
