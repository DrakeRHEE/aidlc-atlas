// U35 made-up AWS environment of the real SDK tests (security-design.md SD-8 (3), BR351.1). A
// temporary folder holds a made-up shared config and credentials file with the test profile
// `atlas-test` (and a `default` profile with other made-up keys); AWS_CONFIG_FILE and
// AWS_SHARED_CREDENTIALS_FILE point there. The variables a careless client would follow are set
// to made-up values too - environment keys, a Bedrock API key, AWS_PROFILE=default, the endpoint
// overrides and AWS_REGION - so a test proves the client ignores them. restore() puts every
// variable back and removes the folder. Every key is assembled from parts at run time in the shape
// of the AWS documentation examples (`EXAMPLE` in it); none is a real value.
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const part = (...pieces: string[]): string => pieces.join('');

/** The made-up keys of the test profile and of the decoys. */
export const FAKE = {
  profile: 'atlas-test',
  profileKeyId: part('AKIA', 'ATLASFAKEEXAMPLE'),
  profileSecret: part('atlasFakeSecret/', 'EXAMPLEKEY/', '0'.repeat(13)),
  defaultKeyId: part('AKIA', 'DEFAULTFAKEEXAMP'),
  envKeyId: part('AKIA', 'ENVIRONFAKEEXAMP'),
  envSecret: part('envFakeSecret/', 'EXAMPLEKEY/', '1'.repeat(15)),
  bearer: part('ABSK', 'atlas-made-up-bedrock-api-key-EXAMPLE'),
  endpoint: 'https://endpoint-override.example.invalid',
  envRegion: 'ap-south-1',
} as const;

const NAMES = [
  'AWS_CONFIG_FILE',
  'AWS_SHARED_CREDENTIALS_FILE',
  'AWS_ACCESS_KEY_ID',
  'AWS_SECRET_ACCESS_KEY',
  'AWS_SESSION_TOKEN',
  'AWS_BEARER_TOKEN_BEDROCK',
  'AWS_PROFILE',
  'AWS_ENDPOINT_URL',
  'AWS_ENDPOINT_URL_BEDROCK_RUNTIME',
  'AWS_REGION',
  'AWS_DEFAULT_REGION',
  'AWS_AUTH_SCHEME_PREFERENCE',
  'AWS_MAX_ATTEMPTS',
] as const;

export interface AwsEnv {
  readonly dir: string;
  restore(): void;
}

/** Sets up the made-up files and variables; call restore() in afterEach. */
export function setUpAwsEnv(): AwsEnv {
  const saved = new Map<string, string | undefined>(NAMES.map((n) => [n, process.env[n]]));
  const dir = mkdtempSync(join(tmpdir(), 'atlas-u35-aws-'));
  const config = join(dir, 'config');
  const credentials = join(dir, 'credentials');
  writeFileSync(
    config,
    `[default]\nregion = ${FAKE.envRegion}\n\n[profile ${FAKE.profile}]\nregion = ${FAKE.envRegion}\n` +
      `endpoint_url = ${FAKE.endpoint}\n`,
    { mode: 0o600 },
  );
  writeFileSync(
    credentials,
    `[default]\naws_access_key_id = ${FAKE.defaultKeyId}\naws_secret_access_key = ${FAKE.envSecret}\n\n` +
      `[${FAKE.profile}]\naws_access_key_id = ${FAKE.profileKeyId}\n` +
      `aws_secret_access_key = ${FAKE.profileSecret}\n`,
    { mode: 0o600 },
  );
  const set: Record<(typeof NAMES)[number], string | undefined> = {
    AWS_CONFIG_FILE: config,
    AWS_SHARED_CREDENTIALS_FILE: credentials,
    AWS_ACCESS_KEY_ID: FAKE.envKeyId,
    AWS_SECRET_ACCESS_KEY: FAKE.envSecret,
    AWS_SESSION_TOKEN: undefined,
    AWS_BEARER_TOKEN_BEDROCK: FAKE.bearer,
    AWS_PROFILE: 'default',
    AWS_ENDPOINT_URL: FAKE.endpoint,
    AWS_ENDPOINT_URL_BEDROCK_RUNTIME: FAKE.endpoint,
    AWS_REGION: FAKE.envRegion,
    AWS_DEFAULT_REGION: FAKE.envRegion,
    AWS_AUTH_SCHEME_PREFERENCE: 'httpBearerAuth',
    AWS_MAX_ATTEMPTS: '5',
  };
  for (const [name, value] of Object.entries(set)) {
    if (value === undefined) delete process.env[name];
    else process.env[name] = value;
  }
  return {
    dir,
    restore() {
      for (const [name, value] of saved) {
        if (value === undefined) delete process.env[name];
        else process.env[name] = value;
      }
      rmSync(dir, { recursive: true, force: true });
    },
  };
}
