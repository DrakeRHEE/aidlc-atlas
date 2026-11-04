// A temporary app root standing in for this repository (performance-design.md NFR6.60): a fake
// `.git/config` whose origin is the made-up https://github.com/demo-self/atlas-app, a `.claude`
// harness folder and one minimal intent. Nothing is added to the repository; the folder is
// made inside the test and removed afterwards. The fake `.git` has no objects, so the self
// source's first-commit authors are git-unreadable and reading never fails.
import {
  addSpace,
  gitConfigWithOrigin,
  makeTmpDir,
  makeWorkspace,
  removeDir,
  stateFile,
} from '../../u1-walking-skeleton/server/helpers/workspace.ts';

export const SELF_REMOTE = 'https://github.com/demo-self/atlas-app';
export const SELF_ORG_KEY = 'github.com/demo-self';
export const SELF_PROJECT_KEY = 'github.com/demo-self/atlas-app';

export interface SelfRoot {
  readonly root: string;
  cleanup(): void;
}

/** `origin: false` writes no `.git/config` (a zip download of the repository, BR54.2 (a)). */
export function makeSelfRoot(options: { origin?: boolean } = {}): SelfRoot {
  const parent = makeTmpDir('atlas-u7-self-');
  const root = makeWorkspace(parent, 'atlas-app', {
    ...(options.origin === false ? {} : { gitConfig: gitConfigWithOrigin(SELF_REMOTE) }),
    harness: ['.claude'],
  });
  addSpace(root, 'default', [
    {
      slug: 'org-aidlc-dashboard',
      dirName: '261029-org-aidlc-dashboard',
      uuid: '019a2c00-0000-7000-8000-00000000c0de',
      scope: 'mvp',
      status: 'in-flight',
      state: stateFile({ startDate: '2026-10-29T00:00:00Z', scope: 'mvp' }),
    },
  ]);
  return { root, cleanup: () => removeDir(parent) };
}
