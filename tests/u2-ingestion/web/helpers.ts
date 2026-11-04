// Typed in-memory stand-in for the U1 + U2 API (unit-test-instructions.md: the API client is
// swapped for test responses; Cloudscape components render for real).
import type {
  DataMode,
  Envelope,
  ReadStatus,
  Settings,
  Source,
} from '../../../src/shared/contracts/index.ts';
import { ApiClientError } from '../../../src/web/api/client.ts';
import { demoData, fakeApi } from '../../u1-walking-skeleton/web/helpers/fake-api.ts';

export interface FakeU2 {
  status: ReadStatus;
  snapshotId: string;
  snapshotMode: DataMode;
  settings: Settings & { recoveredSections: string[] };
  sources: Source[];
  /** Next POST /reload answers 409. */
  reloadBusy: boolean;
  /** POST /sources answers 400 with this reason. */
  rejectReason: string | null;
  /** GET /intents/<key> answers 404. */
  intentMissing: boolean;
  sent: Array<{ method: string; path: string; body: unknown }>;
  gets: string[];
}

export function source(n: number, extra: Partial<Source> = {}): Source {
  return {
    sourceId: `local-${String(n).padStart(12, '0')}`,
    kind: 'local',
    location: `/work/project-${n}`,
    tokenEnvVar: null,
    projectKey: `github.com/demo-team/project-${n}`,
    role: 'primary',
    status: 'ok',
    failureReason: null,
    failureMessage: null,
    lastReadAt: '2026-11-01T03:04:00.000Z',
    registeredAt: '2026-11-01T00:00:00.000Z',
    ...extra,
  };
}

export function makeFake(): FakeU2 {
  return {
    status: {
      state: 'idle',
      lastStartedAt: '2026-11-01T03:03:00.000Z',
      lastSuccessAt: '2026-11-01T03:04:00.000Z',
      lastFailureAt: null,
      autoIntervalMinutes: 5,
      unreadableLines: 0,
      settingsDataMode: 'demo',
    },
    snapshotId: 'snap-1',
    snapshotMode: 'demo',
    settings: {
      language: 'ko',
      theme: 'light',
      dataMode: 'demo',
      autoIntervalMinutes: 5,
      recoveredSections: [],
    },
    sources: [],
    reloadBusy: false,
    rejectReason: null,
    intentMissing: false,
    sent: [],
    gets: [],
  };
}

/** apiGet and apiSend implementations over the fake. */
export function fakeHandlers(fake: FakeU2) {
  const meta = () => ({
    dataMode: fake.snapshotMode,
    snapshotId: fake.snapshotId,
    readAt: '2026-11-01T03:04:00.000Z',
    partial: false,
    failedSources: [],
  });
  const u1 = fakeApi(demoData());
  const env = <T>(data: T): Envelope<T> => ({ data, meta: meta() });

  const apiGet = async (path: string): Promise<Envelope<unknown>> => {
    fake.gets.push(path);
    if (path === '/status') return env(fake.status);
    if (path === '/settings') return env(fake.settings);
    if (path === '/sources') return env(fake.sources);
    if (fake.intentMissing && path.startsWith('/intents/'))
      throw new ApiClientError('NOT_FOUND', 404, 'req-404');
    const res = await u1.apiGet(path);
    return { ...res, meta: { ...res.meta, ...meta() } };
  };

  const apiSend = async (
    method: string,
    path: string,
    body?: unknown,
  ): Promise<Envelope<unknown> | null> => {
    fake.sent.push({ method, path, body });
    if (method === 'POST' && path === '/reload') {
      if (fake.reloadBusy) throw new ApiClientError('READ_IN_PROGRESS', 409, 'req-409');
      return env({ accepted: true });
    }
    if (method === 'PUT' && path === '/settings') {
      fake.settings = { ...fake.settings, ...(body as Partial<Settings>) };
      fake.status = { ...fake.status, settingsDataMode: fake.settings.dataMode };
      return env(fake.settings);
    }
    if (method === 'POST' && path === '/sources') {
      if (fake.rejectReason) {
        throw new ApiClientError('INVALID_INPUT', 400, 'req-400', {
          reason: fake.rejectReason,
          fields: [{ field: 'location', reason: fake.rejectReason }],
        });
      }
      const created = source(fake.sources.length + 1, {
        location: (body as { location: string }).location,
        status: 'not-read-yet',
        role: null,
        lastReadAt: null,
      });
      fake.sources = [...fake.sources, created];
      return env(created);
    }
    if (method === 'DELETE' && path.startsWith('/sources/')) {
      const id = decodeURIComponent(path.slice('/sources/'.length));
      fake.sources = fake.sources.filter((s) => s.sourceId !== id);
      return null;
    }
    throw new Error(`fake api: unexpected ${method} ${path}`);
  };
  return { apiGet, apiSend };
}

/** The native input inside (or at) a test id element. */
export function inputIn(el: HTMLElement): HTMLInputElement {
  return (el.tagName === 'INPUT' ? el : el.querySelector('input')) as HTMLInputElement;
}
