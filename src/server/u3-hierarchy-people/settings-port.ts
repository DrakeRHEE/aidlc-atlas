// What U3 needs from the U2 app settings (logical-components.md): the validated section read
// and the serialized read-modify-write added for U3, plus the saved data mode for the
// "mode switch in progress" check (BR16.8). U3 never uses the raw readSection/writeSection.
import type { AppSettings } from '../app-settings/index.ts';

export type U3Settings = Pick<AppSettings, 'readParsedSection' | 'updateSection' | 'getSettings'>;

/** Minimal logger surface (pino-compatible). Lines carry counts only (NFR2.17, NFR6.29). */
export interface U3Logger {
  info(obj: object, msg: string): void;
  warn(obj: object, msg: string): void;
  error(obj: object, msg: string): void;
}
