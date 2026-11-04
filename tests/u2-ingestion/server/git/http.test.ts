// Git HTTP client (NFR2.10, NFR2.13, NFR6.9, NFR6.22; security-design.md redirect rules).
// Runs in the `git` project: the fake HTTPS servers use the test CA from global-setup.ts.
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import {
  createGitHttp,
  SYNC_MESSAGES,
  type GitHttpClient,
} from '../../../../src/server/source-registry/git/http.ts';
import { startFakeGitServer, type FakeGitServer } from '../../fixtures/fake-git-server.ts';
import { smallRepo, type SynthRepo } from '../../fixtures/synth.ts';
import { makeTmpDir, removeDir } from '../../fixtures/workspace-builder.ts';

let tmp: string;
let repo: SynthRepo;
const servers: FakeGitServer[] = [];

beforeAll(async () => {
  tmp = makeTmpDir();
  repo = await smallRepo(tmp, 'served');
}, 60_000);
afterAll(() => removeDir(tmp));
afterEach(async () => {
  vi.useRealTimers();
  for (const s of servers.splice(0)) await s.close();
});

async function server(options: Partial<Parameters<typeof startFakeGitServer>[0]> = {}) {
  const s = await startFakeGitServer({ repoDir: repo.dir, ...options });
  servers.push(s);
  return s;
}

const refsUrl = (s: FakeGitServer) => `${s.url}/info/refs?service=git-upload-pack`;
const client = (s: FakeGitServer, extra: Partial<Parameters<typeof createGitHttp>[0]> = {}) =>
  createGitHttp({ origin: s.url, signal: new AbortController().signal, ...extra });

async function failureOf(c: GitHttpClient, promise: Promise<unknown>) {
  await promise.then(
    () => undefined,
    () => undefined,
  );
  return c.failure();
}

async function drain(body: AsyncIterableIterator<Uint8Array>): Promise<number> {
  let n = 0;
  for await (const chunk of body) n += chunk.byteLength;
  return n;
}

describe('Git HTTP client', () => {
  it('never follows a redirect to another host, plain http or another port (NFR2.10)', async () => {
    const other = await server();
    const plain = await server({ tls: 'none' });
    for (const location of [
      `https://localhost:${new URL(other.origin).port}/demo-org/records.git/info/refs`,
      `${plain.origin}/demo-org/records.git/info/refs`,
      `${other.origin}/demo-org/records.git/info/refs`,
    ]) {
      const source = await server({ behaviour: { redirect: { status: 302, location } } });
      const c = client(source);
      expect((await failureOf(c, c.request({ url: refsUrl(source) })))?.message).toBe(
        SYNC_MESSAGES.otherHost,
      );
      expect(source.requests).toHaveLength(1);
    }
    expect(other.requests).toEqual([]);
    expect(plain.requests).toEqual([]);
  });

  it('refuses to send a request to another origin at all', async () => {
    const source = await server();
    const c = client(source);
    expect((await failureOf(c, c.request({ url: 'https://127.0.0.2:1/x' })))?.message).toBe(
      SYNC_MESSAGES.otherHost,
    );
  });

  it('re-sends a POST with the same body on 307 (redirect rule 3)', async () => {
    const s = await server();
    s.setBehaviour({
      redirect: {
        status: 307,
        location: `${s.url}/git-upload-pack?moved=1`,
        only: 'post',
        times: 1,
      },
    });
    const c = client(s);
    const body = [
      new TextEncoder().encode('0032want 0000000000000000000000000000000000000000\n0000'),
    ];
    await c
      .request({ url: `${s.url}/git-upload-pack`, method: 'POST', body })
      .catch(() => undefined);
    expect(s.requests.map((r) => [r.method, r.bodyLength])).toEqual([
      ['POST', 54],
      ['POST', 54],
    ]);
  });

  it('does not turn a POST into a GET on 302', async () => {
    const s = await server();
    s.setBehaviour({ redirect: { status: 302, location: `${s.url}/elsewhere`, only: 'post' } });
    const c = client(s);
    const failure = await failureOf(
      c,
      c.request({ url: `${s.url}/git-upload-pack`, method: 'POST', body: [new Uint8Array(4)] }),
    );
    expect(failure?.message).toBe(SYNC_MESSAGES.redirectMethod);
    expect(s.requests).toHaveLength(1);
  });

  it('returns the final URL after following a same-origin redirect', async () => {
    const s = await server();
    s.setBehaviour({
      redirect: { status: 301, location: refsUrl(s).replace('?', '?moved=1&'), times: 1 },
    });
    const res = await client(s).request({ url: refsUrl(s) });
    expect(res.statusCode).toBe(200);
    expect(res.url).toBe(refsUrl(s).replace('?', '?moved=1&'));
    expect(await drain(res.body)).toBeGreaterThan(0);
  });

  it('times out after 30 s without headers, and after 30 s of a stalled body (NFR6.9)', async () => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    const silent = await server({ behaviour: { neverRespond: true } });
    const c1 = client(silent);
    const pending = c1.request({ url: refsUrl(silent) }).catch(() => undefined);
    await vi.waitFor(() => expect(silent.requests).toHaveLength(1), { interval: 5 });
    await vi.advanceTimersByTimeAsync(29_000);
    expect(c1.failure()).toBeNull();
    await vi.advanceTimersByTimeAsync(1_000);
    await pending;
    expect(c1.failure()).toMatchObject({ reason: 'timeout', message: SYNC_MESSAGES.idle });

    const stalling = await server({ behaviour: { stallAfterBytes: 20 } });
    const c2 = client(stalling);
    const res = await c2.request({
      url: `${stalling.url}/git-upload-pack`,
      method: 'POST',
      body: [],
    });
    const draining = drain(res.body).catch(() => undefined);
    await vi.advanceTimersByTimeAsync(30_000);
    await draining;
    expect(c2.failure()).toMatchObject({ reason: 'timeout', message: SYNC_MESSAGES.idle });
  });

  it('stops at the received-bytes limit with "repository too large" (NFR6.22)', async () => {
    const s = await server();
    const c = client(s, { maxBytes: 100 });
    const res = await c.request({ url: refsUrl(s) });
    await drain(res.body).catch(() => undefined);
    expect(c.failure()).toMatchObject({ reason: 'read-error', message: SYNC_MESSAGES.tooLarge });
  });

  it('does not trust a self-signed certificate (NFR2.13)', async () => {
    const s = await server({ tls: 'untrusted' });
    const c = client(s);
    expect(await failureOf(c, c.request({ url: refsUrl(s) }))).toMatchObject({
      reason: 'read-error',
      message: SYNC_MESSAGES.certificate,
    });
  });
});
