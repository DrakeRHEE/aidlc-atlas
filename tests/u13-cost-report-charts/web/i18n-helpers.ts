// U13 test helper: translate functions over the U5 and U8 registration words plus the lazy
// chart words (what ChartMessages gives the chart components), in Korean or English; Korean
// fills a key English lacks, as buildCatalog does.
import { formatMessage, type Translate } from '../../../src/web/app-shell/messages.ts';
import type { Lang } from '../../../src/web/app-shell/registry.ts';
import { U5_CHART_MESSAGES } from '../../../src/web/u5-cost/charts/messages.ts';
import { U5_MESSAGES } from '../../../src/web/u5-cost/messages.ts';
import { U8_CHART_MESSAGES } from '../../../src/web/u8-reports-analytics/chart-messages.ts';
import { U8_MESSAGES } from '../../../src/web/u8-reports-analytics/messages.ts';

export function translator(lang: Lang = 'ko'): Translate {
  const bundles = [U5_MESSAGES, U5_CHART_MESSAGES, U8_MESSAGES, U8_CHART_MESSAGES];
  const catalog: Record<string, string> = Object.assign(
    {},
    ...bundles.map((b) => b.ko),
    ...(lang === 'en' ? bundles.map((b) => b.en) : []),
  );
  return (key, params) => formatMessage(catalog[key] ?? key, params);
}
