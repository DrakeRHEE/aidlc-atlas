// U32 entry messages of the briefing places (NFR8.321; performance-design.md section 6): the
// three LazyPlace texts only - loading, failure and retry - in Korean and English under the
// `u11.anomalies.` prefix. Every other wording loads with the lazy `anomalies` chunk
// (part-messages.ts). Each entry is a [ko, en] pair, so both bundles carry the same keys.
import type { Lang, MessageBundle } from '../app-shell/registry.ts';

export const MESSAGE_PREFIX = 'u11.anomalies.';

/**
 * [ko, en] pairs under the prefix as the two bundles (shared with part-messages.ts). U33: the
 * briefing wordings pass their own `u11.briefing.` prefix.
 */
export function bundlesOf(
  pairs: Readonly<Record<string, readonly [string, string]>>,
  prefix = MESSAGE_PREFIX,
): Readonly<Record<Lang, MessageBundle>> {
  const bundle = (index: 0 | 1): MessageBundle =>
    Object.fromEntries(
      Object.entries(pairs).map(([key, pair]) => [`${prefix}${key}`, pair[index]]),
    );
  return { ko: bundle(0), en: bundle(1) };
}

export const U11_MESSAGES = bundlesOf({
  loading: ['특이점을 불러오는 중', 'Loading anomalies'],
  failed: ['특이점을 불러오지 못했습니다.', 'Could not load the anomalies.'],
  retry: ['다시 시도', 'Retry'],
});
