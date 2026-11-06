// U9 BR91.10 nodePath (C16 grammar): parent path + '/' + kind ':' pct(id) ['@' pct(unit)], built
// from record IDs (never positions), so the same records give the same path after a re-read.
// A path longer than 512 characters is 'h:' + base64url(SHA-256(long path)) (45 characters);
// a child's path is always built from the parent's long path, then measured again (review
// R-05: nothing is appended to an h: form). Texts are cut to the contract limits.
import { createHash } from 'node:crypto';
import { MAX_NODE_PATH_LENGTH, type TraceNodeKind } from '../../../shared/contracts/index.ts';

const LONE_SURROGATE = /[\uD800-\uDBFF](?![\uDC00-\uDFFF])|(?<![\uD800-\uDBFF])[\uDC00-\uDFFF]/g;

/** encodeURIComponent, then ! * ' ( ) as %21 %2A %27 %28 %29: only [A-Za-z0-9%._~-] remain. */
export function pct(value: string): string {
  // A lone surrogate would make encodeURIComponent throw; it becomes U+FFFD first.
  const text = value.replace(LONE_SURROGATE, '�');
  if (text === '') return '~';
  return encodeURIComponent(text).replace(
    /[!*'()]/g,
    (c) => `%${c.charCodeAt(0).toString(16).toUpperCase()}`,
  );
}

export function segment(kind: TraceNodeKind, id: string, unit: string | null): string {
  return `${kind}:${pct(id)}${unit === null ? '' : `@${pct(unit)}`}`;
}

/** The long (unhashed) path of a child. */
export function longPathOf(
  parentLong: string | null,
  kind: TraceNodeKind,
  id: string,
  unit: string | null,
): string {
  const seg = segment(kind, id, unit);
  return parentLong === null ? seg : `${parentLong}/${seg}`;
}

/** The nodePath of a long path: itself up to 512 characters, else the h: form. */
export function nodePathOf(longPath: string): string {
  if (longPath.length <= MAX_NODE_PATH_LENGTH) return longPath;
  return `h:${createHash('sha256').update(longPath).digest('base64url')}`;
}

/** A text cut to `limit` characters (whole code points). */
export function cut(text: string, limit: number): { text: string; cut: boolean } {
  if (text.length <= limit) return { text, cut: false };
  let end = limit;
  // Do not split a surrogate pair.
  const code = text.charCodeAt(end - 1);
  if (code >= 0xd800 && code <= 0xdbff) end -= 1;
  return { text: text.slice(0, end), cut: true };
}
