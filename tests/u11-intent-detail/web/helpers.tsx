// Screen-test helpers of U11 (unit-test-instructions.md: the api client is swapped for test
// answers in each test file; Cloudscape renders for real). One detail part is drawn inside the
// app's providers - catalog, shell (slots) and DetailContext - so slot components and number
// slots work as on the page. Event vectors are built with the U4 typed builders.
import { I18nProvider } from '@cloudscape-design/components/i18n';
import enMessages from '@cloudscape-design/components/i18n/messages/all.en';
import koMessages from '@cloudscape-design/components/i18n/messages/all.ko';
import { render, screen, waitFor } from '@testing-library/react';
import { expect } from 'vitest';
import type { ReactElement } from 'react';
import type { CostSummary } from '../../../src/shared/contracts/index.ts';
import { buildCatalog, CatalogContext } from '../../../src/web/app-shell/messages.ts';
import { loadRegistrations, type UnitRegistration } from '../../../src/web/app-shell/registry.ts';
import { ShellProvider } from '../../../src/web/app-shell/shell-context.tsx';
import {
  DetailContext,
  type DetailData,
} from '../../../src/web/u4-decisions-time/detail-context.tsx';

export function renderPart(
  ui: ReactElement,
  data: DetailData,
  options: { lang?: 'ko' | 'en'; registrations?: readonly UnitRegistration[] } = {},
) {
  const lang = options.lang ?? 'ko';
  const registrations = options.registrations ?? loadRegistrations();
  const catalog = buildCatalog(registrations, lang);
  const tree = (part: ReactElement, value: DetailData) => (
    <I18nProvider locale={lang} messages={[koMessages, enMessages]}>
      <CatalogContext.Provider value={catalog}>
        <ShellProvider registrations={registrations} lang={lang} onLangChange={() => undefined}>
          <DetailContext.Provider value={value}>{part}</DetailContext.Provider>
        </ShellProvider>
      </CatalogContext.Provider>
    </I18nProvider>
  );
  const result = render(tree(ui, data));
  return { ...result, rerenderWith: (value: DetailData) => result.rerender(tree(ui, value)) };
}

/** Opens a detail tab by its name and waits until it is the selected one. */
export async function openTab(name: string): Promise<void> {
  screen.getByRole('tab', { name }).click();
  await waitFor(() => expect(screen.getByRole('tab', { name, selected: true })).toBeTruthy());
}

/** A /cost/summary answer of one intent (C6 shape). */
export function costSummary(extra: Partial<CostSummary> = {}): CostSummary {
  return {
    level: 'intent',
    key: 'k',
    period: { from: null, to: null },
    totalUsd: '4.76',
    isEstimate: true,
    includedIntentCount: 1,
    excludedIntentCount: 0,
    excludedByReason: {
      'unknown-harness': 0,
      'other-harness': 0,
      'no-completed-stage': 0,
      'no-cost-record': 0,
    },
    inProgressIntentCount: 0,
    hasUnpriced: false,
    hasCostEver: true,
    byModel: [],
    byAgent: [],
    roundingDiffUsd: '0.00',
    agentRoundingDiffUsd: '0.00',
    rows: [],
    ranking: [],
    ...extra,
  };
}

export const MARKUP = '<img src=x onerror=alert(1)>';
