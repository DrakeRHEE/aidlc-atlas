// U35 real port (C54; nfr-design performance-design.md section 4, logical-components.md LC-2,
// LC-2 "실패 영역"). main.ts passes the loader `() => import('./bedrock-client.ts')`; this file
// never imports the client itself (ESLint), so the Bedrock packages are read on the first
// generate only - never at start-up, and never while real mode stays off (BR352.3). The loading
// promise is kept, so later calls do not load again; a failed load is forgotten (the next call
// tries again) and answers service-error with the name BriefingClientLoadError.
import { isGlobalProfile } from '../../../shared/briefing-models.ts';
import type {
  BriefingGenerateInput,
  BriefingGenerateResult,
  BriefingModelPort,
  BriefingRecipient,
} from './port.ts';

/** The shape of bedrock-client.ts this file needs (structural, so no import of it). */
export interface BedrockClientModule {
  createBedrockPort(): BriefingModelPort;
}

export type BedrockClientLoader = () => Promise<BedrockClientModule>;

/** The result name of a failed load (no message, no path). */
export const CLIENT_LOAD_ERROR = 'BriefingClientLoadError';

export function createRealBriefingPort(load: BedrockClientLoader): BriefingModelPort {
  let loading: Promise<BriefingModelPort> | null = null;
  let loaded: BriefingModelPort | null = null;

  const portOf = (): Promise<BriefingModelPort> => {
    loading ??= load().then(
      (module) => (loaded = module.createBedrockPort()),
      (err: unknown) => {
        loading = null;
        throw err;
      },
    );
    return loading;
  };

  return {
    async generate(input: BriefingGenerateInput): Promise<BriefingGenerateResult> {
      let port: BriefingModelPort;
      try {
        port = await portOf();
      } catch {
        return { ok: false, code: 'service-error', errorName: CLIENT_LOAD_ERROR };
      }
      return port.generate(input);
    },
    /** C53 recipient: answered here, so the consent modal (U36) never loads the client. */
    async describeRecipient(input): Promise<BriefingRecipient> {
      return { crossRegion: isGlobalProfile(input.modelId) };
    },
    close() {
      loaded?.close?.();
    },
  };
}
