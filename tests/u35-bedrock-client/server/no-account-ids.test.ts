// U35 account number guard (cicd-pipeline.md section 2 "계정 번호 막기", review Major 1; project.md
// Forbidden): every text file git would commit - tracked, or new and not ignored - holds neither
// an ARN with a 12-digit account number nor a 12-digit number within 12 characters after
// `account`, `Account` or `계정`. package-lock.json and binary files are left out; the requester's
// reference document is ignored by .gitignore and so never listed.
import { installNoNetwork } from '../fixtures/no-network.ts';
installNoNetwork();

import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { APP_ROOT } from '../../u1-walking-skeleton/server/helpers/demo.ts';

const ARN_WITH_ACCOUNT = /arn:aws[a-z-]*:[a-z0-9-]*:[a-z0-9-]*:[0-9]{12}:/;
const ACCOUNT_NUMBER = /(?:account|Account|계정).{0,12}?(?<![0-9])[0-9]{12}(?![0-9])/s;

function committableFiles(): string[] {
  const args = ['ls-files', '--cached', '--others', '--exclude-standard', '-z'];
  const out = execFileSync('git', args, {
    cwd: APP_ROOT,
    encoding: 'utf8',
    maxBuffer: 64 * 1024 * 1024,
  });
  return out.split('\0').filter((f) => f !== '' && f !== 'package-lock.json');
}

/** Reading about 3,300 files under a busy full run takes a few seconds (not a timing test). */
const SCAN_TIMEOUT_MS = 60_000;

describe('U35 no account numbers in committed text (cicd-pipeline.md section 2)', () => {
  it('finds neither shape in any committable text file', { timeout: SCAN_TIMEOUT_MS }, () => {
    const files = committableFiles();
    expect(files.length).toBeGreaterThan(1_000);
    expect(files).not.toContain(
      'aidlc/spaces/default/knowledge/documents/intent-briefs/2026-11-12-bedrock-briefing.md',
    );
    const found: string[] = [];
    for (const file of files) {
      let bytes: Buffer;
      try {
        bytes = readFileSync(join(APP_ROOT, file));
      } catch {
        continue; // listed but deleted in the working tree
      }
      if (bytes.subarray(0, 8_000).includes(0)) continue; // binary
      const text = bytes.toString('utf8');
      if (ARN_WITH_ACCOUNT.test(text) || ACCOUNT_NUMBER.test(text)) found.push(file);
    }
    expect(found).toEqual([]);
    // The two shapes do find a made-up number.
    expect(ARN_WITH_ACCOUNT.test(`arn:aws:bedrock:us-east-1:${'1'.repeat(12)}:x`)).toBe(true);
    expect(ACCOUNT_NUMBER.test(`계정 번호: ${'2'.repeat(12)}`)).toBe(true);
    expect(ACCOUNT_NUMBER.test(`account ${'3'.repeat(13)}`)).toBe(false);
  });
});
