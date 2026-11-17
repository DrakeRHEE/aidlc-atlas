// U35 BedrockGateway real implementation (C54; functional-design rules.md BR351-BR353; nfr-design
// security-design.md SD-1-SD-5, SD-9 ADR-U35-1, reliability-design.md RD-1-RD-3, RD-7,
// scalability-design.md SCD-1; logical-components.md LC-1). The one file that imports the Bedrock
// packages (ESLint BEDROCK_MODULES); only real-port.ts loads it, with import(), on the first call.
//   - Credentials come from the one profile of the settings through fromIni, passed explicitly
//     (never the default chain: no environment keys, AWS_PROFILE or instance metadata), and any
//     provider failure becomes the one fixed BriefingCredentialsError (SD-2).
//   - Signing is SigV4 three times over: the auth scheme provider returns the sigv4 option only,
//     the token provider always throws (so the SDK's AWS_BEARER_TOKEN_BEDROCK fallback is never
//     reached), and the preference is ['sigv4'] (the environment value is not read then).
//   - The endpoint is the settings Region's default endpoint, given explicitly (AWS_ENDPOINT_URL*
//     and endpoint_url are not read); the Region is the settings value (AWS_REGION is not read).
//   - One send, no retries (maxAttempts 1); the signal is the service's signal and timeoutMs.
//   - The whole call is one try/catch: it always answers with a result value. A thrown error
//     gives its safe name only; messages, causes and response bodies never leave this file.
//   - One client per (profile, Region): a new call uses the current slot; a key change or a
//     credentials failure retires the slot, which is destroyed when its last call ends (RD-7).
import {
  BedrockRuntimeClient,
  InvokeModelCommand,
  type BedrockRuntimeClientConfig,
} from '@aws-sdk/client-bedrock-runtime';
import { fromIni } from '@aws-sdk/credential-provider-ini';
import { isGlobalProfile } from '../../../shared/briefing-models.ts';
import {
  BriefingCredentialsError,
  codeOfError,
  codeOfResponse,
  safeErrorName,
} from './gateway-errors.ts';
import type { BriefingGenerateInput, BriefingGenerateResult, BriefingModelPort } from './port.ts';
import { bodyOf, endpointFor } from './wire-request.ts';

type CredentialsProvider = Extract<
  NonNullable<BedrockRuntimeClientConfig['credentials']>,
  (...args: never[]) => unknown
>;
type AuthSchemeProvider = NonNullable<BedrockRuntimeClientConfig['httpAuthSchemeProvider']>;
type TokenProvider = Extract<
  NonNullable<BedrockRuntimeClientConfig['token']>,
  (...args: never[]) => unknown
>;

export interface BedrockPortDeps {
  /** Tests give a handler that records the requests (no socket); default: the SDK's handler. */
  readonly requestHandler?: BedrockRuntimeClientConfig['requestHandler'];
  /** The provider of one profile; default fromIni (tests give one that throws, SSO expiry). */
  readonly credentialsFor?: (profileName: string) => CredentialsProvider;
}

/** SD-2 (a): the sigv4 option only (dist-cjs/index.js createAwsAuthSigv4HttpAuthOption shape). */
export const sigv4Only: AuthSchemeProvider = (params) => [
  {
    schemeId: 'aws.auth#sigv4',
    signingProperties: { name: 'bedrock', region: params.region },
    propertiesExtractor: (config, context) => ({ signingProperties: { config, context } }),
  },
];

/** SD-2 (b): the bearer path never gets a token. */
export const noBearerToken: TokenProvider = async () => {
  throw new BriefingCredentialsError();
};

/** SD-2: any failure of the provider becomes the one fixed error (a fixed name and message). */
export function fixedCredentialsError(provider: CredentialsProvider): CredentialsProvider {
  return async (...args) => {
    try {
      return await provider(...args);
    } catch {
      throw new BriefingCredentialsError();
    }
  };
}

/** The profile's own provider: files read again for each new client (SD-2, RD-7). */
const iniProvider = (profileName: string): CredentialsProvider =>
  fromIni({ profile: profileName, ignoreCache: true });

interface Slot {
  readonly key: string;
  readonly client: BedrockRuntimeClient;
  inFlight: number;
  retired: boolean;
}

export interface BedrockPort extends BriefingModelPort {
  close(): void;
  /** How many clients were made (tests). */
  readonly clientsMade: number;
}

export function createBedrockPort(deps: BedrockPortDeps = {}): BedrockPort {
  const credentialsFor = deps.credentialsFor ?? iniProvider;
  let current: Slot | null = null;
  const retiring = new Set<Slot>();
  let made = 0;

  const clientOf = (profileName: string, region: string): BedrockRuntimeClient => {
    made += 1;
    return new BedrockRuntimeClient({
      region,
      endpoint: endpointFor(region),
      credentials: fixedCredentialsError(credentialsFor(profileName)),
      authSchemePreference: ['sigv4'],
      httpAuthSchemeProvider: sigv4Only,
      token: noBearerToken,
      maxAttempts: 1,
      ...(deps.requestHandler === undefined ? {} : { requestHandler: deps.requestHandler }),
    });
  };

  const retire = (slot: Slot): void => {
    if (current === slot) current = null;
    slot.retired = true;
    if (slot.inFlight === 0) slot.client.destroy();
    else retiring.add(slot);
  };

  const release = (slot: Slot): void => {
    slot.inFlight -= 1;
    if (!slot.retired || slot.inFlight > 0) return;
    retiring.delete(slot);
    slot.client.destroy();
  };

  /** SCD-1: the current slot of this key, or a new one (the old one retires). */
  const slotOf = (profileName: string, region: string): Slot => {
    const key = `${profileName}\u0000${region}`;
    if (current !== null && current.key === key) return current;
    if (current !== null) retire(current);
    current = { key, client: clientOf(profileName, region), inFlight: 0, retired: false };
    return current;
  };

  const send = async (slot: Slot, input: BriefingGenerateInput, signal: AbortSignal) => {
    const out = await slot.client.send(
      new InvokeModelCommand({
        modelId: input.modelId,
        contentType: 'application/json',
        accept: 'application/json',
        body: JSON.stringify(bodyOf(input)),
      }),
      { abortSignal: signal },
    );
    return codeOfResponse(new TextDecoder().decode(out.body));
  };

  return {
    async generate(input: BriefingGenerateInput): Promise<BriefingGenerateResult> {
      // BR351.2: no profile, no SDK call (U36 stops it before this; this is the last guard).
      if (input.profileName === '') return { ok: false, code: 'credentials', errorName: null };
      const signal = AbortSignal.any([input.signal, AbortSignal.timeout(input.timeoutMs)]);
      let slot: Slot | null = null;
      try {
        slot = slotOf(input.profileName, input.region);
        slot.inFlight += 1;
        const judged = await send(slot, input, signal);
        if (judged.ok) return judged;
        return { ...judged, errorName: null };
      } catch (err) {
        const code = codeOfError(err, signal.aborted);
        if (code === 'credentials' && slot !== null) retire(slot);
        return { ok: false, code, errorName: safeErrorName(err) };
      } finally {
        if (slot !== null) release(slot);
      }
    },
    async describeRecipient(input) {
      return { crossRegion: isGlobalProfile(input.modelId) };
    },
    close() {
      for (const slot of [...retiring, ...(current === null ? [] : [current])]) {
        slot.client.destroy();
      }
      retiring.clear();
      current = null;
    },
    get clientsMade() {
      return made;
    },
  };
}
