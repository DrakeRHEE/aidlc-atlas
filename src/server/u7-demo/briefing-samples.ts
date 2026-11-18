// U36 sample briefing file reader (functional-design rules.md BR368.1, BR368.4; nfr-design
// performance-design.md PD-5, reliability-design.md RD-4; logical-components.md LC-7). U7 reads the
// repository's demo files, so demo/briefing-samples.json is read here once (read only, the
// demo-guide.json way) and main.ts passes the text to the briefing service, which parses it with
// its pure sample-briefings.ts (u11-briefing reads no file itself). A file that cannot be read
// gives null - the service then has no sample and says so in one warn line.
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';

export const BRIEFING_SAMPLES_FILE = join('demo', 'briefing-samples.json');

/** The text of demo/briefing-samples.json, or null when it cannot be read. */
export async function loadBriefingSamples(appRoot: string): Promise<string | null> {
  try {
    return await readFile(join(appRoot, BRIEFING_SAMPLES_FILE), 'utf8');
  } catch {
    return null;
  }
}
