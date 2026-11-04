// Text helpers shared by the U6 rules and the catalog checks (tech-stack-decisions.md: NFKC +
// locale-independent lower case, code-unit comparison for determinism). No RegExp is ever built
// at run time (NFR2.34): every check walks the characters.

/** NFKC, lower case and trimmed: the form names are compared in (BR44.1, BR45.1). */
export function nfkcLower(text: string): string {
  return text.normalize('NFKC').toLocaleLowerCase('und').trim();
}

/** True when the text has a control character (C0, DEL or C1); `allowNewline` lets '\n' pass. */
export function hasControlChar(text: string, allowNewline = false): boolean {
  for (let i = 0; i < text.length; i += 1) {
    const code = text.charCodeAt(i);
    if (allowNewline && code === 0x0a) continue;
    if (code < 0x20 || (code >= 0x7f && code <= 0x9f)) return true;
  }
  return false;
}

/** True when every character is printable ASCII without spaces (0x21-0x7e). */
export function isPrintableAsciiWord(text: string): boolean {
  for (let i = 0; i < text.length; i += 1) {
    const code = text.charCodeAt(i);
    if (code < 0x21 || code > 0x7e) return false;
  }
  return true;
}

/** True when every character is ASCII (0x00-0x7f). */
export function isAscii(text: string): boolean {
  for (let i = 0; i < text.length; i += 1) if (text.charCodeAt(i) > 0x7f) return false;
  return true;
}

/** True when the text is non-empty and holds digits only. */
export function isDigits(text: string): boolean {
  if (text.length === 0) return false;
  for (let i = 0; i < text.length; i += 1) {
    const code = text.charCodeAt(i);
    if (code < 0x30 || code > 0x39) return false;
  }
  return true;
}

/** Code-unit order (deterministic, locale independent, NFR6.50). */
export const byCodeUnit = (a: string, b: string): number => (a < b ? -1 : a > b ? 1 : 0);

const collator = new Intl.Collator('ko', { sensitivity: 'base', numeric: true });

/** Name order used for screens (same rule as U1 BR5.1), ties broken by code units. */
export const compareNames = (a: string, b: string): number =>
  collator.compare(a, b) || byCodeUnit(a, b);
