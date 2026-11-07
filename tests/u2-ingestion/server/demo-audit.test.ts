// Demo audit log generator (BR14.1, NFR4.1, NFR9.6).
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  APP_ROOT,
  checkDemoAudit,
  DEMO_INTENTS,
  DEMO_ROOT,
  generateDemoAudit,
} from '../../../scripts/make-demo-audit.mjs';

const STAGED = new Set([
  'STAGE_STARTED',
  'STAGE_AWAITING_APPROVAL',
  'STAGE_REVISING',
  'STAGE_COMPLETED',
  'GATE_APPROVED',
  'GATE_REJECTED',
  'DECISION_RECORDED',
  'QUESTION_ANSWERED',
  'SUMMARY_CONFIRMATION_RECORDED',
  'REVIEW_REQUESTED',
  'REVIEW_COMPLETED',
]);

/** Splits an audit text into field maps (one per '## ' ... '---' entry). */
function entries(text: string): Array<Record<string, string>> {
  const out: Array<Record<string, string>> = [];
  let current: Record<string, string> | null = null;
  for (const line of text.split('\n')) {
    if (line.startsWith('## ')) current = {};
    else if (line === '---' && current) {
      out.push(current);
      current = null;
    } else if (current) {
      const m = /^\*\*(.+?)\*\*: (.*)$/.exec(line);
      if (m?.[1] && !(m[1] in current)) current[m[1]] = m[2] ?? '';
    }
  }
  return out;
}

const filesFor = (dirName: string): string[] =>
  [...generateDemoAudit().keys()].filter((rel) => rel.includes(`/${dirName}/audit/`));

const committed = (rel: string): string => readFileSync(join(DEMO_ROOT, rel), 'utf8');

describe('demo audit logs', () => {
  it('produces the same bytes on every run (NFR9.6)', () => {
    const first = generateDemoAudit();
    const second = generateDemoAudit();
    expect([...second.entries()]).toEqual([...first.entries()]);
    expect(first.size).toBe(12); // U15 (BR114.3): + the studio intent's one clone
  });

  it('matches the committed files, as `npm run demo:audit:check` does', () => {
    expect(checkDemoAudit()).toEqual([]);
    const output = execFileSync(process.execPath, ['scripts/make-demo-audit.mjs', '--check'], {
      cwd: APP_ROOT,
      encoding: 'utf8',
    });
    expect(output).toContain('match');
  });

  it('gives every entry Timestamp (with zone) and Event, and Stage for staged events (BR9.3)', () => {
    for (const rel of generateDemoAudit().keys()) {
      const list = entries(committed(rel));
      expect(list.length, rel).toBeGreaterThan(3);
      for (const e of list) {
        expect(e.Timestamp, rel).toMatch(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}Z$/);
        expect(e.Event, rel).toMatch(/^[A-Z_]+$/);
        if (STAGED.has(e.Event ?? '')) expect(e.Stage, `${rel} ${e.Event}`).toBeTruthy();
      }
    }
  });

  it('uses only example.com e-mails and no addresses (NFR4.1)', () => {
    for (const [rel, text] of generateDemoAudit()) {
      for (const email of text.match(/[\w.+-]+@[\w.-]+\.[a-z]{2,}/gi) ?? []) {
        expect(email, rel).toMatch(/@example\.com$/);
      }
      expect(text, rel).not.toMatch(/[a-z][a-z0-9+.-]*:\/\//i);
    }
  });

  it('holds the events each demo intent is meant to show (functional-spec.md section 6)', () => {
    const events = (dirName: string) =>
      filesFor(dirName).flatMap((rel) => entries(committed(rel)).map((e) => e.Event));
    const count = (dirName: string, event: string) =>
      events(dirName).filter((e) => e === event).length;
    expect(DEMO_INTENTS).toHaveLength(10); // U15 (BR114.3): + studio/261103-prd-pilot
    expect(count('261015-checkout-redesign', 'REVIEW_COMPLETED')).toBe(3);
    expect(count('261015-checkout-redesign', 'GATE_APPROVED')).toBe(3);
    expect(count('261015-checkout-redesign', 'STAGE_AWAITING_APPROVAL')).toBe(4);
    expect(
      filesFor('261015-checkout-redesign').some((rel) =>
        committed(rel).includes('**Review Finding Dispositions**'),
      ),
    ).toBe(true);
    expect(count('260902-order-history-export', 'GATE_REJECTED')).toBe(1);
    expect(count('260902-order-history-export', 'STAGE_REVISING')).toBe(1);
    expect(count('260902-order-history-export', 'STAGE_COMPLETED')).toBe(8);
    expect(filesFor('261020-refund-automation')).toHaveLength(2);
    expect(count('261028-prompt-playground', 'STAGE_STARTED')).toBe(1);
    expect(events('261028-prompt-playground').length).toBeLessThan(10);
  });

  it('leaves cost fields out of the no-cost harness intents only (U7: the Kiro billing intents)', () => {
    for (const plan of DEMO_INTENTS) {
      const completed = filesFor(plan.dirName)
        .flatMap((rel) => entries(committed(rel)))
        .filter((e) => e.Event === 'STAGE_COMPLETED');
      for (const e of completed) {
        if (plan.costs) expect(e['Cost USD'], plan.dirName).toMatch(/^\d+\.\d{2}$/);
        else expect(e['Cost USD'], plan.dirName).toBeUndefined();
      }
    }
    expect(DEMO_INTENTS.filter((p) => !p.costs).map((p) => p.dirName)).toEqual([
      '261025-weekly-digest',
      '260918-invoice-pdf-export',
      '261021-tax-rule-update',
    ]);
  });
});
