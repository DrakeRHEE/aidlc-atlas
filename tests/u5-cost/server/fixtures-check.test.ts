// The committed real-shape fixtures hold made-up values only (project.md Forbidden rule,
// cicd-pipeline.md item 3): the same e-mail and address rules as the demo data check, no clone
// id of any real audit log in this repository, and every fragment parses with the real U2
// parser into STAGE_COMPLETED entries.
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { APP_ROOT } from '../../u1-walking-skeleton/server/helpers/demo.ts';
import { parseAudit } from '../../u4-decisions-time/fixtures/timeline-builder.ts';
import { CLONE_A, REAL_SHAPE_DIR } from '../fixtures/cost-builder.ts';

const EMAIL = /[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g;
const URL_LIKE = /\b[a-z][a-z0-9+.-]*:\/\/[^\s"'<>)]+/gi;
const ALLOWED_EMAIL_DOMAIN =
  /@(?:[A-Za-z0-9-]+\.)*(?:example\.com|example\.org|[A-Za-z0-9-]+\.test)$/i;
const ALLOWED_URL =
  /^https:\/\/(?:(?:[A-Za-z0-9-]+\.)*example\.(?:com|org)|github\.com\/demo-[A-Za-z0-9-]+)(?:\/[A-Za-z0-9._-]*)*$/;

/** Clone ids (audit file names) of the real records under aidlc/spaces/. */
function realCloneIds(): string[] {
  const ids: string[] = [];
  const spaces = join(APP_ROOT, 'aidlc', 'spaces');
  if (!existsSync(spaces)) return ids;
  for (const space of readdirSync(spaces)) {
    const intents = join(spaces, space, 'intents');
    if (!existsSync(intents)) continue;
    for (const intent of readdirSync(intents, { withFileTypes: true })) {
      const audit = join(intents, intent.name, 'audit');
      if (!intent.isDirectory() || !existsSync(audit)) continue;
      for (const f of readdirSync(audit)) if (f.endsWith('.md')) ids.push(f.slice(0, -3));
    }
  }
  return ids;
}

describe('U5 real-shape fixtures', () => {
  it('contain only made-up values and parse into cost-shaped STAGE_COMPLETED entries', async () => {
    const offenders: string[] = [];
    const clones = realCloneIds();
    const files = readdirSync(REAL_SHAPE_DIR);
    expect(files.length).toBeGreaterThanOrEqual(14);
    let completions = 0;
    for (const file of files) {
      const text = readFileSync(join(REAL_SHAPE_DIR, file), 'utf8');
      for (const email of text.match(EMAIL) ?? []) {
        if (!ALLOWED_EMAIL_DOMAIN.test(email)) offenders.push(`${file}: ${email}`);
      }
      for (const url of text.match(URL_LIKE) ?? []) {
        if (!ALLOWED_URL.test(url)) offenders.push(`${file}: ${url}`);
      }
      for (const clone of clones) {
        const head = clone.split('-')[0] ?? clone;
        if (head.length >= 8 && text.includes(head)) offenders.push(`${file}: real clone id`);
      }
      const entries = await parseAudit(text, CLONE_A);
      completions += entries.filter((e) => e.event === 'STAGE_COMPLETED').length;
      if (entries.length === 0) offenders.push(`${file}: no entry parsed`);
    }
    expect(offenders).toEqual([]);
    expect(completions).toBeGreaterThanOrEqual(20);
  });
});
