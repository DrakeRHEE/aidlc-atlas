// U36 sample file reader of U7 (logical-components.md LC-7; reliability-design.md RD-4): the text
// of the repository's demo/briefing-samples.json as it is, and null for an app root without it.
import { installNoNetwork } from '../../u35-bedrock-client/fixtures/no-network.ts';
installNoNetwork();

import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { BRIEFING_SAMPLES_FILE, loadBriefingSamples } from '../../../src/server/u7-demo/index.ts';
import { APP_ROOT } from '../../u1-walking-skeleton/server/helpers/demo.ts';
import { makeTmpDir, removeDir } from '../../u1-walking-skeleton/server/helpers/workspace.ts';

describe('U36 loadBriefingSamples (LC-7)', () => {
  it('reads the text of demo/briefing-samples.json as it is', async () => {
    const text = await loadBriefingSamples(APP_ROOT);
    expect(text).toBe(readFileSync(join(APP_ROOT, BRIEFING_SAMPLES_FILE), 'utf8'));
    expect(BRIEFING_SAMPLES_FILE).toBe(join('demo', 'briefing-samples.json'));
  });

  it('gives null for an app root without the file', async () => {
    const empty = makeTmpDir('atlas-u36-no-samples-');
    try {
      expect(await loadBriefingSamples(empty)).toBeNull();
    } finally {
      removeDir(empty);
    }
  });
});
