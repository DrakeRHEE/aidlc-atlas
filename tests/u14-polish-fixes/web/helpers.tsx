// Screen-test helpers of U14 (unit-test-instructions.md: the api client is swapped for test
// answers in each test file with vi.mock; Cloudscape renders for real). The U3 fake answers the
// U1-U3 paths; U14 adds the C29 /intents/progress answer, which a test can hold back, fail or
// count. renderInShell draws one part inside the app's own providers (catalog, shell state and
// the shared minute tick with a fixed now). All data is made up.
import { I18nProvider } from '@cloudscape-design/components/i18n';
import enMessages from '@cloudscape-design/components/i18n/messages/all.en';
import koMessages from '@cloudscape-design/components/i18n/messages/all.ko';
import { render } from '@testing-library/react';
import type { ReactElement } from 'react';
import type { Envelope, IntentProgress } from '../../../src/shared/contracts/index.ts';
import { ApiClientError } from '../../../src/web/api/client.ts';
import { buildCatalog, CatalogContext } from '../../../src/web/app-shell/messages.ts';
import { NowProvider } from '../../../src/web/app-shell/now.tsx';
import { loadRegistrations } from '../../../src/web/app-shell/registry.ts';
import { ShellProvider } from '../../../src/web/app-shell/shell-context.tsx';
import { fakeHandlers, type FakeU3 } from '../../u3-hierarchy-people/web/helpers.ts';

/** A fixed now: 2026-11-05 12:00 UTC. */
export const NOW = Date.parse('2026-11-05T12:00:00.000Z');

export interface ProgressFake {
  /** Answers by intentKey; a key that is not here is left out (as the server does). */
  readonly rows: Map<string, IntentProgress>;
  /** The keys of each /intents/progress request, in order. */
  readonly asked: string[][];
  /** When true the next requests fail (500). */
  fail: boolean;
  /** When true the answers wait until release() is called (in any order). */
  hold: boolean;
  readonly held: Array<{ keys: string[]; release: () => void }>;
}

export function progressFake(): ProgressFake {
  return { rows: new Map(), asked: [], fail: false, hold: false, held: [] };
}

export const progressRow = (
  intentKey: string,
  doneStages: number,
  totalStages: number,
  completed = true,
): IntentProgress => ({ intentKey, completed, doneStages, totalStages });

/** The U3 fake handlers plus the C29 route over `progress`. */
export function u14Handlers(fake: FakeU3, progress: ProgressFake) {
  const u3 = fakeHandlers(fake);
  const apiGet = async (path: string): Promise<Envelope<unknown>> => {
    const url = new URL(path, 'http://test');
    if (url.pathname !== '/intents/progress') return u3.apiGet(path);
    fake.gets.push(path);
    const keys = (url.searchParams.get('keys') ?? '').split(',');
    progress.asked.push(keys);
    const answer = (): Envelope<unknown> => ({
      data: keys.flatMap((k) => {
        const row = progress.rows.get(k);
        return row ? [row] : [];
      }),
      meta: {
        dataMode: fake.dataMode,
        snapshotId: 'snap-u3',
        readAt: '2026-11-01T00:00:01.000Z',
        partial: false,
        failedSources: [],
      },
    });
    if (progress.fail) throw new ApiClientError('INTERNAL', 500, 'req-500');
    if (!progress.hold) return answer();
    return new Promise((resolve) => {
      progress.held.push({ keys, release: () => resolve(answer()) });
    });
  };
  return { apiGet, apiSend: u3.apiSend };
}

/** One part inside the app's providers with a fixed now (no minute timer). */
export function renderInShell(
  ui: ReactElement,
  options: { lang?: 'ko' | 'en'; now?: number } = {},
) {
  const lang = options.lang ?? 'ko';
  const registrations = loadRegistrations();
  const catalog = buildCatalog(registrations, lang);
  const tree = (part: ReactElement, now: number) => (
    <I18nProvider locale={lang} messages={[koMessages, enMessages]}>
      <CatalogContext.Provider value={catalog}>
        <ShellProvider registrations={registrations} lang={lang} onLangChange={() => undefined}>
          <NowProvider value={now}>{part}</NowProvider>
        </ShellProvider>
      </CatalogContext.Provider>
    </I18nProvider>
  );
  const result = render(tree(ui, options.now ?? NOW));
  return { ...result, rerenderAt: (now: number) => result.rerender(tree(ui, now)) };
}

export const MARKUP_VECTORS = ['<b>x</b>', '"><img src=x onerror=alert(1)>'];
