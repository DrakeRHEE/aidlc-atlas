// Fake Git hosting server for tests (cicd-pipeline.md section 1). Serves a repository built
// with isomorphic-git over the Git smart HTTP protocol (v1, upload-pack only) on 127.0.0.1 at
// a random port. HTTPS by default with the test CA's certificate (global-setup.ts); an
// untrusted self-signed certificate or plain HTTP can be chosen. Behaviours imitate a 302
// redirect, headers never sent, a body that stops halfway, 401 without the right token, and
// latency (for the concurrency test). Never contacts the real internet.
import * as nodeFs from 'node:fs';
import { readFileSync } from 'node:fs';
import {
  createServer as createHttpServer,
  type IncomingMessage,
  type ServerResponse,
} from 'node:http';
import { createServer as createHttpsServer } from 'node:https';
import type { AddressInfo, Socket } from 'node:net';
import { join } from 'node:path';
import git from 'isomorphic-git';

export type TlsMode = 'trusted' | 'untrusted' | 'none';

export interface Behaviour {
  /** Answer every request with this redirect (status + absolute Location). */
  redirect?: { status: number; location: string; only?: 'get' | 'post'; times?: number };
  /** Never send response headers. */
  neverRespond?: boolean;
  /** For upload-pack: send this many body bytes, then stop (connection stays open). */
  stallAfterBytes?: number;
  /** Require HTTP Basic auth with this password (any username); 401 otherwise. */
  requirePassword?: string;
  /** Delay every response by this many milliseconds. */
  latencyMs?: number;
}

export interface RequestRecord {
  readonly method: string;
  readonly url: string;
  readonly authorization: string | undefined;
  bodyLength: number;
}

export interface FakeGitServer {
  readonly origin: string;
  /** Clone address of the served repository. */
  readonly url: string;
  readonly requests: RequestRecord[];
  maxConcurrent(): number;
  setBehaviour(b: Behaviour): void;
  close(): Promise<void>;
}

const pkt = (text: string | Buffer): Buffer => {
  const data = typeof text === 'string' ? Buffer.from(text, 'utf8') : text;
  return Buffer.concat([Buffer.from((data.length + 4).toString(16).padStart(4, '0')), data]);
};
const FLUSH = Buffer.from('0000');

function certFiles(mode: TlsMode): { key: Buffer; cert: Buffer } {
  const dir = process.env.ATLAS_TEST_CERT_DIR;
  if (!dir) throw new Error('ATLAS_TEST_CERT_DIR is not set: run inside the git/memory project');
  const prefix = mode === 'trusted' ? 'server' : 'untrusted';
  return {
    key: readFileSync(join(dir, `${prefix}-key.pem`)),
    cert: readFileSync(join(dir, `${prefix}-cert.pem`)),
  };
}

async function refsAdvertisement(dir: string): Promise<Buffer> {
  const head = await git.resolveRef({ fs: nodeFs, dir, ref: 'HEAD' });
  const branch =
    (await git.currentBranch({ fs: nodeFs, dir, fullname: true })) ?? 'refs/heads/main';
  const caps = `side-band-64k ofs-delta symref=HEAD:${branch} agent=atlas-fake`;
  return Buffer.concat([
    pkt('# service=git-upload-pack\n'),
    FLUSH,
    pkt(`${head} HEAD\0${caps}\n`),
    pkt(`${head} ${branch}\n`),
    FLUSH,
  ]);
}

async function collectOids(dir: string, wants: readonly string[]): Promise<string[]> {
  const seen = new Set<string>();
  const walkTree = async (oid: string): Promise<void> => {
    if (seen.has(oid)) return;
    seen.add(oid);
    const { tree } = await git.readTree({ fs: nodeFs, dir, oid });
    for (const entry of tree) {
      if (entry.type === 'tree') await walkTree(entry.oid);
      else if (entry.type === 'blob') seen.add(entry.oid);
    }
  };
  const queue = [...wants];
  while (queue.length > 0) {
    const oid = queue.pop()!;
    if (seen.has(oid)) continue;
    seen.add(oid);
    const { commit } = await git.readCommit({ fs: nodeFs, dir, oid });
    await walkTree(commit.tree);
    queue.push(...commit.parent);
  }
  return [...seen];
}

function parseWants(body: Buffer): string[] {
  const wants: string[] = [];
  let pos = 0;
  while (pos + 4 <= body.length) {
    const len = parseInt(body.subarray(pos, pos + 4).toString('utf8'), 16);
    if (len === 0) {
      pos += 4;
      continue;
    }
    const line = body.subarray(pos + 4, pos + len).toString('utf8');
    const match = /^want ([0-9a-f]{40})/.exec(line);
    if (match?.[1]) wants.push(match[1]);
    pos += len;
  }
  return wants;
}

/** Path of the pack for a want set, generated once and cached on disk. */
async function packFile(dir: string, cacheDir: string, wants: string[]): Promise<string> {
  const key = [...wants].sort().join('-').slice(0, 80);
  const cached = join(cacheDir, `${key}.pack`);
  if (!nodeFs.existsSync(cached)) {
    const oids = await collectOids(dir, wants);
    const { packfile } = await git.packObjects({ fs: nodeFs, dir, oids });
    nodeFs.writeFileSync(cached, packfile!);
  }
  return cached;
}

