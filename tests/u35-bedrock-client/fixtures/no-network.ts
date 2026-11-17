// U35 network block of the U35 server tests (security-design.md SD-8 (2), NFR9.351). The second
// layer behind the injected request handler: installNoNetwork() replaces the eight ways out of the
// process - fetch, http / https request and get, http2.connect, net.connect / createConnection and
// net.Socket.prototype.connect (which also covers sockets made another way), tls.connect, and
// dns.lookup / dns.promises.lookup - so that any host other than the loopback throws
// NoNetworkError before a socket opens or a name is looked up. A path (an IPC socket) is not a
// network target and passes. afterAll puts every original back (the worker process is shared by
// later test files) and syncs the ESM named exports of the built-in modules both ways.
import dns from 'node:dns';
import http from 'node:http';
import http2 from 'node:http2';
import https from 'node:https';
import { syncBuiltinESMExports } from 'node:module';
import net from 'node:net';
import tls from 'node:tls';
import { afterAll } from 'vitest';

export class NoNetworkError extends Error {
  constructor(way: string) {
    super(`network blocked in U35 tests: ${way}`);
    this.name = 'NoNetworkError';
  }
}

const LOOPBACK: ReadonlySet<string> = new Set(['127.0.0.1', '::1', 'localhost', '[::1]']);

/** The host of a URL-ish value (string, URL, Request-like); null when there is none. */
function hostOfUrl(value: unknown): string | null {
  try {
    if (typeof value === 'string') return new URL(value).hostname;
    if (value instanceof URL) return value.hostname;
    if (typeof value === 'object' && value !== null && 'url' in value) {
      return new URL(String((value as { url: unknown }).url)).hostname;
    }
  } catch {
    return '(unparsed)';
  }
  return null;
}

/** The host of an options object (`hostname`, then `host` without its port); default localhost. */
function hostOfOptions(options: Record<string, unknown>): string | null {
  if (
    typeof options.path === 'string' &&
    options.host === undefined &&
    options.port === undefined
  ) {
    return null;
  }
  const raw = options.hostname ?? options.host;
  if (typeof raw !== 'string' || raw === '') return 'localhost';
  return raw.startsWith('[') ? raw.slice(0, raw.indexOf(']') + 1) : raw.split(':')[0]!;
}

/** The target host of a request-like call ((url | options, ...)); null for an IPC path. */
function hostOfRequest(first: unknown): string | null {
  const fromUrl = hostOfUrl(first);
  if (fromUrl !== null) return fromUrl;
  if (typeof first === 'object' && first !== null) {
    return hostOfOptions(first as Record<string, unknown>);
  }
  return 'localhost';
}

/** The target host of a socket-like call ((options | port, host?) or (path)). */
function hostOfSocket(args: readonly unknown[]): string | null {
  const [first, second] = args;
  if (Array.isArray(first)) return hostOfSocket(first);
  if (typeof first === 'number') return typeof second === 'string' ? second : 'localhost';
  if (typeof first === 'string') return /^\d+$/.test(first) ? 'localhost' : null;
  if (typeof first === 'object' && first !== null) {
    return hostOfOptions(first as Record<string, unknown>);
  }
  return 'localhost';
}

function check(way: string, host: string | null): void {
  if (host === null || LOOPBACK.has(host)) return;
  throw new NoNetworkError(way);
}

type AnyFn = (...args: unknown[]) => unknown;
interface Patch {
  readonly target: Record<string, unknown>;
  readonly name: string;
  readonly original: unknown;
}

let installed: Patch[] | null = null;

function replace(
  target: object,
  name: string,
  wrap: (original: AnyFn) => AnyFn,
  list: Patch[],
): void {
  const owner = target as Record<string, unknown>;
  const original = owner[name];
  if (typeof original !== 'function') return;
  list.push({ target: owner, name, original });
  owner[name] = wrap(original as AnyFn);
}

const guarded =
  (way: string, hostOf: (args: unknown[]) => string | null) =>
  (original: AnyFn): AnyFn =>
    function (this: unknown, ...args: unknown[]) {
      check(way, hostOf(args));
      return original.apply(this, args);
    };

/** Replaces the eight ways out; afterAll restores them. Safe to call twice in one file. */
export function installNoNetwork(): void {
  if (installed !== null) return;
  const list: Patch[] = [];
  const urlHost = (args: unknown[]) => hostOfRequest(args[0]);
  const nameHost = (args: unknown[]) => (typeof args[0] === 'string' ? args[0] : null);
  replace(globalThis, 'fetch', guarded('fetch', urlHost), list);
  for (const [mod, name] of [
    [http, 'http'],
    [https, 'https'],
  ] as const) {
    replace(mod, 'request', guarded(`${name}.request`, urlHost), list);
    replace(mod, 'get', guarded(`${name}.get`, urlHost), list);
  }
  replace(http2, 'connect', guarded('http2.connect', urlHost), list);
  replace(net, 'connect', guarded('net.connect', hostOfSocket), list);
  replace(net, 'createConnection', guarded('net.createConnection', hostOfSocket), list);
  replace(net.Socket.prototype, 'connect', guarded('net.Socket.connect', hostOfSocket), list);
  replace(tls, 'connect', guarded('tls.connect', hostOfSocket), list);
  replace(dns, 'lookup', guarded('dns.lookup', nameHost), list);
  replace(dns.promises, 'lookup', guarded('dns.promises.lookup', nameHost), list);
  syncBuiltinESMExports();
  installed = list;
  afterAll(() => restoreNetwork());
}

/** Puts every original back (afterAll; the tests of the helper call it directly too). */
export function restoreNetwork(): void {
  if (installed === null) return;
  for (const patch of [...installed].reverse()) patch.target[patch.name] = patch.original;
  installed = null;
  syncBuiltinESMExports();
}

/** Whether the block is on (the helper's own tests). */
export const networkBlocked = (): boolean => installed !== null;
