// U18 static check (NFR1.183, BR118.1): no file under src/web/app-shell/visual/ mentions the
// size-observer constructor or registers a window resize listener - the 28 -> 24 -> 20 px
// value steps are CSS container queries only. Raw-text scan, like the repository checks.
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const VISUAL = join(process.cwd(), 'src/web/app-shell/visual');

function filesUnder(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) =>
    entry.isDirectory() ? filesUnder(join(dir, entry.name)) : [join(dir, entry.name)],
  );
}

// Split so this test file itself never carries the forbidden text in one piece.
const OBSERVER = ['Resize', 'Observer'].join('');
const LISTENER = `addEventListener(${"'"}resize`;

describe('U18 VisualKit measures nothing (NFR1.183)', () => {
  it('finds the VisualKit sources (the scan is not empty)', () => {
    const names = filesUnder(VISUAL).map((f) => f.split('/').at(-1));
    expect(names).toContain('MetricCard.tsx');
    expect(names).toContain('HeroMetricCard.tsx');
    expect(names).toContain('visual-kit.css');
    expect(names.length).toBeGreaterThan(3);
  });

  it(`mentions no ${OBSERVER} anywhere under src/web/app-shell/visual/`, () => {
    const hits = filesUnder(VISUAL).filter((f) => readFileSync(f, 'utf8').includes(OBSERVER));
    expect(hits).toEqual([]);
  });

  it('registers no window resize listener for card sizing under src/web/app-shell/visual/', () => {
    // One pre-existing, legitimate use is pinned: RelativeTime.tsx (U14, BR101.2) closes its
    // position-fixed tooltip when the page resizes - that is tooltip hygiene, not a card
    // measuring hook (NFR1.183 targets the value-step mechanism). Any new file that registers
    // a resize listener fails here.
    const hits = filesUnder(VISUAL)
      .filter((f) => readFileSync(f, 'utf8').includes(LISTENER))
      .map((f) => f.split('/').at(-1));
    expect(hits).toEqual(['RelativeTime.tsx']);
  });
});
