// U31 screen-test helpers: the U2 fake API (typed by the C1 / C3 contracts) with the status meta,
// the progress and the two new POST routes the test decides. Every value is made up.
import type {
  Envelope,
  Meta,
  ReadProgress,
  StaleSource,
} from '../../../src/shared/contracts/index.ts';
import { ApiClientError } from '../../../src/web/api/client.ts';
import { fakeHandlers, makeFake, type FakeU2 } from '../../u2-ingestion/web/helpers.ts';

export interface ReadWorld {
  readonly fake: FakeU2;
  meta: Partial<Meta>;
  progress: ReadProgress[] | null;
  /** The answer of the next POST of the two routes (null = 202). */
  postAnswer: ApiClientError | null;
  /** A promise the next POST waits for (loading tests). */
  postGate: Promise<void> | null;
}

export function readWorld(mode: 'demo' | 'real' = 'real'): ReadWorld {
  const fake = makeFake();
  fake.snapshotMode = mode;
  fake.status = { ...fake.status, settingsDataMode: mode };
  fake.settings = { ...fake.settings, dataMode: mode };
  return { fake, meta: {}, progress: null, postAnswer: null, postGate: null };
}

/** apiGet / apiSend over the world (see the header). */
export function readHandlers(world: ReadWorld) {
  const base = fakeHandlers(world.fake);
  const apiGet = async (path: string): Promise<Envelope<unknown>> => {
    const res = await base.apiGet(path);
    const meta = { ...res.meta, ...world.meta } as Meta;
    if (path === '/status' && world.progress !== null) {
      return { data: { ...(res.data as object), progress: world.progress }, meta };
    }
    return { ...res, meta };
  };
  const apiSend = async (method: string, path: string, body?: unknown) => {
    if (method === 'POST' && (path === '/read-cache/clear' || path.endsWith('/large-files'))) {
      world.fake.sent.push({ method, path, body });
      if (world.postGate) await world.postGate;
      if (world.postAnswer) throw world.postAnswer;
      return { data: { accepted: true }, meta: { ...(world.meta as Meta) } };
    }
    return base.apiSend(method, path, body);
  };
  return { apiGet, apiSend };
}

export const stale = (
  sourceId: string,
  cause: StaleSource['cause'],
  lastGoodAt: string,
): StaleSource => ({
  sourceId,
  cause,
  lastGoodAt,
});
