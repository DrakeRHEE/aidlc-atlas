// Remote normalization and project keys (BR2.3).
import { describe, expect, it } from 'vitest';
import {
  normalizeRemote,
  parseRemote,
  projectKeyFor,
} from '../../../src/server/source-registry/normalize.ts';

describe('normalizeRemote', () => {
  it('gives https, http, ssh (with port) and scp forms of one repository the same key', () => {
    const forms = [
      'https://github.com/Demo-Team/App.git',
      'http://github.com/Demo-Team/App',
      'ssh://git@github.com:22/Demo-Team/App.git',
      'ssh://github.com/Demo-Team/App/',
      'git@github.com:Demo-Team/App.git',
      'https://user:token@github.com/Demo-Team/App.git',
    ];
    expect(new Set(forms.map(normalizeRemote))).toEqual(new Set(['github.com/Demo-Team/App']));
  });

  it('removes a trailing .git and trailing slashes', () => {
    expect(normalizeRemote('https://example.test/team/repo.git/')).toBe('example.test/team/repo');
    expect(normalizeRemote('https://example.test/team/repo///')).toBe('example.test/team/repo');
    expect(normalizeRemote('https://example.test/group/sub/repo.GIT')).toBe(
      'example.test/group/sub/repo',
    );
  });

  it('lower-cases only the host and keeps the path case', () => {
    expect(normalizeRemote('https://GitHub.COM/DrakeRHEE/AIDLC-Atlas')).toBe(
      'github.com/DrakeRHEE/AIDLC-Atlas',
    );
    expect(parseRemote('git@GITLAB.example.test:Ops/Tools.git')).toEqual({
      host: 'gitlab.example.test',
      path: 'Ops/Tools',
    });
  });

  it('treats file:// and local paths as no remote', () => {
    for (const remote of [
      'file:///srv/git/repo.git',
      '/srv/git/repo.git',
      './relative/repo',
      'C:\\repos\\app',
      'https://github.com/',
      '',
    ]) {
      expect(normalizeRemote(remote), remote).toBeNull();
    }
  });
});

describe('projectKeyFor', () => {
  it('uses the normalized remote when there is one', () => {
    expect(projectKeyFor('https://github.com/demo-data/insights', '/x/insights')).toBe(
      'github.com/demo-data/insights',
    );
  });

  it("falls back to 'path:' plus the real path without a trailing slash", () => {
    expect(projectKeyFor(null, '/work/sandbox/')).toBe('path:/work/sandbox');
    expect(projectKeyFor('file:///work/repo.git', '/work/local')).toBe('path:/work/local');
    expect(projectKeyFor(null, '/')).toBe('path:/');
  });
});
