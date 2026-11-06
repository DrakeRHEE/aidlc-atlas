// U13 daily cost points (C20 CostLedger.daily, BR95.1, AC6.2.1) over the real U5 ledger and
// U3 hierarchy (made-up stage costs; server time zone Asia/Seoul, today 2026-11-04).
import { afterEach, describe, expect, it } from 'vitest';
import { HttpError } from '../../../src/server/http/errors.ts';
import { cleanupApps, dailyApp, DONE_KEY, SHOP_KEY, TODAY } from '../fixtures/daily-world.ts';

afterEach(cleanupApps);

const sum = (points: readonly { cents: number }[]): number =>
  points.reduce((n, p) => n + p.cents, 0);

describe('U13 CostLedger.daily (BR95.1)', () => {
  it('sums to the summary total of the same scope and period (AC6.2.1)', async () => {
    const { u5 } = await dailyApp();
    for (const scope of [
      { level: 'org' as const },
      { level: 'project' as const, key: SHOP_KEY },
      { level: 'intent' as const, key: DONE_KEY },
    ]) {
      for (const [from, to] of [
        ['2026-10-01', '2026-10-31'],
        ['2026-10-05', '2026-10-05'],
        [undefined, undefined],
      ] as const) {
        const daily = await u5.ledger.daily({ ...scope, from, to });
        const summary = await u5.ledger.summary({ ...scope, from, to });
        expect(daily!.daily.clipped).toBe(false);
        expect(sum(daily!.daily.points)).toBe(summary!.summary.totalCents);
      }
    }
  });

  it('carries every day of the range, a day without cost as 0 (dense)', async () => {
    const { u5 } = await dailyApp();
    const { daily } = (await u5.ledger.daily({
      level: 'org',
      from: '2026-10-01',
      to: '2026-10-10',
    }))!;
    expect(daily.points.map((p) => p.date)).toEqual([
      '2026-10-01',
      '2026-10-02',
      '2026-10-03',
      '2026-10-04',
      '2026-10-05',
      '2026-10-06',
      '2026-10-07',
      '2026-10-08',
      '2026-10-09',
      '2026-10-10',
    ]);
    expect(daily.points.map((p) => p.cents)).toEqual([0, 0, 0, 0, 200, 1124, 0, 0, 0, 0]);
    expect([daily.from, daily.to]).toEqual(['2026-10-01', '2026-10-10']);
  });

  it('fills in open ends: all = first completion date to today, from only, to only', async () => {
    const { u5 } = await dailyApp();
    const all = (await u5.ledger.daily({ level: 'org' }))!.daily;
    expect([all.from, all.to, all.points.length]).toEqual(['2026-10-05', TODAY, 31]);
    const fromOnly = (await u5.ledger.daily({ level: 'org', from: '2026-10-20' }))!.daily;
    expect([fromOnly.from, fromOnly.to]).toEqual(['2026-10-20', TODAY]);
    const toOnly = (await u5.ledger.daily({ level: 'org', to: '2026-10-21' }))!.daily;
    expect([toOnly.from, toOnly.to]).toEqual(['2026-10-05', '2026-10-21']);
    expect(sum(toOnly.points)).toBe(200 + 1124 + 310);
  });

  it('keeps the last 366 days of a filled-in range over 366 days (clipped), counted back from to', async () => {
    const { u5 } = await dailyApp({
      extra: [{ at: '2024-06-01T03:00:00Z', stage: 'old-stage', usd: '4.00' }],
    });
    const { daily } = (await u5.ledger.daily({ level: 'org' }))!;
    expect(daily.clipped).toBe(true);
    expect(daily.points).toHaveLength(366);
    expect([daily.from, daily.to]).toEqual(['2025-11-04', TODAY]);
    // The 2024 cost is outside the carried days.
    expect(sum(daily.points)).toBe(200 + 125 + 50 + 310 + 999);
  });

  it('refuses two given dates more than 366 days apart (400, field to)', async () => {
    const { u5 } = await dailyApp();
    const error = await u5.ledger
      .daily({ level: 'org', from: '2025-01-01', to: '2026-01-02' })
      .catch((e: unknown) => e);
    expect(error).toBeInstanceOf(HttpError);
    expect((error as HttpError).statusCode).toBe(400);
    expect((error as HttpError).details).toEqual({ fields: [{ field: 'to', reason: 'range' }] });
    // Exactly 366 days is fine.
    const ok = await u5.ledger.daily({ level: 'org', from: '2025-01-02', to: '2026-01-02' });
    expect(ok!.daily.points).toHaveLength(366);
  });

  it('counts an unpriced stage in unknownCount and adds nothing for it', async () => {
    const { u5 } = await dailyApp();
    const { daily } = (await u5.ledger.daily({
      level: 'org',
      from: '2026-10-20',
      to: '2026-10-21',
    }))!;
    expect(daily.points).toEqual([
      { date: '2026-10-20', cents: 0, knownCount: 0, unknownCount: 1 },
      { date: '2026-10-21', cents: 310, knownCount: 1, unknownCount: 0 },
    ]);
  });

  it('gives no points and hasCostEver false for a scope without any stage cost; null for an unknown key', async () => {
    const { u5 } = await dailyApp({ withCost: false });
    const { daily } = (await u5.ledger.daily({ level: 'org' }))!;
    expect(daily).toEqual({ from: null, to: null, clipped: false, hasCostEver: false, points: [] });
    expect(await u5.ledger.daily({ level: 'project', key: 'github.com/nobody/none' })).toBeNull();
  });

  it('puts a completion on its date in the server time zone', async () => {
    const { u5 } = await dailyApp();
    // 2026-10-04T15:30Z is 2026-10-05 00:30 in Seoul.
    const { daily } = (await u5.ledger.daily({
      level: 'intent',
      key: DONE_KEY,
      from: '2026-10-04',
      to: '2026-10-05',
    }))!;
    expect(daily.points.map((p) => [p.date, p.cents])).toEqual([
      ['2026-10-04', 0],
      ['2026-10-05', 200],
    ]);
  });
});
