// U36 count window (BR366.1-BR366.3; performance-design.md PD-6, security-design.md SD-2,
// reliability-design.md RD-3; NFR Q1 A): the window's edges (its start is outside, now is inside),
// an instant 23 hours ahead counts as it is and one a year ahead is pulled to now, nextAt, the cut
// at 200 instants and 1,000 put in, the usage shape, and the not-sent allow list - its three lines,
// three sent results and an unknown error name. Every instant is made up.
import { installNoNetwork } from '../../u35-bedrock-client/fixtures/no-network.ts';
installNoNetwork();

import { describe, expect, it } from 'vitest';
import { BriefingCredentialsError } from '../../../src/server/u11-briefing/briefing/gateway-errors.ts';
import { CLIENT_LOAD_ERROR } from '../../../src/server/u11-briefing/briefing/real-port.ts';
import {
  CLIENT_LOAD_ERROR_NAME,
  CREDENTIALS_ERROR_NAME,
  DEFAULT_PERIOD_LIMIT,
  LEDGER_MAX,
  MAX_PERIOD_LIMIT,
  PERIOD_DAYS,
  countInWindow,
  nextAtOf,
  normalize,
  pruneWindow,
  usageOf,
  wasNotSent,
} from '../../../src/server/u11-briefing/briefing/usage-window.ts';

const NOW = Date.parse('2026-11-17T09:00:00.000Z');
const H = 3_600_000;
const at = (ms: number) => new Date(ms).toISOString();

describe('U36 count window (BR366.1)', () => {
  it('keeps the design numbers: 20 by default, one day, 200 at most (NFR10.361)', () => {
    expect([DEFAULT_PERIOD_LIMIT, PERIOD_DAYS, MAX_PERIOD_LIMIT, LEDGER_MAX]).toEqual([
      20, 1, 200, 200,
    ]);
  });

  it('leaves the window start out and counts now, an empty ledger is 0', () => {
    expect(countInWindow([at(NOW - 24 * H)], NOW)).toBe(0);
    expect(countInWindow([at(NOW - 24 * H + 1)], NOW)).toBe(1);
    expect(countInWindow([at(NOW)], NOW)).toBe(1);
    expect(countInWindow([], NOW)).toBe(0);
    expect(countInWindow([at(NOW - 47 * H)], NOW, 2)).toBe(1);
  });

  it('counts an instant 23 hours ahead as it is and pulls one a year ahead to now', () => {
    const ahead = at(NOW + 23 * H);
    const far = at(NOW + 365 * 24 * H);
    const kept = normalize([ahead, far], NOW);
    expect(kept).toEqual({ sentAt: [ahead, at(NOW)], pulled: 1 });
    expect(countInWindow(kept.sentAt, NOW)).toBe(2);
    expect(countInWindow([far], NOW)).toBe(0);
    expect(normalize([ahead], NOW).pulled).toBe(0);
  });
});

describe('U36 limit and next time (BR366.2)', () => {
  it('gives nextAt as the earliest instant of the window plus one period', () => {
    const list = [at(NOW - 30 * H), at(NOW - 5 * H), at(NOW - 2 * H)];
    expect(nextAtOf(list, NOW)).toBe(at(NOW + 19 * H));
    expect(nextAtOf([], NOW)).toBeUndefined();
    expect(usageOf(list, NOW, 2)).toEqual({
      used: 2,
      limit: 2,
      periodDays: 1,
      nextAt: at(NOW + 19 * H),
    });
    expect(usageOf(list, NOW, 3)).toEqual({ used: 2, limit: 3, periodDays: 1 });
    expect(usageOf([], NOW, 0)).toEqual({ used: 0, limit: 0, periodDays: 1 });
  });

  it('cuts the ledger to the window and to the newest 200 of 1,000 put in (SCD-2)', () => {
    expect(pruneWindow([at(NOW - 2 * H), at(NOW - 30 * H), at(NOW - H)], NOW)).toEqual([
      at(NOW - 2 * H),
      at(NOW - H),
    ]);
    const many = Array.from({ length: 1_000 }, (_, i) => at(NOW - i * 1_000));
    const pruned = pruneWindow(many, NOW);
    expect(pruned).toHaveLength(200);
    expect(pruned[199]).toBe(at(NOW));
    expect(pruned[0]).toBe(at(NOW - 199_000));
  });
});

describe('U36 not-sent allow list (SD-2, BR366.3)', () => {
  it('names the three not-sent results; every other result counts, an unknown name too', () => {
    expect(new BriefingCredentialsError().name).toBe(CREDENTIALS_ERROR_NAME);
    expect(CLIENT_LOAD_ERROR).toBe(CLIENT_LOAD_ERROR_NAME);
    const rows: Array<[Parameters<typeof wasNotSent>[0], boolean]> = [
      [{ code: 'credentials', errorName: 'BriefingCredentialsError' }, true],
      [{ code: 'credentials', errorName: null }, true],
      [{ code: 'service-error', errorName: 'BriefingClientLoadError' }, true],
      [{ code: 'credentials', errorName: 'UnrecognizedClientException' }, false],
      [{ code: 'service-error', errorName: 'AccessDeniedException' }, false],
      [{ code: 'timeout', errorName: null }, false],
      [{ code: 'service-error', errorName: 'SomethingNewException' }, false],
    ];
    for (const [result, expected] of rows) {
      expect([result, wasNotSent(result)]).toEqual([result, expected]);
    }
  });
});
