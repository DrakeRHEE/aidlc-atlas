// Start-up configuration from environment variables (BR4.1, logical-components.md).
// The bind host is a constant: it cannot be changed by configuration (NFR2.1).
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

export const BIND_HOST = '127.0.0.1';
export const DEFAULT_PORT = 4780;
export const MIN_PORT = 1024;
export const MAX_PORT = 65535;

export const PORT_RANGE_MESSAGE = `ATLAS_PORT는 ${MIN_PORT}~${MAX_PORT} 사이 숫자여야 합니다`;
export const portInUseMessage = (port: number): string =>
  `포트 ${port}이 사용 중입니다. ATLAS_PORT로 다른 포트를 지정하세요`;

export interface AppConfig {
  readonly port: number;
  /** ATLAS_DEMO_SELF=off leaves out the app repository's own records (BR3.1). */
  readonly includeSelf: boolean;
  /** ATLAS_DEV=1 additionally allows the Vite dev server origin (security-design.md). */
  readonly devMode: boolean;
  readonly appVersion: string;
  readonly appRoot: string;
  /** U2: received-bytes limit per Git sync (ATLAS_GIT_MAX_BYTES, tests; default 150 MB). */
  readonly gitMaxBytes: number;
}

export const DEFAULT_GIT_MAX_BYTES = 150 * 1024 * 1024;

/** ATLAS_GIT_MAX_BYTES: a positive integer; anything else means the default. */
export function parseGitMaxBytes(value: string | undefined): number {
  const text = value?.trim() ?? '';
  return /^\d+$/.test(text) && Number(text) > 0 ? Number(text) : DEFAULT_GIT_MAX_BYTES;
}

export type ConfigResult =
  | { readonly ok: true; readonly config: AppConfig }
  | { readonly ok: false; readonly message: string };

/** BR4.1: an integer from 1024 to 65535; default 4780 when unset or empty. */
export function parsePort(value: string | undefined): number | null {
  if (value === undefined || value.trim() === '') return DEFAULT_PORT;
  const text = value.trim();
  if (!/^\d+$/.test(text)) return null;
  const port = Number(text);
  return port >= MIN_PORT && port <= MAX_PORT ? port : null;
}

/** The app version from package.json (shown by /api/v1/health). */
export function readAppVersion(appRoot: string): string {
  try {
    const pkg = JSON.parse(readFileSync(join(appRoot, 'package.json'), 'utf8')) as {
      version?: unknown;
    };
    return typeof pkg.version === 'string' ? pkg.version : '0.0.0';
  } catch (err) {
    throw new Error(`cannot read the app version from package.json: ${(err as Error).message}`, {
      cause: err,
    });
  }
}

export function loadConfig(env: NodeJS.ProcessEnv, appRoot: string): ConfigResult {
  const port = parsePort(env.ATLAS_PORT);
  if (port === null) return { ok: false, message: PORT_RANGE_MESSAGE };
  return {
    ok: true,
    config: {
      port,
      includeSelf: env.ATLAS_DEMO_SELF?.trim().toLowerCase() !== 'off',
      devMode: env.ATLAS_DEV === '1',
      appVersion: readAppVersion(appRoot),
      appRoot,
      gitMaxBytes: parseGitMaxBytes(env.ATLAS_GIT_MAX_BYTES),
    },
  };
}
