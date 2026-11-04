// /outputs/content (BR31.2, NFR2.24, NFR5.6): real files in a temporary workspace, read like the
// app does (readSources -> snapshot), opened through the U4 route.
import { rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { MAX_CONTENT_BYTES } from '../../../src/shared/contracts/index.ts';
import { loadSnapshot } from '../../../src/server/snapshot/load.ts';
import { utf8Cut } from '../../../src/server/u4-decisions-time/content.ts';
import { call, enc } from '../../u3-hierarchy-people/fixtures/app.ts';
import {
  buildWorkspace,
  makeTmpDir,
  removeDir,
} from '../../u2-ingestion/fixtures/workspace-builder.ts';
import { readFixture } from '../fixtures/timeline-builder.ts';
import { u4App, type U4App } from '../fixtures/u4-setup.ts';

let tmp: string;
const apps: U4App[] = [];
beforeEach(() => {
  tmp = makeTmpDir('atlas-u4-content-');
});
afterEach(async () => {
  for (const a of apps.splice(0)) await a.cleanup();
  removeDir(tmp);
});

const RECORD = 'aidlc/spaces/default/intents/260501-sample';
const STAGE = 'inception/requirements-analysis';
const DOC = `${RECORD}/${STAGE}/requirements.md`;
const BIG = `${RECORD}/${STAGE}/big-korean.md`;
const REVIEW = `${RECORD}/${STAGE}/reviews/review-01.md`;
const LINK = `${RECORD}/${STAGE}/linked.md`;

async function server(extra: Record<string, string> = {}) {
  const root = buildWorkspace(tmp, 'ws', [
    {
      slug: 'sample',
      dirName: '260501-sample',
      audit: { 'c0ffee000001-0000feed0009': readFixture('written-answer.md') },
      extraFiles: {
        [`${STAGE}/requirements.md`]: '# 요구사항\n\n- FR1 내보내기\n',
        [`${STAGE}/reviews/review-01.md`]: '# Review\n\nR-01 sample finding\n',
        [`${STAGE}/linked.md`]: 'placeholder before the link replaces it\n',
        ...extra,
      },
    },
  ]);
  writeFileSync(join(tmp, 'outside-secret.md'), 'outside the workspace\n');
  const { snapshot } = await loadSnapshot(
    [{ sourceId: 'local-content', kind: 'local', location: root }],
    { dataMode: 'real', snapshotId: 'content-1', claudeHome: join(tmp, 'claude') },
  );
  const app = await u4App(snapshot);
  apps.push(app);
  const intentKey = snapshot.intents[0]!.intentKey;
  const open = (path: string) =>
    call(app.app, 'GET', `/api/v1/intents/${enc(intentKey)}/outputs/content?path=${enc(path)}`);
  return { root, open, app };
}

describe('output content (BR31.2, NFR2.24)', () => {
  it('opens a listed output as JSON text, not cached', async () => {
    const { open } = await server();
    const res = await open(DOC);
    expect(res.status).toBe(200);
    expect(res.body.data).toEqual({
      path: DOC,
      text: '# 요구사항\n\n- FR1 내보내기\n',
      truncated: false,
      size: Buffer.byteLength('# 요구사항\n\n- FR1 내보내기\n'),
    });
    expect(res.headers['cache-control']).toBe('no-store');
    expect(res.headers['x-content-type-options']).toBe('nosniff');
  });

  it('answers 404 for unlisted, ".." and absolute paths without echoing the path', async () => {
    const { open, root } = await server();
    for (const path of [
      `${RECORD}/aidlc-state.md`,
      `${RECORD}/${STAGE}/../../../../../../outside-secret.md`,
      join(root, DOC),
      '/etc/hosts',
    ]) {
      const res = await open(path);
      expect(res.status, path).toBe(404);
      expect(res.text).not.toContain('outside-secret');
      expect(res.text).not.toContain('aidlc-state');
      expect(res.text).not.toContain('/etc/hosts');
    }
  });

  it('answers 404 when a listed output is a link leading outside the workspace', async () => {
    const { open, root } = await server();
    // The file was listed when read; it is then replaced by a link to a file outside the root.
    rmSync(join(root, LINK));
    symlinkSync(join(tmp, 'outside-secret.md'), join(root, LINK));
    const res = await open(LINK);
    expect(res.status).toBe(404);
    expect(res.text).not.toContain('outside the workspace');
  });

  it('cuts a 2 MB Korean file at 1 MB on a character boundary (truncated)', async () => {
    const text = '가나다라마바사아자차카타파하'.repeat(50_000); // 3 bytes each, 2.1 MB
    const { open } = await server({ [`${STAGE}/big-korean.md`]: text });
    const res = await open(BIG);
    const data = res.body.data as { text: string; truncated: boolean; size: number };
    expect(data.truncated).toBe(true);
    expect(data.size).toBe(Buffer.byteLength(text));
    expect(Buffer.byteLength(data.text)).toBeLessThanOrEqual(MAX_CONTENT_BYTES);
    expect(Buffer.byteLength(data.text)).toBeGreaterThan(MAX_CONTENT_BYTES - 3);
    expect(data.text).not.toContain('�');
    expect(text.startsWith(data.text)).toBe(true);
    // The cut never splits a 4-byte character either.
    const emoji = Buffer.from('ab😀', 'utf8');
    expect(utf8Cut(emoji, 3)).toBe(2);
  });

  it('opens a review copy of the stage', async () => {
    const { open } = await server();
    const res = await open(REVIEW);
    expect(res.status).toBe(200);
    expect((res.body.data as { text: string }).text).toContain('R-01 sample finding');
  });
});
