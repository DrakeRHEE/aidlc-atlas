// Text normalization shared by the hierarchy, search and people code (tech-stack-decisions.md:
// NFKC + locale-independent lower case). No RegExp is ever built from input (NFR2.19).

/** NFKC, lower case and trimmed: the form search and name comparison use (BR16.6, BR22.1). */
export function nfkcLower(text: string): string {
  return text.normalize('NFKC').toLocaleLowerCase('und').trim();
}

/** True for whitespace characters (the Unicode White_Space set JavaScript's trim uses). */
function isSpace(ch: string): boolean {
  return ch.trim() === '';
}

/** BR16.3: NFKC + lower case + every run of whitespace replaced by '-'. */
export function slugOf(name: string): string {
  let out = '';
  let pendingDash = false;
  for (const ch of nfkcLower(name)) {
    if (isSpace(ch)) {
      pendingDash = true;
      continue;
    }
    if (pendingDash && out !== '') out += '-';
    pendingDash = false;
    out += ch;
  }
  return out;
}

/** BR18.7: NFKC + lower case with all whitespace removed. */
export function compactName(name: string): string {
  let out = '';
  for (const ch of nfkcLower(name)) if (!isSpace(ch)) out += ch;
  return out;
}

/** True when the text has a control character (C0, DEL or C1). */
export function hasControlChar(text: string): boolean {
  for (let i = 0; i < text.length; i += 1) {
    const code = text.charCodeAt(i);
    if (code < 0x20 || (code >= 0x7f && code <= 0x9f)) return true;
  }
  return false;
}

const collator = new Intl.Collator('ko', { sensitivity: 'base', numeric: true });

/** Name order used everywhere in U3 (same rule as U1 BR5.1), ties broken by code points. */
export function compareNames(a: string, b: string): number {
  return collator.compare(a, b) || (a < b ? -1 : a > b ? 1 : 0);
}
