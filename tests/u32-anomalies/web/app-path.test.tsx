// U32 in-app path check (security-design.md S10, SC-8): every refused sample of the design and
// the paths the server really builds (keys with `/`, `:` and spaces, encoded). The web project
// takes .test.tsx files only, so this pure test is one.
import { describe, expect, it } from 'vitest';
import { isAppPath } from '../../../src/web/u11-briefing/app-path.ts';

describe('U32 isAppPath (S10)', () => {
  it('refuses every path that could leave the app or hide a control character', () => {
    for (const path of [
      '//evil',
      '/\\evil',
      '/%5Cevil',
      '/%2F%2Fevil',
      'https://x',
      'javascript:x',
      '/ok\u0007bell',
      '/ok%0Abreak',
      '/%E0%A4%A',
      '',
      'intents/x',
    ]) {
      expect(isAppPath(path), JSON.stringify(path)).toBe(false);
    }
  });

  it('accepts the paths the server builds', () => {
    const key = 'github.com/demo-u32/p/default/261001-a b:c';
    for (const path of [
      `/intents/${encodeURIComponent(key)}?tab=timeline&stage=user-stories&unit=${encodeURIComponent('u1 x')}`,
      `/spaces/${encodeURIComponent('path:/Users/demo/sandbox/default')}`,
      '/intents/x?tab=trace',
      '/',
    ]) {
      expect(isAppPath(path), path).toBe(true);
    }
  });
});
