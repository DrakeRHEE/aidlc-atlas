// Token values never reach the app data folder, log lines or responses (BR6.6, NFR2.9).
// Only the names of AIDLC_ATLAS_* variables are stored; their values are looked up here.
import { TOKEN_ENV_VAR_PATTERN } from '../../shared/contracts/index.ts';

/** Values shorter than this are not treated as secrets (avoids false matches, BR6.6). */
export const MIN_SECRET_LENGTH = 8;

export class SecretInSettingsError extends Error {
  readonly code = 'ESECRETINSETTINGS';
  constructor(section: string) {
    super(`refused to save ${section}: it contains the value of a token environment variable`);
    this.name = 'SecretInSettingsError';
  }
}

/** Values (8+ characters) of the given token variables, plus every AIDLC_ATLAS_* value. */
export function secretValues(
  tokenEnvVars: readonly (string | null | undefined)[],
  env: NodeJS.ProcessEnv = process.env,
): string[] {
  const names = new Set<string>();
  for (const name of tokenEnvVars) if (name) names.add(name);
  for (const name of Object.keys(env)) if (TOKEN_ENV_VAR_PATTERN.test(name)) names.add(name);
  const values: string[] = [];
  for (const name of names) {
    const value = env[name];
    if (typeof value === 'string' && value.length >= MIN_SECRET_LENGTH) values.push(value);
  }
  return values;
}

/** BR6.6: throws when the text to be saved contains a known token value. */
export function assertNoSecrets(section: string, text: string, secrets: readonly string[]): void {
  if (secrets.some((s) => text.includes(s))) throw new SecretInSettingsError(section);
}

const USER_INFO = /([a-z][a-z0-9+.-]*:\/\/)[^/@\s]*@/gi;

/** Replaces known token values and URL user info (`user:pass@`) with ***. */
export function redactSecrets(
  message: string,
  secrets: readonly string[] = secretValues([]),
): string {
  let out = message.replace(USER_INFO, '$1***@');
  for (const secret of [...secrets].sort((a, b) => b.length - a.length)) {
    out = out.split(secret).join('***');
  }
  return out;
}
