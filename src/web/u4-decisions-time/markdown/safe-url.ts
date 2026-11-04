// BR31.2 / NFR2.23 link allow list for the markdown viewer (security-design.md):
//   1. HTML entities are decoded (react-markdown passes decoded values; checked again here)
//   2. control characters, tabs and line breaks are removed, then the ends trimmed
//   3. a scheme is kept only when it is exactly http: or https: (lower-cased); javascript:,
//      data:, vbscript:, file: and every other scheme give '' (no link)
//   4. '//host' (protocol-relative) gives ''
//   5. '#anchor' stays (moves inside the panel)
//   6. anything else is a relative link: '#' and '?' parts are dropped, the rest is
//      percent-decoded (failure gives ''), backslashes become slashes and the path is
//      normalized against the output's folder; inside the intent's output list it becomes the
//      app address that opens that output, otherwise ''.
const NAMED_ENTITIES: Readonly<Record<string, string>> = {
  amp: '&',
  lt: '<',
  gt: '>',
  quot: '"',
  apos: "'",
  colon: ':',
  tab: '\t',
  newline: '\n',
  sol: '/',
  bsol: '\\',
  num: '#',
  lpar: '(',
  rpar: ')',
};

export function decodeEntities(text: string): string {
  return text.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);?/gi, (match, body: string) => {
    const lower = body.toLowerCase();
    if (lower.startsWith('#x')) return safeCodePoint(Number.parseInt(lower.slice(2), 16), match);
    if (lower.startsWith('#')) return safeCodePoint(Number.parseInt(lower.slice(1), 10), match);
    return NAMED_ENTITIES[lower] ?? match;
  });
}

function safeCodePoint(code: number, fallback: string): string {
  return Number.isInteger(code) && code >= 0 && code <= 0x10ffff
    ? String.fromCodePoint(code)
    : fallback;
}

/** Removes C0/C1 control characters (tabs and line breaks included) and trims. */
export function stripControls(text: string): string {
  let out = '';
  for (const ch of text) {
    const code = ch.codePointAt(0) ?? 0;
    if (code <= 0x1f || (code >= 0x7f && code <= 0x9f)) continue;
    out += ch;
  }
  return out.trim();
}

const SCHEME = /^([a-z][a-z0-9+.-]*):/i;

/** POSIX path normalization of a relative path against a folder; null when it leaves the root. */
export function resolveRelative(folder: string, relative: string): string | null {
  const parts = folder === '' ? [] : folder.split('/');
  for (const segment of relative.split('/')) {
    if (segment === '' || segment === '.') continue;
    if (segment === '..') {
      if (parts.length === 0) return null;
      parts.pop();
    } else parts.push(segment);
  }
  return parts.join('/');
}

export type SafeUrl = (url: string) => string;

/**
 * makeSafeUrl(currentPath, outputPaths, appHref): the urlTransform of one opened output.
 * `appHref(path)` gives the in-app address that opens another output of the same intent.
 */
export function makeSafeUrl(
  currentPath: string,
  outputPaths: ReadonlySet<string>,
  appHref: (path: string) => string,
): SafeUrl {
  const folder = currentPath.includes('/')
    ? currentPath.slice(0, currentPath.lastIndexOf('/'))
    : '';
  return (url) => {
    const cleaned = stripControls(decodeEntities(url));
    if (cleaned === '') return '';
    const scheme = SCHEME.exec(cleaned);
    if (scheme) {
      const name = (scheme[1] ?? '').toLowerCase();
      return name === 'http' || name === 'https' ? cleaned : '';
    }
    if (
      cleaned.startsWith('//') ||
      cleaned.startsWith('\\\\') ||
      cleaned.startsWith('/\\') ||
      cleaned.startsWith('\\/')
    ) {
      return '';
    }
    if (cleaned.startsWith('#')) return cleaned;
    let path = cleaned;
    const hash = path.indexOf('#');
    if (hash >= 0) path = path.slice(0, hash);
    const query = path.indexOf('?');
    if (query >= 0) path = path.slice(0, query);
    let decoded: string;
    try {
      decoded = decodeURIComponent(path);
    } catch {
      return '';
    }
    decoded = decoded.split('\\').join('/');
    if (decoded.startsWith('/')) return '';
    const target = resolveRelative(folder, decoded);
    if (target === null || !outputPaths.has(target)) return '';
    return appHref(target);
  };
}

/** True for an address makeSafeUrl gives for http(s) pages (opened in a new tab). */
export const isExternal = (href: string): boolean => /^https?:/i.test(href);
