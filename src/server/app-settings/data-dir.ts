// The app data folder (BR6.1, BR6.2, NFR3.1, NFR4.2, security-design.md).
// Order: decide the path -> check it is outside the app repository -> create it with mode 700
// (or narrow a wider existing mode) -> remove temporary files a crash may have left.
import { chmod, mkdir, readdir, realpath, rm, stat } from 'node:fs/promises';
import { homedir } from 'node:os';
import { basename, dirname, isAbsolute, join, sep } from 'node:path';

export const APP_FOLDER_NAME = 'aidlc-atlas';
export const DIR_MODE = 0o700;

export const MESSAGES = {
  relative: 'ATLAS_DATA_DIR는 절대 경로여야 합니다',
  insideRepo: '앱 데이터 폴더는 저장소 밖이어야 합니다',
  cannotCreate: (reason: string) => `앱 데이터 폴더를 만들 수 없습니다: ${reason}`,
} as const;

export type DataDirResult =
  { readonly ok: true; readonly path: string } | { readonly ok: false; readonly message: string };

export interface PathContext {
  readonly env: NodeJS.ProcessEnv;
  readonly platform: NodeJS.Platform;
  readonly home: string;
}

/** BR6.1: ATLAS_DATA_DIR (absolute only), else the OS user app data location. */
export function resolveDataDir(
  ctx: PathContext = { env: process.env, platform: process.platform, home: homedir() },
): DataDirResult {
  const override = ctx.env.ATLAS_DATA_DIR;
  if (override !== undefined && override.trim() !== '') {
    return isAbsolute(override)
      ? { ok: true, path: override }
      : { ok: false, message: MESSAGES.relative };
  }
  if (ctx.platform === 'darwin') {
    return { ok: true, path: join(ctx.home, 'Library', 'Application Support', APP_FOLDER_NAME) };
  }
  if (ctx.platform === 'win32') {
    // Placeholder for a later intent; Windows is not tested or supported (NFR3.1).
    const appData = ctx.env.APPDATA ?? join(ctx.home, 'AppData', 'Roaming');
    return { ok: true, path: join(appData, APP_FOLDER_NAME) };
  }
  const xdg = ctx.env.XDG_CONFIG_HOME;
  const base = xdg && isAbsolute(xdg) ? xdg : join(ctx.home, '.config');
  return { ok: true, path: join(base, APP_FOLDER_NAME) };
}

/** Real path of `path`, resolving only the nearest existing ancestor (the folder may not exist). */
export async function realPathOfMaybeMissing(path: string): Promise<string> {
  const missing: string[] = [];
  let current = path;
  for (;;) {
    try {
      const real = await realpath(current);
      return missing.length === 0 ? real : join(real, ...missing.reverse());
    } catch (err) {
      if ((err as { code?: unknown }).code !== 'ENOENT') throw err;
      const parent = dirname(current);
      if (parent === current) return path;
      missing.push(basename(current));
      current = parent;
    }
  }
}

/** BR6.2 / NFR4.2: true when `dir` is the app root or inside it. Checked before mkdir. */
export async function isInsideRepo(dir: string, appRoot: string): Promise<boolean> {
  const realDir = await realPathOfMaybeMissing(dir);
  const realRoot = await realpath(appRoot);
  return realDir === realRoot || realDir.startsWith(realRoot + sep);
}

export interface PrepareLogger {
  warn(obj: object, msg: string): void;
}

const isTmpSectionFile = (name: string): boolean => /\.json\.tmp-/.test(name);

/**
 * Creates the folder (mode 700) or narrows a wider mode, then removes `*.json.tmp-*` files
 * left by an interrupted write (NFR3.2). Rejects relative and in-repository paths first.
 */
export async function prepareDataDir(
  dir: string,
  appRoot: string,
  logger: PrepareLogger,
): Promise<DataDirResult> {
  if (!isAbsolute(dir)) return { ok: false, message: MESSAGES.relative };
  if (await isInsideRepo(dir, appRoot)) return { ok: false, message: MESSAGES.insideRepo };
  try {
    await mkdir(dir, { recursive: true, mode: DIR_MODE });
    const mode = (await stat(dir)).mode & 0o777;
    if ((mode & 0o077) !== 0) {
      await chmod(dir, DIR_MODE);
      logger.warn(
        {
          event: 'data-dir-permissions-narrowed',
          from: mode.toString(8),
          to: DIR_MODE.toString(8),
        },
        `app data folder permissions narrowed from ${mode.toString(8)} to 700`,
      );
    }
    for (const name of await readdir(dir)) {
      if (isTmpSectionFile(name)) await rm(join(dir, name), { force: true });
    }
  } catch (err) {
    return { ok: false, message: MESSAGES.cannotCreate((err as Error).message) };
  }
  return { ok: true, path: dir };
}
