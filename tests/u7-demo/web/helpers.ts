// Screen-test data for U7 (unit-test-instructions.md: the API client is swapped for test answers
// and the app is drawn with loadRegistrations(); Cloudscape renders for real). /status and
// /demo/featured are answered here, typed with the C1 and C8 contracts; every other path falls
// through to the U6 (then U5, U4, U3, U1) fakes. A data mode switch (PUT /settings dataMode)
// brings a new snapshot id, as the app does.
import type {
  DataMode,
  Envelope,
  FeaturedTargets,
  Meta,
  ReadStatus,
} from '../../../src/shared/contracts/index.ts';
import type { ApiClientError } from '../../../src/web/api/client.ts';
import { makeFake, project } from '../../u3-hierarchy-people/web/helpers.ts';
import { makeU6Fake, u6Handlers } from '../../u6-governance/web/helpers.ts';

export const ORDERS = 'github.com/demo-platform/orders';
export const CHECKOUT = `${ORDERS}/default/261015-checkout-redesign`;
export const SELF = 'github.com/demo-self/atlas-app';

export const featured = (overrides: Partial<FeaturedTargets> = {}): FeaturedTargets => ({
  mode: 'demo',
  featuredProjectKey: ORDERS,
  featuredIntentKey: CHECKOUT,
  featuredPersonId: null,
  basis: 'config',
  selfIncluded: false,
  ...overrides,
});

export interface FakeU7 {
  mode: DataMode;
  snapshot: number;
  /** /demo/featured answer per mode. */
  featured: Record<DataMode, FeaturedTargets>;
  /** The next /demo/featured requests fail with this error. */
  failFeatured: ApiClientError | null;
  featuredCalls: number;
  gets: string[];
}

export function makeU7Fake(): FakeU7 {
  return {
    mode: 'demo',
    snapshot: 1,
    featured: {
      demo: featured(),
      real: featured({
        mode: 'real',
        featuredProjectKey: null,
        featuredIntentKey: null,
        basis: 'none',
      }),
    },
    failFeatured: null,
    featuredCalls: 0,
    gets: [],
  };
}

export function u7Handlers(fake: FakeU7) {
  const u3 = makeFake();
  u3.projects[ORDERS] = project({
    spaces: [
      {
        spaceKey: `${ORDERS}/default`,
        projectKey: ORDERS,
        projectName: 'orders',
        name: 'default',
        intentCount: 2,
        orgKey: 'github.com/demo-platform',
      },
      {
        spaceKey: `${ORDERS}/payments`,
        projectKey: ORDERS,
        projectName: 'orders',
        name: 'payments',
        intentCount: 1,
        orgKey: 'github.com/demo-platform',
      },
    ],
  });
  u3.projects[SELF] = project({
    projectKey: SELF,
    name: 'atlas-app',
    orgKey: 'github.com/demo-self',
    orgName: 'demo-self',
    autoOrgKey: 'github.com/demo-self',
    repositories: [SELF],
    sources: [{ sourceId: 'demo:self', kind: 'demo-self', role: 'primary' }],
  });
  const lower = u6Handlers(makeU6Fake(), u3);
  const meta = (): Meta => ({
    dataMode: fake.mode,
    snapshotId: `snap-u7-${fake.snapshot}`,
    readAt: '2026-11-04T00:00:00.000Z',
    partial: false,
    failedSources: [],
  });
  const env = <T>(data: T): Envelope<T> => ({ data, meta: meta() });

  const apiGet = async (path: string): Promise<Envelope<unknown>> => {
    fake.gets.push(path);
    if (path === '/status') {
      const status: ReadStatus = {
        state: 'idle',
        lastStartedAt: meta().readAt,
        lastSuccessAt: meta().readAt,
        lastFailureAt: null,
        autoIntervalMinutes: 5,
        unreadableLines: 0,
        settingsDataMode: fake.mode,
      };
      return env(status);
    }
    if (path === '/demo/featured') {
      fake.featuredCalls += 1;
      if (fake.failFeatured) throw fake.failFeatured;
      return env(fake.featured[fake.mode]);
    }
    return lower.apiGet(path);
  };

  const apiSend = async (
    method: 'POST' | 'PUT' | 'DELETE',
    path: string,
    body?: unknown,
  ): Promise<Envelope<unknown> | null> => {
    if (method === 'PUT' && path === '/settings') {
      const change = body as { dataMode?: DataMode };
      if (change.dataMode && change.dataMode !== fake.mode) {
        fake.mode = change.dataMode;
        fake.snapshot += 1;
      }
      return env({
        language: 'ko',
        theme: 'light',
        dataMode: fake.mode,
        autoIntervalMinutes: 5,
        recoveredSections: [],
      });
    }
    return lower.apiSend(method, path, body);
  };

  return { apiGet, apiSend };
}

/** Where the app's router is now (path + query). */
export const here = (): string => window.location.pathname + window.location.search;
