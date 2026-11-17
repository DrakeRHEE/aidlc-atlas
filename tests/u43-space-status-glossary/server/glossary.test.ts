// U43 glossary table (C62; rules.md BR436.1, BR436.3; NFR5.431): the six term ids are unique and
// in the BR436.1 order, every line is one non-empty line within its length (ko 80, en 120), the
// marker is a value inside the table object (so it travels with the table into any bundle), and
// the file is values only - it imports nothing.
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { GLOSSARY, GLOSSARY_IDS } from '../../../src/shared/glossary/glossary.ts';
import { APP_ROOT } from '../../u1-walking-skeleton/server/helpers/demo.ts';

const SOURCE = readFileSync(join(APP_ROOT, 'src/shared/glossary/glossary.ts'), 'utf8');
/** The code without its comment lines (the head comment names import() in prose). */
const CODE = SOURCE.replace(/^\s*(\/\/|\/\*\*|\*).*$/gm, '');

describe('U43 glossary (BR436.1)', () => {
  it('holds the six terms once each, in the id order', () => {
    const ids = GLOSSARY.terms.map((t) => t.termId);
    expect(ids).toEqual([
      'human-turn',
      'trace-rate',
      'automation-rate',
      'cost',
      'leverage',
      'assurance',
    ]);
    expect(new Set(ids).size).toBe(ids.length);
    expect(ids).toEqual([...GLOSSARY_IDS]);
  });

  it('gives every term one non-empty line in Korean (<= 80) and English (<= 120)', () => {
    for (const term of GLOSSARY.terms) {
      expect(term.ko.trim(), term.termId).not.toBe('');
      expect(term.en.trim(), term.termId).not.toBe('');
      expect([...term.ko].length, term.termId).toBeLessThanOrEqual(80);
      expect([...term.en].length, term.termId).toBeLessThanOrEqual(120);
      expect(/[\r\n]/.test(term.ko + term.en), term.termId).toBe(false);
      expect(term.ko.endsWith('.'), term.termId).toBe(true);
    }
    expect(GLOSSARY.terms.find((t) => t.termId === 'cost')?.ko).toBe(
      'Claude Code 사용 기록으로 어림한 비용이며, 실제 청구와 다를 수 있습니다.',
    );
  });

  it('keeps the marker inside the table object, not as a separate constant (BR436.3)', () => {
    expect(GLOSSARY.marker).toBe('atlas-glossary-v1');
    expect(SOURCE.match(/atlas-glossary-v1/g)).toHaveLength(1);
    expect(SOURCE).toMatch(/GLOSSARY: Glossary = \{\n {2}marker: 'atlas-glossary-v1',/);
  });

  it('is the only place of the explanation texts: no web file repeats one (BR436.2)', () => {
    const web = join(APP_ROOT, 'src/web');
    const files = readdirSync(web, { recursive: true, encoding: 'utf8' }).filter((f) =>
      /\.(ts|tsx)$/.test(f),
    );
    expect(files.length).toBeGreaterThan(100);
    const repeats: string[] = [];
    for (const file of files) {
      const text = readFileSync(join(web, file), 'utf8');
      for (const term of GLOSSARY.terms) {
        if (text.includes(term.ko) || text.includes(term.en))
          repeats.push(`${file}:${term.termId}`);
      }
    }
    expect(repeats).toEqual([]);
  });

  it('is values only: no import of any module', () => {
    expect(CODE).not.toMatch(/^\s*import\s/m);
    expect(CODE).not.toMatch(/\bimport\(|\brequire\(/);
    expect(CODE).toContain('export const GLOSSARY');
  });
});
