// U12 screen-test helpers (unit-test-instructions.md: the api module is swapped for test
// answers; Cloudscape renders for real). /metrics/hero answers come from a queue the test
// controls (answer, hold, fail); /status can report a new snapshot id so the shell's
// dataVersion changes; every other path falls through to the U3 (and U1) fakes.
import { I18nProvider } from '@cloudscape-design/components/i18n';
import koMessages from '@cloudscape-design/components/i18n/messages/all.ko';
import { render } from '@testing-library/react';
import type { ReactElement } from 'react';
import type { Envelope, HeroMetricsData } from '../../../src/shared/contracts/index.ts';
import { ApiClientError } from '../../../src/web/api/client.ts';
import { buildCatalog, CatalogContext } from '../../../src/web/app-shell/messages.ts';
import {
  loadRegistrations,
  type Lang,
  type UnitRegistration,
} from '../../../src/web/app-shell/registry.ts';
import { ShellProvider, useShell } from '../../../src/web/app-shell/shell-context.tsx';
import { fakeHandlers, makeFake, type FakeU3 } from '../../u3-hierarchy-people/web/helpers.ts';
import { HERO_META, heroData } from '../fixtures/hero-answer.ts';

/** An answer, a failure, or an answer held until the test releases it ('hold' = default data). */
type HeroReply =
  { data: unknown; meta?: typeof HERO_META } | ApiClientError | 'hold' | { hold: unknown };

export interface HeroFake {
  /** Replies for the next requests, in order; when empty the default answer is given. */
  readonly replies: HeroReply[];
  /** Releases of held requests (oldest first). */
  readonly held: Array<() => void>;
  calls: number;
  /** The snapshot id /status reports. */
  snapshotId: string;
}

export function makeHeroFake(): HeroFake {
  return { replies: [], held: [], calls: 0, snapshotId: 'snap-u3' };
}

function heroReply(fake: HeroFake): Promise<Envelope<unknown>> {
  fake.calls += 1;
  const reply = fake.replies.shift() ?? { data: heroData() };
  if (reply instanceof ApiClientError) return Promise.reject(reply);
  if (reply === 'hold' || 'hold' in reply) {
    const data = reply === 'hold' ? heroData() : reply.hold;
    return new Promise((resolve) => {
      fake.held.push(() => resolve({ data, meta: HERO_META }));
    });
  }
  return Promise.resolve({ data: reply.data, meta: reply.meta ?? HERO_META });
}

/** apiGet / apiSend over the hero fake and the U3 fake. */
export function heroHandlers(hero: HeroFake, u3: FakeU3 = makeFake()) {
  const base = fakeHandlers(u3);
  const apiGet = async (path: string): Promise<Envelope<unknown>> => {
    if (path.startsWith('/metrics/hero')) return heroReply(hero);
    const answer = await base.apiGet(path);
    if (path === '/status')
      return { ...answer, meta: { ...answer.meta, snapshotId: hero.snapshotId } };
    return answer;
  };
  const apiSend = async (method: string, path: string, body?: unknown) => {
    // [샘플 모드 켜기] saves the settings (the U3 fake has no settings writes).
    if (method === 'PUT' && path === '/settings') {
      u3.sent.push({ method, path, body });
      return { data: body, meta: HERO_META } as Envelope<unknown>;
    }
    return base.apiSend(method, path, body);
  };
  return { apiGet, apiSend };
}

/** A button that asks /status again (the shell's dataVersion changes on a new snapshot id). */
function RefreshStatus() {
  const { refreshStatus, dataVersion } = useShell();
  return (
    <button
      type="button"
      data-testid="refresh-status"
      data-version={dataVersion}
      onClick={refreshStatus}
    >
      refresh
    </button>
  );
}

/** Renders `ui` inside the shell provider with the given language's catalog. */
export function renderInShell(
  ui: ReactElement,
  lang: Lang = 'ko',
  registrations: readonly UnitRegistration[] = loadRegistrations(),
) {
  return render(
    <I18nProvider locale={lang} messages={[koMessages]}>
      <CatalogContext.Provider value={buildCatalog(registrations, lang)}>
        <ShellProvider registrations={registrations} lang={lang} onLangChange={() => undefined}>
          {ui}
          <RefreshStatus />
        </ShellProvider>
      </CatalogContext.Provider>
    </I18nProvider>,
  );
}

export type { HeroMetricsData };
