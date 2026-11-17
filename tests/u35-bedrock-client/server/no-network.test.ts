// U35 network block (security-design.md SD-8 (2), NFR9.351): each of the eight ways out throws
// NoNetworkError for an outside host before a socket opens or a name is looked up, the loopback
// and an IPC path pass the check, and restoreNetwork() puts the originals back (afterAll does the
// same for every U35 server file). The hosts are made-up .invalid names.
import { installNoNetwork } from '../fixtures/no-network.ts';
installNoNetwork();

import dns from 'node:dns';
import http from 'node:http';
import http2 from 'node:http2';
import https from 'node:https';
import net from 'node:net';
import tls from 'node:tls';
import { describe, expect, it } from 'vitest';
import { NoNetworkError, networkBlocked, restoreNetwork } from '../fixtures/no-network.ts';

const OUTSIDE = 'bedrock-runtime.us-east-1.example.invalid';

describe('U35 network block (SD-8 (2))', () => {
  it('blocks fetch and http / https request and get for an outside host', () => {
    expect(() => fetch(`https://${OUTSIDE}/model`)).toThrow(NoNetworkError);
    expect(() => fetch(new URL(`https://${OUTSIDE}/`))).toThrow(NoNetworkError);
    expect(() => http.request(`http://${OUTSIDE}/`)).toThrow(NoNetworkError);
    expect(() => http.get({ hostname: OUTSIDE, path: '/' })).toThrow(NoNetworkError);
    expect(() => https.request({ host: `${OUTSIDE}:443` })).toThrow(NoNetworkError);
    expect(() => https.get(`https://${OUTSIDE}/`)).toThrow(NoNetworkError);
  });

  it('blocks http2, net, sockets, tls and both name look-ups', () => {
    expect(() => http2.connect(`https://${OUTSIDE}`)).toThrow(NoNetworkError);
    expect(() => net.connect({ host: OUTSIDE, port: 443 })).toThrow(NoNetworkError);
    expect(() => net.createConnection(443, OUTSIDE)).toThrow(NoNetworkError);
    expect(() => new net.Socket().connect({ host: OUTSIDE, port: 443 })).toThrow(NoNetworkError);
    expect(() => tls.connect({ host: OUTSIDE, port: 443 })).toThrow(NoNetworkError);
    expect(() => dns.lookup(OUTSIDE, () => undefined)).toThrow(NoNetworkError);
    expect(() => dns.promises.lookup(OUTSIDE)).toThrow(NoNetworkError);
  });

  it('lets the loopback and an IPC path through the check', async () => {
    const socket = new net.Socket();
    socket.on('error', () => undefined);
    // Port 9 on the loopback: the check passes; whatever the connection does is not this test.
    expect(() => socket.connect(9, '127.0.0.1')).not.toThrow();
    socket.destroy();
    const ipc = new net.Socket();
    ipc.on('error', () => undefined);
    expect(() => ipc.connect('/nonexistent/atlas-u35.sock')).not.toThrow();
    ipc.destroy();
    expect((await dns.promises.lookup('localhost')).address).toMatch(/^(127\.0\.0\.1|::1)$/);
  });

  it('puts the originals back and can be installed again', () => {
    const blocked = http.request;
    restoreNetwork();
    expect(networkBlocked()).toBe(false);
    expect(http.request).not.toBe(blocked);
    installNoNetwork();
    expect(networkBlocked()).toBe(true);
    expect(() => http.request(`http://${OUTSIDE}/`)).toThrow(NoNetworkError);
  });
});
