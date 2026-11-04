// Runner check for the U3 test folder (code-generation-plan.md Step 2): the fixtures the later
// tests rely on build the design-limit scale and the hand-made shapes.
import { describe, expect, it } from 'vitest';
import { SYNTH_SCALE, synthDirectory } from '../fixtures/synth-directory.ts';
import { snapshotOf, workspace } from '../fixtures/snapshot-builder.ts';

describe('U3 fixtures', () => {
  it('builds the design-limit snapshot in memory with a fixed seed', () => {
    const synth = synthDirectory();
    const { snapshot } = synth;
    expect(snapshot.projects).toHaveLength(SYNTH_SCALE.projects);
    expect(snapshot.spaces).toHaveLength(600);
    expect(snapshot.intents).toHaveLength(2000);
    const files = snapshot.workspaces.flatMap((w) =>
      w.spaces.flatMap((s) => s.intents.flatMap((i) => i.auditFiles ?? [])),
    );
    expect(files).toHaveLength(4000);
    expect(new Set(files.map((f) => f.cloneId)).size).toBe(2000);
    expect(synth.mapping.people).toHaveLength(500);
    expect(synth.mapping.cloneLinks).toHaveLength(500);
    expect(synthDirectory().snapshot.intents.map((i) => i.intentKey)).toEqual(
      snapshot.intents.map((i) => i.intentKey),
    );
  });

  it('keeps hand-made workspaces with their repositories in the snapshot', () => {
    const snapshot = snapshotOf([
      workspace({
        sourceId: 'a',
        remote: 'https://github.com/acme/web',
        repositories: ['https://github.com/acme/web', 'https://github.com/acme/api'],
      }),
    ]);
    expect(snapshot.workspaces[0]?.repositories).toHaveLength(2);
    expect(snapshot.projects[0]?.projectKey).toBe('github.com/acme/web');
  });
});
