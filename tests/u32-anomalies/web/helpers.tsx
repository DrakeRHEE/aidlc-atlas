// U32 screen-test helpers (unit-test-instructions.md: apiGet is swapped for test answers;
// Cloudscape renders for real). A part is drawn inside the app's providers - Cloudscape i18n,
// the message catalog and the shell - so the language and links work as on the page. The
// answers are typed by the C48 contract. Every value is made up.
import { I18nProvider } from '@cloudscape-design/components/i18n';
import enMessages from '@cloudscape-design/components/i18n/messages/all.en';
import koMessages from '@cloudscape-design/components/i18n/messages/all.ko';
import { render } from '@testing-library/react';
import type { ReactElement } from 'react';
import type { Anomaly, AnomalyList, Envelope } from '../../../src/shared/contracts/index.ts';
import { buildCatalog, CatalogContext } from '../../../src/web/app-shell/messages.ts';
import { loadRegistrations } from '../../../src/web/app-shell/registry.ts';
import { ShellProvider } from '../../../src/web/app-shell/shell-context.tsx';
import { fakeHandlers, makeFake } from '../../u3-hierarchy-people/web/helpers.ts';

export const SPACE = 'github.com/demo-u32/p/default';
export const INTENT = `${SPACE}/261001-a`;

export function anomaly(n: number, overrides: Partial<Anomaly> = {}): Anomaly {
  return {
    anomalyId: `id-${String(n).padStart(4, '0')}`,
    kind: 'stage-dwell',
    severity: 'medium',
    target: { kind: 'stage', key: `${INTENT}#s${n}`, label: `라벨 ${n}`, intentKey: INTENT },
    evidence: [{ name: 'dwellDays', value: 4, unit: 'days', threshold: 3 }],
    detailPath: `/intents/${encodeURIComponent(INTENT)}?tab=timeline&stage=s${n}`,
    stale: false,
    ...overrides,
  };
}

export function list(items: readonly Anomaly[], overrides: Partial<AnomalyList> = {}): AnomalyList {
  return {
    scope: { kind: 'space', key: SPACE, label: 'default' },
    items,
    total: items.length,
    counts: {
      high: items.filter((a) => a.severity === 'high').length,
      medium: items.filter((a) => a.severity === 'medium').length,
      low: items.filter((a) => a.severity === 'low').length,
    },
    readState: 'complete',
    ...overrides,
  };
}

export const envelope = <T,>(data: T): Envelope<T> => ({
  data,
  meta: {
    dataMode: 'demo',
    snapshotId: 'snap-u32',
    readAt: '2026-11-04T00:00:00.000Z',
    partial: false,
    failedSources: [],
  },
});

/**
 * apiGet over an answer function for /anomalies; every other path the shell asks for (status,
 * settings, ...) goes to the U3 fake. An Error from `answer` is thrown.
 */
export function anomalyGet(answer: (path: string) => unknown) {
  const base = fakeHandlers(makeFake());
  return async (path: string): Promise<Envelope<unknown>> => {
    if (!path.startsWith('/anomalies')) return base.apiGet(path);
    const value = await answer(path);
    if (value instanceof Error) throw value;
    return envelope(value);
  };
}

/** Renders one part inside the app's providers (catalog, Cloudscape i18n, shell). */
export function renderPart(ui: ReactElement, options: { lang?: 'ko' | 'en' } = {}) {
  const lang = options.lang ?? 'ko';
  const registrations = loadRegistrations();
  const catalog = buildCatalog(registrations, lang);
  return render(
    <I18nProvider locale={lang} messages={[koMessages, enMessages]}>
      <CatalogContext.Provider value={catalog}>
        <ShellProvider registrations={registrations} lang={lang} onLangChange={() => undefined}>
          {ui}
        </ShellProvider>
      </CatalogContext.Provider>
    </I18nProvider>,
  );
}