/**
 * NAK + side-band-64k pack data + flush, streamed from the cached pack file so the server
 * never holds a large pack in memory (the memory test measures the app's rss).
 */
async function writeUploadPack(
  res: ServerResponse,
  path: string,
  stallAfterBytes: number | undefined,
): Promise<void> {
  let sent = 0;
  const send = (chunk: Buffer): boolean => {
    if (stallAfterBytes !== undefined && sent + chunk.length > stallAfterBytes) {
      res.write(chunk.subarray(0, Math.max(0, stallAfterBytes - sent)));
      sent = stallAfterBytes;
      return false;
    }
    sent += chunk.length;
    res.write(chunk);
    return true;
  };
  if (!send(pkt('NAK\n'))) return;
  for await (const chunk of nodeFs.createReadStream(path, { highWaterMark: 65_000 })) {
    if (!send(pkt(Buffer.concat([Buffer.from([1]), chunk as Buffer])))) return;
    if (res.writableNeedDrain) await new Promise((r) => res.once('drain', r));
  }
  res.end(FLUSH);
}

const readBody = (req: IncomingMessage): Promise<Buffer> =>
  new Promise((resolve, reject) => {
    const chunks: Buffer[] = [];
    req.on('data', (c: Buffer) => chunks.push(c));
    req.on('end', () => resolve(Buffer.concat(chunks)));
    req.on('error', reject);
  });

export async function startFakeGitServer(options: {
  repoDir: string;
  tls?: TlsMode;
  behaviour?: Behaviour;
  name?: string;
  port?: number;
}): Promise<FakeGitServer> {
  const tls = options.tls ?? 'trusted';
  const name = options.name ?? 'demo-org/records.git';
  let behaviour: Behaviour = options.behaviour ?? {};
  const requests: RequestRecord[] = [];
  let active = 0;
  let maxActive = 0;
  const sockets = new Set<Socket>();
  const cacheDir = nodeFs.mkdtempSync(join(options.repoDir, '..', '.pack-cache-'));

  const handler = (req: IncomingMessage, res: ServerResponse): void => {
    const record: RequestRecord = {
      method: req.method ?? 'GET',
      url: req.url ?? '',
      authorization: req.headers.authorization,
      bodyLength: 0,
    };
    requests.push(record);
    active += 1;
    maxActive = Math.max(maxActive, active);
    res.on('close', () => {
      active -= 1;
    });
    void (async () => {
      const body = await readBody(req);
      record.bodyLength = body.length;
      if (behaviour.latencyMs) await new Promise((r) => setTimeout(r, behaviour.latencyMs));
      if (behaviour.neverRespond) return;
      const r = behaviour.redirect;
      if (
        r &&
        (r.times ?? 1) > 0 &&
        (!r.only || r.only === (req.method === 'POST' ? 'post' : 'get'))
      ) {
        if (r.times !== undefined) r.times -= 1;
        res.writeHead(r.status, { location: r.location }).end();
        return;
      }
      if (behaviour.requirePassword !== undefined) {
        const expected = Buffer.from(`x:${behaviour.requirePassword}`).toString('base64');
        const given = req.headers.authorization ?? '';
        const password = given.startsWith('Basic ')
          ? Buffer.from(given.slice(6), 'base64').toString('utf8').split(':').slice(1).join(':')
          : null;
        if (password !== behaviour.requirePassword && given !== `Basic ${expected}`) {
          res.writeHead(401, { 'www-authenticate': 'Basic realm="fake"' }).end();
          return;
        }
      }
      const url = new URL(req.url ?? '/', 'http://x');
      if (req.method === 'GET' && url.pathname === `/${name}/info/refs`) {
        const adv = await refsAdvertisement(options.repoDir);
        res
          .writeHead(200, { 'content-type': 'application/x-git-upload-pack-advertisement' })
          .end(adv);
        return;
      }
      if (req.method === 'POST' && url.pathname === `/${name}/git-upload-pack`) {
        const pack = await packFile(options.repoDir, cacheDir, parseWants(body));
        res.writeHead(200, { 'content-type': 'application/x-git-upload-pack-result' });
        await writeUploadPack(res, pack, behaviour.stallAfterBytes);
        return;
      }
      res.writeHead(404).end();
    })().catch((err: unknown) => {
      if (!res.headersSent) res.writeHead(500);
      res.end(String(err));
    });
  };

  const server =
    tls === 'none' ? createHttpServer(handler) : createHttpsServer(certFiles(tls), handler);
  server.on('connection', (s: Socket) => {
    sockets.add(s);
    s.on('close', () => sockets.delete(s));
  });
  await new Promise<void>((resolve) => server.listen(options.port ?? 0, '127.0.0.1', resolve));
  const port = (server.address() as AddressInfo).port;
  const origin = `${tls === 'none' ? 'http' : 'https'}://127.0.0.1:${port}`;
  return {
    origin,
    url: `${origin}/${name}`,
    requests,
    maxConcurrent: () => maxActive,
    setBehaviour: (b) => {
      behaviour = b;
    },
    close: () =>
      new Promise<void>((resolve) => {
        for (const s of sockets) s.destroy();
        server.close(() => {
          nodeFs.rmSync(cacheDir, { recursive: true, force: true });
          resolve();
        });
      }),
  };
}
