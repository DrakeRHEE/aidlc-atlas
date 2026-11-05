// Types for scripts/check-bundle.mjs (used by tests/u8-reports-analytics/server/check-bundle.test.ts
// and tests/u10-visual-kit/server/check-bundle-entry.test.ts).
export interface ManifestChunk {
  readonly file: string;
  readonly name?: string;
  readonly src?: string;
  readonly isEntry?: boolean;
  readonly isDynamicEntry?: boolean;
  readonly imports?: readonly string[];
  readonly dynamicImports?: readonly string[];
  readonly css?: readonly string[];
}
export type Manifest = Readonly<Record<string, ManifestChunk>>;
export const LIMIT_BYTES: number;
export const ENTRY_GZIP_LIMIT: number;
export const MARKDOWN_CHUNK: string;
export const REPORT_EXPORT_CHUNK: string;
export const RENDER_KEY: string;
export const REPORT_EXPORT_MARKERS: readonly { readonly library: string; readonly text: string }[];
export function staticReach(manifest: Manifest, start: string): Set<string>;
export function entryGzipBytes(
  manifest: Manifest,
  readFile: (file: string) => Uint8Array | string,
  entry?: string,
): { bytes: number; files: string[] };
export function checkChunks(
  manifest: Manifest,
  readFile: (file: string) => Uint8Array | string,
): { lines: string[]; errors: string[] };
