// BR31.2 / NFR2.24: an output file's text for the [Open] panel. The caller has already checked
// that the path is exactly one of the intent's stage outputs or review copies. The file is
// opened through U2's safe fs bound to the workspace root (openInside: a link leading outside
// the root is refused), read only, and cut at 1 MB on a UTF-8 character boundary.
import { join } from 'node:path';
import { MAX_CONTENT_BYTES, type OutputContent } from '../../shared/contracts/index.ts';
import { createSafeFs, type SafeFs } from '../record-reader/index.ts';

/** Thrown when the file is missing or outside the root: the route answers 404. */
export class OutputNotFoundError extends Error {
  constructor() {
    super('output file not found');
    this.name = 'OutputNotFoundError';
  }
}

const NOT_FOUND_CODES = new Set(['ENOENT', 'ENOTDIR', 'EISDIR', 'EOUTSIDEROOT']);

/**
 * Where to cut `bytes` (read up to limit + 1) so no character is split: when the byte at
 * `limit` continues a character (10xxxxxx), step back to that character's first byte.
 */
export function utf8Cut(bytes: Uint8Array, limit: number): number {
  if (bytes.length <= limit) return bytes.length;
  let cut = limit;
  for (let steps = 0; steps < 3 && cut > 0 && ((bytes[cut] ?? 0) & 0xc0) === 0x80; steps += 1) {
    cut -= 1;
  }
  return cut;
}

export async function readOutputContent(
  root: string,
  path: string,
  options: { limit?: number; base?: SafeFs } = {},
): Promise<OutputContent> {
  const limit = options.limit ?? MAX_CONTENT_BYTES;
  let handle;
  try {
    const fs = await createSafeFs(root, options.base);
    handle = await fs.openInside(join(root, path));
  } catch (err) {
    const code = (err as { code?: unknown } | null)?.code;
    if (typeof code === 'string' && NOT_FOUND_CODES.has(code)) throw new OutputNotFoundError();
    throw err;
  }
  try {
    const info = await handle.stat();
    if (!info.isFile) throw new OutputNotFoundError();
    const bytes = await handle.read(0, Math.min(info.size, limit + 1));
    const truncated = info.size > limit;
    const end = truncated ? utf8Cut(bytes, limit) : bytes.length;
    const text = new TextDecoder('utf-8', { fatal: false }).decode(bytes.subarray(0, end));
    return { path, text, truncated, size: info.size };
  } finally {
    await handle.close();
  }
}
