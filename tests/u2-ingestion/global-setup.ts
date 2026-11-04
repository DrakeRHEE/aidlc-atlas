// Vitest global setup for the git and memory projects (cicd-pipeline.md section 2).
// Creates, in a temporary folder:
//   (a) a test CA and a server certificate it signed (SAN IP:127.0.0.1, DNS:localhost),
//   (b) a separate self-signed certificate no CA vouches for (NFR2.13 test).
// NODE_EXTRA_CA_CERTS points at the CA file. These projects run in forks, which start after
// this file and inherit the variable, so Node trusts the test CA from process start. The
// app itself has no switch that turns certificate checks off. Everything is deleted at the end.
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { generate } from 'selfsigned';

export const CERT_DIR_ENV = 'ATLAS_TEST_CERT_DIR';

const SERVER_EXTENSIONS = [
  { name: 'basicConstraints' as const, cA: false },
  { name: 'keyUsage' as const, digitalSignature: true, keyEncipherment: true },
  { name: 'extKeyUsage' as const, serverAuth: true },
  {
    name: 'subjectAltName' as const,
    altNames: [
      { type: 7 as const, ip: '127.0.0.1' },
      { type: 2 as const, value: 'localhost' },
    ],
  },
];

export default async function setup(): Promise<() => void> {
  const dir = mkdtempSync(join(tmpdir(), 'atlas-test-certs-'));
  const ca = await generate([{ name: 'commonName', value: 'AIDLC Atlas Test CA' }], {
    keySize: 2048,
    algorithm: 'sha256',
    extensions: [
      { name: 'basicConstraints', cA: true, critical: true },
      { name: 'keyUsage', keyCertSign: true, cRLSign: true, critical: true },
    ],
  });
  const server = await generate([{ name: 'commonName', value: 'localhost' }], {
    keySize: 2048,
    algorithm: 'sha256',
    extensions: SERVER_EXTENSIONS,
    ca: { key: ca.private, cert: ca.cert },
  });
  const untrusted = await generate([{ name: 'commonName', value: 'localhost' }], {
    keySize: 2048,
    algorithm: 'sha256',
    extensions: SERVER_EXTENSIONS,
  });
  writeFileSync(join(dir, 'ca.pem'), ca.cert);
  writeFileSync(join(dir, 'server-key.pem'), server.private);
  writeFileSync(join(dir, 'server-cert.pem'), server.cert);
  writeFileSync(join(dir, 'untrusted-key.pem'), untrusted.private);
  writeFileSync(join(dir, 'untrusted-cert.pem'), untrusted.cert);
  process.env.NODE_EXTRA_CA_CERTS = join(dir, 'ca.pem');
  process.env[CERT_DIR_ENV] = dir;
  return () => {
    rmSync(dir, { recursive: true, force: true });
  };
}
