// U33 BedrockGateway port (C54 with its 2026-11-15 change note; rules.md BR337.1; security-design.md
// SC-3). BriefingService knows this interface only; U33 ships the e2e fake (fake-port.ts) and the
// tests their own fake, U35 the real client (bedrock-client.ts, the one file that may import the
// Bedrock packages). The pack travels in its own field (the data area) and never inside the
// instructions; a failure carries a code and an error name - never a message text.
import type {
  BriefingFailureCode,
  BriefingLang,
  FactPack,
} from '../../../shared/contracts/index.ts';

/** main.ts passes these; the key's modelId comes from here before any call (SC-3). */
export interface BriefingModelConfig {
  readonly modelId: string;
  readonly region: string;
  readonly profileName: string;
  readonly effort: string;
  readonly maxInputTokens: number;
  readonly maxOutputTokens: number;
  readonly timeoutMs: number;
}

export interface BriefingModelUsage {
  readonly inputTokens: number;
  readonly outputTokens: number;
}

export interface BriefingGenerateInput extends BriefingModelConfig {
  /** The fixed instructions of prompt.ts (never built from the pack). */
  readonly instructions: string;
  readonly pack: FactPack;
  readonly outputSchema: object;
  readonly lang: BriefingLang;
  /** C54 change: aborted when the service's watch time runs out or the app closes. */
  readonly signal: AbortSignal;
}

export type BriefingGenerateResult =
  | {
      readonly ok: true;
      /** The structured output as received; BriefingVerifier checks it. */
      readonly output: unknown;
      readonly usage: BriefingModelUsage;
      readonly stopReason: string;
    }
  | {
      readonly ok: false;
      readonly code: BriefingFailureCode;
      /** The error's name only (FR4.6). */
      readonly errorName: string | null;
      readonly usage?: BriefingModelUsage;
    };

export interface BriefingRecipient {
  readonly crossRegion: boolean;
  readonly accountId?: string;
}

export interface BriefingModelPort {
  generate(input: BriefingGenerateInput): Promise<BriefingGenerateResult>;
  /** The consent modal's recipient (U36). */
  describeRecipient(input: {
    readonly profileName: string;
    readonly region: string;
    readonly modelId: string;
  }): Promise<BriefingRecipient>;
  /** U35 (RD-7): ends the port's clients when the app closes (the real port only). */
  close?(): void;
}

/** reliability-design.md section 2: the call limit; U35 keeps 60 s (NFR Q1 A). */
export const BRIEFING_TIMEOUT_MS = 60_000;

/**
 * U35 (performance-design.md section 1, NFR10.351-NFR10.355): the fixed values of every real
 * call. effort is always sent (Opus 5.5 cannot turn thinking off); the output limit includes
 * thinking and stays at the non-streaming recommendation; the input limit is the worst pack
 * estimate with a 1.2 margin (U36 checks it before sending).
 */
export const REAL_MODEL_LIMITS = {
  effort: 'medium',
  maxInputTokens: 40_000,
  maxOutputTokens: 16_000,
  timeoutMs: BRIEFING_TIMEOUT_MS,
} as const;

/** U33's model settings: the fake's values. U35 (RD-8): the output limit matches the real one. */
export const FAKE_MODEL_CONFIG: BriefingModelConfig = {
  modelId: 'fake',
  region: '',
  profileName: '',
  effort: 'low',
  maxInputTokens: 20_000,
  maxOutputTokens: REAL_MODEL_LIMITS.maxOutputTokens,
  timeoutMs: BRIEFING_TIMEOUT_MS,
};
