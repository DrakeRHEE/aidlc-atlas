// U28 empty-state wordings (NFR8.281; security-design.md section 5; functional-spec.md
// section 3). The lazy table is outside the registry's key-clash check, so this test keeps its
// discipline: every place's keys present, ko / en pairs, no empty value, the `u1.shell.empty.`
// prefix, and no key that any registered bundle (shell + visual kit, every screen's
// registration) also defines.
import { describe, expect, it } from 'vitest';
import { EMPTY_STATE_MESSAGES } from '../../../src/web/app-shell/empty-states/empty-state-messages.ts';
import { EMPTY_PLACES } from '../../../src/web/app-shell/empty-states/empty-state-places.ts';
import { SHELL_MESSAGES } from '../../../src/web/app-shell/messages.ts';
import { loadRegistrations } from '../../../src/web/app-shell/registry.ts';

const koKeys = Object.keys(EMPTY_STATE_MESSAGES.ko);

describe('U28 empty-state messages (NFR8.281)', () => {
  it('has every place key in ko and en with the same key set', () => {
    const needed = EMPTY_PLACES.flatMap((p) => [p.titleKey, p.descriptionKey]).filter(
      (k): k is string => k !== null,
    );
    // 4 own titles + 11 descriptions; U32 adds the anomaly place (an own title + a description);
    // U46 adds 24 descriptions (its places keep today's wording as the title).
    expect(needed).toHaveLength(41);
    expect([...koKeys].sort()).toEqual([...needed].sort());
    expect(Object.keys(EMPTY_STATE_MESSAGES.en).sort()).toEqual([...koKeys].sort());
  });

  it('has no empty value and keeps the u1.shell.empty. prefix', () => {
    for (const lang of ['ko', 'en'] as const) {
      for (const [key, value] of Object.entries(EMPTY_STATE_MESSAGES[lang])) {
        expect(value.trim(), `${lang} ${key}`).not.toBe('');
        expect(key.startsWith('u1.shell.empty.'), key).toBe(true);
      }
    }
  });

  it('keeps the functional-spec.md section 3 wording of the required places', () => {
    expect(EMPTY_STATE_MESSAGES.ko['u1.shell.empty.people.unresolved.title']).toBe(
      '모든 클론이 사람과 연결됐습니다',
    );
    expect(EMPTY_STATE_MESSAGES.en['u1.shell.empty.people.suggestions.title']).toBe(
      'No people to merge',
    );
    expect(EMPTY_STATE_MESSAGES.ko['u1.shell.empty.explorer.first.description']).toBe(
      '왼쪽 트리에서 조직이나 프로젝트를 고르면 상세가 보입니다',
    );
    expect(EMPTY_STATE_MESSAGES.en['u1.shell.empty.space.intents.description']).toBe(
      "This team's first intent appears here once it is recorded",
    );
  });

  it('has a fixed ko / en description for each U46 place, with no placeholder (NFR2.461, NFR4.461)', () => {
    const u46 = EMPTY_PLACES.slice(12);
    expect(u46).toHaveLength(24);
    for (const place of u46) {
      expect(place.titleKey, place.id).toBeNull();
      for (const lang of ['ko', 'en'] as const) {
        const text = EMPTY_STATE_MESSAGES[lang][place.descriptionKey];
        expect(text?.trim(), `${lang} ${place.id}`).toBeTruthy();
        expect(text?.includes('{'), `${lang} ${place.id}`).toBe(false);
      }
    }
    expect(EMPTY_STATE_MESSAGES.ko['u1.shell.empty.orgs.unassigned.description']).toBe(
      '새 프로젝트가 생기면 여기에 나타납니다',
    );
    expect(EMPTY_STATE_MESSAGES.en['u1.shell.empty.explorer.noDemo.description']).toBe(
      'Check the data mode and sources in settings',
    );
  });

  it('shares no key with the shell, visual-kit or any registered screen bundle', () => {
    const registrations = loadRegistrations();
    expect(registrations.length).toBeGreaterThan(5);
    const registered = new Set([
      ...Object.keys(SHELL_MESSAGES.ko),
      ...Object.keys(SHELL_MESSAGES.en),
      ...registrations.flatMap((r) => [
        ...Object.keys(r.messages.ko),
        ...Object.keys(r.messages.en),
      ]),
    ]);
    expect(koKeys.filter((k) => registered.has(k))).toEqual([]);
  });
});
