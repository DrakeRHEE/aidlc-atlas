// U24 screen-test helpers (unit-test-instructions.md: the api client is swapped for test
// answers in each test file; Cloudscape renders for real). One value part is drawn inside the
// app's providers - Cloudscape i18n, the message catalog and the shell - so slots, links and
// the language work as on the page. The value answers are typed by the C40 / C41 contract; the
// other paths the shell asks for come from the U3 fake.
import { I18nProvider } from '@cloudscape-design/components/i18n';
import enMessages from '@cloudscape-design/components/i18n/messages/all.en';
import koMessages from '@cloudscape-design/components/i18n/messages/all.ko';
import { render } from '@testing-library/react';
import type { ReactElement } from 'react';
import type {
  BaselineData,
  BaselineRequest,
  Envelope,
  ValueInsightsData,
} from '../../../src/shared/contracts/index.ts';
import { ApiClientError } from '../../../src/web/api/client.ts';
import { buildCatalog, CatalogContext } from '../../../src/web/app-shell/messages.ts';
import { loadRegistrations, type UnitRegistration } from '../../../src/web/app-shell/registry.ts';
import { ShellProvider } from '../../../src/web/app-shell/shell-context.tsx';
import { fakeHandlers, makeFake, type FakeU3 } from '../../u3-hierarchy-people/web/helpers.ts';
import { insights } from '../fixtures.ts';

export interface FakeValue {
  /** The organization answer, and per intent key the intent answers. */
  org: ValueInsightsData;
  intents: Record<string, ValueInsightsData>;
  baseline: BaselineData;
  /** The next value GET fails with this error (once). */
  failInsights: ApiClientError | Error | null;
  /** Every PUT /value/baseline fails with this error while set. */
  failSave: ApiClientError | null;
  /** While set, PUT answers wait until release() is called. */
  holdSave: boolean;
  held: Array<() => void>;
  puts: BaselineRequest[];
  valueGets: string[];
}

export function makeValueFake(): FakeValue {
  return {
    org: insights(),
    intents: {},
    baseline: { set: false },
    failInsights: null,
    failSave: null,
    holdSave: false,
    held: [],
    puts: [],
    valueGets: [],
  };
}

const meta = (dataMode: 'demo' | 'real') => ({
  dataMode,
  snapshotId: 'snap-u24',
  readAt: '2026-11-10T00:00:01.000Z',
  partial: false,
  failedSources: [],
});

interface Handlers {
  apiGet(path: string): Promise<Envelope<unknown>>;
  apiSend(method: string, path: string, body?: unknown): Promise<Envelope<unknown> | null>;
}

/**
 * apiGet and apiSend over the value fake, the rest over `base` (default: the U3 fake; the
 * whole-app tests pass the U5 handlers, which also answer the hero and decision slots).
 */
export function valueHandlers(
  fake: FakeValue,
  u3: FakeU3 = makeFake(),
  base: Handlers = fakeHandlers(u3),
) {
  const env = <T,>(data: T): Envelope<T> => ({ data, meta: meta(u3.dataMode) });
  const apiGet = async (path: string): Promise<Envelope<unknown>> => {
    const url = new URL(path, 'http://test');
    if (url.pathname === '/value/insights' || url.pathname === '/value/baseline') {
      fake.valueGets.push(path);
      if (fake.failInsights) {
        const err = fake.failInsights;
        fake.failInsights = null;
        throw err;
      }
      if (url.pathname === '/value/baseline') return env(fake.baseline);
      const key = url.searchParams.get('intentKey');
      if (key === null) return env(fake.org);
      const found = fake.intents[key];
      if (!found) throw new ApiClientError('NOT_FOUND', 404, 'req-404');
      return env(found);
    }
    return base.apiGet(path);
  };
  const apiSend = async (
    method: string,
    path: string,
    body?: unknown,
  ): Promise<Envelope<unknown> | null> => {
    if (method === 'PUT' && path === '/value/baseline') {
      const request = body as BaselineRequest;
      fake.puts.push(request);
      if (fake.holdSave) await new Promise<void>((resolve) => fake.held.push(resolve));
      if (fake.failSave) throw fake.failSave;
      fake.baseline = { set: true, ...request, updatedAt: '2026-11-10T01:00:00.000Z' };
      return env(fake.baseline);
    }
    return base.apiSend(method, path, body);
  };
  return { apiGet, apiSend };
}

/** Renders one part inside the app's providers (catalog, Cloudscape i18n, shell). */
export function renderValuePart(
  ui: ReactElement,
  options: { lang?: 'ko' | 'en'; registrations?: readonly UnitRegistration[] } = {},
) {
  const lang = options.lang ?? 'ko';
  const registrations = options.registrations ?? loadRegistrations();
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
