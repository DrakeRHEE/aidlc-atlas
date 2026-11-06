// U14 document title text (BR99.2, AC7.3.2, AC7.3.4, NFR6.52, NFR2.53): the screen name of a
// path (exact path first, then patterns; titleKey, then the menu text, then the app name) and
// the "<target> · <screen> — AIDLC Atlas" text. Pure, node project.
import { describe, expect, it } from 'vitest';
import { documentTitle, routeFor, screenKeyFor } from '../../../src/web/app-shell/title.ts';

const APP = 'AIDLC Atlas';
const ROUTES = [
  { path: '/' },
  { path: '/intents' },
  { path: '/intents/:intentKey', titleKey: 'u4.title.intent' },
  { path: '/intents/facets-like', titleKey: 'exact.wins' },
  { path: '/trace' },
  { path: '/projects/:projectKey', titleKey: 'u3.title.project' },
  { path: '/settings/orgs', titleKey: 'u3.crumb.orgs' },
];
const MENU = [
  { textKey: 'u3.menu.dashboard', href: '/' },
  { textKey: 'u3.menu.intents', href: '/intents' },
  { textKey: 'u9.menu.trace', href: '/trace' },
];

describe('U14 document title', () => {
  it('names an intent detail after its target and screen (AC7.3.2)', () => {
    expect(screenKeyFor('/intents/org%2Fp%2Fs%2F261101-x', ROUTES, MENU)).toBe('u4.title.intent');
    expect(documentTitle('인텐트', '주문 내역 내보내기', APP)).toBe(
      '주문 내역 내보내기 · 인텐트 — AIDLC Atlas',
    );
  });

  it('names a menu screen after its menu text (AC7.3.4 "추적 — AIDLC Atlas")', () => {
    expect(screenKeyFor('/trace', ROUTES, MENU)).toBe('u9.menu.trace');
    expect(documentTitle('추적', null, APP)).toBe('추적 — AIDLC Atlas');
  });

  it('uses the screen name alone before the name arrives and for a 404 (empty target)', () => {
    expect(documentTitle('인텐트', null, APP)).toBe('인텐트 — AIDLC Atlas');
    expect(documentTitle('인텐트', '   ', APP)).toBe('인텐트 — AIDLC Atlas');
  });

  it('is the app name alone for an unknown path', () => {
    expect(screenKeyFor('/nothing/here', ROUTES, MENU)).toBeNull();
    expect(documentTitle(null, '무엇이든', APP)).toBe(APP);
    expect(documentTitle('', null, APP)).toBe(APP);
  });

  it('finds a pattern route for a keyed path and not for a wrong segment count', () => {
    expect(routeFor('/projects/a%2Fb', ROUTES)?.path).toBe('/projects/:projectKey');
    expect(routeFor('/projects/', ROUTES)).toBeUndefined();
    expect(routeFor('/projects/a/b', ROUTES)).toBeUndefined();
  });

  it('prefers an exact path over a pattern and the titleKey over the menu text', () => {
    expect(screenKeyFor('/intents/facets-like', ROUTES, MENU)).toBe('exact.wins');
    expect(screenKeyFor('/settings/orgs', ROUTES, MENU)).toBe('u3.crumb.orgs');
  });

  it('falls back to the menu text of the same href, and to null without one (NFR7.52)', () => {
    expect(screenKeyFor('/', ROUTES, MENU)).toBe('u3.menu.dashboard');
    expect(screenKeyFor('/', [{ path: '/', titleKey: '' }], [])).toBeNull();
  });

  it('keeps markup in a record name as plain text (NFR2.53)', () => {
    expect(documentTitle('팀', '<b>x</b>', APP)).toBe('<b>x</b> · 팀 — AIDLC Atlas');
    expect(documentTitle('팀', '"><img src=x>', APP)).toBe('"><img src=x> · 팀 — AIDLC Atlas');
  });
});
