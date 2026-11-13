// U32 in-app path check of the detail links (security-design.md SC-8, S10). Pure. A detail
// path is drawn as a link only when it stays inside the app: it starts with one `/` (never `//`
// or `/\`), holds no backslash and no control character (U+0000-U+001F, U+007F), and its
// decoded form passes the same checks (a decoding failure is refused). Otherwise the row draws
// the text without a link; no link ever leaves the app.

const isControl = (code: number): boolean => code <= 0x1f || code === 0x7f;

function plainAppPath(path: string): boolean {
  if (!path.startsWith('/')) return false;
  const second = path.charAt(1);
  if (second === '/' || second === '\\') return false;
  for (let i = 0; i < path.length; i += 1) {
    if (path[i] === '\\' || isControl(path.charCodeAt(i))) return false;
  }
  return true;
}

export function isAppPath(path: string): boolean {
  if (!plainAppPath(path)) return false;
  let decoded: string;
  try {
    decoded = decodeURIComponent(path);
  } catch {
    return false;
  }
  return plainAppPath(decoded);
}
