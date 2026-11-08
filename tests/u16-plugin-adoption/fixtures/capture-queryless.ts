// U16 one-off capture of the queryless /plugin-status answer (C33 byte-identity regression).
// Run with `npx tsx tests/u16-plugin-adoption/fixtures/capture-queryless.ts` (or node --experimental-
// strip-types) to rewrite queryless-plugin-status.json after an INTENDED change of that answer;
// the regression test in server/plugin-status-aidlc.test.ts compares against the committed file.
import { writeFileSync } from 'node:fs';
import { governanceSnapshot } from '../../u6-governance/fixtures/governance-builder.ts';
import { call, u6App } from '../../u6-governance/fixtures/u6-setup.ts';
import { demoManifests, pluginFolder } from './adoption-world.ts';

const target = new URL('./queryless-plugin-status.json', import.meta.url);

const app = await u6App(
  governanceSnapshot([{ name: 'orders', org: 'demo-platform' }], {
    snapshotId: 'snap-fixed',
    pluginFolders: [pluginFolder('demo-plugins', demoManifests())],
  }),
);
try {
  const res = await call(app.app, 'GET', '/api/v1/plugin-status');
  if (res.status !== 200) throw new Error(`unexpected status ${res.status}`);
  writeFileSync(target, `${res.text}\n`);
  console.log(`captured ${res.bytes} bytes into ${target.pathname}`);
} finally {
  await app.cleanup();
}
