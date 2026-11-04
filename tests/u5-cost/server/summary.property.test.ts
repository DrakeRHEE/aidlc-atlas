// Properties of the sums over 500 seeded random worlds (NFR6.42; U4 time-rules.property
// approach, no new dependency): (a) rows add up to the total and the exclusions, (b) the
// whole ranking adds up to the total, (c) stage rows add up to the intent, (d) shares plus
// the rounding difference give the total. Random periods are used for every run.
import { describe, expect, it } from 'vitest';
import type { IntentSummary } from '../../../src/shared/contracts/index.ts';
import { createPeriod, type Period } from '../../../src/server/u5-cost/ledger/period.ts';
import {
  buildCostBundle,
  type CostBundle,
} from '../../../src/server/u5-cost/ledger/stage-costs.ts';
import {
  summarize,
  type CostScope,
  type SummaryResult,
} from '../../../src/server/u5-cost/ledger/summary.ts';
import { randomWorld, seeded } from '../fixtures/synth-cost.ts';

const RUNS = 500;
const ctx = createPeriod({ timeZone: 'Asia/Seoul', now: Date.parse('2026-11-04T00:00:00Z') });

interface Case {
  readonly bundle: CostBundle;
  readonly intents: IntentSummary[];
  readonly period: Period;
  readonly pick: () => number;
}

function cases(): Case[] {
  const out: Case[] = [];
  for (let seed = 1; seed <= RUNS; seed += 1) {
    const world = randomWorld(seed);
    const pick = seeded(seed + 1_000_003);
    const month = 1 + Math.floor(pick() * 10);
    const from = `2026-${String(month).padStart(2, '0')}-01`;
    const period =
      pick() < 0.4 ? ctx.range(null, null) : ctx.range(from, pick() < 0.5 ? null : '2026-10-31');
    out.push({ bundle: buildCostBundle(world.snapshot), intents: world.intents, period, pick });
  }
  return out;
}

const all = cases();

function scopes(c: Case): CostScope[] {
  const any = <T>(list: readonly T[]): T => list[Math.floor(c.pick() * list.length)]!;
  const one = c.intents.length > 0 ? any(c.intents) : null;
  return [
    { level: 'org' },
    { level: 'project' },
    { level: 'space' },
    ...(one
      ? ([
          { level: 'org', key: one.orgKey },
          { level: 'project', key: one.projectKey },
          { level: 'space', key: one.spaceKey },
        ] as const)
      : []),
  ];
}

/** Every page of the ranking. */
function fullRanking(c: Case, scope: CostScope, first: SummaryResult): number {
  let sum = 0;
  const pages = Math.max(1, Math.ceil(first.page.total / first.page.pageSize));
  for (let page = 1; page <= pages; page += 1) {
    const r = summarize(c.bundle, c.intents, scope, c.period, page)!;
    for (const row of r.summary.ranking) sum += row.cents;
  }
  return sum;
}

describe('U5 summary properties (500 seeded worlds)', () => {
  it('(a) rows add up to the total and to the exclusions at org, project and space level', () => {
    for (const c of all) {
      for (const scope of scopes(c)) {
        const { summary } = summarize(c.bundle, c.intents, scope, c.period)!;
        const rowSum = summary.rows.reduce((n, r) => n + (r.cents ?? 0), 0);
        const excluded = summary.rows.reduce((n, r) => n + r.excludedIntentCount, 0);
        expect(rowSum, JSON.stringify(scope)).toBe(summary.totalCents);
        expect(excluded, JSON.stringify(scope)).toBe(summary.excludedIntentCount);
      }
    }
  });

  it('(b) the whole ranking adds up to the total at every level', () => {
    for (const c of all) {
      for (const scope of [...scopes(c), { level: 'intent' } as const]) {
        const first = summarize(c.bundle, c.intents, scope, c.period)!;
        expect(fullRanking(c, scope, first)).toBe(first.summary.totalCents);
      }
    }
  });

  it('(c) the stage rows of an intent add up to that intent', () => {
    for (const c of all) {
      for (const intent of c.intents) {
        const { summary } = summarize(
          c.bundle,
          c.intents,
          { level: 'intent', key: intent.intentKey },
          c.period,
        )!;
        const stages = summary.rows.reduce((n, r) => n + (r.cents ?? 0), 0);
        expect(stages).toBe(summary.totalCents);
        expect(summary.rows.every((r) => r.kind === 'stage')).toBe(true);
      }
    }
  });

  it('(d) model shares and agent shares plus their rounding differences give the total', () => {
    for (const c of all) {
      for (const scope of [...scopes(c), { level: 'intent' } as const]) {
        const { summary } = summarize(c.bundle, c.intents, scope, c.period)!;
        const models = summary.byModel.reduce((n, s) => n + (s.cents ?? 0), 0);
        const agents = summary.byAgent.reduce((n, s) => n + (s.cents ?? 0), 0);
        expect(models + summary.modelRoundingDiffCents).toBe(summary.totalCents);
        expect(agents + summary.agentRoundingDiffCents).toBe(summary.totalCents);
        expect(Number.isSafeInteger(summary.totalCents)).toBe(true);
      }
    }
  });
});
